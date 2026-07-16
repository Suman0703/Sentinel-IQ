const { StateGraph, Annotation, END } = require("@langchain/langgraph");
const { ChatGroq } = require("@langchain/groq");
const { HumanMessage } = require("@langchain/core/messages");

// Define the state of the graph
const GraphAnnotation = Annotation.Root({
    event: Annotation.Any,
    sanitizedContext: Annotation.String,
    explanation: Annotation.String,
});

// Sanitization Logic (The Security Filter)
const sanitizeEvent = (event) => {
    // Whitelist approach: Only pass non-sensitive keys
    return {
        action: event.action,
        riskScore: event.riskScore,
        isAnomaly: event.isAnomaly,
        ruleTriggered: event.reason,
        deviceType: event.device, // Mask specific device identifiers
        // We explicitly omit: name, email, targetAccountId, raw logs, PII
    };
};

// Workflow Nodes
const sanitizeNode = (state) => {
    const context = sanitizeEvent(state.event);
    return { sanitizedContext: JSON.stringify(context) };
};

const llmNode = async (state) => {
    const model = new ChatGroq({ apiKey: process.env.GROQ_API_KEY, model: "llama-3.3-70b-versatile" });
    const prompt = `Explain this security event for an ${state.event.isEmployeeView ? 'employee' : 'administrator'}: ${state.sanitizedContext}. Use professional, concise language. Explain the "why" behind the risk.`;
    
    const response = await model.invoke([new HumanMessage(prompt)]);
    return { explanation: response.content };
};

// Compile Graph
const workflow = new StateGraph(GraphAnnotation)
    .addNode("sanitize", sanitizeNode)
    .addNode("llm", llmNode)
    .addEdge("__start__", "sanitize")
    .addEdge("sanitize", "llm")
    .addEdge("llm", END);

const app = workflow.compile();

async function generateSecureExplanation(event) {
    const result = await app.invoke({ event });
    return result.explanation;
}

module.exports = { generateSecureExplanation };