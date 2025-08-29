class MathService {
    constructor() {
        // Unit conversion constants
        this.conversions = {
            // Length conversions to meters
            length: {
                meter: 1, m: 1,
                kilometer: 1000, km: 1000,
                centimeter: 0.01, cm: 0.01,
                millimeter: 0.001, mm: 0.001,
                inch: 0.0254, inches: 0.0254, in: 0.0254,
                foot: 0.3048, feet: 0.3048, ft: 0.3048,
                yard: 0.9144, yards: 0.9144, yd: 0.9144,
                mile: 1609.34, miles: 1609.34, mi: 1609.34
            },
            // Weight conversions to grams
            weight: {
                gram: 1, grams: 1, g: 1,
                kilogram: 1000, kilograms: 1000, kg: 1000,
                pound: 453.592, pounds: 453.592, lb: 453.592, lbs: 453.592,
                ounce: 28.3495, ounces: 28.3495, oz: 28.3495,
                ton: 1000000, tons: 1000000, t: 1000000
            },
            // Temperature conversions
            temperature: {
                celsius: (val, from, to) => {
                    if (from === 'celsius') {
                        if (to === 'fahrenheit') return val * 9/5 + 32;
                        if (to === 'kelvin') return val + 273.15;
                        return val;
                    }
                    if (from === 'fahrenheit') {
                        if (to === 'celsius') return (val - 32) * 5/9;
                        if (to === 'kelvin') return (val - 32) * 5/9 + 273.15;
                        return val;
                    }
                    if (from === 'kelvin') {
                        if (to === 'celsius') return val - 273.15;
                        if (to === 'fahrenheit') return (val - 273.15) * 9/5 + 32;
                        return val;
                    }
                    return val;
                }
            },
            // Area conversions to square meters
            area: {
                'square meter': 1, 'square meters': 1, 'sq m': 1, 'm2': 1,
                'square kilometer': 1000000, 'square kilometers': 1000000, 'sq km': 1000000, 'km2': 1000000,
                'square foot': 0.092903, 'square feet': 0.092903, 'sq ft': 0.092903, 'ft2': 0.092903,
                'square inch': 0.00064516, 'square inches': 0.00064516, 'sq in': 0.00064516, 'in2': 0.00064516,
                'square yard': 0.836127, 'square yards': 0.836127, 'sq yd': 0.836127, 'yd2': 0.836127,
                'acre': 4046.86, 'acres': 4046.86,
                'hectare': 10000, 'hectares': 10000, 'ha': 10000
            },
            // Volume conversions to liters
            volume: {
                liter: 1, liters: 1, l: 1,
                milliliter: 0.001, milliliters: 0.001, ml: 0.001,
                gallon: 3.78541, gallons: 3.78541, gal: 3.78541,
                quart: 0.946353, quarts: 0.946353, qt: 0.946353,
                pint: 0.473176, pints: 0.473176, pt: 0.473176,
                cup: 0.236588, cups: 0.236588,
                'fluid ounce': 0.0295735, 'fluid ounces': 0.0295735, 'fl oz': 0.0295735
            }
        };
        
        // Mathematical constants
        this.constants = {
            pi: Math.PI,
            e: Math.E,
            sqrt2: Math.SQRT2,
            sqrt1_2: Math.SQRT1_2,
            ln2: Math.LN2,
            ln10: Math.LN10,
            log2e: Math.LOG2E,
            log10e: Math.LOG10E
        };
        
        // Statistical functions
        this.stats = {
            mean: (arr) => arr.reduce((a, b) => a + b, 0) / arr.length,
            median: (arr) => {
                const sorted = [...arr].sort((a, b) => a - b);
                const mid = Math.floor(sorted.length / 2);
                return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
            },
            mode: (arr) => {
                const frequency = {};
                arr.forEach(val => frequency[val] = (frequency[val] || 0) + 1);
                return Object.keys(frequency).reduce((a, b) => frequency[a] > frequency[b] ? a : b);
            },
            range: (arr) => Math.max(...arr) - Math.min(...arr),
            standardDeviation: (arr) => {
                const mean = this.stats.mean(arr);
                const squaredDiffs = arr.map(val => Math.pow(val - mean, 2));
                return Math.sqrt(this.stats.mean(squaredDiffs));
            }
        };
    }
    
    /**
     * Check if the service is configured and ready
     * @returns {boolean}
     */
    isConfigured() {
        return true; // Math service doesn't require external configuration
    }
    
    /**
     * Detect if a message contains mathematical expressions or queries
     * @param {string} message - User message
     * @returns {boolean}
     */
    isMathQuery(message) {
        const lowerMessage = message.toLowerCase();
        
        // Math keywords
        const mathKeywords = [
            'calculate', 'compute', 'solve', 'math', 'plus', 'minus', 'times', 
            'multiply', 'divide', 'square root', 'sqrt', 'power', 'percentage', 
            'percent', 'average', 'mean', 'sum', 'convert', 'conversion'
        ];
        
        // Math operators and symbols
        const mathSymbols = ['+', '-', '*', '/', '%', '=', '^', '√'];
        
        // Number patterns (look for numbers with operators)
        const numberPattern = /\d+[\s]*[+\-*/^%]\s*\d+/;
        
        // Unit conversion patterns
        const conversionPattern = /(convert|change|transform|from|to)\s*\d+/i;
        
        return mathKeywords.some(keyword => lowerMessage.includes(keyword)) ||
               mathSymbols.some(symbol => message.includes(symbol)) ||
               numberPattern.test(message) ||
               conversionPattern.test(message);
    }
    
    /**
     * Process mathematical expression safely
     * @param {string} expression - Mathematical expression
     * @returns {number|string}
     */
    evaluateExpression(expression) {
        try {
            // Clean and validate the expression
            const cleanExpression = this.sanitizeExpression(expression);
            
            // Replace mathematical constants
            let processedExpression = cleanExpression;
            Object.entries(this.constants).forEach(([name, value]) => {
                const regex = new RegExp(`\\b${name}\\b`, 'gi');
                processedExpression = processedExpression.replace(regex, value.toString());
            });
            
            // Handle common mathematical functions
            processedExpression = this.processMathFunctions(processedExpression);
            
            // Evaluate using Function constructor (safer than eval)
            const result = Function('"use strict"; return (' + processedExpression + ')')();
            
            // Validate result
            if (typeof result === 'number' && !isNaN(result) && isFinite(result)) {
                return Math.round(result * 1000000) / 1000000; // Round to 6 decimal places
            } else {
                throw new Error('Invalid result');
            }
        } catch (error) {
            console.error('Expression evaluation error:', error);
            throw new Error(`Unable to calculate: ${expression}`);
        }
    }
    
    /**
     * Sanitize mathematical expression to prevent code injection
     * @param {string} expression - Raw expression
     * @returns {string}
     */
    sanitizeExpression(expression) {
        // Remove any non-mathematical characters
        return expression
            .replace(/[^0-9+\-*/().\s^%√pieE]/g, '')
            .replace(/\s+/g, ' ')
            .trim();
    }
    
    /**
     * Process mathematical functions in expression
     * @param {string} expression - Expression with functions
     * @returns {string}
     */
    processMathFunctions(expression) {
        let processed = expression;
        
        // Replace common math functions
        const functionMap = {
            'sqrt': 'Math.sqrt',
            '√': 'Math.sqrt',
            'sin': 'Math.sin',
            'cos': 'Math.cos',
            'tan': 'Math.tan',
            'log': 'Math.log',
            'ln': 'Math.log',
            'log10': 'Math.log10',
            'abs': 'Math.abs',
            'ceil': 'Math.ceil',
            'floor': 'Math.floor',
            'round': 'Math.round',
            'pow': 'Math.pow'
        };
        
        Object.entries(functionMap).forEach(([func, jsFunc]) => {
            const regex = new RegExp(`\\b${func}\\s*\\(`, 'gi');
            processed = processed.replace(regex, `${jsFunc}(`);
        });
        
        // Handle exponentiation
        processed = processed.replace(/\^/g, '**');
        
        return processed;
    }
    
    /**
     * Convert units between different measurement systems
     * @param {number} value - Value to convert
     * @param {string} fromUnit - Source unit
     * @param {string} toUnit - Target unit
     * @returns {Object}
     */
    convertUnits(value, fromUnit, toUnit) {
        const lowerFromUnit = fromUnit.toLowerCase();
        const lowerToUnit = toUnit.toLowerCase();
        
        // Find which category the units belong to
        let category = null;
        let fromFactor = null;
        let toFactor = null;
        
        for (const [cat, units] of Object.entries(this.conversions)) {
            if (cat === 'temperature') {
                if (['celsius', 'fahrenheit', 'kelvin', 'c', 'f', 'k'].includes(lowerFromUnit) &&
                    ['celsius', 'fahrenheit', 'kelvin', 'c', 'f', 'k'].includes(lowerToUnit)) {
                    
                    // Handle temperature conversion specially
                    const tempMap = {
                        'c': 'celsius', 'f': 'fahrenheit', 'k': 'kelvin'
                    };
                    const from = tempMap[lowerFromUnit] || lowerFromUnit;
                    const to = tempMap[lowerToUnit] || lowerToUnit;
                    
                    const result = units.celsius(value, from, to);
                    return {
                        success: true,
                        result: Math.round(result * 100) / 100,
                        fromValue: value,
                        fromUnit: fromUnit,
                        toUnit: toUnit,
                        category: 'temperature'
                    };
                }
            } else {
                if (units[lowerFromUnit] !== undefined) fromFactor = units[lowerFromUnit];
                if (units[lowerToUnit] !== undefined) toFactor = units[lowerToUnit];
                
                if (fromFactor !== null && toFactor !== null) {
                    category = cat;
                    break;
                }
            }
        }
        
        if (category && fromFactor !== null && toFactor !== null) {
            // Convert to base unit, then to target unit
            const baseValue = value * fromFactor;
            const result = baseValue / toFactor;
            
            return {
                success: true,
                result: Math.round(result * 1000000) / 1000000,
                fromValue: value,
                fromUnit: fromUnit,
                toUnit: toUnit,
                category: category
            };
        }
        
        throw new Error(`Cannot convert from ${fromUnit} to ${toUnit}. Units may be incompatible or not supported.`);
    }
    
    /**
     * Calculate percentage
     * @param {number} part - Part value
     * @param {number} whole - Whole value
     * @param {string} type - Type of percentage calculation
     * @returns {Object}
     */
    calculatePercentage(part, whole, type = 'part_of_whole') {
        let result;
        
        switch (type) {
            case 'part_of_whole':
                result = (part / whole) * 100;
                break;
            case 'increase':
                result = ((whole - part) / part) * 100;
                break;
            case 'decrease':
                result = ((part - whole) / part) * 100;
                break;
            case 'find_part':
                result = (part / 100) * whole;
                break;
            default:
                result = (part / whole) * 100;
        }
        
        return {
            success: true,
            result: Math.round(result * 100) / 100,
            type: type,
            calculation: `${part} ${type} ${whole}`
        };
    }
    
    /**
     * Handle comprehensive math query processing
     * @param {string} message - User message
     * @returns {Promise<string>}
     */
    async processMathQuery(message) {
        try {
            console.log(`🔢 Processing math query: "${message}"`);
            
            // Extract mathematical components from the message
            const result = this.extractAndCalculate(message);
            
            if (result.success) {
                return this.formatMathResponse(result);
            } else {
                return "I couldn't understand the mathematical expression. Could you try rephrasing it?";
            }
            
        } catch (error) {
            console.error('Math query processing error:', error);
            return `I encountered an error while processing your math query: ${error.message}`;
        }
    }
    
    /**
     * Extract mathematical components and calculate
     * @param {string} message - User message
     * @returns {Object}
     */
    extractAndCalculate(message) {
        const lowerMessage = message.toLowerCase();
        
        // Unit conversion detection
        const conversionMatch = message.match(/convert\s+(\d+(?:\.\d+)?)\s*(\w+)\s+to\s+(\w+)/i) ||
                               message.match(/(\d+(?:\.\d+)?)\s*(\w+)\s+(?:in|to)\s+(\w+)/i) ||
                               message.match(/convert\s+(\d+(?:\.\d+)?)\s+(\w+)\s+(\w+)/i) ||
                               message.match(/(\d+(?:\.\d+)?)\s+(\w+)\s+to\s+(\w+)/i);
        
        if (conversionMatch) {
            try {
                const value = parseFloat(conversionMatch[1]);
                const fromUnit = conversionMatch[2];
                const toUnit = conversionMatch[3];
                
                const conversion = this.convertUnits(value, fromUnit, toUnit);
                return {
                    success: true,
                    type: 'conversion',
                    data: conversion
                };
            } catch (error) {
                return {
                    success: false,
                    error: error.message
                };
            }
        }
        
        // Percentage calculations
        const percentageMatch = message.match(/(\d+(?:\.\d+)?)\s*%?\s*(?:of|percent of)\s+(\d+(?:\.\d+)?)/i) ||
                               message.match(/what(?:\s+is)?\s+(\d+(?:\.\d+)?)\s*%\s*of\s+(\d+(?:\.\d+)?)/i);
        
        if (percentageMatch) {
            const percentage = parseFloat(percentageMatch[1]);
            const whole = parseFloat(percentageMatch[2]);
            
            const result = this.calculatePercentage(percentage, whole, 'find_part');
            return {
                success: true,
                type: 'percentage',
                data: result
            };
        }
        
        // Basic mathematical expressions
        const mathExpression = this.extractMathExpression(message);
        if (mathExpression) {
            try {
                const result = this.evaluateExpression(mathExpression);
                return {
                    success: true,
                    type: 'expression',
                    data: {
                        expression: mathExpression,
                        result: result
                    }
                };
            } catch (error) {
                return {
                    success: false,
                    error: error.message
                };
            }
        }
        
        return {
            success: false,
            error: 'Could not identify mathematical expression'
        };
    }
    
    /**
     * Extract mathematical expression from natural language
     * @param {string} message - User message
     * @returns {string|null}
     */
    extractMathExpression(message) {
        // Look for direct mathematical expressions
        const directMath = message.match(/[\d+\-*/().\s^%√]+/);
        if (directMath && directMath[0].match(/\d+[\s]*[+\-*/^%]\s*\d+/)) {
            return directMath[0].trim();
        }
        
        // Convert word operations to symbols
        let expression = message.toLowerCase();
        
        const wordToSymbol = {
            'plus': '+',
            'add': '+',
            'added to': '+',
            'minus': '-',
            'subtract': '-',
            'times': '*',
            'multiply': '*',
            'multiplied by': '*',
            'divide': '/',
            'divided by': '/',
            'to the power of': '^',
            'squared': '^2',
            'cubed': '^3'
        };
        
        Object.entries(wordToSymbol).forEach(([word, symbol]) => {
            const regex = new RegExp(`\\b${word}\\b`, 'gi');
            expression = expression.replace(regex, ` ${symbol} `);
        });
        
        // Look for common calculation patterns
        const calcPatterns = [
            /what\s+is\s+(\d+(?:\.\d+)?)\s*([+\-*/])\s*(\d+(?:\.\d+)?)/i,
            /calculate\s+(\d+(?:\.\d+)?)\s*([+\-*/])\s*(\d+(?:\.\d+)?)/i,
            /solve\s+(\d+(?:\.\d+)?)\s*([+\-*/])\s*(\d+(?:\.\d+)?)/i,
            /(\d+(?:\.\d+)?)\s*([+\-*/])\s*(\d+(?:\.\d+)?)/
        ];
        
        for (const pattern of calcPatterns) {
            const match = expression.match(pattern);
            if (match) {
                if (match.length === 4) {
                    return `${match[1]} ${match[2]} ${match[3]}`;
                }
            }
        }
        
        // Extract numbers and operators from converted expression
        const mathParts = expression.match(/[\d+\-*/().\s^%√]+/);
        if (mathParts && mathParts[0].match(/\d/)) {
            return mathParts[0].replace(/\s+/g, ' ').trim();
        }
        
        return null;
    }
    
    /**
     * Format mathematical response for voice output
     * @param {Object} result - Calculation result
     * @returns {string}
     */
    formatMathResponse(result) {
        switch (result.type) {
            case 'conversion':
                const conv = result.data;
                return `Converting ${conv.fromValue} ${conv.fromUnit} to ${conv.toUnit}: The result is ${conv.result} ${conv.toUnit}.`;
                
            case 'percentage':
                const perc = result.data;
                return `The result is ${perc.result}.`;
                
            case 'expression':
                const expr = result.data;
                return `${expr.expression} equals ${expr.result}.`;
                
            default:
                return "I've calculated your request successfully.";
        }
    }
    
    /**
     * Get service statistics and capabilities
     * @returns {Object}
     */
    getServiceStats() {
        return {
            configured: this.isConfigured(),
            capabilities: [
                'Basic arithmetic operations',
                'Unit conversions (length, weight, temperature, area, volume)',
                'Percentage calculations',
                'Mathematical functions (sqrt, sin, cos, tan, log, etc.)',
                'Statistical operations (mean, median, mode, etc.)',
                'Mathematical constants (pi, e, etc.)'
            ],
            supportedUnits: Object.keys(this.conversions),
            supportedFunctions: Object.keys(this.constants)
        };
    }
}

module.exports = MathService;
