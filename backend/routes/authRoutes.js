const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Log = require('../models/Log');
const { protect } = require('../middleware/authMiddleware');

const generateToken = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '1d' });

router.post('/login', async (req, res) => {
    try {
        const { email, password, simulatedCountry, simulatedIp } = req.body;
        const user = await User.findOne({ email });

        if (user && (await user.matchPassword(password))) {
            // FEATURE 3 REQUIREMENT: EXACT SUSPENSION MESSAGE
            if (user.accountStatus === 'SUSPENDED') {
                return res.status(403).json({ 
                    message: 'Your account has been temporarily suspended due to unusual security activity. Please contact your administrator for further assistance.' 
                });
            }

            const currentIp = simulatedIp || req.ip || '127.0.0.1';
            const currentDevice = req.headers['user-agent'] || 'Vercel Web Client';
            const currentCountry = simulatedCountry || 'India'; 
            
            // =========================================================
            // FEATURE 10: GEO-LOCATION BASED ACCESS CONTROL
            // =========================================================
            const ALLOWED_COUNTRIES = ['India', 'USA', 'United Kingdom'];
            
            if (!ALLOWED_COUNTRIES.includes(currentCountry)) {
                const riskAddition = 60; // Massive penalty for foreign restricted login
                user.riskScore = Math.min(100, user.riskScore + riskAddition);
                user.trustScore = Math.max(0, 100 - user.riskScore);
                
                const isNowHighRisk = user.riskScore >= 70;
                if (isNowHighRisk) user.isHighRisk = true;
                
                // Feature 8 Integration: AI Auto-Suspension for Critical Risk
                let aiAutoSuspended = false;
                if (user.riskScore >= 90 && user.accountStatus !== 'SUSPENDED') {
                    user.accountStatus = 'SUSPENDED';
                    aiAutoSuspended = true;
                }
                
                await user.save();

                // 1. Record the Geo-Location Block
                const geoLog = await Log.create({
                    userId: user._id,
                    action: 'GEO_LOCATION_BLOCK',
                    ipAddress: currentIp,
                    device: currentDevice,
                    reason: `Login blocked from restricted geographic region: ${currentCountry}`,
                    riskScore: riskAddition,
                    isAnomaly: true,
                    aiExplanation: `CRITICAL ALERT: Unauthorized cross-border login attempt detected from ${currentCountry}.`,
                    status: 'CRITICAL_BREACH'
                });

                const populatedLog = await Log.findById(geoLog._id).populate('userId', 'name email role branchCode riskScore trustScore');

                // 2. Broadcast Real-Time SOC Alerts
                if (req.app.get('io')) {
                    const io = req.app.get('io');
                    io.emit('liveActivityStream', populatedLog);
                    io.emit('highRiskAlert', populatedLog);

                    if (isNowHighRisk && !user.highRiskAlertSent && !aiAutoSuspended) {
                        user.highRiskAlertSent = true;
                        await user.save();
                        io.emit('highRiskUserThresholdReached', {
                            userId: user._id, name: user.name, email: user.email, riskScore: user.riskScore,
                            message: `⚠️ HIGH-RISK THRESHOLD BREACHED: Personnel '${user.name}' reached ${user.riskScore}/100 after anomalous Geo-Login.`
                        });
                    }

                    if (aiAutoSuspended) {
                        io.emit('criticalAutoSuspendAlert', {
                            userId: user._id, name: user.name, riskScore: user.riskScore, 
                            message: `⛔ AUTONOMOUS LOCKOUT: AI Engine suspended '${user.name}' due to Critical Risk Score (${user.riskScore}/100) after an unauthorized foreign login.`
                        });
                    }
                }

                // 3. Deny Access to the Employee
                return res.status(403).json({ 
                    message: `GEO-RESTRICTION: Access from your current location (${currentCountry}) is strictly prohibited by enterprise security policy.` 
                });
            }

            // =========================================================
            // FEATURE 6: DEVICE & IP BASELINE TRACKING (Standard Login)
            // =========================================================
            let isAnomaly = false;
            let aiExplanation = "Standard authentication verified via known device.";
            let riskAddition = 0;

            if (!user.knownIps.includes(currentIp) || (!user.knownDevices.includes(currentDevice) && user.knownDevices.length > 0)) {
                isAnomaly = true;
                aiExplanation = `UNRECOGNIZED ORIGIN: Login detected from unknown IP (${currentIp}) or Device signature.`;
                riskAddition = 20; 
                
                if (!user.knownIps.includes(currentIp)) user.knownIps.push(currentIp);
                if (!user.knownDevices.includes(currentDevice)) user.knownDevices.push(currentDevice);
            } else if (user.knownDevices.length === 0) {
                user.knownDevices.push(currentDevice);
            }

            user.riskScore = Math.min(100, user.riskScore + riskAddition);
            user.trustScore = Math.max(0, 100 - user.riskScore);
            if (user.riskScore >= 70) user.isHighRisk = true;
            await user.save();

            const loginLog = await Log.create({
                userId: user._id, action: 'SYSTEM_LOGIN', ipAddress: currentIp, device: currentDevice,
                reason: 'Standard gateway authentication', riskScore: riskAddition,
                isAnomaly: isAnomaly, aiExplanation: aiExplanation, status: isAnomaly ? 'PENDING' : 'AUTO_APPROVED'
            });

            const populatedLog = await Log.findById(loginLog._id).populate('userId', 'name email role branchCode');

            if (req.app.get('io')) {
                const io = req.app.get('io');
                io.emit('liveActivityStream', populatedLog);
                if (isAnomaly) io.emit('highRiskAlert', populatedLog);
            }

            res.json({
                _id: user._id, name: user.name, email: user.email, role: user.role,
                branchCode: user.branchCode, trustScore: user.trustScore, riskScore: user.riskScore,
                isHighRisk: user.isHighRisk, token: generateToken(user._id)
            });
        } else {
            res.status(401).json({ message: 'Invalid email or gateway password.' });
        }
    } catch (error) {
        res.status(500).json({ message: 'Internal authentication error.' });
    }
});

router.get('/me', protect, async (req, res) => {
    res.json(req.user);
});

module.exports = router;