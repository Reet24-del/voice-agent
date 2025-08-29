// Minimal server for debugging deployment
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const port = process.env.PORT || 3000;

// Basic middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        environment: {
            nodeEnv: process.env.NODE_ENV,
            port: port,
            hasGeminiKey: !!process.env.GEMINI_API_KEY,
            hasAssemblyKey: !!process.env.ASSEMBLY_API_KEY,
            hasMurfKey: !!process.env.MURF_API_KEY,
            hasWeatherKey: !!process.env.WEATHERAPI_KEY
        }
    });
});

// Basic test endpoint
app.get('/test', (req, res) => {
    res.json({
        message: 'Server is running!',
        timestamp: new Date().toISOString()
    });
});

// Serve main page
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public/index.html'));
});

// Start server
app.listen(port, () => {
    console.log(`🚀 Minimal Voice Agent Server started on port ${port}`);
    console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`Health check: http://localhost:${port}/health`);
});

module.exports = app;
