const fs = require('fs-extra');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

class ChatHistoryService {
    constructor() {
        this.historyDir = process.env.CHAT_HISTORY_DIR || './logs/chat_history';
        this.ensureHistoryDirectory();
        this.activeSessions = new Map(); // In-memory cache for active sessions
    }

    /**
     * Ensure the chat history directory exists
     */
    async ensureHistoryDirectory() {
        try {
            await fs.ensureDir(this.historyDir);
        } catch (error) {
            console.error('Error creating history directory:', error);
        }
    }

    /**
     * Create a new chat session
     * @param {string} userId - Optional user identifier
     * @returns {string} - Session ID
     */
    createSession(userId = null) {
        const sessionId = uuidv4();
        const session = {
            sessionId,
            userId,
            messages: [],
            createdAt: new Date().toISOString(),
            lastActivity: new Date().toISOString()
        };
        
        this.activeSessions.set(sessionId, session);
        console.log(`Created new chat session: ${sessionId}`);
        
        return sessionId;
    }

    /**
     * Add a message to the chat history
     * @param {string} sessionId - Session identifier
     * @param {string} role - Message role ('user' or 'assistant')
     * @param {string} content - Message content
     * @param {Object} metadata - Additional metadata (transcription time, audio duration, etc.)
     */
    async addMessage(sessionId, role, content, metadata = {}) {
        try {
            let session = this.activeSessions.get(sessionId);
            
            if (!session) {
                // Try to load from file
                session = await this.loadSession(sessionId);
                if (!session) {
                    throw new Error(`Session ${sessionId} not found`);
                }
            }

            const message = {
                id: uuidv4(),
                role,
                content,
                timestamp: new Date().toISOString(),
                metadata
            };

            session.messages.push(message);
            session.lastActivity = new Date().toISOString();
            
            // Update in-memory cache
            this.activeSessions.set(sessionId, session);
            
            // Save to file
            await this.saveSession(session);
            
            console.log(`Added ${role} message to session ${sessionId}`);
            
            return message.id;
        } catch (error) {
            console.error('Error adding message:', error);
            throw error;
        }
    }

    /**
     * Get conversation history for a session
     * @param {string} sessionId - Session identifier
     * @param {number} limit - Maximum number of messages to return
     * @returns {Array} - Array of messages
     */
    async getHistory(sessionId, limit = null) {
        try {
            let session = this.activeSessions.get(sessionId);
            
            if (!session) {
                session = await this.loadSession(sessionId);
                if (!session) {
                    return [];
                }
                this.activeSessions.set(sessionId, session);
            }

            let messages = session.messages;
            
            if (limit && limit > 0) {
                messages = messages.slice(-limit);
            }

            // Return in OpenAI chat format
            return messages.map(msg => ({
                role: msg.role,
                content: msg.content
            }));
        } catch (error) {
            console.error('Error getting history:', error);
            return [];
        }
    }

    /**
     * Get full session data including metadata
     * @param {string} sessionId - Session identifier
     * @returns {Object|null} - Complete session data or null
     */
    async getFullSession(sessionId) {
        try {
            let session = this.activeSessions.get(sessionId);
            
            if (!session) {
                session = await this.loadSession(sessionId);
                if (session) {
                    this.activeSessions.set(sessionId, session);
                }
            }

            return session;
        } catch (error) {
            console.error('Error getting full session:', error);
            return null;
        }
    }

    /**
     * Save session to file
     * @param {Object} session - Session data to save
     */
    async saveSession(session) {
        try {
            const filename = `${session.sessionId}.json`;
            const filepath = path.join(this.historyDir, filename);
            await fs.writeJson(filepath, session, { spaces: 2 });
        } catch (error) {
            console.error('Error saving session:', error);
        }
    }

    /**
     * Load session from file
     * @param {string} sessionId - Session identifier
     * @returns {Object|null} - Session data or null
     */
    async loadSession(sessionId) {
        try {
            const filename = `${sessionId}.json`;
            const filepath = path.join(this.historyDir, filename);
            
            if (await fs.pathExists(filepath)) {
                return await fs.readJson(filepath);
            }
            
            return null;
        } catch (error) {
            console.error('Error loading session:', error);
            return null;
        }
    }

    /**
     * List all session IDs
     * @returns {Array<string>} - Array of session IDs
     */
    async listSessions() {
        try {
            const files = await fs.readdir(this.historyDir);
            return files
                .filter(file => file.endsWith('.json'))
                .map(file => file.replace('.json', ''));
        } catch (error) {
            console.error('Error listing sessions:', error);
            return [];
        }
    }

    /**
     * Delete a session
     * @param {string} sessionId - Session identifier
     * @returns {boolean} - True if deleted successfully
     */
    async deleteSession(sessionId) {
        try {
            // Remove from memory
            this.activeSessions.delete(sessionId);
            
            // Remove from file
            const filename = `${sessionId}.json`;
            const filepath = path.join(this.historyDir, filename);
            
            if (await fs.pathExists(filepath)) {
                await fs.remove(filepath);
            }
            
            console.log(`Deleted session: ${sessionId}`);
            return true;
        } catch (error) {
            console.error('Error deleting session:', error);
            return false;
        }
    }

    /**
     * Clean up old sessions (older than specified days)
     * @param {number} daysOld - Number of days to keep sessions
     * @returns {number} - Number of sessions deleted
     */
    async cleanupOldSessions(daysOld = 30) {
        try {
            const sessions = await this.listSessions();
            let deletedCount = 0;
            const cutoffDate = new Date();
            cutoffDate.setDate(cutoffDate.getDate() - daysOld);

            for (const sessionId of sessions) {
                const session = await this.loadSession(sessionId);
                if (session) {
                    const lastActivity = new Date(session.lastActivity);
                    if (lastActivity < cutoffDate) {
                        await this.deleteSession(sessionId);
                        deletedCount++;
                    }
                }
            }

            console.log(`Cleaned up ${deletedCount} old sessions`);
            return deletedCount;
        } catch (error) {
            console.error('Error cleaning up sessions:', error);
            return 0;
        }
    }

    /**
     * Get session statistics
     * @param {string} sessionId - Session identifier
     * @returns {Object} - Session statistics
     */
    async getSessionStats(sessionId) {
        const session = await this.getFullSession(sessionId);
        
        if (!session) {
            return null;
        }

        const userMessages = session.messages.filter(msg => msg.role === 'user');
        const assistantMessages = session.messages.filter(msg => msg.role === 'assistant');
        
        return {
            sessionId: session.sessionId,
            totalMessages: session.messages.length,
            userMessages: userMessages.length,
            assistantMessages: assistantMessages.length,
            createdAt: session.createdAt,
            lastActivity: session.lastActivity,
            duration: this.calculateSessionDuration(session.createdAt, session.lastActivity)
        };
    }

    /**
     * Calculate session duration in minutes
     * @param {string} startTime - ISO date string
     * @param {string} endTime - ISO date string
     * @returns {number} - Duration in minutes
     */
    calculateSessionDuration(startTime, endTime) {
        const start = new Date(startTime);
        const end = new Date(endTime);
        return Math.round((end - start) / (1000 * 60)); // Convert to minutes
    }

    /**
     * Export session to different formats
     * @param {string} sessionId - Session identifier
     * @param {string} format - Export format ('json', 'text', 'csv')
     * @returns {string} - Exported data
     */
    async exportSession(sessionId, format = 'json') {
        const session = await this.getFullSession(sessionId);
        
        if (!session) {
            throw new Error(`Session ${sessionId} not found`);
        }

        switch (format.toLowerCase()) {
            case 'json':
                return JSON.stringify(session, null, 2);
            
            case 'text':
                return this.formatSessionAsText(session);
            
            case 'csv':
                return this.formatSessionAsCSV(session);
            
            default:
                throw new Error(`Unsupported export format: ${format}`);
        }
    }

    /**
     * Format session as readable text
     * @param {Object} session - Session data
     * @returns {string} - Formatted text
     */
    formatSessionAsText(session) {
        let text = `Chat Session: ${session.sessionId}\n`;
        text += `Created: ${session.createdAt}\n`;
        text += `Last Activity: ${session.lastActivity}\n`;
        text += `Total Messages: ${session.messages.length}\n\n`;

        for (const message of session.messages) {
            const timestamp = new Date(message.timestamp).toLocaleString();
            const role = message.role === 'user' ? 'User' : 'Assistant';
            text += `[${timestamp}] ${role}: ${message.content}\n\n`;
        }

        return text;
    }

    /**
     * Format session as CSV
     * @param {Object} session - Session data
     * @returns {string} - CSV formatted data
     */
    formatSessionAsCSV(session) {
        let csv = 'Timestamp,Role,Content\n';
        
        for (const message of session.messages) {
            const timestamp = message.timestamp;
            const role = message.role;
            const content = message.content.replace(/"/g, '""'); // Escape quotes
            csv += `"${timestamp}","${role}","${content}"\n`;
        }

        return csv;
    }
}

module.exports = ChatHistoryService;
