const Groq = require('groq-sdk');

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

// Simple cache for repeated events to save API credits
const explanationCache = new Map();

const getExplanation = async (eventData) => {
    const cacheKey = `${eventData.action}_${eventData.riskScore}`;
    if (explanationCache.has(cacheKey)) return explanationCache.get(cacheKey);

    try {
        const prompt = `
            You are a cybersecurity expert assistant for SentinelIQ. 
            Analyze this security event and provide a concise, professional, 1-sentence explanation 
            for an ${eventData.isEmployeeView ? 'employee' : 'administrator'}.
            
            Event: ${eventData.action}
            Risk Score: ${eventData.riskScore}
            Details: ${JSON.stringify(eventData.details)}
            
            Explanation:`;

        const chatCompletion = await groq.chat.completions.create({
            "messages": [{ "role": "user", "content": prompt }],
            "model": "llama3-8b-8192", // Groq's fast Llama-3 model
            "temperature": 0.5,
            "max_tokens": 100
        });

        const explanation = chatCompletion.choices[0]?.message?.content || "Security decision based on behavioral patterns.";
        explanationCache.set(cacheKey, explanation);
        return explanation;
    } catch (error) {
        console.error("Groq AI Error:", error);
        return "Security decision based on behavioral telemetry.";
    }
};

module.exports = { getExplanation };