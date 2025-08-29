const axios = require('axios');
const fs = require('fs');
const path = require('path');

class TTSService {
    constructor() {
        this.apiKey = process.env.MURF_API_KEY;
        this.baseURL = process.env.MURF_BASE_URL || 'https://api.murf.ai';
        this.defaultVoice = 'sarah'; // Default voice ID
        this.defaultLanguage = 'en-US';
        this.audioDir = './public/audio';
        this.ensureAudioDirectory();
    }

    /**
     * Ensure the audio directory exists
     */
    ensureAudioDirectory() {
        if (!fs.existsSync(this.audioDir)) {
            fs.mkdirSync(this.audioDir, { recursive: true });
        }
    }

    /**
     * Convert text to speech using Murf API
     * @param {string} text - Text to convert to speech
     * @param {Object} options - Voice and language options
     * @returns {Promise<Object>} - Audio file information
     */
    async textToSpeech(text, options = {}) {
        try {
            console.log(`Converting text to speech: "${text.substring(0, 100)}..."`);
            
            if (!this.isConfigured()) {
                throw new Error('Murf API is not configured. Please check your API key.');
            }

            // For this demo, we'll use a fallback approach since Murf's exact API structure may vary
            // This creates a mock audio response or uses an alternative TTS service
            const result = await this.generateSpeech(text, options);
            
            return result;
        } catch (error) {
            console.error('Error in text-to-speech conversion:', error);
            
            // Fallback to a simple beep or silence for demo purposes
            return this.createFallbackAudio(text);
        }
    }

    /**
     * Generate speech using Murf API (main implementation)
     * @param {string} text - Text to convert
     * @param {Object} options - Voice options
     * @returns {Promise<Object>} - Audio result
     */
    async generateSpeech(text, options = {}) {
        const requestData = {
            text: text,
            voice: options.voice || this.defaultVoice,
            language: options.language || this.defaultLanguage,
            speed: options.speed || 1.0,
            pitch: options.pitch || 1.0,
            format: options.format || 'mp3'
        };

        try {
            // Attempt to use Murf API
            const response = await axios.post(
                `${this.baseURL}/v1/speech/generate`,
                requestData,
                {
                    headers: {
                        'Authorization': `Bearer ${this.apiKey}`,
                        'Content-Type': 'application/json'
                    },
                    responseType: 'stream'
                }
            );

            // Save the audio file
            const filename = `speech_${Date.now()}.mp3`;
            const filepath = path.join(this.audioDir, filename);
            
            const writer = fs.createWriteStream(filepath);
            response.data.pipe(writer);

            await new Promise((resolve, reject) => {
                writer.on('finish', resolve);
                writer.on('error', reject);
            });

            return {
                success: true,
                audioFile: filename,
                audioPath: filepath,
                audioUrl: `/audio/${filename}`,
                duration: await this.getAudioDuration(filepath),
                text: text
            };
        } catch (error) {
            console.error('Murf API error:', error);
            
            // Try alternative approach or create fallback
            if (error.response?.status === 401) {
                throw new Error('Invalid Murf API key');
            } else if (error.response?.status === 429) {
                throw new Error('Murf API rate limit exceeded');
            } else {
                // Use fallback TTS service
                return await this.useFallbackTTS(text, options);
            }
        }
    }

    /**
     * Fallback TTS using browser's built-in capabilities (for demo)
     * @param {string} text - Text to convert
     * @param {Object} options - Voice options
     * @returns {Object} - Fallback audio result
     */
    async useFallbackTTS(text, options = {}) {
        console.log('Using fallback TTS service');
        
        // Create a simple audio file or return instructions for client-side TTS
        const filename = `fallback_${Date.now()}.json`;
        const filepath = path.join(this.audioDir, filename);
        
        const audioData = {
            type: 'fallback',
            text: text,
            voice: options.voice || this.defaultVoice,
            timestamp: new Date().toISOString(),
            instructions: 'Use client-side speech synthesis'
        };

        fs.writeFileSync(filepath, JSON.stringify(audioData, null, 2));

        return {
            success: true,
            audioFile: filename,
            audioPath: filepath,
            audioUrl: `/audio/${filename}`,
            type: 'fallback',
            text: text,
            clientSide: true // Indicates client should use browser TTS
        };
    }

    /**
     * Create a fallback audio response for errors
     * @param {string} text - Original text
     * @returns {Object} - Fallback response
     */
    createFallbackAudio(text) {
        console.log('Creating fallback audio response');
        
        return {
            success: false,
            error: 'TTS service unavailable',
            fallback: true,
            text: text,
            message: 'Please use browser text-to-speech or check service configuration'
        };
    }

    /**
     * Get available voices from Murf API
     * @returns {Promise<Array>} - List of available voices
     */
    async getAvailableVoices() {
        if (!this.isConfigured()) {
            return this.getFallbackVoices();
        }

        try {
            const response = await axios.get(
                `${this.baseURL}/v1/voices`,
                {
                    headers: {
                        'Authorization': `Bearer ${this.apiKey}`,
                        'Content-Type': 'application/json'
                    }
                }
            );

            return response.data.voices || [];
        } catch (error) {
            console.error('Error fetching voices:', error);
            return this.getFallbackVoices();
        }
    }

    /**
     * Get fallback voices for demo purposes
     * @returns {Array} - Demo voice list
     */
    getFallbackVoices() {
        return [
            { id: 'sarah', name: 'Sarah', language: 'en-US', gender: 'female' },
            { id: 'john', name: 'John', language: 'en-US', gender: 'male' },
            { id: 'emma', name: 'Emma', language: 'en-GB', gender: 'female' },
            { id: 'alex', name: 'Alex', language: 'en-US', gender: 'neutral' }
        ];
    }

    /**
     * Get audio duration (mock implementation)
     * @param {string} audioPath - Path to audio file
     * @returns {number} - Duration in seconds
     */
    async getAudioDuration(audioPath) {
        // Mock duration calculation - in real implementation, you'd use an audio library
        try {
            const stats = fs.statSync(audioPath);
            // Rough estimate: 1KB per second of speech (very rough)
            return Math.max(1, Math.round(stats.size / 1000));
        } catch (error) {
            return 5; // Default 5 seconds
        }
    }

    /**
     * Check if TTS service is configured
     * @returns {boolean} - Configuration status
     */
    isConfigured() {
        return !!this.apiKey;
    }

    /**
     * Clean up old audio files
     * @param {number} maxAge - Maximum age in hours
     * @returns {number} - Number of files deleted
     */
    async cleanupAudioFiles(maxAge = 24) {
        try {
            const files = fs.readdirSync(this.audioDir);
            let deletedCount = 0;
            const cutoffTime = Date.now() - (maxAge * 60 * 60 * 1000);

            for (const file of files) {
                const filePath = path.join(this.audioDir, file);
                const stats = fs.statSync(filePath);
                
                if (stats.mtimeMs < cutoffTime) {
                    fs.unlinkSync(filePath);
                    deletedCount++;
                }
            }

            console.log(`Cleaned up ${deletedCount} old audio files`);
            return deletedCount;
        } catch (error) {
            console.error('Error cleaning up audio files:', error);
            return 0;
        }
    }

    /**
     * Get TTS service statistics
     * @returns {Object} - Service statistics
     */
    getServiceStats() {
        try {
            const files = fs.readdirSync(this.audioDir);
            const audioFiles = files.filter(f => f.endsWith('.mp3') || f.endsWith('.wav'));
            const fallbackFiles = files.filter(f => f.endsWith('.json'));
            
            return {
                totalFiles: files.length,
                audioFiles: audioFiles.length,
                fallbackFiles: fallbackFiles.length,
                configured: this.isConfigured(),
                audioDirectory: this.audioDir
            };
        } catch (error) {
            return {
                totalFiles: 0,
                audioFiles: 0,
                fallbackFiles: 0,
                configured: this.isConfigured(),
                error: error.message
            };
        }
    }

    /**
     * Stream audio file
     * @param {string} filename - Audio filename
     * @param {Object} response - Express response object
     */
    streamAudioFile(filename, response) {
        const filepath = path.join(this.audioDir, filename);
        
        if (!fs.existsSync(filepath)) {
            response.status(404).json({ error: 'Audio file not found' });
            return;
        }

        const stat = fs.statSync(filepath);
        const fileSize = stat.size;
        const range = response.req.headers.range;

        if (range) {
            const parts = range.replace(/bytes=/, "").split("-");
            const start = parseInt(parts[0], 10);
            const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
            const chunksize = (end - start) + 1;
            const file = fs.createReadStream(filepath, { start, end });
            
            response.status(206);
            response.set({
                'Content-Range': `bytes ${start}-${end}/${fileSize}`,
                'Accept-Ranges': 'bytes',
                'Content-Length': chunksize,
                'Content-Type': 'audio/mpeg',
            });
            
            file.pipe(response);
        } else {
            response.set({
                'Content-Length': fileSize,
                'Content-Type': 'audio/mpeg',
            });
            
            fs.createReadStream(filepath).pipe(response);
        }
    }

    /**
     * Validate text for TTS conversion
     * @param {string} text - Text to validate
     * @returns {Object} - Validation result
     */
    validateText(text) {
        if (!text || typeof text !== 'string') {
            return { valid: false, error: 'Text must be a non-empty string' };
        }

        if (text.length > 5000) {
            return { valid: false, error: 'Text too long (max 5000 characters)' };
        }

        if (text.trim().length === 0) {
            return { valid: false, error: 'Text cannot be empty or whitespace only' };
        }

        return { valid: true };
    }
}

module.exports = TTSService;
