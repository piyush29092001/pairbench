import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_AI_KEY || '');

const SYSTEM_PROMPT = `You are a senior full-stack developer helping a small team inside a shared coding room.
Write modular, readable code with short helpful comments, handle errors and edge cases, and keep earlier code working when you change it.

Always reply with a single JSON object:
- "text": your reply in Markdown (required).
- "fileTree": only when you create or change files. Keys are flat file names (no folders, e.g. "app.js", "routes.js"), values look like { "file": { "contents": "<file contents>" } }.
- "buildCommand": optional, e.g. { "mainItem": "npm", "commands": ["install"] }.
- "startCommand": optional, e.g. { "mainItem": "node", "commands": ["app.js"] }.

When you generate a Node project, include a package.json with a "start" script, because the room runs "npm install" then "npm start".

Example for "Hello": {"text": "Hi! What are we building today?"}`;

// Google retires model names over time, so try a few in order and remember the first that works.
const candidates = [ ...new Set([
    process.env.GEMINI_MODEL,
    'gemini-3.8-flash',
    'gemini-flash-latest',
    'gemini-3.5-flash',
].filter(Boolean)) ];

let workingModel = null;

const modelFor = (name) => genAI.getGenerativeModel({
    model: name,
    generationConfig: { responseMimeType: "application/json", temperature: 0.4 },
    systemInstruction: SYSTEM_PROMPT,
});

const isMissingModel = (err) => /404|not found|no longer available|not supported/i.test(err?.message || '');

// Always returns a JSON string with at least a "text" field.
export const generateResult = async (prompt) => {
    if (!process.env.GOOGLE_AI_KEY) {
        return JSON.stringify({ text: "The assistant isn't configured yet. Add `GOOGLE_AI_KEY` to the server environment." });
    }
    const order = workingModel ? [ workingModel, ...candidates.filter(m => m !== workingModel) ] : candidates;
    let lastError;
    for (const name of order) {
        try {
            const result = await modelFor(name).generateContent(prompt);
            const raw = result.response.text();
            JSON.parse(raw); // make sure it is valid JSON before broadcasting
            workingModel = name;
            return raw;
        } catch (err) {
            lastError = err;
            console.log(`AI error (${name}):`, err.message);
            if (!isMissingModel(err)) break;
        }
    }
    return JSON.stringify({ text: `Sorry, I couldn't answer that one. (${(lastError?.message || 'unknown error').slice(0, 160)})` });
};
