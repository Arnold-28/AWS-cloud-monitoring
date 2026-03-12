require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const { Server } = require('socket.io');
const { getMetrics } = require('./services/cloudwatchService');

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: '*',
        methods: ['GET', 'POST']
    }
});

// REST API Endpoints
app.get('/api/metrics/cpu', async (req, res) => {
    const metrics = await getMetrics();
    res.json({ cpuUsage: metrics.cpuUsage });
});

app.get('/api/metrics/network', async (req, res) => {
    const metrics = await getMetrics();
    res.json({ networkTraffic: metrics.networkTraffic });
});

app.get('/api/alerts', async (req, res) => {
    res.json({ alerts: [] });
});

const emitRealtimeMetrics = async () => {
    try {
        const metrics = await getMetrics();
        io.emit('metrics_update', metrics);
    } catch (error) {
        console.error('Error fetching metrics', error);
    }
};

// Push live metrics every 5 seconds via WebSocket
setInterval(emitRealtimeMetrics, 5000);

io.on('connection', (socket) => {
    console.log('Client connected:', socket.id);

    socket.on('disconnect', () => {
        console.log('Client disconnected:', socket.id);
    });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
    console.log(`Backend attached to WebSocket port ${PORT}`);
});
