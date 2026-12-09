import * as ai from '../services/ai.service.js';

// =========================================================================
// AI Controller: Handles standalone HTTP prompt requests
// Link -> Route: routes/ai.routes.js (/ai/get-result)
// Flow -> routes/ai.routes.js -> yahan -> services/ai.service.js (Gemini API) -> Client Response
// =========================================================================
export const getResult = async (req, res) => {
    try {
        const { prompt } = req.query;

        // Link -> Dekho: services/ai.service.js (Gemini 1.5 Flash ko call karta hai)
        const result = await ai.generateResult(prompt);

        res.send(result);
    } catch (error) {
        res.status(500).send({ message: error.message });
    }
};