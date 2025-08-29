#!/usr/bin/env node

// Live weather API test
require('dotenv').config();

const MultiProviderWeatherService = require('./src/weatherServiceMulti');

async function testRealWeatherAPI() {
    console.log('🌤️  LIVE WEATHER API TEST');
    console.log('==========================\n');
    
    const weatherService = new MultiProviderWeatherService();
    
    if (!weatherService.isConfigured()) {
        console.log('❌ No weather providers configured');
        return;
    }
    
    console.log('✅ Weather service is configured!');
    console.log(`🔄 Active providers: ${weatherService.getConfiguredProviders().join(', ')}\n`);
    
    // Test cities
    const testCities = [
        'Paris',
        'Tokyo', 
        'New York',
        'London',
        'Dubai'
    ];
    
    console.log('🧪 Testing weather queries for multiple cities:\n');
    
    for (const city of testCities) {
        try {
            console.log(`🌍 Getting weather for ${city}...`);
            const weatherData = await weatherService.getCurrentWeather(city);
            const formattedResponse = weatherService.formatWeatherResponse(weatherData);
            
            console.log('━'.repeat(50));
            console.log(formattedResponse);
            console.log('━'.repeat(50));
            console.log('');
            
        } catch (error) {
            console.log(`❌ Failed to get weather for ${city}: ${error.message}\n`);
        }
    }
    
    console.log('🎉 Live weather test complete!');
    console.log('Your voice agent can now provide real weather data! 🚀');
}

// Run the test
testRealWeatherAPI().catch(error => {
    console.error('❌ Test failed:', error.message);
});
