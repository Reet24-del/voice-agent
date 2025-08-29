class VoiceAgentClient {
    constructor() {
        this.ws = null;
        this.sessionId = null;
        this.isRecording = false;
        this.mediaRecorder = null;
        this.audioChunks = [];
        this.speechSynthesis = window.speechSynthesis;
        this.currentResponseTime = null;
        this.autoPlay = true;
        this.volume = 0.8;
        
        this.initializeElements();
        this.initializeEventListeners();
        this.initializeWebSocket();
        this.checkBrowserSupport();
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
        this.loadingText = document.getElementById('loading-text');
        this.errorToast = document.getElementById('error-toast');
        this.successToast = document.getElementById('success-toast');
        this.errorMessage = document.getElementById('error-message');
        this.successMessage = document.getElementById('success-message');
        
        // Audio element
        this.audioPlayer = document.getElementById('audio-player');
        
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
        
        // Voice recording events
        this.recordBtn.addEventListener('mousedown', () => this.startRecording());
        this.recordBtn.addEventListener('mouseup', () => this.stopRecording());
        this.recordBtn.addEventListener('mouseleave', () => this.stopRecording());
        this.recordBtn.addEventListener('touchstart', (e) => {
            e.preventDefault();
            this.startRecording();
        });
        this.recordBtn.addEventListener('touchend', (e) => {
            e.preventDefault();
            this.stopRecording();
        });
        
        // Control panel events
        this.personaSelect.addEventListener('change', () => this.changePersona());
        this.volumeSlider.addEventListener('input', () => this.updateVolume());
        this.autoPlayToggle.addEventListener('click', () => this.toggleAutoPlay());
        this.newSessionBtn.addEventListener('click', () => this.createNewSession());
        this.clearChatBtn.addEventListener('click', () => this.clearChat());
        
        // Audio player events
        this.audioPlayer.addEventListener('loadstart', () => {
            console.log('Audio loading started');
        });
        
        this.audioPlayer.addEventListener('canplay', () => {
            console.log('Audio can play');
            if (this.autoPlay) {
                this.audioPlayer.play().catch(e => {
                    console.warn('Audio autoplay failed:', e);
                    this.showToast('Click to play audio response', 'error');
                });
            }
        });
        
        this.audioPlayer.addEventListener('error', (e) => {
            console.error('Audio playback error:', e);
            this.showToast('Audio playback failed', 'error');
        });
        
        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            // Ctrl+D for debug panel
            if (e.ctrlKey && e.key === 'd') {
                e.preventDefault();
                this.toggleDebugPanel();
            }
            
            // Space bar for recording (when not typing)
            if (e.code === 'Space' && document.activeElement !== this.textInput) {
                if (!this.isRecording) {
                    e.preventDefault();
                    this.startRecording();
                }
            }
        });
        
        document.addEventListener('keyup', (e) => {
            if (e.code === 'Space' && this.isRecording) {
                e.preventDefault();
                this.stopRecording();
            }
        });
    }

    initializeWebSocket() {
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const wsUrl = `${protocol}//${window.location.host}`;
        
        console.log('Connecting to WebSocket:', wsUrl);
        this.ws = new WebSocket(wsUrl);
        
        this.ws.onopen = () => {
            console.log('WebSocket connected');
            this.updateConnectionStatus(true);
            this.createNewSession();
        };
        
        this.ws.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);
                this.handleWebSocketMessage(data);
            } catch (error) {
                console.error('Error parsing WebSocket message:', error);
            }
        };
        
        this.ws.onclose = () => {
            console.log('WebSocket disconnected');
            this.updateConnectionStatus(false);
            this.disableControls();
            
            // Attempt to reconnect after 3 seconds
            setTimeout(() => {
                if (!this.ws || this.ws.readyState === WebSocket.CLOSED) {
                    console.log('Attempting to reconnect...');
                    this.initializeWebSocket();
                }
            }, 3000);
        };
        
        this.ws.onerror = (error) => {
            console.error('WebSocket error:', error);
            this.showToast('Connection error occurred', 'error');
        };
    }

    handleWebSocketMessage(data) {
        console.log('Received WebSocket message:', data);
        
        switch (data.type) {
            case 'connected':
                this.showToast('Connected to Voice Agent', 'success');
                break;
                
            case 'session_created':
                this.sessionId = data.sessionId;
                this.updateSessionStatus();
                this.enableControls();
                this.showToast('New session created', 'success');
                break;
                
            case 'processing_result':
            case 'chat_response':
                this.handleChatResponse(data.result);
                break;
                
            case 'error':
                this.showToast(data.error || 'An error occurred', 'error');
                this.hideLoading();
                break;
        }
        
        this.updateDebugInfo();
    }

    async checkBrowserSupport() {
        let audioSupport = 'Unknown';
        
        try {
            if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                audioSupport = 'Not supported';
            } else {
                const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                stream.getTracks().forEach(track => track.stop());
                audioSupport = 'Supported';
            }
        } catch (error) {
            console.warn('Microphone access denied:', error);
            audioSupport = 'Access denied';
        }
        
        this.debugAudio.textContent = audioSupport;
        
        if (audioSupport !== 'Supported') {
            this.recordBtn.disabled = true;
            this.recordBtn.innerHTML = '<i class="fas fa-microphone-slash"></i> <span>Microphone Unavailable</span>';
            this.showToast('Microphone access is required for voice features', 'error');
        }
    }

    async createNewSession() {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify({
                type: 'create_session',
                data: { userId: 'user-' + Date.now() }
            }));
            
            // Load personas when session is created
            this.loadPersonas();
        }
    }

    async sendTextMessage() {
        const message = this.textInput.value.trim();
        if (!message || !this.sessionId) return;
        
        // Add user message to chat
        this.addMessage('user', message);
        this.textInput.value = '';
        
        // Show loading
        this.showLoading('Processing your message...');
        
        // Send via WebSocket or HTTP
        const startTime = Date.now();
        
        try {
            if (this.ws && this.ws.readyState === WebSocket.OPEN) {
                this.ws.send(JSON.stringify({
                    type: 'text_message',
                    sessionId: this.sessionId,
                    data: { message: message }
                }));
            } else {
                // Fallback to HTTP API
                const response = await fetch('/api/chat', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ sessionId: this.sessionId, message: message })
                });
                
                const result = await response.json();
                this.handleChatResponse(result);
            }
            
            this.currentResponseTime = Date.now() - startTime;
        } catch (error) {
            console.error('Error sending message:', error);
            this.showToast('Failed to send message', 'error');
            this.hideLoading();
        }
    }

    async startRecording() {
        if (this.isRecording || !navigator.mediaDevices) return;
        
        try {
            console.log('Starting audio recording...');
            
            const stream = await navigator.mediaDevices.getUserMedia({ 
                audio: {
                    echoCancellation: true,
                    noiseSuppression: true,
                    autoGainControl: true
                }
            });
            
            this.mediaRecorder = new MediaRecorder(stream, {
                mimeType: MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/mp4'
            });
            
            this.audioChunks = [];
            this.isRecording = true;
            
            this.mediaRecorder.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    this.audioChunks.push(event.data);
                }
            };
            
            this.mediaRecorder.onstop = () => {
                this.processRecording();
            };
            
            this.mediaRecorder.start();
            this.updateRecordingUI(true);
            
        } catch (error) {
            console.error('Error starting recording:', error);
            this.showToast('Unable to access microphone', 'error');
            this.isRecording = false;
        }
    }

    stopRecording() {
        if (!this.isRecording || !this.mediaRecorder) return;
        
        console.log('Stopping audio recording...');
        this.mediaRecorder.stop();
        this.mediaRecorder.stream.getTracks().forEach(track => track.stop());
        this.isRecording = false;
        this.updateRecordingUI(false);
    }

    async processRecording() {
        if (this.audioChunks.length === 0) return;
        
        try {
            console.log('Processing recorded audio...');
            this.showLoading('Transcribing your message...');
            
            const audioBlob = new Blob(this.audioChunks, { 
                type: this.mediaRecorder.mimeType 
            });
            
            const formData = new FormData();
            formData.append('audio', audioBlob, 'recording.webm');
            formData.append('sessionId', this.sessionId);
            formData.append('language', this.languageSelect.value);
            
            const startTime = Date.now();
            const response = await fetch('/api/process-audio', {
                method: 'POST',
                body: formData
            });
            
            const result = await response.json();
            this.currentResponseTime = Date.now() - startTime;
            
            if (result.success) {
                this.handleAudioProcessingResult(result);
            } else {
                throw new Error(result.error || 'Audio processing failed');
            }
            
        } catch (error) {
            console.error('Error processing audio:', error);
            this.showToast(error.message || 'Failed to process audio', 'error');
        } finally {
            this.hideLoading();
            this.audioChunks = [];
        }
    }

    handleAudioProcessingResult(result) {
        // Add user message (transcription)
        if (result.transcription) {
            this.addMessage('user', result.transcription);
        }
        
        // Handle the chat response
        this.handleChatResponse(result);
    }

    handleChatResponse(result) {
        this.hideLoading();
        
        if (!result.success) {
            this.showToast(result.error || 'Failed to get response', 'error');
            return;
        }
        
        // Add assistant message
        if (result.response) {
            this.addMessage('assistant', result.response, result.audio);
        }
        
        // Handle audio playback
        if (result.audio && result.audio.success) {
            this.playAudioResponse(result.audio);
        } else if (result.audio && result.audio.clientSide) {
            // Use browser's speech synthesis as fallback
            this.speakText(result.response);
        }
    }

    async playAudioResponse(audioData) {
        try {
            if (audioData.audioUrl) {
                console.log('Playing audio response:', audioData.audioUrl);
                this.audioPlayer.volume = this.volume;
                this.audioPlayer.src = audioData.audioUrl;
                
                if (this.autoPlay) {
                    await this.audioPlayer.play();
                }
            }
        } catch (error) {
            console.error('Error playing audio response:', error);
            // Fallback to text-to-speech
            if (audioData.text) {
                this.speakText(audioData.text);
            }
        }
    }

    speakText(text) {
        if (!this.speechSynthesis || !text) return;
        
        console.log('Using browser TTS for:', text);
        
        // Cancel any ongoing speech
        this.speechSynthesis.cancel();
        
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.volume = this.volume;
        utterance.rate = 0.9;
        utterance.pitch = 1.0;
        
        // Try to use a more natural voice if available
        const voices = this.speechSynthesis.getVoices();
        const preferredVoice = voices.find(voice => 
            voice.lang.startsWith('en') && voice.name.includes('Google')
        ) || voices.find(voice => voice.lang.startsWith('en'));
        
        if (preferredVoice) {
            utterance.voice = preferredVoice;
        }
        
        utterance.onerror = (error) => {
            console.error('Speech synthesis error:', error);
        };
        
        if (this.autoPlay) {
            this.speechSynthesis.speak(utterance);
        }
    }

    addMessage(role, content, audioData = null) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${role}`;
        
        const avatarDiv = document.createElement('div');
        avatarDiv.className = 'message-avatar';
        avatarDiv.innerHTML = role === 'user' ? '<i class="fas fa-user"></i>' : '<i class="fas fa-robot"></i>';
        
        const contentDiv = document.createElement('div');
        contentDiv.className = 'message-content';
        contentDiv.textContent = content;
        
        // Add action buttons for assistant messages
        if (role === 'assistant') {
            const actionsDiv = document.createElement('div');
            actionsDiv.className = 'message-actions';
            
            // Play button
            if (audioData) {
                const playBtn = document.createElement('button');
                playBtn.innerHTML = '<i class="fas fa-play"></i> Play';
                playBtn.onclick = () => this.playAudioResponse(audioData);
                actionsDiv.appendChild(playBtn);
            }
            
            // Speak button (fallback TTS)
            const speakBtn = document.createElement('button');
            speakBtn.innerHTML = '<i class="fas fa-volume-up"></i> Speak';
            speakBtn.onclick = () => this.speakText(content);
            actionsDiv.appendChild(speakBtn);
            
            contentDiv.appendChild(actionsDiv);
        }
        
        messageDiv.appendChild(avatarDiv);
        messageDiv.appendChild(contentDiv);
        
        // Remove welcome message if it exists
        const welcomeMessage = this.chatMessages.querySelector('.welcome-message');
        if (welcomeMessage) {
            welcomeMessage.remove();
        }
        
        this.chatMessages.appendChild(messageDiv);
        this.chatMessages.scrollTop = this.chatMessages.scrollHeight;
    }

    updateRecordingUI(recording) {
        if (recording) {
            this.recordBtn.classList.add('recording');
            this.recordBtn.innerHTML = '<i class="fas fa-stop"></i> <span>Release to Stop</span>';
            this.recordingIndicator.classList.add('active');
        } else {
            this.recordBtn.classList.remove('recording');
            this.recordBtn.innerHTML = '<i class="fas fa-microphone"></i> <span>Press to Talk</span>';
            this.recordingIndicator.classList.remove('active');
        }
    }

    updateConnectionStatus(connected) {
        if (connected) {
            this.connectionStatus.innerHTML = '<i class="fas fa-circle"></i> Connected';
            this.connectionStatus.classList.add('connected');
            this.connectionStatus.classList.remove('disconnected');
        } else {
            this.connectionStatus.innerHTML = '<i class="fas fa-circle"></i> Disconnected';
            this.connectionStatus.classList.add('disconnected');
            this.connectionStatus.classList.remove('connected');
        }
    }

    updateSessionStatus() {
        if (this.sessionId) {
            this.sessionStatus.innerHTML = `<i class="fas fa-user"></i> Session Active`;
        } else {
            this.sessionStatus.innerHTML = '<i class="fas fa-user"></i> No Session';
        }
    }

    enableControls() {
        this.textInput.disabled = false;
        this.sendTextBtn.disabled = false;
        this.recordBtn.disabled = false;
        this.newSessionBtn.disabled = false;
        this.clearChatBtn.disabled = false;
    }

    disableControls() {
        this.textInput.disabled = true;
        this.sendTextBtn.disabled = true;
        this.recordBtn.disabled = true;
        this.newSessionBtn.disabled = true;
        this.clearChatBtn.disabled = true;
    }

    updateVolume() {
        this.volume = parseFloat(this.volumeSlider.value);
        this.volumeValue.textContent = Math.round(this.volume * 100) + '%';
        this.audioPlayer.volume = this.volume;
    }

    toggleAutoPlay() {
        this.autoPlay = !this.autoPlay;
        this.autoPlayToggle.setAttribute('data-enabled', this.autoPlay);
        this.autoPlayToggle.innerHTML = this.autoPlay ? 
            '<i class="fas fa-play"></i> Auto-play: ON' : 
            '<i class="fas fa-pause"></i> Auto-play: OFF';
    }

    clearChat() {
        this.chatMessages.innerHTML = `
            <div class="welcome-message">
                <i class="fas fa-robot"></i>
                <h3>Chat Cleared!</h3>
                <p>Start a new conversation by typing or speaking.</p>
            </div>
        `;
        this.showToast('Chat cleared', 'success');
    }

    showLoading(text = 'Processing...') {
        this.loadingText.textContent = text;
        this.loadingOverlay.classList.add('active');
    }

    hideLoading() {
        this.loadingOverlay.classList.remove('active');
    }

    showToast(message, type = 'success') {
        const toast = type === 'error' ? this.errorToast : this.successToast;
        const messageElement = type === 'error' ? this.errorMessage : this.successMessage;
        
        messageElement.textContent = message;
        toast.classList.add('active');
        
        setTimeout(() => {
            toast.classList.remove('active');
        }, 4000);
    }

    toggleDebugPanel() {
        this.debugPanel.classList.toggle('active');
    }

    updateDebugInfo() {
        this.debugConnection.textContent = this.ws?.readyState === WebSocket.OPEN ? 'Connected' : 'Disconnected';
        this.debugSession.textContent = this.sessionId || 'None';
        this.debugResponseTime.textContent = this.currentResponseTime ? `${this.currentResponseTime}ms` : 'N/A';
    }

    // ========== PERSONA METHODS ==========

    async loadPersonas() {
        try {
            const response = await fetch('/api/personas');
            const result = await response.json();
            
            if (result.success) {
                this.populatePersonaSelector(result.personas);
                this.personaSelect.disabled = false;
            } else {
                console.error('Failed to load personas:', result.error);
            }
        } catch (error) {
            console.error('Error loading personas:', error);
        }
    }

    populatePersonaSelector(personas) {
        // Clear existing options except default
        this.personaSelect.innerHTML = '';
        
        // Add personas to selector
        Object.entries(personas).forEach(([id, persona]) => {
            const option = document.createElement('option');
            option.value = id;
            option.textContent = `${persona.emoji} ${persona.name}`;
            this.personaSelect.appendChild(option);
        });
        
        // Store personas data for preview updates
        this.personas = personas;
        
        // Update initial preview
        this.updatePersonaPreview();
    }

    async changePersona() {
        const selectedPersonaId = this.personaSelect.value;
        
        if (!selectedPersonaId || !this.sessionId) return;
        
        try {
            this.showLoading('Switching persona...');
            
            const response = await fetch(`/api/session/${this.sessionId}/persona`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ personaId: selectedPersonaId })
            });
            
            const result = await response.json();
            
            if (result.success) {
                this.updatePersonaPreview();
                
                // Show greeting from new persona
                if (result.greeting) {
                    this.addMessage('assistant', result.greeting);
                    this.speakText(result.greeting);
                }
                
                this.showToast(`Switched to ${this.personas[selectedPersonaId].name}`, 'success');
            } else {
                throw new Error(result.error || 'Failed to change persona');
            }
        } catch (error) {
            console.error('Error changing persona:', error);
            this.showToast(error.message || 'Failed to change persona', 'error');
        } finally {
            this.hideLoading();
        }
    }

    updatePersonaPreview() {
        const selectedPersonaId = this.personaSelect.value;
        
        if (selectedPersonaId && this.personas && this.personas[selectedPersonaId]) {
            const persona = this.personas[selectedPersonaId];
            const descriptionElement = this.personaPreview.querySelector('.persona-description');
            
            if (descriptionElement) {
                descriptionElement.textContent = persona.description;
            }
        }
    }

    getPersonaClass(personaId) {
        // Map persona IDs to CSS classes
        const personaClasses = {
            'pirate': 'pirate',
            'cowboy': 'cowboy', 
            'robot': 'robot',
            'wizard': 'wizard',
            'surfer': 'surfer',
            'detective': 'detective',
            'chef': 'chef'
        };
        
        return personaClasses[personaId] || '';
    }
}

// Global function for toast close buttons
function hideToast(toastId) {
    document.getElementById(toastId).classList.remove('active');
}

// Initialize the voice agent when the page loads
document.addEventListener('DOMContentLoaded', () => {
    console.log('Initializing Voice Agent Client...');
    window.voiceAgent = new VoiceAgentClient();
    
    // Load available voices after speech synthesis is ready
    if ('speechSynthesis' in window) {
        window.speechSynthesis.onvoiceschanged = () => {
            console.log('Speech synthesis voices loaded');
        };
    }
});

// Handle page visibility changes
document.addEventListener('visibilitychange', () => {
    if (document.hidden && window.voiceAgent?.isRecording) {
        window.voiceAgent.stopRecording();
    }
});

// Handle before page unload
window.addEventListener('beforeunload', () => {
    if (window.voiceAgent?.ws) {
        window.voiceAgent.ws.close();
    }
});
