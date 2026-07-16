const express = require("express");
const router = express.Router();
const crypto = require("crypto");
const axios = require("axios"); // For talking to the Python Microservice
const Log = require("../models/Log");
const User = require("../models/User");
const Customer = require("../models/Customer");
const {
  protect,
  authorizeRoles,
  protectCustomer,
} = require("../middleware/authMiddleware");
const { runBatchAnalysis } = require("../services/aiAgent");
const { getExplanation } = require("../services/aiService");
const { generateSecureExplanation } = require('../services/xaiOrchestrator');

// FEATURE 3: CONFIGURABLE AI SUSPENSION THRESHOLD
const AI_SUSPENSION_THRESHOLD = 60;

router.post("/track", protect, async (req, res) => {
  try {
    const {
      action,
      targetAccountId,
      reason,
      skippedVerification,
      acknowledgedTerms,
      simulatedIp,
      simulatedDevice,
      simulatedHour,
      outOfHoursAcknowledged,
    } = req.body;

    const finalIp = simulatedIp || req.ip || "127.0.0.1";
    const device =
      simulatedDevice || req.headers["user-agent"] || "Vercel Web Client";
    const currentHour =
      simulatedHour !== undefined
        ? parseInt(simulatedHour)
        : new Date().getHours();
    const isOutOfHours = currentHour < 8 || currentHour >= 17;
    const sensitiveActions = [
      "VIEW_SENSITIVE_DATA",
      "EXPORT_KYC_DOCS",
      "APPROVE_LOAN",
    ];

    if (
      isOutOfHours &&
      sensitiveActions.includes(action) &&
      !outOfHoursAcknowledged
    ) {
      return res
        .status(403)
        .json({
          code: "OUT_OF_HOURS_PROMPT_REQUIRED",
          message:
            "Access attempted outside authorized working hours (8:00 AM - 5:00 PM). Explicit justification required.",
        });
    }

    const user = await User.findById(req.user._id);
    let targetCustomer = null;
    if (targetAccountId && targetAccountId !== "N/A")
      targetCustomer = await Customer.findOne({ customerId: targetAccountId });

    // Baseline device tracking
    let isUnknownIp = false;
    if (!user.knownIps.includes(finalIp)) {
      isUnknownIp = true;
      user.knownIps.push(finalIp);
    }
    if (!user.knownDevices.includes(device) && !simulatedDevice)
      user.knownDevices.push(device);

    let aiData = {
      is_anomaly: false,
      risk_score_addition: 10,
      explanation: "Standard operation verified.",
    };

    // =========================================================
    // FEATURE 3: QUERY PYTHON ISOLATION FOREST MICROSERVICE
    // =========================================================
    try {
      const aiResponse = await axios.post("http://127.0.0.1:5001/api/analyze", {
        action,
        hour: currentHour,
        skippedVerification,
        isUnknownIp,
        isHoneytoken: targetCustomer?.isHoneytoken || false,
      });
      aiData = aiResponse.data;
    } catch (aiErr) {
      console.log(
        "⚠️ Python AI Microservice offline. Using Node.js fallback engine.",
      );
      // Graceful fallback if Python is down
      if (targetCustomer?.isHoneytoken) {
        aiData = {
          risk_score_addition: 100,
          is_anomaly: true,
          explanation: "CRITICAL BREACH: Employee queried Honeytoken Trap.",
        };
      } else if (isUnknownIp) {
        aiData = {
          risk_score_addition: 25,
          is_anomaly: true,
          explanation: "Unrecognized origin IP detected.",
        };
      }
    }

    let accessStatus = "AUTO_APPROVED";
    let fileTrackingId = null;
    let fileMetadata = null;
    let expiration = new Date(Date.now() + 15 * 60000);

    // Apply Access Control Rules
    if (targetCustomer?.isHoneytoken) {
      accessStatus = "CRITICAL_BREACH";
    } else if (action === "EXPORT_KYC_DOCS") {
      if (acknowledgedTerms) {
        fileTrackingId = crypto.randomUUID();
        fileMetadata = {
          fileName: `KYC_${targetAccountId}.pdf`,
          fileType: "pdf",
          os: "Unknown",
          browser: "System",
        };
        accessStatus = "AUTO_APPROVED";
      } else {
        accessStatus = "BLOCKED";
        aiData.risk_score_addition = Math.max(aiData.risk_score_addition, 40);
        aiData.explanation =
          "EXFILTRATION BLOCKED: Export attempted without legal acknowledgment.";
      }
    } else if (aiData.is_anomaly || skippedVerification) {
      accessStatus = "PENDING";
    }

    // Apply Python AI Risk Score Addition
    user.riskScore = Math.min(
      100,
      Math.max(0, user.riskScore + aiData.risk_score_addition),
    );
    user.trustScore = Math.min(100, Math.max(0, 100 - user.riskScore));
    user.isHighRisk = user.riskScore >= AI_SUSPENSION_THRESHOLD - 10;

    // =========================================================
    // FEATURE 3: AUTOMATED ACCOUNT SUSPENSION (60% THRESHOLD)
    // =========================================================
    let aiAutoSuspended = false;

    if (
      user.riskScore >= AI_SUSPENSION_THRESHOLD &&
      user.accountStatus !== "SUSPENDED"
    ) {
      user.accountStatus = "SUSPENDED";
      aiAutoSuspended = true;
      accessStatus = "BLOCKED";
      aiData.explanation += ` [ACTION BLOCKED: Cumulative Risk Score (${user.riskScore}) exceeded configured threshold (${AI_SUSPENSION_THRESHOLD}). System executed autonomous lockout.]`;
    }

    await user.save();

    // Generate AI Explanation before creating the Log
const aiExplanation = await generateSecureExplanation({
    action: action,
    riskScore: aiData.risk_score_addition,
    reason: reason,
    device: device,
    isEmployeeView: true // Orchestrator handles the persona-based tone
});

    const newLog = await Log.create({
        userId: user._id, 
        action, 
        targetAccountId: targetAccountId || 'N/A', 
        ipAddress: finalIp, 
        device,
        riskScore: aiData.risk_score_addition, 
        isAnomaly: aiData.is_anomaly,
        aiExplanation: aiExplanation, // <--- AI-generated explanation
        reason: reason || 'Standard workflow',
      acknowledgedTerms: acknowledgedTerms || false,
      isOutOfHours: isOutOfHours && sensitiveActions.includes(action),
      outOfHoursAcknowledged: outOfHoursAcknowledged || false,
      fileTrackingId,
      fileMetadata,
      status: accessStatus,
      expiresAt: expiration,
    });

    const populatedLog = await Log.findById(newLog._id).populate(
      "userId",
      "name email role branchCode riskScore trustScore",
    );

    // Broadcast Real-Time Alerts
    if (req.app.get("io")) {
      const io = req.app.get("io");
      io.emit("liveActivityStream", populatedLog);

      if (
        accessStatus === "BLOCKED" ||
        accessStatus === "PENDING" ||
        accessStatus === "CRITICAL_BREACH" ||
        aiData.is_anomaly
      ) {
        io.emit("highRiskAlert", populatedLog);
      }

      if (aiAutoSuspended) {
        const suspensionLog = await Log.create({
          userId: user._id,
          action: "AI_AUTO_SUSPENSION",
          targetAccountId: user._id.toString(),
          ipAddress: finalIp,
          device,
          riskScore: user.riskScore,
          isAnomaly: true,
          aiExplanation: `Isolation Forest AI Engine triggered autonomous account lockout. Risk Score (${user.riskScore}) exceeded suspension threshold (${AI_SUSPENSION_THRESHOLD}%).`,
          reason: "Automated Insider Threat Mitigation Protocol",
          status: "CRITICAL_BREACH",
        });

        const popSuspension = await Log.findById(suspensionLog._id).populate(
          "userId",
          "name email role branchCode riskScore trustScore",
        );
        io.emit("liveActivityStream", popSuspension);
        io.emit("forceLogout", { userId: user._id.toString() });
        io.emit("criticalAutoSuspendAlert", {
          userId: user._id,
          name: user.name,
          email: user.email,
          riskScore: user.riskScore,
          branchCode: user.branchCode,
          timestamp: new Date(),
          message: `⛔ AI LOCKOUT: Isolation Forest suspended '${user.name}' for exceeding the configured Risk Threshold (${AI_SUSPENSION_THRESHOLD}%). Only Super Admin can reactivate.`,
        });
      }
    }
    res.status(201).json(populatedLog);
  } catch (error) {
    res.status(500).json({ message: "Error recording security telemetry." });
  }
});

// ... Keep all other GET, PUT, track-file, and customer routes exactly the same as before ...
router.get(
  "/",
  protect,
  authorizeRoles("SOC_ADMIN", "SUPER_ADMIN"),
  async (req, res) => {
    try {
      const logs = await Log.find()
        .populate("userId", "name email role branchCode riskScore")
        .sort({ createdAt: -1 })
        .limit(100);
      res.json(logs);
    } catch (err) {
      res.status(500).json({ message: "Error fetching logs." });
    }
  },
);

router.get("/me", protect, async (req, res) => {
  try {
    const logs = await Log.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(50);
    res.json(logs);
  } catch (err) {
    res.status(500).json({ message: "Error fetching logs." });
  }
});

router.get(
  "/track-file/:trackingId",
  protect,
  authorizeRoles("SOC_ADMIN", "SUPER_ADMIN"),
  async (req, res) => {
    try {
      const log = await Log.findOne({
        fileTrackingId: req.params.trackingId,
      }).populate("userId", "name email role branchCode riskScore trustScore");
      if (!log)
        return res
          .status(404)
          .json({
            message:
              "No file found matching this Tracking ID in the immutable ledger.",
          });
      res.json(log);
    } catch (err) {
      res.status(500).json({ message: "Error retrieving file tracking data." });
    }
  },
);

router.put(
  "/:id/status",
  protect,
  authorizeRoles("SOC_ADMIN", "SUPER_ADMIN"),
  async (req, res) => {
    try {
      const { status } = req.body;
      const updateData = { status };
      if (status === "APPROVED")
        updateData.expiresAt = new Date(Date.now() + 15 * 60000);

      const log = await Log.findByIdAndUpdate(req.params.id, updateData, {
        new: true,
      }).populate("userId", "name email role");
      if (req.app.get("io")) req.app.get("io").emit("accessUpdate", log);
      res.json(log);
    } catch (error) {
      res.status(500).json({ message: "Error updating clearance." });
    }
  },
);

router.post(
  "/run-agent",
  protect,
  authorizeRoles("SOC_ADMIN", "SUPER_ADMIN"),
  async (req, res) => {
    try {
      const io = req.app.get("io");
      await runBatchAnalysis(io);
      res.json({ message: "AI Batch Threat Sweep executed successfully." });
    } catch (error) {
      res.status(500).json({ message: "Error executing AI sweep." });
    }
  },
);

router.get("/customer/me", protectCustomer, async (req, res) => {
  try {
    const logs = await Log.find({ targetAccountId: req.customer.customerId })
      .populate("userId", "name email role")
      .sort({ createdAt: -1 })
      .limit(50);
    res.json(logs);
  } catch (err) {
    res.status(500).json({ message: "Error fetching transparency logs." });
  }
});

router.post("/customer/report", protectCustomer, async (req, res) => {
  try {
    const { logId, reason } = req.body;
    const targetLog = await Log.findById(logId).populate(
      "userId",
      "name email role",
    );
    if (!targetLog) return res.status(404).json({ message: "Log not found." });

    const alertLog = await Log.create({
      userId: targetLog.userId._id,
      action: "CUSTOMER_REPORTED_BREACH",
      targetAccountId: req.customer.customerId,
      ipAddress: req.ip || "127.0.0.1",
      device: "Customer Transparency Portal",
      reason: `CUSTOMER REPORT: ${reason}`,
      riskScore: 100,
      isAnomaly: true,
      aiExplanation: `CRITICAL: Customer '${req.customer.name}' manually reported unauthorized access.`,
      status: "CRITICAL_BREACH",
    });

    if (req.app.get("io")) {
      const io = req.app.get("io");
      const populated = await Log.findById(alertLog._id).populate(
        "userId",
        "name email role riskScore",
      );
      io.emit("liveActivityStream", populated);
      io.emit("highRiskAlert", populated);
      io.emit("criticalAutoSuspendAlert", {
        userId: targetLog.userId._id,
        name: targetLog.userId.name,
        riskScore: 100,
        message: `⛔ CUSTOMER ESCALATION: Customer '${req.customer.name}' flagged an unauthorized action. Investigate immediately.`,
      });
    }
    res.json({ message: "Report escalated securely to SOC Command." });
  } catch (err) {
    res.status(500).json({ message: "Failed to report." });
  }
});

module.exports = router;
