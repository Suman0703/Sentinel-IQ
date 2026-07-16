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
        await User.deleteMany({});
        await Customer.deleteMany({});
        await Log.deleteMany({});

        // 1. Create 2 Admins
        const admins = [
            { name: 'Alice (Super Admin)', email: 'admin@bank.com', password: 'password123', role: 'SUPER_ADMIN', branchCode: 'HQ-001' },
            { name: 'Bob (SOC Admin)', email: 'soc@bank.com', password: 'password123', role: 'SOC_ADMIN', branchCode: 'HQ-001' }
        ];
        await User.create(admins);

        // 2. Create 5 Employees
        const employees = Array.from({ length: 5 }).map((_, i) => ({
            name: `Employee ${i + 1}`,
            email: `emp${i + 1}@bank.com`,
            password: 'password123',
            role: 'EMPLOYEE',
            branchCode: `MUM-0${(i % 3) + 1}`
        }));
        await User.create(employees);

        // 3. Create 10 Customers
        const customers = Array.from({ length: 10 }).map((_, i) => ({
            customerId: `CUST-${1000 + i}`,
            name: `Customer ${i + 1}`,
            branchCode: `MUM-0${(i % 3) + 1}`,
            accountNumber: `998877660${i}`,
            pin: '1234',
            currentBalance: 50000 + (i * 10000),
            isHoneytoken: i === 9, // Make last customer a Honeytoken
            honeytokenLabel: i === 9 ? 'VIP Reserve Vault' : null,
            sensitiveData: {
                dob: '1990-01-01',
                governmentId: '[Aadhaar Redacted]',
                taxId: 'PAN_ENCRYPTED_HASH'
            }
        }));
        for (const cust of customers) { await Customer.create(cust); }

        console.log('✅ Seed Successful: 2 Admins, 5 Employees, 10 Customers created.');
        process.exit();
    } catch (error) { 
        console.error(error); 
        process.exit(1); 
    }
};
seedDatabase();