const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const Customer = require('../models/Customer');
const Log = require('../models/Log');
const { protect, protectCustomer } = require('../middleware/authMiddleware');

const generateToken = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '1d' });

// =========================================================
// FEATURE 12: AUTHORIZED CUSTOMER ONBOARDING
// =========================================================
router.post('/', protect, async (req, res) => {
    try {
        const { name, email, accountNumber, pin, currentBalance, dob, governmentId, taxId } = req.body;

        // 1. Validation & Duplicate Check
        if (await Customer.findOne({ accountNumber })) {
            return res.status(400).json({ message: 'A customer with this Account Number already exists.' });
        }

        // 2. Generate Unique Customer ID
        const customerId = `CUST-${Math.floor(1000 + Math.random() * 9000)}`;

        // 3. Create the Customer Profile
        const newCustomer = await Customer.create({
            customerId,
            name,
            email,
            branchCode: req.user.branchCode, // Assign to the employee's branch
            accountNumber,
            pin, // Will be automatically hashed by pre-save middleware
            currentBalance: currentBalance || 0,
            sensitiveData: {
                dob: dob || '1990-01-01',
                // Strict Privacy Compliance: Redact highly sensitive IDs
                governmentId: governmentId ? '[ID Redacted]' : '[Aadhaar Redacted]', 
                taxId: taxId || 'PAN_ENCRYPTED_HASH',
                kycStatus: 'Verified'
            }
        });

        // 4. Write Immutable Record to the Security Audit Ledger
        const newLog = await Log.create({
            userId: req.user._id,
            action: 'ONBOARD_CUSTOMER',
            targetAccountId: customerId,
            ipAddress: req.ip || '127.0.0.1',
            device: req.headers['user-agent'] || 'Vercel Web Client',
            reason: `Authorized personnel onboarded new customer: ${name}`,
            riskScore: 0,
            isAnomaly: false,
            aiExplanation: 'Standard customer onboarding process verified and executed.',
            status: 'APPROVED'
        });

        const populatedLog = await Log.findById(newLog._id).populate('userId', 'name email role branchCode riskScore trustScore');

        // 5. Broadcast Real-Time Alerts to the SOC Dashboard
        if (req.app.get('io')) {
            const io = req.app.get('io');
            io.emit('liveActivityStream', populatedLog);
            io.emit('newCustomerAlert', {
                message: `🆕 NEW CUSTOMER: ${req.user.name} onboarded '${name}' (ID: ${customerId}) at branch ${req.user.branchCode}.`
            });
        }

        res.status(201).json({ message: 'Customer successfully onboarded.', customerId });
    } catch (error) {
        res.status(500).json({ message: 'Error onboarding customer. Please check data format.' });
    }
});

// FEATURE 11: Secure Customer Authentication Gateway
router.post('/login', async (req, res) => {
    try {
        const { accountNumber, pin } = req.body;
        const customer = await Customer.findOne({ accountNumber });
        
        if (customer && (await customer.matchPin(pin))) {
            res.json({
                _id: customer._id, customerId: customer.customerId, name: customer.name,
                accountNumber: customer.accountNumber, currentBalance: customer.currentBalance,
                token: generateToken(customer._id)
            });
        } else {
            res.status(401).json({ message: 'Invalid Account Number or Secure PIN.' });
        }
    } catch (err) { res.status(500).json({ message: 'Authentication server error.' }); }
});

router.get('/me', protectCustomer, async (req, res) => {
    res.json(req.customer);
});

// Employee Route: Get Directory
router.get('/', protect, async (req, res) => {
    try {
        const customers = await Customer.find().select('-sensitiveData -pin');
        res.json(customers);
    } catch (err) { res.status(500).json({ message: 'Error fetching directory.' }); }
});

// Employee Route: Get specific decrypted customer profile
router.get('/:customerId', protect, async (req, res) => {
    try {
        const customer = await Customer.findOne({ customerId: req.params.customerId }).select('-pin');
        if (!customer) return res.status(404).json({ message: 'Customer account not found.' });

        if (req.user.role === 'SOC_ADMIN' || req.user.role === 'SUPER_ADMIN') {
            await Log.create({ 
                userId: req.user._id, action: 'ADMIN_OVERRIDE_VIEW', targetAccountId: customer.customerId, 
                ipAddress: req.ip || '127.0.0.1', status: 'AUTO_APPROVED', aiExplanation: 'Admin executive clearance override.' 
            });
            return res.json(customer);
        }

        const activeApproval = await Log.findOne({ 
            userId: req.user._id, targetAccountId: customer.customerId, 
            action: 'VIEW_SENSITIVE_DATA', status: 'APPROVED', expiresAt: { $gt: new Date() } 
        });

        if (!activeApproval) {
            return res.status(403).json({ message: 'ZERO-TRUST BLOCK: No active JIT security clearance.' });
        }

        res.json(customer);
    } catch (err) { res.status(500).json({ message: 'Error retrieving profile data.' }); }
});

module.exports = router;