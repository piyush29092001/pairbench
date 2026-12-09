import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GOOGLE_AI_KEY || 'missing' });
const TIMEOUT_MS = Number(process.env.AI_TIMEOUT_MS) || 60000;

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
// gemini-3.5-flash measured ~20s for a small project; newer models were slower (>60s).
const candidates = [ ...new Set([
    process.env.GEMINI_MODEL,
    'gemini-3.5-flash',
    'gemini-flash-latest',
    'gemini-3.8-flash',
].filter(Boolean)) ];

let workingModel = null;

// One call with a hard timeout so a stuck request never leaves the room waiting forever.
const callModel = async (model, prompt) => {
    const request = ai.models.generateContent({
        model,
        contents: prompt,
        config: {
            systemInstruction: SYSTEM_PROMPT,
            responseMimeType: 'application/json',
            temperature: 0.4,
            // Gemini 3 "thinks" before answering; keep it light so replies come back in seconds.
            ...(model.startsWith('gemini-3') ? { thinkingConfig: { thinkingLevel: 'low' } } : {}),
        },
    });
    let timer;
    const timeout = new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('TIMEOUT: the model took too long')), TIMEOUT_MS);
    });
    try {
        const response = await Promise.race([ request, timeout ]);
        return response.text;
    } finally {
        clearTimeout(timer);
    }
};

const isMissingModel = (err) => !/API_KEY_INVALID|API key not valid/i.test(err?.message || '') && /404|not found|no longer available|not supported|NOT_FOUND|INVALID_ARGUMENT/i.test(err?.message || '');

// Pull the readable part out of Google's JSON error bodies.
const readable = (err) => {
    const msg = err?.message || 'unknown error';
    try { return JSON.parse(msg).error?.message || msg; } catch { return msg; }
};
const isBusy = (err) => /429|500|503|overloaded|unavailable|resource exhausted|deadline/i.test(err?.message || '');
const wait = (ms) => new Promise(r => setTimeout(r, ms));

// Always returns a JSON string with at least a "text" field.
export const generateResult = async (prompt) => {
    if (!process.env.GOOGLE_AI_KEY) {
        return JSON.stringify({ text: "The assistant isn't configured yet. Add `GOOGLE_AI_KEY` to the server environment." });
    }
    const order = workingModel ? [ workingModel, ...candidates.filter(m => m !== workingModel) ] : candidates;
    let lastError;
    for (const name of order) {
        // Retry a busy model twice with a short backoff before moving on.
        for (let attempt = 0; attempt < 3; attempt++) {
            try {
                const raw = await callModel(name, prompt);
                const parsed = JSON.parse(raw); // make sure it is valid JSON before broadcasting
                workingModel = name;
                return JSON.stringify({ ...parsed, model: name });
            } catch (err) {
                lastError = err;
                console.log(`AI error (${name}, try ${attempt + 1}):`, err.message);
                if (/TIMEOUT/.test(err.message)) break; // don't wait twice on the same slow model
                if (isBusy(err) && attempt < 2) {
                    await wait(1500 * (attempt + 1));
                    continue;
                }
                break;
            }
        }
        if (!isMissingModel(lastError) && !isBusy(lastError) && !/TIMEOUT/.test(lastError?.message)) break;
    }
    return JSON.stringify({ text: `Sorry, I couldn't answer that one. Please try again in a moment. (${readable(lastError).slice(0, 160)})` });
};
