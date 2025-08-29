# 🚀 Voice Agent - Quick Start Guide

Get your conversational voice agent running in minutes!

## ⚡ Quick Setup

### 1. Prerequisites
- Node.js 16+ installed
- OpenAI API key (required for core functionality)
- Murf AI API key (optional, has browser TTS fallback)

### 2. Environment Configuration
```bash
# Copy the environment template
cp .env.example .env

# Edit .env and add your API keys:
OPENAI_API_KEY=sk-your-openai-key-here
MURF_API_KEY=your-murf-key-here  # Optional
```

### 3. Install & Run
```bash
# Install dependencies
npm install

# Start the server
npm start
```

### 4. Open Your Browser
Navigate to: `http://localhost:3001`

## 🎯 How to Use

### Voice Interaction
1. **Grant microphone permission** when prompted
2. **Hold the "Press to Talk" button**
3. **Speak your message**
4. **Release to stop recording**
5. **Listen to the AI response**

### Text Interaction
1. **Type in the text input field**
2. **Press Enter or click Send**
3. **Receive text and audio responses**

### Keyboard Shortcuts
- **Space Bar**: Hold to record (when not typing)
- **Enter**: Send text message  
- **Ctrl+D**: Toggle debug panel

## 🔧 Configuration Options

### Language Support
Change the language dropdown to:
- English (en)
- Spanish (es) 
- French (fr)
- German (de)

### Audio Settings
- **Volume**: Adjust response audio level
- **Auto-play**: Toggle automatic audio playback
- **Voice**: Select from available TTS voices

## 🚨 Troubleshooting

### Common Issues

**Server won't start (Port in use)**
```bash
# Change port in .env file
PORT=3002
```

**Microphone not working**
- Check browser permissions
- Ensure HTTPS in production
- Try refreshing the page

**API errors**
- Verify your API keys in `.env`
- Check API quotas/limits
- Ensure proper key format

**No audio playback**
- Check browser audio settings
- Verify volume slider
- Try different browser

### Debug Mode
Press **Ctrl+D** to see:
- Connection status
- Session information
- Response times
- Audio support status

## 📱 Features

### ✅ Working Features
- ✅ Voice recording and transcription
- ✅ Text-to-speech (with fallback)
- ✅ Real-time WebSocket communication
- ✅ Chat history persistence
- ✅ Responsive web interface
- ✅ Multiple language support
- ✅ Audio streaming and playback

### 🔄 Process Flow
1. **Voice Input** → OpenAI Whisper transcription
2. **Text Processing** → OpenAI GPT response generation
3. **Voice Output** → Murf AI or browser TTS
4. **History** → Automatic conversation saving
5. **Streaming** → Real-time audio playback

## 🌐 API Endpoints

- `GET /` - Web interface
- `GET /health` - System health check
- `POST /api/chat` - Text message processing
- `POST /api/process-audio` - Audio file processing
- `GET /api/voices` - Available TTS voices
- `GET /api/stats` - System statistics

## 🔐 Security Notes

- API keys stored in environment variables
- Temporary audio files auto-cleanup
- No persistent audio storage
- HTTPS recommended for production

## 🚀 Next Steps

### For Development
1. Add your real API keys to `.env`
2. Test voice recording functionality
3. Try different languages and voices
4. Explore the debug panel

### For Production
1. Use HTTPS for microphone access
2. Set up proper domain and SSL
3. Configure environment variables
4. Monitor system resources

### For Customization
1. Modify system prompts in `llmService.js`
2. Add new TTS providers in `ttsService.js`
3. Customize UI styling in `styles.css`
4. Add new languages to the interface

## 📞 Support

If you encounter issues:
1. Check the debug panel (Ctrl+D)
2. Review browser console for errors
3. Verify API key configurations
4. Test with different browsers

---

**🎉 Congratulations! You now have a fully functional voice agent!**

**Built for the #30DaysofVoiceAgents challenge with #BuildwithMurf**
