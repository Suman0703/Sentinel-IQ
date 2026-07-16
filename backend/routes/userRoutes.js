const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Log = require('../models/Log');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

router.get('/', protect, authorizeRoles('SOC_ADMIN', 'SUPER_ADMIN'), async (req, res) => {
    try {
        const users = await User.find().select('-password').sort({ createdAt: -1 });
        res.json(users);
    } catch (err) { res.status(500).json({ message: 'Failed to retrieve personnel directory.' }); }
});

router.post('/', protect, authorizeRoles('SOC_ADMIN', 'SUPER_ADMIN'), async (req, res) => {
    try {
        const { name, email, password, role, branchCode } = req.body;
        if (await User.findOne({ email })) return res.status(400).json({ message: 'Account exists.' });
        
        const user = await User.create({ name, email, password, role: role || 'EMPLOYEE', branchCode: branchCode || 'MUM-01' });
        
        await Log.create({
            userId: req.user._id, action: 'ADMIN_CREATE_ACCOUNT', targetAccountId: user._id.toString(),
            ipAddress: req.ip || '127.0.0.1', reason: `Provisioned identity for ${user.name}`,
            riskScore: 0, isAnomaly: false, aiExplanation: `Administrative governance action.`, status: 'APPROVED'
        });

        const userResponse = user.toObject(); delete userResponse.password;
        res.status(201).json(userResponse);
    } catch (err) { res.status(500).json({ message: 'Error onboarding account.' }); }
});

router.put('/:id/role', protect, authorizeRoles('SOC_ADMIN', 'SUPER_ADMIN'), async (req, res) => {
    try {
        const { role } = req.body;
        const user = await User.findById(req.params.id);
        if (!user) return res.status(404).json({ message: 'Personnel record not found.' });
        if (user.role === 'SUPER_ADMIN' && req.user.role !== 'SUPER_ADMIN') {
            return res.status(403).json({ message: 'Only a Super Admin can modify Super Admin clearance.' });
        }

        const oldRole = user.role;
        user.role = role;
        await user.save();

        await Log.create({
            userId: req.user._id, action: 'ADMIN_CHANGE_PERMISSION', targetAccountId: user._id.toString(),
            ipAddress: req.ip || '127.0.0.1', reason: `Modified clearance from ${oldRole} to ${role}`,
            riskScore: 10, isAnomaly: false, aiExplanation: `Privilege alteration recorded.`, status: 'APPROVED'
        });

        res.json({ message: 'Clearance role updated.', user });
    } catch (err) { res.status(500).json({ message: 'Error updating role.' }); }
});

// FEATURE 8: STRICT REACTIVATION GOVERNANCE
router.put('/:id/suspend', protect, authorizeRoles('SOC_ADMIN', 'SUPER_ADMIN'), async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        if (!user) return res.status(404).json({ message: 'Personnel record not found.' });
        if (user.role === 'SUPER_ADMIN') return res.status(400).json({ message: 'Cannot suspend Super Admins.' });

        let logAction = '';
        let logReason = '';

        if (user.accountStatus === 'SUSPENDED') {
            // FEATURE 8 CHECK: ONLY SUPER ADMIN CAN REACTIVATE AUTO-SUSPENDED (CRITICAL RISK) ACCOUNTS
            if (user.riskScore >= 90 && req.user.role !== 'SUPER_ADMIN') {
                return res.status(403).json({ message: 'ZERO-TRUST BLOCK: This account was autonomously suspended by the AI Engine due to Critical Risk. Only a SUPER ADMIN has the authority to reactivate it.' });
            }
            
            user.accountStatus = 'ACTIVE';
            logAction = 'ADMIN_REACTIVATE_ACCOUNT';
            logReason = `Manual reactivation executed.`;

            // Reset scores so they don't immediately get auto-suspended again
            if (user.riskScore >= 90) {
                user.riskScore = 0;
                user.trustScore = 100;
                user.isHighRisk = false;
                user.highRiskAlertSent = false;
                logReason += ` Cumulative Risk baseline reset to 0 following Super Admin review.`;
            }
        } else {
            user.accountStatus = 'SUSPENDED';
            logAction = 'ADMIN_SUSPEND_ACCOUNT';
            logReason = `Manual administrative suspension executed.`;
        }

        await user.save();

        const log = await Log.create({
            userId: req.user._id, action: logAction, targetAccountId: user._id.toString(),
            ipAddress: req.ip || '127.0.0.1', reason: logReason,
            riskScore: user.accountStatus === 'SUSPENDED' ? 50 : 0, isAnomaly: user.accountStatus === 'SUSPENDED',
            aiExplanation: `Administrative account restriction protocol applied.`, status: 'APPROVED'
        });

        if (req.app.get('io')) req.app.get('io').emit('liveActivityStream', await log.populate('userId', 'name email role riskScore'));

        res.json({ message: `Account status updated to ${user.accountStatus}.`, accountStatus: user.accountStatus });
    } catch (err) { res.status(500).json({ message: 'Error altering account status.' }); }
});

router.delete('/:id', protect, authorizeRoles('SOC_ADMIN', 'SUPER_ADMIN'), async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        if (!user) return res.status(404).json({ message: 'Personnel record not found.' });
        if (user.role === 'SUPER_ADMIN') return res.status(400).json({ message: 'Cannot delete Super Admin.' });

        await Log.create({
            userId: req.user._id, action: 'ADMIN_DELETE_ACCOUNT', targetAccountId: user._id.toString(),
            ipAddress: req.ip || '127.0.0.1', reason: `Permanently purged employee account for ${user.name}`,
            riskScore: 20, isAnomaly: false, aiExplanation: `Permanent identity deletion executed.`, status: 'APPROVED'
        });

        await User.findByIdAndDelete(req.params.id);
        res.json({ message: 'Personnel identity permanently deleted.' });
    } catch (err) { res.status(500).json({ message: 'Error deleting account.' }); }
});

module.exports = router;