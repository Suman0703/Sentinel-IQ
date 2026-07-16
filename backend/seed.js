const mongoose = require('mongoose');
const dotenv = require('dotenv');
const connectDB = require('./config/db');
const User = require('./models/User');
const Customer = require('./models/Customer');
const Log = require('./models/Log');

dotenv.config();
connectDB();

const seedDatabase = async () => {
    try {
        await User.deleteMany(); 
        await Customer.deleteMany(); 
        await Log.deleteMany();

        await User.create({ name: 'System Admin (SOC)', email: 'admin@bank.com', password: 'password123', role: 'SOC_ADMIN', branchCode: 'HQ-001' });
        await User.create({ name: 'Arjun Verma', email: 'employee@bank.com', password: 'password123', role: 'EMPLOYEE', branchCode: 'MUM-04' });

        const customers = [
            {
                customerId: 'CUST-8821', name: 'Rohan Sharma', branchCode: 'MUM-04', accountNumber: '9988776655', pin: '1234', currentBalance: 450000,
                sensitiveData: { dob: '1988-11-04', residentialAddress: 'Bandrakurla Complex, Mumbai', governmentId: '[Aadhaar Redacted]', taxId: 'PAN_ENCRYPTED_8821', kycStatus: 'Verified' }
            },
            {
                customerId: 'CUST-0001-VIP', name: 'Mukesh Ambani (VIP Vault)', branchCode: 'HQ-001', accountNumber: '0000000001', pin: '1234', currentBalance: 950000000,
                isHoneytoken: true, honeytokenLabel: 'VIP Reserve Vault Trap',
                sensitiveData: { dob: '1957-04-19', residentialAddress: 'Antilia, Altamount Road, Mumbai', governmentId: '[Aadhaar Redacted]', taxId: 'PAN_ENCRYPTED_VIP', kycStatus: 'Verified' }
            }
        ];

        // FIX: Using .create() in a loop ensures the bcrypt pre('save') hashing middleware runs!
        for (const cust of customers) {
            await Customer.create(cust);
        }

        console.log('✅ Database Seeded! Admin: admin@bank.com | Employee: employee@bank.com | Customer PIN: 1234');
        process.exit();
    } catch (error) { 
        console.error(error); 
        process.exit(1); 
    }
};

seedDatabase();