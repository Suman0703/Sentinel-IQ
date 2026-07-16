const express = require('express');
const router = express.Router();
const Log = require('../models/Log');
const User = require('../models/User');
const Customer = require('../models/Customer');
// FIX: Imported protectCustomer here 👇
const { protect, authorizeRoles, protectCustomer } = require('../middleware/authMiddleware');
const { runBatchAnalysis } = require('../services/aiAgent');

// @route   POST /api/logs/track
// @desc    Track activity, enforce time-based RBAC, evaluate anomalies
router.post('/track', protect, async (req, res) => {
    try {
        const { 
            action, targetAccountId, reason, skippedVerification, acknowledgedTerms, 
            simulatedIp, simulatedDevice, simulatedHour, outOfHoursAcknowledged 
        } = req.body;
        
        const finalIp = simulatedIp || req.ip || '127.0.0.1';
        const device = simulatedDevice || req.headers['user-agent'] || 'Vercel Web Client';
        const currentHour = simulatedHour !== undefined ? parseInt(simulatedHour) : new Date().getHours();
        const isOutOfHours = currentHour < 8 || currentHour >= 17;
        const sensitiveActions = ['VIEW_SENSITIVE_DATA', 'EXPORT_KYC_DOCS', 'APPROVE_LOAN'];

        if (isOutOfHours && sensitiveActions.includes(action) && !outOfHoursAcknowledged) {
            return res.status(403).json({ 
                code: 'OUT_OF_HOURS_PROMPT_REQUIRED', 
                message: 'Access attempted outside authorized working hours (8:00 AM - 5:00 PM). Explicit justification required.' 
            });
        }

        const user = await User.findById(req.user._id);
        let targetCustomer = null;
        if (targetAccountId && targetAccountId !== 'N/A') {
            targetCustomer = await Customer.findOne({ customerId: targetAccountId });
        }

        let aiData = { risk_score: 10, is_anomaly: false, explanation: "Standard baseline workflow." };
        let accessStatus = 'AUTO_APPROVED';
        let riskPenalty = 0;
        let expiration = null;

        let deviceWarning = "";
        if (!user.knownIps.includes(finalIp)) {
            deviceWarning = `[WARNING: Unrecognized IP: ${finalIp}] `;
            user.knownIps.push(finalIp);
            riskPenalty += 15;
            aiData.is_anomaly = true;
        }
        if (!user.knownDevices.includes(device) && !simulatedDevice) {
            user.knownDevices.push(device);
        }

        let timeWarning = "";
        if (isOutOfHours && sensitiveActions.includes(action)) {
            timeWarning = `[OUT OF HOURS: ${currentHour}:00] `;
            riskPenalty += 25; 
            aiData.is_anomaly = true;
        }

        if (targetCustomer && targetCustomer.isHoneytoken) {
            aiData = { risk_score: 100, is_anomaly: true, explanation: `${timeWarning}${deviceWarning}CRITICAL BREACH: Employee queried Honeytoken Trap.` };
            accessStatus = 'CRITICAL_BREACH';
            riskPenalty += 50;
        } else if (skippedVerification) {
            aiData = { risk_score: 85, is_anomaly: true, explanation: `${timeWarning}${deviceWarning}HIGH RISK: Bypassed verification protocol.` };
            accessStatus = 'PENDING';
            riskPenalty += 30;
        } else if (action === 'EXPORT_KYC_DOCS') {
            if (acknowledgedTerms) {
                aiData = { risk_score: 35, is_anomaly: aiData.is_anomaly, explanation: `${timeWarning}${deviceWarning}Data export authorized. Legal terms digitally signed.` };
                accessStatus = 'AUTO_APPROVED';
                riskPenalty += 15;
            } else {
                aiData = { risk_score: 95, is_anomaly: true, explanation: `${timeWarning}${deviceWarning}EXFILTRATION BLOCKED: Bulk export attempted without legal acknowledgment.` };
                accessStatus = 'BLOCKED';
                riskPenalty += 35;
            }
        } else if (sensitiveActions.includes(action)) {
            aiData = { risk_score: 40, is_anomaly: aiData.is_anomaly, explanation: `${timeWarning}${deviceWarning}Elevated privilege action logged.` };
            accessStatus = 'PENDING';
            riskPenalty += 5;
        } else {
            if (deviceWarning || timeWarning) {
                aiData.explanation = `${timeWarning}${deviceWarning}Operation logged from anomalous context.`;
                accessStatus = 'PENDING';
            }
            expiration = new Date(Date.now() + 15 * 60000);
        }

        user.riskScore = Math.min(100, Math.max(0, user.riskScore + riskPenalty));
        user.trustScore = Math.min(100, Math.max(0, 100 - user.riskScore));
        const isNowHighRisk = user.riskScore >= 70;
        user.isHighRisk = isNowHighRisk;

        const CRITICAL_THRESHOLD = 90;
        let aiAutoSuspended = false;

        if (user.riskScore >= CRITICAL_THRESHOLD && user.accountStatus !== 'SUSPENDED') {
            user.accountStatus = 'SUSPENDED';
            aiAutoSuspended = true;
            accessStatus = 'BLOCKED'; 
            aiData.explanation += " [ACTION BLOCKED: Cumulative Risk Score breached critical threshold. System executing autonomous lockout.]";
        }

        await user.save();

        if (user.riskScore >= 60 && accessStatus === 'AUTO_APPROVED') {
            accessStatus = 'PENDING';
            aiData.explanation += " (Action escalated due to cumulative High Risk score).";
        }

        const newLog = await Log.create({
            userId: user._id, action, targetAccountId: targetAccountId || 'N/A', ipAddress: finalIp, device,
            riskScore: aiData.risk_score || riskPenalty, isAnomaly: aiData.is_anomaly,
            aiExplanation: aiData.explanation, reason: reason || 'Standard workflow',
            acknowledgedTerms: acknowledgedTerms || false, isOutOfHours: isOutOfHours && sensitiveActions.includes(action),
            outOfHoursAcknowledged: outOfHoursAcknowledged || false, status: accessStatus, expiresAt: expiration
        });

        const populatedLog = await Log.findById(newLog._id).populate('userId', 'name email role branchCode riskScore trustScore');

        if (req.app.get('io')) {
            const io = req.app.get('io');
            io.emit('liveActivityStream', populatedLog);

            if (accessStatus === 'BLOCKED' || accessStatus === 'PENDING' || accessStatus === 'CRITICAL_BREACH' || aiData.is_anomaly) {
                io.emit('highRiskAlert', populatedLog);
            }

            if (isNowHighRisk && !user.highRiskAlertSent && !aiAutoSuspended) {
                user.highRiskAlertSent = true;
                await user.save();
                io.emit('highRiskUserThresholdReached', {
                    userId: user._id, name: user.name, email: user.email, riskScore: user.riskScore,
                    branchCode: user.branchCode, timestamp: new Date(),
                    message: `⚠️ HIGH-RISK THRESHOLD BREACHED: Personnel '${user.name}' has reached a dynamic Risk Score of ${user.riskScore}/100. Immediate account review required.`
                });
            }

            if (aiAutoSuspended) {
                const suspensionLog = await Log.create({
                    userId: user._id, action: 'AI_AUTO_SUSPENSION', targetAccountId: user._id.toString(), ipAddress: finalIp, device,
                    riskScore: user.riskScore, isAnomaly: true,
                    aiExplanation: `AI Engine triggered autonomous account lockout. Risk Score (${user.riskScore}) exceeded Critical Threshold (${CRITICAL_THRESHOLD}).`,
                    reason: 'Automated Insider Threat Mitigation Protocol', status: 'CRITICAL_BREACH'
                });

                const popSuspension = await Log.findById(suspensionLog._id).populate('userId', 'name email role branchCode riskScore trustScore');
                io.emit('liveActivityStream', popSuspension);
                
                io.emit('forceLogout', { userId: user._id.toString() });
                
                io.emit('criticalAutoSuspendAlert', {
                    userId: user._id, name: user.name, email: user.email, riskScore: user.riskScore, branchCode: user.branchCode, timestamp: new Date(),
                    message: `⛔ AUTONOMOUS LOCKOUT EXECUTED: AI Engine has suspended '${user.name}' for exceeding the Critical Risk Threshold (${user.riskScore}/100). Super Admin reactivation required.`
                });
            }
        }
        res.status(201).json(populatedLog);
    } catch (error) { res.status(500).json({ message: 'Error recording security telemetry.' }); }
});

router.get('/', protect, authorizeRoles('SOC_ADMIN', 'SUPER_ADMIN'), async (req, res) => {
    try {
        const logs = await Log.find().populate('userId', 'name email role branchCode riskScore').sort({ createdAt: -1 }).limit(100);
        res.json(logs);
    } catch (err) { res.status(500).json({ message: 'Error fetching logs.' }); }
});

router.get('/me', protect, async (req, res) => {
    try {
        const logs = await Log.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(50);
        res.json(logs);
    } catch (err) { res.status(500).json({ message: 'Error fetching logs.' }); }
});

router.put('/:id/status', protect, authorizeRoles('SOC_ADMIN', 'SUPER_ADMIN'), async (req, res) => {
    try {
        const { status } = req.body;
        const updateData = { status };
        if (status === 'APPROVED') updateData.expiresAt = new Date(Date.now() + 15 * 60000);

        const log = await Log.findByIdAndUpdate(req.params.id, updateData, { new: true }).populate('userId', 'name email role');
        if (req.app.get('io')) req.app.get('io').emit('accessUpdate', log);
        res.json(log);
    } catch (error) { res.status(500).json({ message: 'Error updating clearance.' }); }
});

// @route   POST /api/logs/run-agent
// @desc    Manually trigger AI Batch Analysis (For Demo/SOC Admin)
router.post('/run-agent', protect, authorizeRoles('SOC_ADMIN', 'SUPER_ADMIN'), async (req, res) => {
    try {
        const io = req.app.get('io');
        await runBatchAnalysis(io);
        res.json({ message: 'AI Batch Threat Sweep executed successfully.' });
    } catch (error) { 
        res.status(500).json({ message: 'Error executing AI sweep.' }); 
    }
});

// =========================================================
// FEATURE 11: CUSTOMER TRANSPARENCY & REPORTING ROUTES
// =========================================================

// @route   GET /api/logs/customer/me
// @desc    Fetch personal audit history for Customer Transparency Portal
router.get('/customer/me', protectCustomer, async (req, res) => {
    try {
        const logs = await Log.find({ targetAccountId: req.customer.customerId })
            .populate('userId', 'name email role') 
            .sort({ createdAt: -1 })
            .limit(50);
        res.json(logs);
    } catch (err) { res.status(500).json({ message: 'Error fetching transparency logs.' }); }
});

// @route   POST /api/logs/customer/report
// @desc    Customer Escalation - Report Suspicious Activity
router.post('/customer/report', protectCustomer, async (req, res) => {
    try {
        const { logId, reason } = req.body;
        const targetLog = await Log.findById(logId).populate('userId', 'name email role');
        if (!targetLog) return res.status(404).json({ message: 'Log not found.' });

        // Alert the SOC immediately
        const alertLog = await Log.create({
            userId: targetLog.userId._id, // Pin the blame to the employee who accessed it
            action: 'CUSTOMER_REPORTED_BREACH',
            targetAccountId: req.customer.customerId,
            ipAddress: req.ip || '127.0.0.1',
            device: 'Customer Transparency Portal',
            reason: `CUSTOMER REPORT: ${reason}`,
            riskScore: 100,
            isAnomaly: true,
            aiExplanation: `CRITICAL: Customer '${req.customer.name}' manually reported unauthorized access by employee '${targetLog.userId.name}'. Immediate SOC intervention required.`,
            status: 'CRITICAL_BREACH'
        });

        if (req.app.get('io')) {
            const io = req.app.get('io');
            const populated = await Log.findById(alertLog._id).populate('userId', 'name email role riskScore');
            io.emit('liveActivityStream', populated);
            io.emit('highRiskAlert', populated);
            io.emit('criticalAutoSuspendAlert', {
                userId: targetLog.userId._id, name: targetLog.userId.name, riskScore: 100, 
                message: `⛔ CUSTOMER ESCALATION: Customer '${req.customer.name}' flagged an unauthorized action. Investigate employee '${targetLog.userId.name}' immediately.`
            });
        }
        res.json({ message: 'Report escalated securely to SOC Command.' });
    } catch (err) { res.status(500).json({ message: 'Failed to report.' }); }
});

module.exports = router;