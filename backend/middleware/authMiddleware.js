const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Customer = require('../models/Customer');

const protect = async (req, res, next) => {
    let token;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        try {
            token = req.headers.authorization.split(' ')[1];
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            req.user = await User.findById(decoded.id).select('-password');
            if (!req.user) return res.status(401).json({ message: 'User identity no longer exists.' });
            
            // FEATURE 3 REQUIREMENT: EXACT SUSPENSION MESSAGE
            if (req.user.accountStatus === 'SUSPENDED') {
                return res.status(403).json({ 
                    message: 'Your account has been temporarily suspended due to unusual security activity. Please contact your administrator for further assistance.' 
                });
            }
            next();
        } catch (error) { res.status(401).json({ message: 'Session expired or token invalid.' }); }
    } else { res.status(401).json({ message: 'Not authorized, access token required.' }); }
};

const authorizeRoles = (...allowedRoles) => {
    return (req, res, next) => {
        if (!allowedRoles.includes(req.user.role)) return res.status(403).json({ message: `ZERO-TRUST BLOCK: Role '${req.user.role}' lacks clearance.` });
        next();
    };
};

const protectCustomer = async (req, res, next) => {
    let token;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        try {
            token = req.headers.authorization.split(' ')[1];
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            req.customer = await Customer.findById(decoded.id).select('-pin');
            if (!req.customer) return res.status(401).json({ message: 'Customer identity not found.' });
            next();
        } catch (error) { res.status(401).json({ message: 'Session expired.' }); }
    } else { res.status(401).json({ message: 'Not authorized.' }); }
};

module.exports = { protect, authorizeRoles, protectCustomer };