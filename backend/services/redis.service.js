import Redis from 'ioredis';

// Revoked-token store used on logout.
// Uses Redis when REDIS_URL / REDIS_HOST is configured, otherwise falls back to an
// in-memory map so the API still runs on hosts without Redis (fine for a single instance).

let redis = null;

if (process.env.REDIS_URL || process.env.REDIS_HOST) {
    redis = process.env.REDIS_URL
        ? new Redis(process.env.REDIS_URL, { maxRetriesPerRequest: 2 })
        : new Redis({
            host: process.env.REDIS_HOST,
            port: process.env.REDIS_PORT,
            password: process.env.REDIS_PASSWORD || undefined,
            maxRetriesPerRequest: 2,
        });
    redis.on('connect', () => console.log('Redis connected'));
    redis.on('error', (err) => console.log('Redis error:', err.message));
} else {
    console.log('Redis not configured, using in-memory token store');
}

const memory = new Map(); // token -> expiry timestamp (ms)

const tokenStore = {
    async revoke(token, seconds) {
        if (redis) return redis.set(`revoked:${token}`, '1', 'EX', seconds);
        memory.set(token, Date.now() + seconds * 1000);
    },
    async isRevoked(token) {
        if (redis) {
            try {
                return Boolean(await redis.get(`revoked:${token}`));
            } catch {
                return false;
            }
        }
        const exp = memory.get(token);
        if (!exp) return false;
        if (exp < Date.now()) {
            memory.delete(token);
            return false;
        }
        return true;
    },
};

export default tokenStore;
