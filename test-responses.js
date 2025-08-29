const LLMService = require('./src/llmService');

async function testResponses() {
    const llm = new LLMService();
    
    console.log('Testing different inputs:\n');
    
    const testCases = [
        '12 plus 13',
        'what is 12 plus 13',
        '12+13',
        '12 + 13',
        'weather',
        'what is the weather'
    ];
    
    for (const test of testCases) {
        try {
            const result = await llm.generateResponse(test);
            console.log(`Input: "${test}"`);
            console.log(`Output: "${result}"`);
            console.log('---\n');
        } catch (error) {
            console.log(`Input: "${test}"`);
            console.log(`Error: ${error.message}`);
            console.log('---\n');
        }
    }
}

testResponses();
