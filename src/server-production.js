require('dotenv').config();

const express = require('express');
const cors = require('cors');
const multer = require('multer');
const WebSocket = require('ws');
const http = require('http');
const path = require('path');
const fs = require('fs');

class VoiceAgentServerProduction {
    constructor() {
        this.app = express();
        this.server = http.createServer(this.app);
        this.port = process.env.PORT || 3000;
        
        // Service availability flags
        this.services = {
            transcription: false,
            llm: false,
            tts: false,
            weather: false,
            math: false
        };
        
        // Ensure required directories exist
        this.ensureDirectories();
        
        // Initialize services with graceful failure handling
        this.initializeServices();
        
        // Active sessions
        this.activeSessions = new Map();
        
        this.setupMiddleware();
        this.setupFileUpload();
        this.setupRoutes();
        
        // Only setup WebSocket if we have core services
        if (this.services.llm) {
            this.setupWebSocket();
        }
    }

    ensureDirectories() {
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

    initializeServices() {
        console.log('🔄 Initializing services...');
        
        // Initialize Transcription Service
        try {
            const TranscriptionService = require('./transcriptionService');
            this.transcriptionService = new TranscriptionService();
            this.services.transcription = this.transcriptionService.isConfigured();
            console.log(`📝 Transcription Service: ${this.services.transcription ? '✅' : '❌'}`);
        } catch (error) {
            console.error('❌ Failed to initialize Transcription Service:', error.message);
            this.services.transcription = false;
        }

        // Initialize LLM Service
        try {
            const LLMService = require('./llmService');
            this.llmService = new LLMService();
            this.services.llm = this.llmService.isConfigured();
            console.log(`🤖 LLM Service: ${this.services.llm ? '✅' : '❌'}`);
        } catch (error) {
            console.error('❌ Failed to initialize LLM Service:', error.message);
            this.services.llm = false;
        }

        // Initialize Chat History Service
        try {
            const ChatHistoryService = require('./chatHistoryService');
            this.chatHistoryService = new ChatHistoryService();
            console.log(`📚 Chat History Service: ✅`);
        } catch (error) {
            console.error('❌ Failed to initialize Chat History Service:', error.message);
        }

        // Initialize TTS Service
        try {
            const TTSService = require('./ttsService');
            this.ttsService = new TTSService();
            this.services.tts = this.ttsService.isConfigured();
            console.log(`🔊 TTS Service: ${this.services.tts ? '✅' : '⚠️  (Browser fallback available)'}`);
        } catch (error) {
            console.error('⚠️ TTS Service failed, using browser fallback:', error.message);
            this.services.tts = false;
        }

        // Initialize Weather Service
        try {
            const MultiProviderWeatherService = require('./weatherServiceMulti');
            this.weatherService = new MultiProviderWeatherService();
            this.services.weather = this.weatherService.isConfigured();
            console.log(`🌤️ Weather Service: ${this.services.weather ? '✅' : '⚠️  (Optional feature)'}`);
        } catch (error) {
            console.error('⚠️ Weather Service failed:', error.message);
            this.services.weather = false;
        }

        // Initialize Math Service
        try {
            const MathService = require('./mathService');
            this.mathService = new MathService();
            this.services.math = this.mathService.isConfigured();
            console.log(`🔢 Math Service: ${this.services.math ? '✅' : '❌'}`);
        } catch (error) {
            console.error('❌ Failed to initialize Math Service:', error.message);
            this.services.math = false;
        }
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
        // Health check with service status
        this.app.get('/health', (req, res) => {
            res.json({
                status: 'healthy',
                timestamp: new Date().toISOString(),
                services: this.services,
                environment: {
                    nodeEnv: process.env.NODE_ENV,
                    port: this.port
                }
            });
        });

        // Basic test endpoint
        this.app.get('/test', (req, res) => {
            res.json({
                message: 'Voice Agent is running!',
                timestamp: new Date().toISOString(),
                services: this.services
            });
        });

        // Create new session (always works)
        this.app.post('/api/session/create', (req, res) => {
            try {
                const { userId } = req.body;
                const sessionId = this.chatHistoryService?.createSession(userId) || `session_${Date.now()}`;
                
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

        // Text-based chat endpoint (only if LLM is available)
        this.app.post('/api/chat', async (req, res) => {
            try {
                const { sessionId, message } = req.body;

                if (!sessionId || !message) {
                    return res.status(400).json({
                        success: false,
                        error: 'Session ID and message are required'
                    });
                }

                if (!this.services.llm || !this.llmService) {
                    return res.status(503).json({
                        success: false,
                        error: 'LLM service is not available. Please check GEMINI_API_KEY configuration.'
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

        // Audio processing (only if transcription is available)
        this.app.post('/api/process-audio', this.upload.single('audio'), async (req, res) => {
            try {
                if (!this.services.transcription || !this.transcriptionService) {
                    return res.status(503).json({
                        success: false,
                        error: 'Transcription service is not available. Please check ASSEMBLY_API_KEY configuration.'
                    });
                }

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

                const result = await this.processAudioPipeline(audioFile.path, sessionId, language);
                
                // Clean up temporary file
                if (fs.existsSync(audioFile.path)) {
                    fs.unlinkSync(audioFile.path);
                }
                
                res.json(result);
            } catch (error) {
                console.error('Error processing audio:', error);
                res.status(500).json({
                    success: false,
                    error: error.message || 'Failed to process audio'
                });
            }
        });

        // Weather endpoints (only if weather service is available)
        this.app.get('/api/weather/:city', async (req, res) => {
            try {
                if (!this.services.weather || !this.weatherService) {
                    return res.status(503).json({
                        success: false,
                        error: 'Weather service is not available. Please check WEATHERAPI_KEY configuration.'
                    });
                }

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

        // Get available voices (with fallback)
        this.app.get('/api/voices', async (req, res) => {
            try {
                let voices = [];
                if (this.services.tts && this.ttsService) {
                    voices = await this.ttsService.getAvailableVoices();
                } else {
                    // Fallback browser voices
                    voices = [
                        { id: 'browser-default', name: 'Browser Default', language: 'en' }
                    ];
                }
                
                res.json({
                    success: true,
                    voices: voices,
                    usingFallback: !this.services.tts
                });
            } catch (error) {
                console.error('Error fetching voices:', error);
                res.json({
                    success: true,
                    voices: [{ id: 'browser-default', name: 'Browser Default', language: 'en' }],
                    usingFallback: true
                });
            }
        });

        // Service status endpoint
        this.app.get('/api/status', (req, res) => {
            res.json({
                success: true,
                services: this.services,
                server: {
                    uptime: process.uptime(),
                    memory: process.memoryUsage(),
                    activeSessions: this.activeSessions.size,
                    environment: process.env.NODE_ENV || 'development'
                }
            });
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
        this.wss = new WebSocket.Server({ server: this.server });
        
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
                message: 'Connected to Voice Agent server',
                services: this.services
            }));
        });
    }

    async handleWebSocketMessage(ws, message) {
        const { type, sessionId, data } = message;

        try {
            switch (type) {
                case 'create_session':
                    const newSessionId = this.chatHistoryService?.createSession(data?.userId) || `session_${Date.now()}`;
                    ws.send(JSON.stringify({
                        type: 'session_created',
                        sessionId: newSessionId
                    }));
                    break;

                case 'text_message':
                    if (sessionId && data?.message && this.services.llm) {
                        const result = await this.processTextMessage(sessionId, data.message);
                        
                        ws.send(JSON.stringify({
                            type: 'chat_response',
                            sessionId: sessionId,
                            result: result
                        }));
                    } else {
                        ws.send(JSON.stringify({
                            type: 'error',
                            error: 'LLM service not available or missing data'
                        }));
                    }
                    break;

                default:
                    ws.send(JSON.stringify({
                        type: 'error',
                        error: `Unknown message type: ${type}`
                    }));
            }
        } catch (error) {
            console.error('WebSocket handler error:', error);
            ws.send(JSON.stringify({
                type: 'error',
                error: 'Internal server error'
            }));
        }
    }

    async processTextMessage(sessionId, message) {
        try {
            console.log(`Processing text message for session ${sessionId}: "${message}"`);

            // Simple responses for common patterns
            const lowerMessage = message.toLowerCase().trim();
            
            // Handle basic greetings
            if (lowerMessage.includes('hello') || lowerMessage.includes('hi')) {
                return {
                    success: true,
                    userMessage: message,
                    response: "Hello! I'm your voice assistant. I can help with conversations, weather information, and calculations. How can I assist you today?",
                    sessionId: sessionId
                };
            }

            // Handle weather requests without API
            if (lowerMessage.includes('weather')) {
                const weatherResponse = this.services.weather 
                    ? await this.getWeatherResponse(lowerMessage)
                    : "I'd love to help with weather information, but the weather service isn't currently available. Please check back later!";
                
                return {
                    success: true,
                    userMessage: message,
                    response: weatherResponse,
                    sessionId: sessionId
                };
            }

            // Handle math requests
            if (lowerMessage.includes('+') || lowerMessage.includes('calculate') || lowerMessage.includes('math')) {
                const mathResponse = this.services.math 
                    ? await this.getMathResponse(lowerMessage)
                    : "I can help with basic calculations, but the math service isn't fully available right now.";
                
                return {
                    success: true,
                    userMessage: message,
                    response: mathResponse,
                    sessionId: sessionId
                };
            }

            // Use LLM if available, otherwise use fallback
            let response;
            if (this.services.llm && this.llmService) {
                const history = this.chatHistoryService?.getHistory(sessionId, 5) || [];
                response = await this.llmService.generateResponse(message, history, sessionId);
            } else {
                response = this.getFallbackResponse(message);
            }

            // Add to history if service is available
            if (this.chatHistoryService) {
                await this.chatHistoryService.addMessage(sessionId, 'user', message);
                await this.chatHistoryService.addMessage(sessionId, 'assistant', response);
            }

            return {
                success: true,
                userMessage: message,
                response: response,
                sessionId: sessionId,
                servicesUsed: this.services
            };
        } catch (error) {
            console.error('Error processing text message:', error);
            return {
                success: false,
                error: error.message,
                fallbackResponse: "I encountered an error processing your message. Please try again."
            };
        }
    }

    async getWeatherResponse(message) {
        try {
            // Try to extract city name from message
            const cityMatch = message.match(/weather.*?in\s+([a-z\s]+)/i) || 
                             message.match(/([a-z\s]+)\s+weather/i);
            
            const city = cityMatch ? cityMatch[1].trim() : 'London';
            
            if (this.weatherService) {
                const weatherData = await this.weatherService.getCurrentWeather(city);
                return this.weatherService.formatWeatherResponse(weatherData);
            }
        } catch (error) {
            console.error('Weather response error:', error);
        }
        
        return `I'd be happy to help with weather information, but I'm having trouble accessing weather data right now. Please try again later!`;
    }

    async getMathResponse(message) {
        try {
            if (this.mathService) {
                const result = await this.mathService.processMathQuery(message);
                return `The result is: ${result}`;
            }
        } catch (error) {
            console.error('Math response error:', error);
        }
        
        return "I can help with calculations, but the math service isn't fully available right now. Try asking me something else!";
    }

    getFallbackResponse(message) {
        const responses = [
            "Thank you for your message! I'm here to help with conversations, weather, and calculations.",
            "I appreciate you reaching out! How else can I assist you today?",
            "That's interesting! I'm your AI assistant and I'm here to help with various tasks.",
            "Thanks for sharing that with me! Is there anything specific I can help you with?",
            "I'm listening! Feel free to ask me about weather, calculations, or just have a conversation."
        ];
        
        return responses[Math.floor(Math.random() * responses.length)];
    }

    async processAudioPipeline(audioFilePath, sessionId, language = 'en') {
        try {
            console.log(`Processing audio pipeline for session ${sessionId}`);

            if (!this.services.transcription) {
                throw new Error('Transcription service not available');
            }

            const transcription = await this.transcriptionService.transcribeAudio(audioFilePath, language);
            
            if (!transcription || transcription.trim().length === 0) {
                console.log('No transcription received, using fallback');
                const fallbackMessage = 'Hello, how can I help you?';
                
                return {
                    success: true,
                    transcription: fallbackMessage,
                    response: "I didn't catch what you said, but I'm here to help! You can try speaking again or type your message.",
                    sessionId: sessionId,
                    note: 'Used fallback due to transcription issues'
                };
            }

            const result = await this.processTextMessage(sessionId, transcription);
            
            return {
                success: true,
                transcription: transcription,
                response: result.response,
                sessionId: sessionId
            };
        } catch (error) {
            console.error('Error in audio pipeline:', error);
            throw error;
        }
    }

    start() {
        this.server.listen(this.port, '0.0.0.0', () => {
            console.log(`🚀 ChatFlow Voice Agent Server (Production) started on port ${this.port}`);
            console.log(`📱 Web Interface: http://localhost:${this.port}`);
            console.log(`📋 Health Check: http://localhost:${this.port}/health`);
            console.log(`🔧 Test Endpoint: http://localhost:${this.port}/test`);
            console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
            
            // Summary of available features
            console.log('\n🎯 ChatFlow Available Features:');
            console.log(`- Basic Chat: ✅ (Always available)`);
            console.log(`- Voice Transcription: ${this.services.transcription ? '✅' : '❌'}`);
            console.log(`- AI Responses: ${this.services.llm ? '✅' : '❌ (Using fallback)'}`);
            console.log(`- Text-to-Speech: ${this.services.tts ? '✅' : '⚠️ (Browser fallback)'}`);
            console.log(`- Weather Info: ${this.services.weather ? '✅' : '❌'}`);
            console.log(`- Math Calculations: ${this.services.math ? '✅' : '❌'}`);
            
            const coreServicesWorking = this.services.llm;
            console.log(`\n${coreServicesWorking ? '✅ ChatFlow core services operational!' : '⚠️ ChatFlow running in limited mode'}`);
        });
        
        this.server.on('error', (error) => {
            console.error('❌ Server error:', error);
            if (error.code === 'EADDRINUSE') {
                console.log(`Port ${this.port} is already in use. Trying port ${this.port + 1}...`);
                this.port = this.port + 1;
                this.start();
            } else {
                console.error('Fatal server error. Exiting...');
                process.exit(1);
            }
        });

        // Handle uncaught exceptions
        process.on('uncaughtException', (error) => {
            console.error('Uncaught Exception:', error);
            // Don't exit in production, just log the error
            if (process.env.NODE_ENV === 'production') {
                console.log('Continuing in production mode...');
            } else {
                process.exit(1);
            }
        });

        process.on('unhandledRejection', (reason, promise) => {
            console.error('Unhandled Rejection at:', promise, 'reason:', reason);
            // Don't exit in production, just log the error
            if (process.env.NODE_ENV === 'production') {
                console.log('Continuing in production mode...');
            }
        });
    }

    stop() {
        if (this.server) {
            this.server.close();
        }
        if (this.wss) {
            this.wss.close();
        }
    }
}

// Create and start the server
const voiceAgent = new VoiceAgentServerProduction();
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

module.exports = VoiceAgentServerProduction;
