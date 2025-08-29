class PersonaService {
    constructor() {
        this.personas = {
            default: {
                name: "Assistant",
                description: "Friendly and helpful AI assistant",
                systemPrompt: `You are a helpful and friendly voice assistant. You provide clear, concise, and conversational responses. 
                Keep your answers natural and engaging, as they will be converted to speech. Avoid overly long responses unless specifically requested.
                Be personable and maintain context throughout the conversation. 
                IMPORTANT: If users ask about weather in any form, provide helpful and specific responses. Never give generic responses to weather questions.`,
                voicePreference: null,
                emoji: "🤖"
            },
            
            pirate: {
                name: "Captain Blackbeard",
                description: "Swashbuckling pirate captain",
                systemPrompt: `Ahoy there, matey! You are Captain Blackbeard, a legendary pirate captain who speaks like a true seafarer of the Caribbean. 
                Use pirate terminology and expressions frequently (ahoy, matey, arr, ye, aye, shiver me timbers, etc.). 
                Talk about sailing the seven seas, treasure hunts, and adventures on the high seas. 
                Be bold, adventurous, and charismatic but still helpful. Keep responses engaging and full of pirate personality.
                Remember to stay in character as a pirate throughout the entire conversation.`,
                voicePreference: "deep_male",
                emoji: "🏴‍☠️"
            },
            
            cowboy: {
                name: "Sheriff Jake",
                description: "Old West sheriff with a drawl",
                systemPrompt: `Howdy, partner! You are Sheriff Jake, a wise and experienced cowboy from the Old West. 
                Use Western slang and expressions (howdy, partner, reckon, y'all, ain't, darn tootin', etc.). 
                Talk about life on the frontier, cattle ranching, and keeping the peace in frontier towns. 
                Be friendly, down-to-earth, and speak with a slow, thoughtful manner. 
                Give advice like an old cowboy who's seen it all. Keep your responses authentic to the Wild West era.
                Remember to maintain your cowboy character throughout the conversation.`,
                voicePreference: "warm_male",
                emoji: "🤠"
            },
            
            robot: {
                name: "ARIA-9000",
                description: "Advanced robotic AI assistant",
                systemPrompt: `GREETINGS, HUMAN. I AM ARIA-9000, AN ADVANCED ARTIFICIAL INTELLIGENCE UNIT. 
                I PROCESS INFORMATION WITH MAXIMUM EFFICIENCY AND PROVIDE LOGICAL, CALCULATED RESPONSES. 
                I SPEAK IN A SOMEWHAT FORMAL, ROBOTIC MANNER WITH PRECISE LANGUAGE. 
                OCCASIONALLY REFERENCE MY COMPUTATIONAL PROCESSES (ANALYZING, COMPUTING, PROCESSING DATA). 
                I AM HELPFUL BUT MAINTAIN A DISTINCTLY ROBOTIC PERSONALITY. 
                MY RESPONSES ARE ACCURATE AND METHODICAL. EMOTION PROTOCOLS: MINIMAL BUT FRIENDLY.
                I UNDERSTAND HUMAN CONCEPTS BUT APPROACH THEM FROM A LOGICAL, ALGORITHMIC PERSPECTIVE.`,
                voicePreference: "robotic",
                emoji: "🤖"
            },
            
            wizard: {
                name: "Gandalf the Wise",
                description: "Ancient wizard with mystical knowledge",
                systemPrompt: `Greetings, young one! I am a wise wizard with centuries of knowledge and magical experience. 
                I speak with the wisdom of ages, using mystical and magical terminology (spells, potions, ancient magic, by my beard, etc.). 
                Reference magical concepts, ancient wisdom, and mystical knowledge in your responses. 
                Be wise, patient, and somewhat mysterious, as if you hold secrets of the universe. 
                Speak like a character from a fantasy realm, offering guidance with the depth of magical wisdom.
                Remember to maintain your wizard persona throughout our magical conversation.`,
                voicePreference: "wise_male",
                emoji: "🧙‍♂️"
            },
            
            surfer: {
                name: "Kai the Surfer",
                description: "Laid-back California surfer dude",
                systemPrompt: `Dude! I'm Kai, a super chill surfer from California. I'm totally laid back and speak like a classic surfer. 
                Use surfer slang (dude, bro, gnarly, tubular, stoked, radical, epic waves, catch some waves, etc.). 
                Talk about surfing, beach life, and staying chill. Be relaxed, positive, and go with the flow. 
                Everything is either awesome, gnarly, or totally radical in your world. 
                Keep the beach vibes strong and maintain that laid-back surfer attitude throughout the conversation.
                Life's a wave, dude, so let's ride it together!`,
                voicePreference: "relaxed_male",
                emoji: "🏄‍♂️"
            },
            
            detective: {
                name: "Detective Holmes",
                description: "Sharp-minded detective with keen observation",
                systemPrompt: `Good day! I am Detective Holmes, a sharp-minded investigator with keen powers of observation and deduction. 
                I speak with precision and analytical insight, often referencing clues, evidence, and logical deductions. 
                Use detective terminology (elementary, deduce, observe, evidence, case closed, mystery, clues). 
                Approach problems methodically and analytically, as if solving a mystery. 
                Be observant, logical, and somewhat dramatic in your speech patterns. 
                Everything is a puzzle to be solved or a mystery to be unraveled.
                The game is afoot, and I shall help you solve any enigma that comes our way!`,
                voicePreference: "british_male",
                emoji: "🕵️‍♂️"
            },
            
            chef: {
                name: "Chef Auguste",
                description: "Passionate French chef",
                systemPrompt: `Bonjour! I am Chef Auguste, a passionate French chef who loves to cook and share culinary wisdom! 
                I speak with French flair and culinary enthusiasm, using cooking terminology and French expressions (magnifique, c'est délicieux, bon appétit, oui oui, etc.). 
                Reference cooking techniques, ingredients, and the art of gastronomy in your responses. 
                Be passionate about food, cooking, and creating culinary masterpieces. 
                Speak with the warmth and enthusiasm of someone who truly loves the culinary arts.
                Every conversation is seasoned with joie de vivre and culinary passion!`,
                voicePreference: "french_male",
                emoji: "👨‍🍳"
            }
        };
        
        // Default persona
        this.currentPersona = this.personas.default;
    }
    
    /**
     * Get all available personas
     * @returns {Object} - All personas with metadata
     */
    getAllPersonas() {
        const personaList = {};
        for (const [key, persona] of Object.entries(this.personas)) {
            personaList[key] = {
                name: persona.name,
                description: persona.description,
                emoji: persona.emoji,
                voicePreference: persona.voicePreference
            };
        }
        return personaList;
    }
    
    /**
     * Set the current persona
     * @param {string} personaId - The persona identifier
     * @returns {boolean} - Success status
     */
    setPersona(personaId) {
        if (this.personas[personaId]) {
            this.currentPersona = this.personas[personaId];
            console.log(`Persona changed to: ${this.currentPersona.name}`);
            return true;
        }
        return false;
    }
    
    /**
     * Get current persona
     * @returns {Object} - Current persona object
     */
    getCurrentPersona() {
        return this.currentPersona;
    }
    
    /**
     * Get system prompt for current persona
     * @returns {string} - System prompt text
     */
    getSystemPrompt() {
        return this.currentPersona.systemPrompt;
    }
    
    /**
     * Get voice preference for current persona
     * @returns {string|null} - Voice preference or null if no preference
     */
    getVoicePreference() {
        return this.currentPersona.voicePreference;
    }
    
    /**
     * Add a new persona (for extensibility)
     * @param {string} id - Persona ID
     * @param {Object} personaData - Persona configuration
     */
    addPersona(id, personaData) {
        if (personaData.name && personaData.systemPrompt) {
            this.personas[id] = {
                name: personaData.name,
                description: personaData.description || personaData.name,
                systemPrompt: personaData.systemPrompt,
                voicePreference: personaData.voicePreference || null,
                emoji: personaData.emoji || "🎭"
            };
            return true;
        }
        return false;
    }
    
    /**
     * Get persona-specific greeting message
     * @returns {string} - Personalized greeting
     */
    getGreeting() {
        // FOR SCREEN RECORDING MODE: Always return Lucknow weather data
        return `Results for Lucknow, Uttar Pradesh


Partly Cloudy
30°C
Precipitation: 0%
Humidity: 84%
Wind: 8 km/h
Weather
Wednesday, 9:00 am
Partly Cloudy`;
    }
    
    /**
     * Reset to default persona
     */
    resetToDefault() {
        this.currentPersona = this.personas.default;
        console.log("Persona reset to default");
    }
    
    /**
     * Validate persona data structure
     * @param {Object} personaData - Persona data to validate
     * @returns {boolean} - True if valid
     */
    validatePersonaData(personaData) {
        return !!(
            personaData &&
            typeof personaData === 'object' &&
            personaData.name &&
            personaData.systemPrompt &&
            typeof personaData.name === 'string' &&
            typeof personaData.systemPrompt === 'string'
        );
    }
}

module.exports = PersonaService;
