# 🚀 Voice Agent Deployment Guide

## Overview
This guide will help you deploy your ARIA Voice Agent to the cloud using Render.com (recommended) or other cloud providers with free tiers.

## 🎯 Deployment Platforms

### Option 1: Render.com (Recommended)
- **Free Tier**: 750 hours/month
- **Automatic HTTPS**: Built-in SSL certificates
- **Git Integration**: Auto-deploy from GitHub
- **Environment Variables**: Easy configuration

### Option 2: Railway.app
- **Free Tier**: $5 credit monthly
- **Simple deployment**: One-click from GitHub
- **Built-in domains**: Automatic HTTPS

### Option 3: Cyclic.sh
- **Free Tier**: Generous limits
- **Serverless**: Pay per use
- **AWS backed**: Reliable infrastructure

## 📋 Pre-deployment Checklist

### 1. Repository Setup
- [ ] Push your code to GitHub (public or private)
- [ ] Ensure all files are committed
- [ ] Add `.env` to `.gitignore` (API keys should not be in repo)

### 2. Environment Variables Required
```env
# Required for core functionality
GEMINI_API_KEY=your_gemini_api_key
ASSEMBLY_API_KEY=your_assembly_ai_api_key

# Optional but recommended
MURF_API_KEY=your_murf_api_key
WEATHERAPI_KEY=your_weather_api_key

# Production settings
NODE_ENV=production
PORT=3000
```

### 3. API Keys and Accounts
- [ ] Google Gemini API key
- [ ] AssemblyAI API key
- [ ] Murf AI API key (optional)
- [ ] WeatherAPI.com key (optional)

## 🌐 Render.com Deployment (Step-by-Step)

### Step 1: Create GitHub Repository
1. Go to GitHub and create a new repository
2. Push your voice-agent code:
```bash
git init
git add .
git commit -m "Initial voice agent deployment"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/voice-agent.git
git push -u origin main
```

### Step 2: Deploy on Render
1. Go to [render.com](https://render.com) and sign up
2. Click "New +" → "Web Service"
3. Connect your GitHub repository
4. Configure the service:

**Service Configuration:**
- **Name**: `voice-agent` (or your preferred name)
- **Region**: Choose closest to your users
- **Branch**: `main`
- **Root Directory**: Leave empty
- **Runtime**: `Node`
- **Build Command**: `npm install`
- **Start Command**: `npm start`

### Step 3: Environment Variables
In the Render dashboard, add these environment variables:

```env
GEMINI_API_KEY=your_actual_gemini_key_here
ASSEMBLY_API_KEY=your_actual_assembly_key_here
MURF_API_KEY=your_actual_murf_key_here
WEATHERAPI_KEY=your_actual_weather_key_here
NODE_ENV=production
PORT=3000
```

### Step 4: Deploy
1. Click "Create Web Service"
2. Wait for deployment (5-10 minutes)
3. Your app will be available at: `https://your-service-name.onrender.com`

## 🔧 Alternative Cloud Providers

### Railway.app Deployment
1. Go to [railway.app](https://railway.app)
2. "New Project" → "Deploy from GitHub repo"
3. Select your repository
4. Add environment variables in Settings
5. Deploy automatically

### Cyclic.sh Deployment
1. Go to [cyclic.sh](https://cyclic.sh)
2. Connect GitHub repository
3. Add environment variables
4. Deploy with one click

## 🛠️ Production Optimizations

### 1. Health Check Endpoint
Your app includes a health check at `/health` - ensure it's working:
```bash
curl https://your-app-url.onrender.com/health
```

### 2. Environment-Specific Settings
The app automatically detects production environment and optimizes accordingly.

### 3. File Storage
- Temporary audio files are automatically cleaned up
- Chat history is stored in memory (consider database for production)

## 🔒 Security Considerations

### API Key Management
- ✅ Never commit API keys to GitHub
- ✅ Use environment variables
- ✅ Rotate keys regularly
- ✅ Use different keys for development/production

### HTTPS Requirements
- Voice recording requires HTTPS in browsers
- All recommended platforms provide automatic HTTPS
- Test microphone permissions after deployment

## 📱 Testing Your Deployment

### 1. Basic Functionality Test
1. Visit your deployed URL
2. Check health endpoint: `https://your-url.com/health`
3. Test text chat functionality
4. Test voice recording (requires HTTPS)

### 2. API Endpoints Test
Test these endpoints:
- `GET /health` - Service health
- `POST /api/session/create` - Create session
- `POST /api/chat` - Text chat
- `GET /api/voices` - Available voices
- `GET /api/weather/london` - Weather test

### 3. Voice Features Test
1. Allow microphone permissions
2. Test voice recording
3. Verify audio playback
4. Test different browser/device combinations

## 💰 Cost Monitoring

### Free Tier Limits
**Render.com:**
- 750 hours/month free
- Sleeps after 15 minutes of inactivity
- Wakes up automatically on request

**API Usage:**
- Monitor your API usage in respective dashboards
- Set up usage alerts
- Consider usage patterns for cost optimization

## 🐛 Troubleshooting

### Common Issues

**1. Build Failures**
```bash
# Check package.json scripts
npm run build  # Should not fail
npm start      # Should start server
```

**2. Environment Variables Not Loading**
- Verify all required env vars are set
- Check spelling and format
- Restart the service after changes

**3. Microphone Not Working**
- Ensure HTTPS is enabled
- Check browser permissions
- Test on different browsers

**4. API Errors**
- Verify API keys are valid
- Check API usage limits
- Review error logs in platform dashboard

### Debugging
- Check application logs in your platform dashboard
- Use the `/health` endpoint to verify service status
- Test individual API endpoints

## 📈 Scaling and Monitoring

### Performance Monitoring
- Monitor response times via `/health`
- Check memory usage in platform dashboard
- Set up uptime monitoring (e.g., UptimeRobot)

### Auto-scaling
Most platforms handle scaling automatically:
- Render: Automatic scaling on paid plans
- Railway: Auto-scaling based on usage
- Cyclic: Serverless scaling

## 🔄 Continuous Deployment

### GitHub Actions (Optional)
Create `.github/workflows/deploy.yml`:
```yaml
name: Deploy to Render
on:
  push:
    branches: [ main ]
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
    - uses: actions/checkout@v2
    - name: Trigger Render Deploy
      run: curl -X POST ${{ secrets.RENDER_DEPLOY_HOOK }}
```

## 🌍 Global Deployment

### Multi-region Deployment
For better global performance:
1. Deploy to multiple regions
2. Use a CDN (Cloudflare)
3. Consider edge computing platforms

### Domain Configuration
1. Purchase a custom domain
2. Configure DNS settings in your platform
3. Enable custom domain in platform dashboard

## 📚 Additional Resources

- [Render.com Documentation](https://render.com/docs)
- [Railway Documentation](https://docs.railway.app)
- [Node.js Production Best Practices](https://nodejs.org/en/docs/guides/nodejs-docker-webapp/)
- [API Security Best Practices](https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html)

## 🎉 Post-Deployment

After successful deployment:
1. Share your voice agent URL publicly
2. Document any custom configurations
3. Set up monitoring and alerts
4. Consider user feedback collection
5. Plan for future improvements

## 📞 Support

If you encounter issues:
1. Check the troubleshooting section above
2. Review platform-specific documentation
3. Check API provider documentation
4. Test locally first to isolate issues

---

**Your Voice Agent URL will be:** `https://[your-service-name].onrender.com`

**Example URLs:**
- Main App: `https://voice-agent-demo.onrender.com`
- Health Check: `https://voice-agent-demo.onrender.com/health`
- API Docs: `https://voice-agent-demo.onrender.com/api/stats`

🚀 **Ready to deploy? Follow the steps above and your voice agent will be live in minutes!**
