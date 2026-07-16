const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const userSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    role: { 
        type: String, 
        enum: ['EMPLOYEE', 'BRANCH_MANAGER', 'SOC_ADMIN', 'SUPER_ADMIN'], 
        default: 'EMPLOYEE' 
    },
    branchCode: { type: String, required: true, default: 'MUM-01' },
    accountStatus: { 
        type: String, 
        enum: ['ACTIVE', 'SUSPENDED'], 
        default: 'ACTIVE' 
    },
    trustScore: { type: Number, default: 100, min: 0, max: 100 },
    riskScore: { type: Number, default: 0, min: 0, max: 100 },
    isHighRisk: { type: Boolean, default: false },
    highRiskAlertSent: { type: Boolean, default: false },
    
    // FEATURE 6: DEVICE & IP BASELINE TRACKING
    knownIps: { type: [String], default: ['127.0.0.1', '::1'] },
    knownDevices: { type: [String], default: [] }
}, { timestamps: true });

userSchema.pre('save', async function () {
    if (!this.isModified('password')) return;
    this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.matchPassword = async function (enteredPassword) {
    return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);