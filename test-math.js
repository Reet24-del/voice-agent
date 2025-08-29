const MathService = require('./src/mathService');

// Initialize the math service
const mathService = new MathService();

console.log('🔢 Testing Math Service Capabilities\n');

// Test 1: Basic arithmetic
console.log('Test 1: Basic Arithmetic');
testMath('calculate 25 + 37');
testMath('what is 144 divided by 12');
testMath('solve 15 * 8');

// Test 2: Unit conversions
console.log('\nTest 2: Unit Conversions');
testMath('convert 100 meters to feet');
testMath('convert 50 celsius to fahrenheit');
testMath('convert 5 kilometers to miles');

// Test 3: Percentage calculations
console.log('\nTest 3: Percentage Calculations');
testMath('what is 25% of 200');
testMath('calculate 15 percent of 80');

// Test 4: Complex expressions
console.log('\nTest 4: Complex Mathematical Expressions');
testMath('calculate 2 + 3 * 4');
testMath('solve (15 + 5) * 2');

async function testMath(query) {
    try {
        console.log(`Query: "${query}"`);
        const result = await mathService.processMathQuery(query);
        console.log(`Result: ${result}`);
        console.log('---');
    } catch (error) {
        console.log(`Error: ${error.message}`);
        console.log('---');
    }
}

// Display service capabilities
console.log('\n🎯 Math Service Capabilities:');
const stats = mathService.getServiceStats();
console.log(`- Configured: ${stats.configured}`);
console.log(`- Capabilities: ${stats.capabilities.join(', ')}`);
console.log(`- Supported Units: ${stats.supportedUnits.join(', ')}`);
