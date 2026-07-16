const User = require('../models/User');
const Log = require('../models/Log');

const runBatchAnalysis = async (io) => {
    console.log("🤖 [AI Agent] Executing time-based behavioral sweep...");
    
    // Analyze the last 15 minutes of activity batches
    const windowStart = new Date(Date.now() - 15 * 60000);
    
    // Fetch all active employees
    const users = await User.find({ accountStatus: 'ACTIVE' });

    for (let user of users) {
        // Fetch recent logs, ignoring previous AI analysis logs to prevent infinite loops
        const recentLogs = await Log.find({ 
            userId: user._id, 
            createdAt: { $gte: windowStart },
            action: { $ne: 'AI_BEHAVIORAL_ANALYSIS' } 
        });
        
        if (recentLogs.length === 0) continue;

        const sensitiveCount = recentLogs.filter(l => ['EXPORT_KYC_DOCS', 'VIEW_SENSITIVE_DATA', 'APPROVE_LOAN'].includes(l.action)).length;
        const blockCount = recentLogs.filter(l => l.status === 'BLOCKED' || l.status === 'CRITICAL_BREACH').length;
        const outOfHoursCount = recentLogs.filter(l => l.isOutOfHours).length;
        const anomalyCount = recentLogs.filter(l => l.isAnomaly).length;

        let riskIncrease = 0;
        let findings = [];

        // FEATURE 9: AI BEHAVIORAL PATTERN RECOGNITION RULES
        if (sensitiveCount >= 3) {
            riskIncrease += 15;
            findings.push(`High velocity data access (${sensitiveCount} sensitive actions).`);
        }
        if (blockCount >= 2) {
            riskIncrease += 20;
            findings.push(`Repeated policy violations (${blockCount} blocked attempts).`);
        }
        if (outOfHoursCount >= 2) {
            riskIncrease += 15;
            findings.push(`Sustained out-of-hours activity (${outOfHoursCount} events).`);
        }
        if (anomalyCount >= 3) {
            riskIncrease += 10;
            findings.push(`Persistent anomalous behavior patterns.`);
        }

        if (riskIncrease > 0) {
            user.riskScore = Math.min(100, user.riskScore + riskIncrease);
            user.trustScore = Math.max(0, 100 - user.riskScore);
            
            let actionStatus = 'PENDING';
            let alertMsg = `AI Agent identified suspicious behavioral cluster: ${findings.join(' ')}`;
            let isAutoSuspended = false;

            // Enforce Feature 8 & 9 Suspension Thresholds
            if (user.riskScore >= 90) {
                user.accountStatus = 'SUSPENDED';
                actionStatus = 'CRITICAL_BREACH';
                alertMsg += " [CRITICAL: Risk threshold exceeded. AI Autonomous Lockout Executed.]";
                isAutoSuspended = true;
            } else if (user.riskScore >= 70) {
                alertMsg += " [WARNING: High Risk Threshold Breached. Immediate manual suspension recommended.]";
            }

            await user.save();

            // Create specific AI Analysis Log
            const newLog = await Log.create({
                userId: user._id,
                action: 'AI_BEHAVIORAL_ANALYSIS',
                ipAddress: 'Internal System Agent',
                device: 'SentinelIQ AI Core',
                reason: 'Automated time-based batch analysis',
                riskScore: riskIncrease,
                isAnomaly: true,
                aiExplanation: alertMsg,
                status: actionStatus
            });

            const populatedLog = await Log.findById(newLog._id).populate('userId', 'name email role branchCode riskScore trustScore');

            // Fire Specific Real-Time Alerts
            if (io) {
                io.emit('liveActivityStream', populatedLog);
                io.emit('highRiskAlert', populatedLog);

                if (isAutoSuspended) {
                    io.emit('forceLogout', { userId: user._id.toString() });
                    io.emit('criticalAutoSuspendAlert', {
                        userId: user._id, name: user.name, email: user.email, riskScore: user.riskScore, 
                        message: `⛔ AUTONOMOUS LOCKOUT: Batch AI Analysis detected sustained insider threat patterns. Account forcibly suspended.`
                    });
                } else if (user.riskScore >= 70) {
                     io.emit('highRiskUserThresholdReached', {
                        userId: user._id, name: user.name, email: user.email, riskScore: user.riskScore,
                        message: `⚠️ AI RECOMMENDATION: Personnel '${user.name}' exhibits sustained suspicious patterns across multiple time-batches. Account suspension highly recommended.`
                     });
                }
            }
        }
    }
};

const startAgent = (io) => {
    console.log('🤖 SentinelIQ AI Background Agent Initialized (Sweeping every 60s)');
    setInterval(() => runBatchAnalysis(io), 60000); 
};

module.exports = { startAgent, runBatchAnalysis };