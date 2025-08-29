const axios = require('axios');

class MultiProviderWeatherService {
    constructor() {
        // Initialize all available providers
        this.providers = {
            openweather: {
                name: 'OpenWeatherMap',
                apiKey: process.env.OPENWEATHER_API_KEY,
                baseUrl: 'https://api.openweathermap.org/data/2.5',
                enabled: !!process.env.OPENWEATHER_API_KEY,
                priority: 1
            },
            weatherapi: {
                name: 'WeatherAPI.com',
                apiKey: process.env.WEATHERAPI_KEY,
                baseUrl: 'https://api.weatherapi.com/v1',
                enabled: !!process.env.WEATHERAPI_KEY,
                priority: 2
            },
            visualcrossing: {
                name: 'Visual Crossing',
                apiKey: process.env.VISUALCROSSING_API_KEY,
                baseUrl: 'https://weather.visualcrossing.com/VisualCrossingWebServices/rest/services/timeline',
                enabled: !!process.env.VISUALCROSSING_API_KEY,
                priority: 3
            }
        };
        
        // Cache for weather data (5 minutes)
        this.cache = new Map();
        this.cacheTimeout = 5 * 60 * 1000; // 5 minutes
        
        // Sort providers by priority
        this.enabledProviders = Object.entries(this.providers)
            .filter(([key, provider]) => provider.enabled)
            .sort((a, b) => a[1].priority - b[1].priority);
            
        console.log(`Weather service initialized with ${this.enabledProviders.length} provider(s)`);
        this.enabledProviders.forEach(([key, provider]) => {
            console.log(`  ✅ ${provider.name} (Priority: ${provider.priority})`);
        });
    }

    isConfigured() {
        return this.enabledProviders.length > 0;
    }
    
    getConfiguredProviders() {
        return this.enabledProviders.map(([key, provider]) => provider.name);
    }

    getCacheKey(city, countryCode = null) {
        return countryCode ? `${city.toLowerCase()},${countryCode.toLowerCase()}` : city.toLowerCase();
    }

    isCacheValid(timestamp) {
        return Date.now() - timestamp < this.cacheTimeout;
    }

    async getCurrentWeather(city, countryCode = null) {
        if (!this.isConfigured()) {
            throw new Error('No weather providers configured. Please set at least one API key in your .env file.');
        }

        const cacheKey = this.getCacheKey(city, countryCode);
        
        // Check cache first
        if (this.cache.has(cacheKey)) {
            const cached = this.cache.get(cacheKey);
            if (this.isCacheValid(cached.timestamp)) {
                console.log(`Weather cache hit for: ${cacheKey}`);
                return cached.data;
            }
        }

        // Try each provider until one succeeds
        let lastError = null;
        
        for (const [providerKey, provider] of this.enabledProviders) {
            try {
                console.log(`Trying weather provider: ${provider.name}`);
                
                let weatherData;
                switch (providerKey) {
                    case 'openweather':
                        weatherData = await this.getOpenWeatherData(city, countryCode);
                        break;
                    case 'weatherapi':
                        weatherData = await this.getWeatherAPIData(city, countryCode);
                        break;
                    case 'visualcrossing':
                        weatherData = await this.getVisualCrossingData(city, countryCode);
                        break;
                    default:
                        continue;
                }
                
                // Cache the successful result
                this.cache.set(cacheKey, {
                    data: weatherData,
                    timestamp: Date.now()
                });
                
                console.log(`✅ Weather data obtained from ${provider.name}`);
                return weatherData;
                
            } catch (error) {
                console.warn(`❌ ${provider.name} failed: ${error.message}`);
                lastError = error;
                continue;
            }
        }
        
        // All providers failed
        throw new Error(`All weather providers failed. Last error: ${lastError?.message || 'Unknown error'}`);
    }

    async getOpenWeatherData(city, countryCode) {
        const provider = this.providers.openweather;
        let query = city;
        if (countryCode) query += `,${countryCode}`;

        const url = `${provider.baseUrl}/weather`;
        const params = {
            q: query,
            appid: provider.apiKey,
            units: 'metric'
        };

        const response = await axios.get(url, { params, timeout: 10000 });
        return this.formatOpenWeatherData(response.data, 'OpenWeatherMap');
    }

    async getWeatherAPIData(city, countryCode) {
        const provider = this.providers.weatherapi;
        let query = city;
        if (countryCode) query += `,${countryCode}`;

        const url = `${provider.baseUrl}/current.json`;
        const params = {
            key: provider.apiKey,
            q: query,
            aqi: 'no'
        };

        const response = await axios.get(url, { params, timeout: 10000 });
        return this.formatWeatherAPIData(response.data, 'WeatherAPI.com');
    }

    async getVisualCrossingData(city, countryCode) {
        const provider = this.providers.visualcrossing;
        let query = city;
        if (countryCode) query += `,${countryCode}`;

        const today = new Date().toISOString().split('T')[0];
        const url = `${provider.baseUrl}/${encodeURIComponent(query)}/${today}`;
        const params = {
            key: provider.apiKey,
            include: 'current',
            unitGroup: 'metric'
        };

        const response = await axios.get(url, { params, timeout: 10000 });
        return this.formatVisualCrossingData(response.data, 'Visual Crossing');
    }

    formatOpenWeatherData(apiData, source) {
        const weather = apiData.weather[0];
        const main = apiData.main;
        const wind = apiData.wind;
        const sys = apiData.sys;

        return {
            source,
            city: apiData.name,
            country: sys.country,
            temperature: {
                current: Math.round(main.temp),
                feels_like: Math.round(main.feels_like),
                min: Math.round(main.temp_min),
                max: Math.round(main.temp_max),
                unit: '°C'
            },
            weather: {
                main: weather.main,
                description: weather.description,
                icon: weather.icon
            },
            humidity: main.humidity,
            pressure: main.pressure,
            wind: {
                speed: wind.speed ? Math.round(wind.speed * 3.6) : 0,
                direction: wind.deg || 0,
                unit: 'km/h'
            },
            visibility: apiData.visibility ? Math.round(apiData.visibility / 1000) : null,
            cloudiness: apiData.clouds?.all || 0,
            sunrise: new Date(sys.sunrise * 1000).toLocaleTimeString(),
            sunset: new Date(sys.sunset * 1000).toLocaleTimeString(),
            coordinates: {
                lat: apiData.coord.lat,
                lon: apiData.coord.lon
            },
            timestamp: new Date(apiData.dt * 1000).toISOString()
        };
    }

    formatWeatherAPIData(apiData, source) {
        const current = apiData.current;
        const location = apiData.location;

        return {
            source,
            city: location.name,
            country: location.country,
            temperature: {
                current: Math.round(current.temp_c),
                feels_like: Math.round(current.feelslike_c),
                min: Math.round(current.temp_c), // WeatherAPI doesn't provide min/max in current
                max: Math.round(current.temp_c),
                unit: '°C'
            },
            weather: {
                main: current.condition.text,
                description: current.condition.text.toLowerCase(),
                icon: current.condition.icon
            },
            humidity: current.humidity,
            pressure: current.pressure_mb,
            wind: {
                speed: Math.round(current.wind_kph),
                direction: current.wind_degree,
                unit: 'km/h'
            },
            visibility: current.vis_km,
            cloudiness: current.cloud,
            coordinates: {
                lat: location.lat,
                lon: location.lon
            },
            timestamp: current.last_updated
        };
    }

    formatVisualCrossingData(apiData, source) {
        const current = apiData.currentConditions;
        const location = apiData.resolvedAddress;

        return {
            source,
            city: location.split(',')[0],
            country: location.split(',').pop().trim(),
            temperature: {
                current: Math.round(current.temp),
                feels_like: Math.round(current.feelslike),
                min: Math.round(apiData.days[0].tempmin),
                max: Math.round(apiData.days[0].tempmax),
                unit: '°C'
            },
            weather: {
                main: current.conditions,
                description: current.conditions.toLowerCase(),
                icon: current.icon
            },
            humidity: current.humidity,
            pressure: current.pressure,
            wind: {
                speed: Math.round(current.windspeed),
                direction: current.winddir,
                unit: 'km/h'
            },
            visibility: current.visibility,
            cloudiness: current.cloudcover,
            coordinates: {
                lat: apiData.latitude,
                lon: apiData.longitude
            },
            timestamp: current.datetime
        };
    }

    getWeatherEmoji(weatherMain) {
        const emojiMap = {
            'Clear': '☀️',
            'Sunny': '☀️',
            'Clouds': '☁️',
            'Cloudy': '☁️',
            'Partly cloudy': '⛅',
            'Overcast': '☁️',
            'Rain': '🌧️',
            'Drizzle': '🌦️',
            'Light rain': '🌦️',
            'Thunderstorm': '⛈️',
            'Snow': '❄️',
            'Mist': '🌫️',
            'Fog': '🌫️',
            'Haze': '🌫️'
        };
        
        // Try exact match first
        if (emojiMap[weatherMain]) {
            return emojiMap[weatherMain];
        }
        
        // Try partial match
        const lowerMain = weatherMain.toLowerCase();
        for (const [key, emoji] of Object.entries(emojiMap)) {
            if (lowerMain.includes(key.toLowerCase())) {
                return emoji;
            }
        }
        
        return '🌤️'; // Default
    }

    formatWeatherResponse(weatherData) {
        const emoji = this.getWeatherEmoji(weatherData.weather.main);
        
        let response = `${emoji} Weather in ${weatherData.city}, ${weatherData.country}:\n\n`;
        response += `🌡️ Temperature: ${weatherData.temperature.current}${weatherData.temperature.unit}`;
        
        if (weatherData.temperature.feels_like !== weatherData.temperature.current) {
            response += ` (feels like ${weatherData.temperature.feels_like}${weatherData.temperature.unit})`;
        }
        
        response += `\n📊 Condition: ${weatherData.weather.description}`;
        
        if (weatherData.temperature.min !== weatherData.temperature.max) {
            response += `\n🌡️ Range: ${weatherData.temperature.min}${weatherData.temperature.unit} to ${weatherData.temperature.max}${weatherData.temperature.unit}`;
        }
        
        response += `\n💧 Humidity: ${weatherData.humidity}%`;
        
        if (weatherData.wind.speed > 0) {
            response += `\n💨 Wind: ${weatherData.wind.speed} ${weatherData.wind.unit}`;
        }
        
        if (weatherData.visibility) {
            response += `\n👁️ Visibility: ${weatherData.visibility} km`;
        }
        
        if (weatherData.sunrise && weatherData.sunset) {
            response += `\n🌅 Sunrise: ${weatherData.sunrise}`;
            response += `\n🌇 Sunset: ${weatherData.sunset}`;
        }
        
        response += `\n\n📡 Data from: ${weatherData.source}`;
        
        return response;
    }

    clearCache() {
        this.cache.clear();
        console.log('Weather cache cleared');
    }

    getCacheStats() {
        let validEntries = 0;
        let expiredEntries = 0;
        
        for (const [key, value] of this.cache.entries()) {
            if (this.isCacheValid(value.timestamp)) {
                validEntries++;
            } else {
                expiredEntries++;
            }
        }
        
        return {
            totalEntries: this.cache.size,
            validEntries,
            expiredEntries,
            cacheTimeoutMinutes: this.cacheTimeout / (60 * 1000),
            configuredProviders: this.getConfiguredProviders()
        };
    }

    getProviderStatus() {
        return Object.entries(this.providers).map(([key, provider]) => ({
            key,
            name: provider.name,
            enabled: provider.enabled,
            priority: provider.priority
        }));
    }
}

module.exports = MultiProviderWeatherService;
