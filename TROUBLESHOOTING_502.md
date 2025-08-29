# 🚨 502 Bad Gateway Troubleshooting Guide

## What is a 502 Error?
A 502 Bad Gateway error means the server failed to start or crashed during startup. This usually happens when:

1. **Missing environment variables** (API keys)
2. **Service initialization failures** 
3. **Missing dependencies**
4. **Port binding issues**
5. **File permission problems**

## 🔍 Quick Diagnosis Steps

### Step 1: Check Render Logs
1. Go to your Render dashboard
2. Click on your service
3. Go to "Logs" tab
4. Look for error messages during startup

### Step 2: Verify Environment Variables
Ensure these are set in Render:
```env
GEMINI_API_KEY=your_key_here
ASSEMBLY_API_KEY=your_key_here  
MURF_API_KEY=your_key_here
WEATHERAPI_KEY=your_key_here
NODE_ENV=production
PORT=3000
```

### Step 3: Check Service Configuration
Your app should log which services are working:
```
📝 Transcription Service: ✅ 
🤖 LLM Service: ✅
🔊 TTS Service: ✅
```

## 🛠️ Solutions

### Solution 1: Use Production Server (Recommended)
We've created a robust production server that handles service failures gracefully.

**Update your Render start command to:**
```bash
npm run start
```

This now uses `src/server-production.js` which:
- ✅ Gracefully handles missing API keys
- ✅ Creates required directories automatically
- ✅ Continues running even if optional services fail
- ✅ Provides detailed error logging

### Solution 2: Use Minimal Server (For Testing)
If the production server still fails, temporarily use the minimal server:

**Change Render start command to:**
```bash
npm run start:minimal
```

This will help identify if the issue is with:
- Basic Node.js setup
- Environment variables
- Static file serving

### Solution 3: Check Individual Services

#### LLM Service (Critical)
Most likely cause if you see this error in logs:
```
❌ Failed to initialize LLM Service: Invalid API key
```

**Fix:** Verify `GEMINI_API_KEY` is correctly set in Render environment variables.

#### Transcription Service
Error message:
```
❌ Failed to initialize Transcription Service
```

**Fix:** Verify `ASSEMBLY_API_KEY` is correctly set.

#### File System Issues
Error message:
```
ENOENT: no such file or directory, mkdir 'temp'
```

**Fix:** The production server now creates these directories automatically.

## 🔧 Advanced Troubleshooting

### Check Node.js Version
Render uses Node.js 18+ by default. Verify your dependencies are compatible.

### Dependency Issues
If you see module not found errors:
1. Check `package.json` includes all required dependencies
2. Verify `npm install` completes successfully in Render logs

### Memory Issues
If the app crashes due to memory:
1. Monitor memory usage in Render dashboard
2. Consider upgrading to paid tier if needed

### Environment Variable Format
Ensure environment variables don't have:
- Extra spaces
- Quote marks (unless part of the key)
- Invalid characters

## 📱 Testing Your Fixed Deployment

### Test Endpoints
Once deployed, test these URLs:

1. **Health Check**: `https://your-app.onrender.com/health`
   - Should show service status

2. **Test Endpoint**: `https://your-app.onrender.com/test` 
   - Should confirm server is running

3. **Main App**: `https://your-app.onrender.com/`
   - Should load the voice agent interface

### Expected Health Check Response
```json
{
  "status": "healthy",
  "timestamp": "2024-01-XX...",
  "services": {
    "transcription": true,
    "llm": true,
    "tts": true,
    "weather": true,
    "math": true
  }
}
```

## 🚀 Quick Fix Checklist

- [ ] ✅ Environment variables set correctly
- [ ] ✅ Using `npm run start` (production server)
- [ ] ✅ All API keys are valid
- [ ] ✅ Build logs show successful `npm install`
- [ ] ✅ No error messages in startup logs
- [ ] ✅ Health endpoint returns 200 status

## 🎯 Fallback Strategy

If some services aren't working, that's OK! The production server will:

- ✅ **Always work** for basic chat with fallback responses
- ✅ **Show service status** so you know what's working
- ✅ **Provide helpful error messages** instead of crashing
- ✅ **Enable gradual debugging** of individual services

## 📞 Still Having Issues?

1. **Check Render logs** for specific error messages
2. **Try the minimal server** first to verify basic functionality  
3. **Verify API keys** are correctly copied (no extra characters)
4. **Test locally** to ensure the issue isn't with your code

## 🎉 Success Indicators

You'll know it's working when:
- ✅ No 502 errors
- ✅ Health endpoint responds
- ✅ App loads in browser
- ✅ At least basic chat functionality works

The production server is designed to work even if only some services are configured!
