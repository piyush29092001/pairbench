import express from 'express';
import morgan from 'morgan';
import connect from './db/db.js';
import userRoutes from './routes/user.routes.js';
import projectRoutes from './routes/project.routes.js';
import aiRoutes from './routes/ai.routes.js';
import cookieParser from 'cookie-parser';
import cors from 'cors';

connect();

// CLIENT_URL can hold a comma-separated list of allowed frontend origins.
export const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map(o => o.trim().replace(/\/$/, ''))
    .filter(Boolean);

export const corsOrigin = (origin, cb) => {
    if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) return cb(null, true);
    // Allow Vercel preview deployments of the same project
    if (allowedOrigins.some(o => o.endsWith('.vercel.app')) && /\.vercel\.app$/.test(origin)) return cb(null, true);
    cb(new Error(`Origin ${origin} not allowed`));
};

const app = express();

app.use(cors({ origin: corsOrigin, credentials: true }));
app.use(morgan('dev'));
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.use('/users', userRoutes);
app.use('/projects', projectRoutes);
app.use('/ai', aiRoutes);

app.get('/', (req, res) => {
    res.json({ name: 'pairbench-api', status: 'ok' });
});

export default app;
