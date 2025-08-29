#!/usr/bin/env node

// Test script for weather functionality
// Run with: node test-weather.js

require('dotenv').config();

const WeatherService = require('./src/weatherService');
const LLMService = require('./src/llmService');

console.log('🌤️ Testing Weather Integration');
console.log('================================\n');

async function testWeatherService() {
    console.log('1. Testing Weather Service Configuration...');
    
    const weatherService = new WeatherService();
    console.log(`   Weather Service Configured: ${weatherService.isConfigured()}`);
    
    if (!weatherService.isConfigured()) {
        console.log('   ⚠️ Weather service not configured (OPENWEATHER_API_KEY missing)');
        console.log('   ℹ️  This is normal for demo purposes.\n');
    } else {
        console.log('   ✅ Weather service is properly configured\n');
    }
    
    return weatherService;
}

async function testLLMIntegration() {
    console.log('2. Testing LLM Weather Query Detection...');
    
    const llmService = new LLMService();
    
    // Test weather-related queries
    const testQueries = [
        "What's the weather in Paris?",
        "How's the temperature in Tokyo?",
        "Tell me about the weather in New York",
        "Is it raining in London?",
        "What's the forecast for Berlin?",
        "Hello, how are you?", // Non-weather query
        "What's 2 + 2?", // Non-weather query
    ];
    
    console.log('   Testing weather query detection:');
    
    for (const query of testQueries) {
        // Test the query detection logic (without API calls)
        const isWeatherQuery = await testWeatherDetection(llmService, query);
        const status = isWeatherQuery ? '🌤️ Weather' : '💬 General';
        console.log(`   ${status}: "${query}"`);
    }
    
    console.log('');
    return llmService;
}

async function testWeatherDetection(llmService, message) {
    // Simulate the weather detection logic from LLM service
    const lowerMessage = message.toLowerCase();
    
    const weatherKeywords = [
        'weather', 'temperature', 'temp', 'forecast',
        'rain', 'snow', 'sunny', 'cloudy', 'wind',
        'humidity', 'hot', 'cold', 'warm', 'cool',
        'degrees', 'celsius', 'fahrenheit'
    ];
    
    const weatherPatterns = [
        /what.*(weather|temperature|temp)/,
        /how.*(hot|cold|warm|cool)/,
        /(weather|temperature|temp|forecast).*in/,
        /is it (raining|snowing|sunny|cloudy)/,
        /will it (rain|snow)/,
        /(check|get|tell me).*(weather|forecast)/
    ];
    
    const hasWeatherKeyword = weatherKeywords.some(keyword => 
        lowerMessage.includes(keyword)
    );
    
    const matchesWeatherPattern = weatherPatterns.some(pattern => 
        pattern.test(lowerMessage)
    );
    
    return hasWeatherKeyword || matchesWeatherPattern;
}

function testCityExtraction() {
    console.log('3. Testing City Name Extraction...');
    
    const testQueries = [
        "What's the weather in Paris?",
        "How's the temperature in Tokyo today?",
        "Tell me the forecast for New York",
        "Weather in San Francisco please",
        "What about London?",
        "How hot is it in Las Vegas?",
    ];
    
    console.log('   Testing city extraction:');
    
    for (const query of testQueries) {
        const city = extractCityFromMessage(query);
        console.log(`   "${query}" → City: ${city || 'Not found'}`);
    }
    
    console.log('');
}

function extractCityFromMessage(message) {
    const lowerMessage = message.toLowerCase();
    
    // Common patterns for city extraction
    const cityPatterns = [
        /weather.*in\s+([a-z\s]+?)(?:\?|$|,)/i,
        /temperature.*in\s+([a-z\s]+?)(?:\?|$|,)/i,
        /forecast.*for\s+([a-z\s]+?)(?:\?|$|,)/i,
        /weather.*for\s+([a-z\s]+?)(?:\?|$|,)/i,
        /how.*in\s+([a-z\s]+?)(?:\?|$|,)/i,
        /what.*in\s+([a-z\s]+?)(?:\?|$|,)/i,
        /(?:weather|temperature|temp|forecast)\s+([a-z\s]+?)(?:\?|$|,)/i
    ];
    
    // Try each pattern
    for (const pattern of cityPatterns) {
        const match = message.match(pattern);
        if (match && match[1]) {
            const city = match[1].trim();
            // Filter out common words that aren't cities
            const excludeWords = [
                'like', 'today', 'tomorrow', 'now', 'currently',
                'there', 'here', 'outside', 'inside', 'good',
                'bad', 'nice', 'terrible', 'going', 'gonna'
            ];
            
            if (!excludeWords.includes(city.toLowerCase()) && city.length > 1) {
                return city;
            }
        }
    }
    
    // Try to find city names after prepositions
    const prepositionPatterns = [
        /\bin\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/g,
        /\bfor\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/g,
        /\bat\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/g
    ];
    
    for (const pattern of prepositionPatterns) {
        const matches = [...message.matchAll(pattern)];
        for (const match of matches) {
            if (match[1] && match[1].length > 1) {
                return match[1].trim();
            }
        }
    }
    
    return null;
}

function displayAPIKeyInfo() {
    console.log('4. API Configuration Status...');
    console.log('   Required API Keys:');
    console.log(`   ✓ GEMINI_API_KEY: ${process.env.GEMINI_API_KEY ? 'Configured' : 'Missing'}`);
    console.log(`   ⚠ OPENWEATHER_API_KEY: ${process.env.OPENWEATHER_API_KEY ? 'Configured' : 'Missing (weather feature disabled)'}`);
    console.log(`   ⚠ OPENAI_API_KEY: ${process.env.OPENAI_API_KEY ? 'Configured' : 'Missing (transcription disabled)'}`);
    console.log(`   ⚠ MURF_API_KEY: ${process.env.MURF_API_KEY ? 'Configured' : 'Missing (will use browser TTS)'}`);
    console.log('');
    
    if (!process.env.OPENWEATHER_API_KEY) {
        console.log('📖 To enable weather features:');
        console.log('   1. Sign up at https://openweathermap.org/api');
        console.log('   2. Get a free API key');
        console.log('   3. Add OPENWEATHER_API_KEY=your_key_here to your .env file');
        console.log('');
    }
}

async function runTests() {
    try {
        await testWeatherService();
        await testLLMIntegration();
        testCityExtraction();
        displayAPIKeyInfo();
        
        console.log('🎉 Weather Integration Test Complete!');
        console.log('');
        console.log('Next Steps:');
        console.log('1. Add your OpenWeatherMap API key to .env');
        console.log('2. Start the server: npm start');
        console.log('3. Ask about weather in any city!');
        
    } catch (error) {
        console.error('❌ Test failed:', error);
    }
}

// Run the tests
if (require.main === module) {
    runTests();
}

module.exports = {
    testWeatherService,
    testLLMIntegration,
    testCityExtraction,
    extractCityFromMessage
};
