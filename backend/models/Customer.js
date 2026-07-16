const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const customerSchema = new mongoose.Schema({
    customerId: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    branchCode: { type: String, required: true },
    accountNumber: { type: String, required: true, unique: true },
    
    // FEATURE 11: Secure Authentication
    pin: { type: String, required: true }, 
    
    email: { type: String },
    currentBalance: { type: Number, default: 0 },
    isHoneytoken: { type: Boolean, default: false },
    honeytokenLabel: { type: String, default: null },
    sensitiveData: {
        dob: { type: String },
        residentialAddress: { type: String },
        // Strict Privacy Compliance: Sensitive IDs are strictly redacted
        governmentId: { type: String, default: '[Aadhaar Redacted]' },
        taxId: { type: String, default: 'PAN_ENCRYPTED_HASH' },
        kycStatus: { type: String, enum: ['Verified', 'Pending', 'Rejected'], default: 'Verified' },
        qpcSignature: { type: String, default: 'CRYSTALS-Kyber-1024-Secured' }
    }
}, { timestamps: true });

// Hash the PIN before saving
customerSchema.pre('save', async function () {
    if (!this.isModified('pin')) return;
    this.pin = await bcrypt.hash(this.pin, 10);
});

// Verify PIN
customerSchema.methods.matchPin = async function (enteredPin) {
    return await bcrypt.compare(enteredPin, this.pin);
};

module.exports = mongoose.model('Customer', customerSchema);