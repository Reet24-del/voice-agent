const axios = require('axios');

class WeatherService {
    constructor() {
        this.apiKey = process.env.OPENWEATHER_API_KEY;
        this.baseUrl = 'https://api.openweathermap.org/data/2.5';
        
        // Cache for weather data (5 minutes)
        this.cache = new Map();
        this.cacheTimeout = 5 * 60 * 1000; // 5 minutes
    }

    isConfigured() {
        return !!this.apiKey;
    }

    getCacheKey(city, countryCode = null) {
        return countryCode ? `${city.toLowerCase()},${countryCode.toLowerCase()}` : city.toLowerCase();
    }

    isCacheValid(timestamp) {
        return Date.now() - timestamp < this.cacheTimeout;
    }

    async getCurrentWeather(city, countryCode = null) {
        try {
            if (!this.isConfigured()) {
                throw new Error('Weather service not configured. Please set OPENWEATHER_API_KEY environment variable.');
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

            // Build query string
            let query = city;
            if (countryCode) {
                query += `,${countryCode}`;
            }

            const url = `${this.baseUrl}/weather`;
            const params = {
                q: query,
                appid: this.apiKey,
                units: 'metric' // Use Celsius
            };

            console.log(`Fetching weather for: ${query}`);
            const response = await axios.get(url, { params, timeout: 10000 });
            
            if (response.status !== 200) {
                throw new Error(`Weather API returned status: ${response.status}`);
            }

            const weatherData = this.formatWeatherData(response.data);
            
            // Cache the result
            this.cache.set(cacheKey, {
                data: weatherData,
                timestamp: Date.now()
            });

            return weatherData;

        } catch (error) {
            console.error('Weather service error:', error.message);
            
            if (error.response) {
                // API error responses
                if (error.response.status === 404) {
                    throw new Error(`City "${city}" not found. Please check the spelling and try again.`);
                } else if (error.response.status === 401) {
                    throw new Error('Weather API authentication failed. Please check your API key.');
                } else if (error.response.status === 429) {
                    throw new Error('Too many weather requests. Please try again later.');
                } else {
                    throw new Error(`Weather service error: ${error.response.data?.message || 'Unknown error'}`);
                }
            } else if (error.code === 'ENOTFOUND' || error.code === 'ETIMEDOUT') {
                throw new Error('Unable to connect to weather service. Please check your internet connection.');
            } else {
                throw new Error(`Weather lookup failed: ${error.message}`);
            }
        }
    }

    formatWeatherData(apiData) {
        const weather = apiData.weather[0];
        const main = apiData.main;
        const wind = apiData.wind;
        const sys = apiData.sys;

        return {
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
                speed: wind.speed ? Math.round(wind.speed * 3.6) : 0, // Convert m/s to km/h
                direction: wind.deg || 0,
                unit: 'km/h'
            },
            visibility: apiData.visibility ? Math.round(apiData.visibility / 1000) : null, // Convert to km
            cloudiness: apiData.clouds?.all || 0,
            sunrise: new Date(sys.sunrise * 1000).toLocaleTimeString(),
            sunset: new Date(sys.sunset * 1000).toLocaleTimeString(),
            timezone: apiData.timezone,
            timestamp: new Date(apiData.dt * 1000).toISOString(),
            coordinates: {
                lat: apiData.coord.lat,
                lon: apiData.coord.lon
            }
        };
    }

    async getForecast(city, countryCode = null, days = 5) {
        try {
            if (!this.isConfigured()) {
                throw new Error('Weather service not configured. Please set OPENWEATHER_API_KEY environment variable.');
            }

            // Build query string
            let query = city;
            if (countryCode) {
                query += `,${countryCode}`;
            }

            const url = `${this.baseUrl}/forecast`;
            const params = {
                q: query,
                appid: this.apiKey,
                units: 'metric',
                cnt: days * 8 // API returns 3-hour intervals, 8 per day
            };

            console.log(`Fetching weather forecast for: ${query}`);
            const response = await axios.get(url, { params, timeout: 10000 });
            
            if (response.status !== 200) {
                throw new Error(`Weather API returned status: ${response.status}`);
            }

            return this.formatForecastData(response.data);

        } catch (error) {
            console.error('Weather forecast error:', error.message);
            throw error;
        }
    }

    formatForecastData(apiData) {
        const city = apiData.city;
        const forecasts = apiData.list.map(item => {
            const weather = item.weather[0];
            const main = item.main;
            
            return {
                datetime: new Date(item.dt * 1000).toISOString(),
                date: new Date(item.dt * 1000).toDateString(),
                time: new Date(item.dt * 1000).toLocaleTimeString(),
                temperature: {
                    temp: Math.round(main.temp),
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
                wind: {
                    speed: Math.round((item.wind?.speed || 0) * 3.6),
                    unit: 'km/h'
                },
                cloudiness: item.clouds?.all || 0
            };
        });

        return {
            city: city.name,
            country: city.country,
            coordinates: {
                lat: city.coord.lat,
                lon: city.coord.lon
            },
            forecasts
        };
    }

    getWeatherEmoji(weatherMain) {
        const emojiMap = {
            'Clear': '☀️',
            'Clouds': '☁️',
            'Rain': '🌧️',
            'Drizzle': '🌦️',
            'Thunderstorm': '⛈️',
            'Snow': '❄️',
            'Mist': '🌫️',
            'Smoke': '🌫️',
            'Haze': '🌫️',
            'Dust': '🌫️',
            'Fog': '🌫️',
            'Sand': '🌫️',
            'Ash': '🌋',
            'Squall': '💨',
            'Tornado': '🌪️'
        };
        
        return emojiMap[weatherMain] || '🌤️';
    }

    getWindDirection(degrees) {
        const directions = [
            'N', 'NNE', 'NE', 'ENE',
            'E', 'ESE', 'SE', 'SSE',
            'S', 'SSW', 'SW', 'WSW',
            'W', 'WNW', 'NW', 'NNW'
        ];
        
        const index = Math.round(degrees / 22.5) % 16;
        return directions[index];
    }

    formatWeatherResponse(weatherData) {
        const emoji = this.getWeatherEmoji(weatherData.weather.main);
        const windDir = this.getWindDirection(weatherData.wind.direction);
        
        let response = `${emoji} Weather in ${weatherData.city}, ${weatherData.country}:\n\n`;
        response += `🌡️ Temperature: ${weatherData.temperature.current}${weatherData.temperature.unit}`;
        
        if (weatherData.temperature.feels_like !== weatherData.temperature.current) {
            response += ` (feels like ${weatherData.temperature.feels_like}${weatherData.temperature.unit})`;
        }
        
        response += `\n📊 Condition: ${weatherData.weather.description}`;
        response += `\n🌡️ Range: ${weatherData.temperature.min}${weatherData.temperature.unit} to ${weatherData.temperature.max}${weatherData.temperature.unit}`;
        response += `\n💧 Humidity: ${weatherData.humidity}%`;
        
        if (weatherData.wind.speed > 0) {
            response += `\n💨 Wind: ${weatherData.wind.speed} ${weatherData.wind.unit} ${windDir}`;
        }
        
        if (weatherData.visibility) {
            response += `\n👁️ Visibility: ${weatherData.visibility} km`;
        }
        
        response += `\n🌅 Sunrise: ${weatherData.sunrise}`;
        response += `\n🌇 Sunset: ${weatherData.sunset}`;
        
        return response;
    }

    clearCache() {
        this.cache.clear();
        console.log('Weather cache cleared');
    }

    getCacheStats() {
        const now = Date.now();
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
            cacheTimeoutMinutes: this.cacheTimeout / (60 * 1000)
        };
    }
}

module.exports = WeatherService;
