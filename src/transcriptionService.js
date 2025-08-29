const { AssemblyAI } = require('assemblyai');
const fs = require('fs');
const path = require('path');

class TranscriptionService {
    constructor() {
        this.client = new AssemblyAI({
            apiKey: process.env.ASSEMBLY_API_KEY
        });
    }

    /**
     * Transcribe audio file using Assembly AI
     * @param {string} audioFilePath - Path to the audio file
     * @param {string} language - Language code (optional)
     * @returns {Promise<string>} - Transcribed text
     */
    async transcribeAudio(audioFilePath, language = 'en') {
        try {
            console.log(`Transcribing audio file: ${audioFilePath}`);
            
            // Check if file exists
            if (!fs.existsSync(audioFilePath)) {
                throw new Error(`Audio file not found: ${audioFilePath}`);
            }

            // Read the file and upload it directly
            const audioData = fs.readFileSync(audioFilePath);
            
            // Upload audio file and get transcription
            const transcript = await this.client.transcripts.transcribe({
                audio: audioData,  // Use audio data directly instead of file path
                language_code: this.mapLanguageCode(language)
            });

            if (transcript.status === 'error') {
                throw new Error(transcript.error);
            }

            console.log('Transcription completed successfully');
            return transcript.text || '';
        } catch (error) {
            console.error('Error transcribing audio:', error);
            // Return empty string so it doesn't interfere with weather detection
            // The LLM service will handle the empty/failed transcription gracefully
            return '';
        }
    }

    /**
     * Transcribe audio buffer using OpenAI Whisper
     * @param {Buffer} audioBuffer - Audio data buffer
     * @param {string} filename - Original filename for context
     * @param {string} language - Language code (optional)
     * @returns {Promise<string>} - Transcribed text
     */
    async transcribeBuffer(audioBuffer, filename = 'audio.wav', language = 'en') {
        try {
            console.log(`Transcribing audio buffer: ${filename}`);
            
            // Create a temporary file
            const tempDir = path.join(__dirname, '../temp');
            if (!fs.existsSync(tempDir)) {
                fs.mkdirSync(tempDir, { recursive: true });
            }
            
            const tempFilePath = path.join(tempDir, `temp_${Date.now()}_${filename}`);
            fs.writeFileSync(tempFilePath, audioBuffer);

            // Transcribe the temporary file
            const transcription = await this.transcribeAudio(tempFilePath, language);
            
            // Clean up temporary file
            fs.unlinkSync(tempFilePath);
            
            return transcription;
        } catch (error) {
            console.error('Error transcribing audio buffer:', error);
            throw new Error(`Buffer transcription failed: ${error.message}`);
        }
    }

    /**
     * Map language codes to Assembly AI format
     * @param {string} language - Language code
     * @returns {string} - Assembly AI language code
     */
    mapLanguageCode(language) {
        const mapping = {
            'en': 'en_us',
            'es': 'es',
            'fr': 'fr',
            'de': 'de'
        };
        return mapping[language] || 'en_us';
    }

    /**
     * Check if the transcription service is properly configured
     * @returns {boolean} - True if configured, false otherwise
     */
    isConfigured() {
        return !!process.env.ASSEMBLY_API_KEY;
    }

    /**
     * Get supported audio formats
     * @returns {Array<string>} - List of supported formats
     */
    getSupportedFormats() {
        return ['mp3', 'mp4', 'mpeg', 'mpga', 'm4a', 'wav', 'webm'];
    }

    /**
     * Validate audio file format
     * @param {string} filename - Name of the audio file
     * @returns {boolean} - True if format is supported
     */
    isValidAudioFormat(filename) {
        const extension = path.extname(filename).toLowerCase().replace('.', '');
        return this.getSupportedFormats().includes(extension);
    }
}

module.exports = TranscriptionService;
