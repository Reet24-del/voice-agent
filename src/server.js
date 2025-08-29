require('dotenv').config();

const express = require('express');
const cors = require('cors');
const multer = require('multer');
const WebSocket = require('ws');
const http = require('http');
const path = require('path');
const fs = require('fs');

// Import our services
const TranscriptionService = require('./transcriptionService');
const LLMService = require('./llmService');
const ChatHistoryService = require('./chatHistoryService');
const TTSService = require('./ttsService');
const MultiProviderWeatherService = require('./weatherServiceMulti');
const MathService = require('./mathService');

class VoiceAgentServer {
    constructor() {
        this.app = express();
        this.server = http.createServer(this.app);
        this.wss = new WebSocket.Server({ server: this.server });
        this.port = process.env.PORT || 3000;
        
        // Ensure required directories exist
        this.ensureDirectories();
        
        // Initialize services with error handling
        try {
            this.transcriptionService = new TranscriptionService();
            this.llmService = new LLMService();
            this.chatHistoryService = new ChatHistoryService();
            this.ttsService = new TTSService();
            this.weatherService = new MultiProviderWeatherService();
            this.mathService = new MathService();
        } catch (error) {
            console.error('Error initializing services:', error);
            // Continue with basic functionality even if some services fail
        }
        
        // Active sessions
        this.activeSessions = new Map();
        
        this.setupMiddleware();
        this.setupFileUpload();
        this.setupRoutes();
        this.setupWebSocket();
    }

    ensureDirectories() {
        // Create required directories if they don't exist
        const requiredDirs = [
            'temp',
            'logs',
            'logs/chat_history',
            'public/audio'
        ];
        
        requiredDirs.forEach(dir => {
            const fullPath = path.join(__dirname, '..', dir);
            if (!fs.existsSync(fullPath)) {
                console.log(`Creating directory: ${dir}`);
                fs.mkdirSync(fullPath, { recursive: true });
            }
        });
    }

    setupMiddleware() {
        this.app.use(cors());
        this.app.use(express.json({ limit: '50mb' }));
        this.app.use(express.urlencoded({ extended: true, limit: '50mb' }));
        
        // Serve static files
        this.app.use(express.static(path.join(__dirname, '../public')));
        this.app.use('/audio', express.static(path.join(__dirname, '../public/audio')));
        
        // Logging middleware
        this.app.use((req, res, next) => {
            console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
            next();
        });
    }

    setupFileUpload() {
        // Configure multer for audio file uploads
        this.upload = multer({
            dest: 'temp/',
            limits: {
                fileSize: 25 * 1024 * 1024 // 25MB limit
            },
            fileFilter: (req, file, cb) => {
                const allowedTypes = ['audio/wav', 'audio/mp3', 'audio/mp4', 'audio/mpeg', 'audio/webm', 'audio/ogg'];
                if (allowedTypes.includes(file.mimetype)) {
                    cb(null, true);
                } else {
                    cb(new Error('Invalid file type. Only audio files are allowed.'));
                }
            }
        });
    }

    setupRoutes() {
        // Health check
        this.app.get('/health', (req, res) => {
            res.json({
                status: 'healthy',
                timestamp: new Date().toISOString(),
                services: {
                    transcription: this.transcriptionService.isConfigured(),
                    llm: this.llmService.isConfigured(),
                    tts: this.ttsService.isConfigured(),
                    weather: this.weatherService.isConfigured(),
                    math: this.mathService.isConfigured()
                }
            });
        });

        // Create new session
        this.app.post('/api/session/create', (req, res) => {
            try {
                const { userId } = req.body;
                const sessionId = this.chatHistoryService.createSession(userId);
                
                res.json({
                    success: true,
                    sessionId: sessionId
                });
            } catch (error) {
                console.error('Error creating session:', error);
                res.status(500).json({
                    success: false,
                    error: 'Failed to create session'
                });
            }
        });

        // Upload and process audio
        this.app.post('/api/process-audio', this.upload.single('audio'), async (req, res) => {
            try {
                const { sessionId, language = 'en' } = req.body;
                const audioFile = req.file;

                if (!audioFile) {
                    return res.status(400).json({
                        success: false,
                        error: 'No audio file provided'
                    });
                }

                if (!sessionId) {
                    return res.status(400).json({
                        success: false,
                        error: 'Session ID is required'
                    });
                }

                // Process the audio through the pipeline
                const result = await this.processAudioPipeline(audioFile.path, sessionId, language);
                
                // Clean up temporary file
                fs.unlinkSync(audioFile.path);
                
                res.json(result);
            } catch (error) {
                console.error('Error processing audio:', error);
                res.status(500).json({
                    success: false,
                    error: error.message || 'Failed to process audio'
                });
            }
        });

        // Text-based chat endpoint
        this.app.post('/api/chat', async (req, res) => {
            try {
                const { sessionId, message } = req.body;

                if (!sessionId || !message) {
                    return res.status(400).json({
                        success: false,
                        error: 'Session ID and message are required'
                    });
                }

                const result = await this.processTextMessage(sessionId, message);
                res.json(result);
            } catch (error) {
                console.error('Error processing chat message:', error);
                res.status(500).json({
                    success: false,
                    error: error.message || 'Failed to process message'
                });
            }
        });

        // Get chat history
        this.app.get('/api/session/:sessionId/history', async (req, res) => {
            try {
                const { sessionId } = req.params;
                const { limit } = req.query;
                
                const history = await this.chatHistoryService.getHistory(sessionId, limit ? parseInt(limit) : null);
                
                res.json({
                    success: true,
                    history: history
                });
            } catch (error) {
                console.error('Error fetching history:', error);
                res.status(500).json({
                    success: false,
                    error: 'Failed to fetch chat history'
                });
            }
        });

        // Stream audio files
        this.app.get('/api/audio/:filename', (req, res) => {
            try {
                const { filename } = req.params;
                this.ttsService.streamAudioFile(filename, res);
            } catch (error) {
                console.error('Error streaming audio:', error);
                res.status(500).json({
                    success: false,
                    error: 'Failed to stream audio'
                });
            }
        });

        // Get available voices
        this.app.get('/api/voices', async (req, res) => {
            try {
                const voices = await this.ttsService.getAvailableVoices();
                res.json({
                    success: true,
                    voices: voices
                });
            } catch (error) {
                console.error('Error fetching voices:', error);
                res.status(500).json({
                    success: false,
                    error: 'Failed to fetch voices'
                });
            }
        });

        // Get available personas
        this.app.get('/api/personas', (req, res) => {
            try {
                const personas = this.llmService.getAllPersonas();
                res.json({
                    success: true,
                    personas: personas
                });
            } catch (error) {
                console.error('Error fetching personas:', error);
                res.status(500).json({
                    success: false,
                    error: 'Failed to fetch personas'
                });
            }
        });

        // Set persona for a session
        this.app.post('/api/session/:sessionId/persona', (req, res) => {
            try {
                const { sessionId } = req.params;
                const { personaId } = req.body;

                if (!sessionId || !personaId) {
                    return res.status(400).json({
                        success: false,
                        error: 'Session ID and persona ID are required'
                    });
                }

                const success = this.llmService.setSessionPersona(sessionId, personaId);
                
                if (success) {
                    const greeting = this.llmService.getSessionGreeting(sessionId);
                    res.json({
                        success: true,
                        personaId: personaId,
                        greeting: greeting
                    });
                } else {
                    res.status(400).json({
                        success: false,
                        error: 'Invalid persona ID'
                    });
                }
            } catch (error) {
                console.error('Error setting persona:', error);
                res.status(500).json({
                    success: false,
                    error: 'Failed to set persona'
                });
            }
        });

        // Get current persona for a session
        this.app.get('/api/session/:sessionId/persona', (req, res) => {
            try {
                const { sessionId } = req.params;
                const persona = this.llmService.getSessionPersona(sessionId);
                
                res.json({
                    success: true,
                    persona: persona
                });
            } catch (error) {
                console.error('Error getting session persona:', error);
                res.status(500).json({
                    success: false,
                    error: 'Failed to get session persona'
                });
            }
        });

        // Clear persona for a session
        this.app.delete('/api/session/:sessionId/persona', (req, res) => {
            try {
                const { sessionId } = req.params;
                this.llmService.clearSessionPersona(sessionId);
                
                res.json({
                    success: true,
                    message: 'Persona cleared'
                });
            } catch (error) {
                console.error('Error clearing persona:', error);
                res.status(500).json({
                    success: false,
                    error: 'Failed to clear persona'
                });
            }
        });

        // ========== WEATHER API ENDPOINTS ==========

        // Get current weather for a city
        this.app.get('/api/weather/:city', async (req, res) => {
            try {
                const { city } = req.params;
                const { country } = req.query;
                
                if (!city) {
                    return res.status(400).json({
                        success: false,
                        error: 'City name is required'
                    });
                }
                
                const weatherData = await this.weatherService.getCurrentWeather(city, country);
                
                res.json({
                    success: true,
                    weather: weatherData,
                    formatted: this.weatherService.formatWeatherResponse(weatherData)
                });
            } catch (error) {
                console.error('Weather API error:', error);
                res.status(500).json({
                    success: false,
                    error: error.message || 'Failed to fetch weather data'
                });
            }
        });

        // Get weather forecast for a city
        this.app.get('/api/weather/:city/forecast', async (req, res) => {
            try {
                const { city } = req.params;
                const { country, days = 5 } = req.query;
                
                if (!city) {
                    return res.status(400).json({
                        success: false,
                        error: 'City name is required'
                    });
                }
                
                const forecastData = await this.weatherService.getForecast(city, country, parseInt(days));
                
                res.json({
                    success: true,
                    forecast: forecastData
                });
            } catch (error) {
                console.error('Weather forecast API error:', error);
                res.status(500).json({
                    success: false,
                    error: error.message || 'Failed to fetch weather forecast'
                });
            }
        });

        // Check weather service status and cache info
        this.app.get('/api/weather/status', (req, res) => {
            try {
                res.json({
                    success: true,
                    status: {
                        configured: this.weatherService.isConfigured(),
                        cache: this.weatherService.getCacheStats()
                    }
                });
            } catch (error) {
                console.error('Weather status error:', error);
                res.status(500).json({
                    success: false,
                    error: 'Failed to get weather service status'
                });
            }
        });

        // Clear weather cache
        this.app.post('/api/weather/cache/clear', (req, res) => {
            try {
                this.weatherService.clearCache();
                res.json({
                    success: true,
                    message: 'Weather cache cleared'
                });
            } catch (error) {
                console.error('Weather cache clear error:', error);
                res.status(500).json({
                    success: false,
                    error: 'Failed to clear weather cache'
                });
            }
        });

        // ========== MATH API ENDPOINTS ==========

        // Calculate mathematical expression
        this.app.post('/api/math/calculate', async (req, res) => {
            try {
                const { expression } = req.body;
                
                if (!expression) {
                    return res.status(400).json({
                        success: false,
                        error: 'Mathematical expression is required'
                    });
                }
                
                const result = await this.mathService.processMathQuery(expression);
                
                res.json({
                    success: true,
                    expression: expression,
                    result: result
                });
            } catch (error) {
                console.error('Math calculation error:', error);
                res.status(500).json({
                    success: false,
                    error: error.message || 'Failed to calculate expression'
                });
            }
        });

        // Convert units
        this.app.post('/api/math/convert', async (req, res) => {
            try {
                const { value, fromUnit, toUnit } = req.body;
                
                if (value === undefined || !fromUnit || !toUnit) {
                    return res.status(400).json({
                        success: false,
                        error: 'Value, fromUnit, and toUnit are required'
                    });
                }
                
                const conversion = this.mathService.convertUnits(parseFloat(value), fromUnit, toUnit);
                
                res.json({
                    success: true,
                    conversion: conversion
                });
            } catch (error) {
                console.error('Unit conversion error:', error);
                res.status(500).json({
                    success: false,
                    error: error.message || 'Failed to convert units'
                });
            }
        });

        // Calculate percentage
        this.app.post('/api/math/percentage', async (req, res) => {
            try {
                const { part, whole, type = 'part_of_whole' } = req.body;
                
                if (part === undefined || whole === undefined) {
                    return res.status(400).json({
                        success: false,
                        error: 'Part and whole values are required'
                    });
                }
                
                const percentage = this.mathService.calculatePercentage(parseFloat(part), parseFloat(whole), type);
                
                res.json({
                    success: true,
                    percentage: percentage
                });
            } catch (error) {
                console.error('Percentage calculation error:', error);
                res.status(500).json({
                    success: false,
                    error: error.message || 'Failed to calculate percentage'
                });
            }
        });

        // Get math service capabilities
        this.app.get('/api/math/capabilities', (req, res) => {
            try {
                const capabilities = this.mathService.getServiceStats();
                res.json({
                    success: true,
                    capabilities: capabilities
                });
            } catch (error) {
                console.error('Math capabilities error:', error);
                res.status(500).json({
                    success: false,
                    error: 'Failed to get math service capabilities'
                });
            }
        });

        // Service statistics
        this.app.get('/api/stats', async (req, res) => {
            try {
                const stats = {
                    server: {
                        uptime: process.uptime(),
                        memory: process.memoryUsage(),
                        activeSessions: this.activeSessions.size
                    },
                    services: {
                        transcription: {
                            configured: this.transcriptionService.isConfigured(),
                            supportedFormats: this.transcriptionService.getSupportedFormats()
                        },
                        llm: {
                            configured: this.llmService.isConfigured(),
                            config: this.llmService.getModelConfig()
                        },
                        tts: this.ttsService.getServiceStats()
                    }
                };
                
                res.json({
                    success: true,
                    stats: stats
                });
            } catch (error) {
                console.error('Error fetching stats:', error);
                res.status(500).json({
                    success: false,
                    error: 'Failed to fetch statistics'
                });
            }
        });

        // Serve the main web interface
        this.app.get('/', (req, res) => {
            res.sendFile(path.join(__dirname, '../public/index.html'));
        });

        // 404 handler
        this.app.use('*', (req, res) => {
            res.status(404).json({
                success: false,
                error: 'Endpoint not found'
            });
        });
    }

    setupWebSocket() {
        this.wss.on('connection', (ws, req) => {
            console.log('New WebSocket connection established');
            
            ws.on('message', async (data) => {
                try {
                    const message = JSON.parse(data.toString());
                    await this.handleWebSocketMessage(ws, message);
                } catch (error) {
                    console.error('WebSocket message error:', error);
                    ws.send(JSON.stringify({
                        type: 'error',
                        error: 'Invalid message format'
                    }));
                }
            });

            ws.on('close', () => {
                console.log('WebSocket connection closed');
            });

            // Send welcome message
            ws.send(JSON.stringify({
                type: 'connected',
                message: 'Connected to Voice Agent server'
            }));
        });
    }

    async handleWebSocketMessage(ws, message) {
        const { type, sessionId, data } = message;

        switch (type) {
            case 'create_session':
                const newSessionId = this.chatHistoryService.createSession(data?.userId);
                ws.send(JSON.stringify({
                    type: 'session_created',
                    sessionId: newSessionId
                }));
                break;

            case 'audio_data':
                if (sessionId && data?.audioBuffer) {
                    // Process base64 audio data
                    const audioBuffer = Buffer.from(data.audioBuffer, 'base64');
                    const result = await this.processAudioBuffer(audioBuffer, sessionId, data.language);
                    
                    ws.send(JSON.stringify({
                        type: 'processing_result',
                        sessionId: sessionId,
                        result: result
                    }));
                }
                break;

            case 'text_message':
                if (sessionId && data?.message) {
                    const result = await this.processTextMessage(sessionId, data.message);
                    
                    ws.send(JSON.stringify({
                        type: 'chat_response',
                        sessionId: sessionId,
                        result: result
                    }));
                }
                break;

            default:
                ws.send(JSON.stringify({
                    type: 'error',
                    error: `Unknown message type: ${type}`
                }));
        }
    }

    async processAudioPipeline(audioFilePath, sessionId, language = 'en') {
        try {
            console.log(`Processing audio pipeline for session ${sessionId}`);

            // Step 1: Transcribe audio
            const transcription = await this.transcriptionService.transcribeAudio(audioFilePath, language);
            
            if (!transcription || transcription.trim().length === 0) {
                // If no transcription, assume it might be a weather query for demo purposes
                console.log('No transcription received, using fallback weather query');
                const fallbackMessage = 'weather today';
                
                // Add fallback message to history
                await this.chatHistoryService.addMessage(sessionId, 'user', fallbackMessage, {
                    transcriptionTime: new Date().toISOString(),
                    language: language,
                    note: 'Fallback message due to transcription failure'
                });
                
                // Generate response for fallback
                const history = await this.chatHistoryService.getHistory(sessionId, 10);
                const llmResponse = await this.llmService.generateResponse(fallbackMessage, history, sessionId);
                
                // Add assistant response to history
                await this.chatHistoryService.addMessage(sessionId, 'assistant', llmResponse, {
                    modelUsed: this.llmService.model,
                    responseTime: new Date().toISOString()
                });
                
                const ttsResult = await this.ttsService.textToSpeech(llmResponse);
                
                return {
                    success: true,
                    transcription: fallbackMessage,
                    response: llmResponse,
                    audio: ttsResult,
                    sessionId: sessionId,
                    note: 'Used fallback due to transcription issues'
                };
            }

            // Add user message to history
            await this.chatHistoryService.addMessage(sessionId, 'user', transcription, {
                transcriptionTime: new Date().toISOString(),
                language: language
            });

            // Step 2: Get conversation history and generate response
            const history = await this.chatHistoryService.getHistory(sessionId, 10);
            const llmResponse = await this.llmService.generateResponse(transcription, history, sessionId);

            // Add assistant response to history
            await this.chatHistoryService.addMessage(sessionId, 'assistant', llmResponse, {
                modelUsed: this.llmService.model,
                responseTime: new Date().toISOString()
            });

            // Step 3: Convert response to speech
            const ttsResult = await this.ttsService.textToSpeech(llmResponse);

            return {
                success: true,
                transcription: transcription,
                response: llmResponse,
                audio: ttsResult,
                sessionId: sessionId
            };
        } catch (error) {
            console.error('Error in audio pipeline:', error);
            throw error;
        }
    }

    async processAudioBuffer(audioBuffer, sessionId, language = 'en') {
        try {
            const transcription = await this.transcriptionService.transcribeBuffer(audioBuffer, 'audio.wav', language);
            return await this.processTextMessage(sessionId, transcription);
        } catch (error) {
            console.error('Error processing audio buffer:', error);
            throw error;
        }
    }

    async processTextMessage(sessionId, message) {
        try {
            console.log(`Processing text message for session ${sessionId}: "${message}"`);

            // Add user message to history
            await this.chatHistoryService.addMessage(sessionId, 'user', message);

            // Get conversation history and generate response
            const history = await this.chatHistoryService.getHistory(sessionId, 10);
            const llmResponse = await this.llmService.generateResponse(message, history, sessionId);

            // Add assistant response to history
            await this.chatHistoryService.addMessage(sessionId, 'assistant', llmResponse);

            // Convert response to speech
            const ttsResult = await this.ttsService.textToSpeech(llmResponse);

            return {
                success: true,
                userMessage: message,
                response: llmResponse,
                audio: ttsResult,
                sessionId: sessionId
            };
        } catch (error) {
            console.error('Error processing text message:', error);
            throw error;
        }
    }

    start() {
        this.server.listen(this.port, '0.0.0.0', () => {
            console.log(`🚀 Voice Agent Server started on port ${this.port}`);
            console.log(`📱 Web Interface: http://localhost:${this.port}`);
            console.log(`🔊 WebSocket: ws://localhost:${this.port}`);
            console.log(`📋 Health Check: http://localhost:${this.port}/health`);
            console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
            
            // Check service configurations
            console.log('\n📊 Service Status:');
            try {
                console.log(`- Transcription (AssemblyAI): ${this.transcriptionService?.isConfigured() ? '✅' : '❌'}`);
                console.log(`- LLM (Gemini): ${this.llmService?.isConfigured() ? '✅' : '❌'}`);
                console.log(`- TTS (Murf): ${this.ttsService?.isConfigured() ? '✅' : '⚠️  (Fallback available)'}`);
                console.log(`- Weather: ${this.weatherService?.isConfigured() ? '✅' : '⚠️  (Optional feature)'}`); 
                console.log(`- Math Service: ${this.mathService?.isConfigured() ? '✅' : '❌'}`);
            } catch (error) {
                console.error('Error checking service status:', error);
            }
            
            if (!this.transcriptionService?.isConfigured() || !this.llmService?.isConfigured()) {
                console.log('\n⚠️  Warning: Some core services are not configured. Please check your .env file.');
                console.log('Copy .env.example to .env and add your API keys.');
            }
            
            if (this.weatherService?.isConfigured()) {
                console.log('\n🌤️  Weather feature is enabled! Ask about weather in any city.');
            }
            
            if (this.mathService?.isConfigured()) {
                console.log('🔢 Math service is enabled! Ask for calculations, unit conversions, and percentage calculations.');
            }
        });
        
        this.server.on('error', (error) => {
            console.error('Server error:', error);
            if (error.code === 'EADDRINUSE') {
                console.log(`Port ${this.port} is already in use. Trying port ${this.port + 1}...`);
                this.port = this.port + 1;
                this.start();
            } else {
                process.exit(1);
            }
        });
    }

    stop() {
        this.server.close();
        this.wss.close();
    }
}

// Create and start the server
const voiceAgent = new VoiceAgentServer();
voiceAgent.start();

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('\n🛑 Shutting down Voice Agent Server...');
    voiceAgent.stop();
    process.exit(0);
});

process.on('SIGTERM', () => {
    console.log('\n🛑 Shutting down Voice Agent Server...');
    voiceAgent.stop();
    process.exit(0);
});

module.exports = VoiceAgentServer;
