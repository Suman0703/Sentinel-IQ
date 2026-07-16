const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
const connectDB = require('./config/db');
const { startAgent } = require('./services/aiAgent'); // <--- IMPORT AI AGENT

dotenv.config();
connectDB();

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*", methods: ["GET", "POST", "PUT", "DELETE"] } });

app.set('io', io);
app.use(cors());
app.use(express.json());

app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/logs', require('./routes/logRoutes'));
app.use('/api/customers', require('./routes/customerRoutes'));

io.on('connection', (socket) => {
    console.log('⚡ SOC Monitoring node connected to real-time telemetry stream');
    socket.on('disconnect', () => {
        console.log('🔌 Node disconnected');
    });
});

// START THE CONTINUOUS AI BACKGROUND DAEMON
startAgent(io); 

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
    console.log(`🚀 SentinelIQ Enterprise API running on port ${PORT}`);
});