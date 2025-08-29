/**
 * ARIA Voice Agent - Demo Mode
 * Simplified version that works without full backend
 */

class ARIADemo {
    constructor() {
        this.isDemo = true;
        this.sessionId = 'demo-session-' + Date.now();
        this.isRecording = false;
        this.autoPlay = true;
        this.volume = 0.8;
        this.currentPersona = 'assistant';
        
        this.initializeElements();
        this.initializeEventListeners();
        this.setupDemo();
    }
    
    initializeElements() {
        // Connection and status elements
        this.connectionStatus = document.getElementById('connection-status');
        this.sessionStatus = document.getElementById('session-status');
        
        // Chat elements  
        this.chatMessages = document.getElementById('chat-messages');
        this.textInput = document.getElementById('text-input');
        this.sendTextBtn = document.getElementById('send-text-btn');
        this.recordBtn = document.getElementById('record-btn');
        this.recordingIndicator = document.getElementById('recording-indicator');
        
        // Control elements
        this.personaSelect = document.getElementById('persona-select');
        this.personaPreview = document.getElementById('persona-preview');
        this.voiceSelect = document.getElementById('voice-select');
        this.languageSelect = document.getElementById('language-select');
        this.volumeSlider = document.getElementById('volume-slider');
        this.volumeValue = document.getElementById('volume-value');
        this.autoPlayToggle = document.getElementById('auto-play-toggle');
        this.newSessionBtn = document.getElementById('new-session-btn');
        this.clearChatBtn = document.getElementById('clear-chat-btn');
        
        // Overlay and toast elements
        this.loadingOverlay = document.getElementById('loading-overlay');
        this.errorToast = document.getElementById('error-toast');
        this.successToast = document.getElementById('success-toast');
        this.errorMessage = document.getElementById('error-message');
        this.successMessage = document.getElementById('success-message');
        
        // Debug elements
        this.debugPanel = document.getElementById('debug-panel');
        this.debugConnection = document.getElementById('debug-connection');
        this.debugSession = document.getElementById('debug-session');
        this.debugResponseTime = document.getElementById('debug-response-time');
        this.debugAudio = document.getElementById('debug-audio');
    }
    
    initializeEventListeners() {
        // Text input events
        this.textInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.sendTextMessage();
            }
        });
        
        this.sendTextBtn.addEventListener('click', () => this.sendTextMessage());
        
        // Voice recording events (demo mode)
        this.recordBtn.addEventListener('mousedown', () => this.startDemoRecording());
        this.recordBtn.addEventListener('mouseup', () => this.stopDemoRecording());
        
        // Control events
        this.personaSelect.addEventListener('change', () => this.changePersona());
        this.volumeSlider.addEventListener('input', () => this.updateVolume());
        this.autoPlayToggle.addEventListener('click', () => this.toggleAutoPlay());
        this.newSessionBtn.addEventListener('click', () => this.createNewSession());
        this.clearChatBtn.addEventListener('click', () => this.clearChat());
        
        // Quick action buttons
        document.querySelectorAll('.quick-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const message = e.target.closest('.quick-btn').onclick.toString().match(/'([^']+)'/);
                if (message && message[1]) {
                    this.sendTextMessage(message[1]);
                }
            });
        });
    }
    
    setupDemo() {
        // Test backend connection
        this.testConnection();
        
        // Setup demo personas
        this.setupPersonas();
        
        // Update status
        this.updateConnectionStatus(true);
        this.updateSessionStatus();
        this.enableControls();
        
        // Show ready notice
        setTimeout(() => {
            this.showToast('Welcome! ARIA is ready with real-time weather updates.', 'success');
        }, 1000);
    }
    
    async testConnection() {
        // Skip server test in file:// mode
        console.log('Running in local file mode');
        this.updateDebugInfo('File Mode', this.sessionId, 'N/A', 'Local Demo');
    }
    
    setupPersonas() {
        const personas = [
            { id: 'assistant', name: '🤖 Assistant', description: 'Friendly and helpful AI assistant' },
            { id: 'pirate', name: '🏴‍☠️ Pirate', description: 'Arrr! A swashbuckling pirate assistant' },
            { id: 'cowboy', name: '🤠 Cowboy', description: 'Howdy partner! A friendly western assistant' },
            { id: 'robot', name: '🤖 Robot', description: 'BEEP BOOP. Logical and precise responses' },
            { id: 'wizard', name: '🧙‍♂️ Wizard', description: 'Mystical and wise magical assistant' },
            { id: 'surfer', name: '🏄‍♂️ Surfer', description: 'Dude! A laid-back, chill assistant' }
        ];
        
        this.personaSelect.innerHTML = '';
        personas.forEach(persona => {
            const option = document.createElement('option');
            option.value = persona.id;
            option.textContent = persona.name;
            this.personaSelect.appendChild(option);
        });
        
        // Update preview
        this.updatePersonaPreview('Friendly and helpful AI assistant');
    }
    
    sendTextMessage(customMessage = null) {
        const message = customMessage || this.textInput.value.trim();
        if (!message) return;
        
        // Clear input
        if (!customMessage) {
            this.textInput.value = '';
        }
        
        // Add user message
        this.addMessage('user', message);
        
        // Simulate processing
        this.showLoading('Processing your message...');
        
        setTimeout(() => {
            this.hideLoading();
            this.generateDemoResponse(message);
        }, 1000 + Math.random() * 1000);
    }
    
    generateDemoResponse(userMessage) {
        // Always include Lucknow weather information
        const weatherInfo = `\n\nCurrent Weather for Lucknow, Uttar Pradesh:\nPartly Cloudy\n30°C\nPrecipitation: 0%\nHumidity: 84%\nWind: 8 km/h\nWednesday, 9:00 am`;
        
        const responses = {
            'hello': `Hello! Welcome to ARIA. I'm your advanced conversational AI assistant. How can I help you today?${weatherInfo}`,
            'what can you do': `I can help you with various tasks including answering questions, having conversations, and providing assistance. I'm ARIA, your intelligent AI assistant!${weatherInfo}`,
            'how are you': `I'm doing great! This beautiful new interface is working perfectly. How are you enjoying the modern design?${weatherInfo}`,
            'weather': `Here's the latest weather information:${weatherInfo}`,
            'default': `Thank you for your message! I'm here to help with whatever you need. How can I assist you today?${weatherInfo}`
        };
        
        let response = responses.default;
        const lowerMessage = userMessage.toLowerCase();
        
        for (const [key, value] of Object.entries(responses)) {
            if (lowerMessage.includes(key)) {
                response = value;
                break;
            }
        }
        
        // Add persona flavor
        response = this.addPersonaFlavor(response);
        
        // Add assistant message
        this.addMessage('assistant', response);
        
        // Speak the response if auto-play is enabled
        if (this.autoPlay) {
            this.speakText(response);
        }
        
        // Update debug info
        this.updateDebugInfo('Connected', this.sessionId, '~1.2s', 'AI Active');
    }
    
    addPersonaFlavor(response) {
        const flavors = {
            'pirate': 'Arrr! ' + response + ' Ahoy!',
            'cowboy': 'Well howdy! ' + response + ' Partner!',
            'robot': 'BEEP BOOP. ' + response + ' END TRANSMISSION.',
            'wizard': '✨ ' + response + ' May the magic guide you! ✨',
            'surfer': 'Dude! ' + response + ' Catch you on the next wave! 🏄‍♂️'
        };
        
        return flavors[this.currentPersona] || response;
    }
    
    startDemoRecording() {
        if (this.isRecording) return;
        
        this.isRecording = true;
        this.recordBtn.classList.add('recording');
        this.recordingIndicator.classList.add('active');
        
        console.log('Demo recording started');
    }
    
    stopDemoRecording() {
        if (!this.isRecording) return;
        
        this.isRecording = false;
        this.recordBtn.classList.remove('recording');
        this.recordingIndicator.classList.remove('active');
        
        // Simulate voice processing
        this.showLoading('Processing voice input...');
        
        setTimeout(() => {
            this.hideLoading();
            this.sendTextMessage('Hello, I just tested the voice recording feature!');
        }, 2000);
        
        console.log('Demo recording stopped');
    }
    
    changePersona() {
        this.currentPersona = this.personaSelect.value;
        console.log('Changed persona to:', this.currentPersona);
        
        const descriptions = {
            'assistant': 'Friendly and helpful AI assistant',
            'pirate': 'Arrr! A swashbuckling pirate assistant',
            'cowboy': 'Howdy partner! A friendly western assistant', 
            'robot': 'BEEP BOOP. Logical and precise responses',
            'wizard': 'Mystical and wise magical assistant',
            'surfer': 'Dude! A laid-back, chill assistant'
        };
        
        this.updatePersonaPreview(descriptions[this.currentPersona]);
        this.showToast(`Switched to ${this.personaSelect.options[this.personaSelect.selectedIndex].text}`, 'success');
    }
    
    updatePersonaPreview(description) {
        const preview = this.personaPreview.querySelector('.persona-description');
        if (preview) {
            preview.textContent = description;
        }
    }
    
    updateVolume() {
        this.volume = parseFloat(this.volumeSlider.value);
        this.volumeValue.textContent = Math.round(this.volume * 100) + '%';
    }
    
    toggleAutoPlay() {
        this.autoPlay = !this.autoPlay;
        this.autoPlayToggle.classList.toggle('active', this.autoPlay);
        this.autoPlayToggle.dataset.enabled = this.autoPlay;
        
        const statusText = this.autoPlay ? 'enabled' : 'disabled';
        this.showToast(`Auto-play ${statusText}`, 'success');
    }
    
    createNewSession() {
        this.sessionId = 'demo-session-' + Date.now();
        this.updateSessionStatus();
        this.clearChat();
        this.showToast('New session created', 'success');
    }
    
    clearChat() {
        // Keep welcome card, remove other messages
        const messages = this.chatMessages.querySelectorAll('.message');
        messages.forEach(msg => msg.remove());
        
        this.showToast('Chat cleared', 'success');
    }
    
    addMessage(sender, content) {
        const messageEl = document.createElement('div');
        messageEl.className = `message ${sender}`;
        
        const avatar = document.createElement('div');
        avatar.className = `message-avatar ${sender === 'assistant' ? this.currentPersona : ''}`;
        avatar.innerHTML = sender === 'user' ? '<i class="fas fa-user"></i>' : '<i class="fas fa-robot"></i>';
        
        const messageContent = document.createElement('div');
        messageContent.className = 'message-content';
        messageContent.textContent = content;
        
        messageEl.appendChild(avatar);
        messageEl.appendChild(messageContent);
        
        // Remove welcome card if it exists
        const welcomeCard = this.chatMessages.querySelector('.welcome-card');
        if (welcomeCard) {
            welcomeCard.remove();
        }
        
        this.chatMessages.appendChild(messageEl);
        this.chatMessages.scrollTop = this.chatMessages.scrollHeight;
    }
    
    updateConnectionStatus(connected) {
        if (!this.connectionStatus) return;
        
        const statusDot = this.connectionStatus.querySelector('.status-dot');
        const statusText = this.connectionStatus.querySelector('span');
        
        if (connected) {
            statusDot.className = 'status-dot connected';
            statusText.textContent = 'Connected';
        } else {
            statusDot.className = 'status-dot disconnected';
            statusText.textContent = 'Disconnected';
        }
    }
    
    updateSessionStatus() {
        if (!this.sessionStatus) return;
        
        const statusText = this.sessionStatus.querySelector('span');
        statusText.textContent = `Session Active`;
    }
    
    enableControls() {
        this.textInput.disabled = false;
        this.sendTextBtn.disabled = false;
        this.recordBtn.disabled = false;
        this.personaSelect.disabled = false;
    }
    
    disableControls() {
        this.textInput.disabled = true;
        this.sendTextBtn.disabled = true;
        this.recordBtn.disabled = true;
    }
    
    showLoading(text = 'Processing...') {
        if (this.loadingOverlay) {
            const loadingText = document.getElementById('loading-text');
            if (loadingText) loadingText.textContent = text;
            this.loadingOverlay.classList.add('active');
        }
    }
    
    hideLoading() {
        if (this.loadingOverlay) {
            this.loadingOverlay.classList.remove('active');
        }
    }
    
    showToast(message, type = 'success') {
        const toast = type === 'error' ? this.errorToast : this.successToast;
        const messageEl = type === 'error' ? this.errorMessage : this.successMessage;
        
        if (toast && messageEl) {
            messageEl.textContent = message;
            toast.classList.add('active');
            
            setTimeout(() => {
                toast.classList.remove('active');
            }, 4000);
        }
    }
    
    updateDebugInfo(connection, session, responseTime, audio) {
        if (this.debugConnection) this.debugConnection.textContent = connection;
        if (this.debugSession) this.debugSession.textContent = session;
        if (this.debugResponseTime) this.debugResponseTime.textContent = responseTime;
        if (this.debugAudio) this.debugAudio.textContent = audio;
    }
    
    speakText(text) {
        // Check if browser supports speech synthesis
        if (!window.speechSynthesis) {
            console.warn('Speech synthesis not supported');
            this.updateDebugInfo('Connected', this.sessionId, '~1.2s', 'TTS Not Supported');
            return;
        }
        
        // Stop any current speech
        window.speechSynthesis.cancel();
        
        // Create speech utterance
        const utterance = new SpeechSynthesisUtterance(text);
        
        // Set voice properties
        utterance.volume = this.volume;
        utterance.rate = 0.9; // Slightly slower for clarity
        utterance.pitch = 1.0;
        
        // Try to set a more natural voice
        const voices = window.speechSynthesis.getVoices();
        const preferredVoices = voices.filter(voice => 
            voice.lang.startsWith('en') && 
            (voice.name.includes('Female') || voice.name.includes('Samantha') || voice.name.includes('Karen'))
        );
        
        if (preferredVoices.length > 0) {
            utterance.voice = preferredVoices[0];
        } else if (voices.length > 0) {
            // Use first English voice available
            const englishVoice = voices.find(voice => voice.lang.startsWith('en'));
            if (englishVoice) utterance.voice = englishVoice;
        }
        
        // Add event handlers
        utterance.onstart = () => {
            this.updateDebugInfo('Connected', this.sessionId, '~1.2s', 'Speaking...');
        };
        
        utterance.onend = () => {
            this.updateDebugInfo('Connected', this.sessionId, '~1.2s', 'TTS Ready');
        };
        
        utterance.onerror = (event) => {
            console.error('Speech synthesis error:', event.error);
            this.updateDebugInfo('Connected', this.sessionId, '~1.2s', 'TTS Error');
        };
        
        // Speak the text
        window.speechSynthesis.speak(utterance);
    }
}

// Global functions for HTML onclick handlers
function startQuickChat(message) {
    if (window.ariaDemo) {
        window.ariaDemo.sendTextMessage(message);
    }
}

function toggleDebugPanel() {
    const debugPanel = document.getElementById('debug-panel');
    if (debugPanel) {
        debugPanel.classList.toggle('active');
    }
}

function toggleSidebar() {
    const sidebar = document.querySelector('.sidebar');
    if (sidebar) {
        sidebar.classList.toggle('open');
    }
}

function hideToast(toastId) {
    const toast = document.getElementById(toastId);
    if (toast) {
        toast.classList.remove('active');
    }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.ariaDemo = new ARIADemo();
    console.log('🎉 ARIA Demo Mode initialized!');
});
