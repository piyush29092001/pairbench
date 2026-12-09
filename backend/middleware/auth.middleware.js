import jwt from "jsonwebtoken";
import tokenStore from "../services/redis.service.js";

// Pull the bearer token from the Authorization header (or a cookie, if one is set).
export const getToken = (req) =>
    req.headers.authorization?.startsWith('Bearer ')
        ? req.headers.authorization.slice(7)
        : req.cookies?.token;

// Route guard: verifies the JWT, rejects tokens that were revoked on logout.
export const authUser = async (req, res, next) => {
    try {
        const token = getToken(req);
        if (!token || token === 'null' || token === 'undefined') {
            return res.status(401).json({ error: 'Please sign in to continue.' });
        }

        if (await tokenStore.isRevoked(token)) {
            return res.status(401).json({ error: 'Your session has ended. Please sign in again.' });
        }

        req.user = jwt.verify(token, process.env.JWT_SECRET);
        req.token = token;
        next();
    } catch (error) {
        const expired = error.name === 'TokenExpiredError';
        res.status(401).json({ error: expired ? 'Your session expired. Please sign in again.' : 'Invalid session.' });
    }
};
