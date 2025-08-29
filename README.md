# Voice Agent - Conversational AI Assistant

A complete voice-enabled conversational AI assistant that integrates speech-to-text, language model processing, text-to-speech, and real-time audio streaming.

## 🚀 Features

- **Voice Input**: Real-time audio recording and transcription using OpenAI Whisper
- **Intelligent Responses**: Powered by Google Gemini AI for natural conversations
- **Voice Output**: Text-to-speech using Murf AI with fallback to browser TTS
- **🌤️ Weather Intelligence**: Real-time weather data for any city worldwide
- **🧮 Mathematical Calculator**: Advanced math calculations, unit conversions, and percentage computations
- **🎭 Multiple Personas**: Choose from different AI personalities (pirate, cowboy, wizard, etc.)
- **Chat History**: Persistent conversation storage and management
- **Real-time Communication**: WebSocket support for instant responses
- **Multi-modal Input**: Both voice and text input supported
- **Audio Streaming**: Optimized audio playbook and streaming
- **Responsive Design**: Works on desktop and mobile devices

## 🛠️ Technology Stack

### Backend
- **Node.js** with Express.js framework
- **WebSocket** for real-time communication
- **OpenAI API** for transcription (Whisper) and chat completion (GPT)
- **Murf API** for high-quality text-to-speech
- **Multer** for file upload handling
- **UUID** for session management

### Frontend
- **Vanilla JavaScript** with modern ES6+ features
- **WebSocket Client** for real-time updates
- **MediaRecorder API** for audio recording
- **Web Audio API** for audio playback
- **Speech Synthesis API** as TTS fallback
- **Responsive CSS** with modern UI design

## 📋 Prerequisites

- Node.js 16+ installed
- OpenAI API key (for transcription)
- Google Gemini API key (for chat responses) 
- OpenWeatherMap API key (for weather feature)
- Murf AI API key (optional, has fallback)
- Modern browser with microphone access

## 🔧 Installation

1. **Clone or download the project**
   ```bash
   cd voice-agent
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` and add your API keys:
   ```env
   OPENAI_API_KEY=your_openai_api_key_here
   GEMINI_API_KEY=your_gemini_api_key_here
   OPENWEATHER_API_KEY=your_openweather_api_key_here
   MURF_API_KEY=your_murf_api_key_here
   ```

4. **Start the server**
   ```bash
   npm start
   ```

5. **Open your browser**
   Navigate to `http://localhost:3000`

## 🎯 Usage

### Voice Interaction
1. Click and hold the **"Press to Talk"** button
2. Speak your message
3. Release the button to stop recording
4. The system will:
   - Transcribe your speech
   - Generate an AI response
   - Convert the response to speech
   - Play the audio automatically

### Text Interaction
1. Type your message in the text input field
2. Press **Enter** or click the **Send** button
3. Receive text and audio responses

### Special Skills 🌟

#### Weather Queries 🌤️
- Ask "What's the weather in Paris?"
- Say "How's the temperature in Tokyo?"
- Request "Tell me the weather forecast for New York"
- The agent automatically detects weather-related questions!

#### Mathematical Calculations 🧮
- Basic arithmetic: "Calculate 25 plus 37"
- Unit conversions: "Convert 100 meters to feet"
- Temperature conversions: "Convert 50 celsius to fahrenheit"
- Percentage calculations: "What is 25% of 200?"
- Complex expressions: "Solve (15 + 5) * 2"
- The agent automatically detects mathematical queries!

#### Multiple Personas 🎭
- Choose from different AI personalities
- Pirate captain, cowboy sheriff, wise wizard, surfer dude, and more
- Each persona has unique voice preferences and speaking styles
- Switch personas anytime during conversation

### Keyboard Shortcuts
- **Space**: Hold to record (when not typing)
- **Enter**: Send text message
- **Ctrl+D**: Toggle debug panel

## 📁 Project Structure

```
voice-agent/
├── src/                          # Backend source code
│   ├── server.js                 # Main application server
│   ├── transcriptionService.js   # OpenAI Whisper integration
│   ├── llmService.js             # Google Gemini AI integration
│   ├── ttsService.js             # Murf AI TTS integration
│   ├── chatHistoryService.js     # Chat persistence
│   ├── weatherServiceMulti.js    # Multi-provider weather service
│   ├── mathService.js            # Mathematical calculations service
│   └── personas.js               # AI personality management
├── public/                       # Frontend files
│   ├── index.html                # Main web interface
│   ├── styles.css                # UI styling
│   ├── voice-agent.js            # Client-side JavaScript
│   └── audio/                    # Generated audio files
├── logs/                         # Chat history storage
│   └── chat_history/             # Session files
├── temp/                         # Temporary audio uploads
├── package.json                  # Project dependencies
├── .env                          # Environment configuration
└── README.md                     # Project documentation
```

## 🔌 API Endpoints

### REST API
- `GET /` - Web interface
- `GET /health` - Health check
- `POST /api/session/create` - Create new chat session
- `POST /api/chat` - Send text message
- `POST /api/process-audio` - Upload and process audio
- `GET /api/session/:id/history` - Get chat history
- `GET /api/audio/:filename` - Stream audio files
- `GET /api/voices` - Get available TTS voices
- `GET /api/personas` - Get available AI personas
- `POST /api/session/:id/persona` - Set persona for session
- `GET /api/weather/:city` - Get weather for city
- `GET /api/weather/:city/forecast` - Get weather forecast
- `POST /api/math/calculate` - Calculate mathematical expression
- `POST /api/math/convert` - Convert units
- `POST /api/math/percentage` - Calculate percentages
- `GET /api/math/capabilities` - Get math service capabilities
- `GET /api/stats` - System statistics

### WebSocket Events
- `create_session` - Create new session
- `text_message` - Send text message
- `audio_data` - Send audio data
- `session_created` - Session created response
- `chat_response` - AI response
- `processing_result` - Audio processing result
- `error` - Error message

## ⚙️ Configuration

### Environment Variables
```env
# Required
OPENAI_API_KEY=sk-...                    # OpenAI API key
MURF_API_KEY=murf_...                    # Murf AI API key (optional)

# Optional
PORT=3000                                # Server port
NODE_ENV=development                     # Environment
CHAT_HISTORY_DIR=./logs/chat_history     # History storage
MURF_BASE_URL=https://api.murf.ai        # Murf API endpoint
```

### Voice Settings
- **Language**: English, Spanish, French, German
- **Volume**: Adjustable audio output level
- **Auto-play**: Automatic audio response playback
- **Voice Selection**: Choose from available TTS voices

## 🔧 Features Deep Dive

### 1. Speech-to-Text (STT)
- Uses OpenAI Whisper API for accurate transcription
- Supports multiple languages
- Handles background noise and various accents
- Real-time processing with visual feedback

### 2. Language Model Integration
- Powered by OpenAI GPT models
- Maintains conversation context
- Configurable system prompts
- Error handling and fallback responses

### 3. Text-to-Speech (TTS)
- Primary: Murf AI for high-quality voices
- Fallback: Browser Speech Synthesis API
- Streaming audio playback
- Volume and voice controls

### 4. Chat History
- Persistent conversation storage
- Session-based organization
- Export capabilities (JSON, text, CSV)
- Automatic cleanup of old sessions

### 5. Real-time Communication
- WebSocket for instant responses
- Fallback to HTTP requests
- Connection status monitoring
- Automatic reconnection

## 🎨 User Interface

### Modern Design
- Clean, professional interface
- Gradient backgrounds and smooth animations
- Responsive layout for all devices
- Accessibility features

### Interactive Elements
- Visual recording indicators
- Loading states and progress feedback
- Toast notifications for status updates
- Debug panel for troubleshooting

## 🚨 Troubleshooting

### Common Issues

1. **Microphone not working**
   - Check browser permissions
   - Ensure HTTPS for production
   - Verify microphone hardware

2. **API errors**
   - Verify API keys in `.env`
   - Check API quotas and limits
   - Review network connectivity

3. **Audio playback issues**
   - Check browser audio settings
   - Verify volume controls
   - Try different browsers

4. **WebSocket connection problems**
   - Check firewall settings
   - Verify server is running
   - Try refreshing the page

### Debug Mode
Press **Ctrl+D** to toggle the debug panel and monitor:
- Connection status
- Session information
- Response times
- Audio support status

## 🌟 Advanced Usage

### Custom Voices
Extend the `ttsService.js` to support additional TTS providers:
```javascript
// Add new TTS provider integration
async generateSpeechCustomProvider(text, options) {
    // Implementation here
}
```

### Language Extensions
Add new languages in the frontend:
```html
<option value="ja">Japanese</option>
<option value="ko">Korean</option>
```

### Model Customization
Modify the LLM service for different models:
```javascript
// In llmService.js
this.model = 'gpt-4'; // Use GPT-4
this.maxTokens = 200;  // Longer responses
```

## 📊 Performance Optimization

### Audio Optimization
- Automatic audio format detection
- Streaming for large audio files
- Compression and quality settings
- Caching for frequently used responses

### Server Optimization
- Connection pooling
- Request rate limiting
- Memory management
- Error recovery

## 🔐 Security Considerations

### API Key Management
- Store keys in environment variables
- Never commit keys to version control
- Use different keys for development/production
- Implement key rotation

### Audio Privacy
- Temporary audio file cleanup
- No persistent audio storage
- Secure transmission protocols
- User consent for microphone access

## 📈 Monitoring and Analytics

### Built-in Metrics
- Response times
- Success/error rates
- Active sessions
- Audio processing statistics

### Health Checks
Access `/health` endpoint for system status:
```json
{
  "status": "healthy",
  "services": {
    "transcription": true,
    "llm": true,
    "tts": true,
    "weather": true,
    "math": true
  }
}
```

## 🚀 Deployment

### Development
```bash
npm run dev  # Uses nodemon for auto-reload
```

### Production
```bash
npm start    # Standard Node.js server
```

### Docker (Optional)
```dockerfile
FROM node:16
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
EXPOSE 3000
CMD ["npm", "start"]
```

## 🤝 Contributing

Contributions are welcome! Areas for improvement:
- Additional TTS providers
- More language support
- Performance optimizations
- UI/UX enhancements
- Mobile app integration

## 📝 License

MIT License - feel free to use this project for your own applications.

## 🙏 Acknowledgments

- OpenAI for Whisper and GPT APIs
- Murf AI for text-to-speech services
- Font Awesome for icons
- Modern browser APIs for audio/video support

---

**Built with ❤️ for the 30 Days of Voice Agents challenge**

🔗 [LinkedIn Demo Post](#) | 🎥 [Video Demo](#) | 🐛 [Report Issues](#)
