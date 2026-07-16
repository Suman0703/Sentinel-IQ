const mongoose = require('mongoose');

const logSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    action: { type: String, required: true },
    targetAccountId: { type: String, default: 'N/A' },
    ipAddress: { type: String, required: true },
    device: { type: String, default: 'Vercel Web Gateway' },
    reason: { type: String, default: 'Standard operational workflow' },
    
    acknowledgedTerms: { type: Boolean, default: false }, // Feature 5
    
    // FEATURE 7: TIME-BASED ACCESS TRACKING
    isOutOfHours: { type: Boolean, default: false },
    outOfHoursAcknowledged: { type: Boolean, default: false },
    
    riskScore: { type: Number, default: 0 },
    isAnomaly: { type: Boolean, default: false },
    aiExplanation: { type: String, default: 'Standard operation verified.' },
    status: { 
        type: String, 
        enum: ['AUTO_APPROVED', 'PENDING', 'APPROVED', 'BLOCKED', 'CRITICAL_BREACH'], 
        default: 'AUTO_APPROVED' 
    },
    expiresAt: { type: Date }
}, { timestamps: true });

module.exports = mongoose.model('Log', logSchema);