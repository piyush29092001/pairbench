import 'dotenv/config';
import http from 'http';
import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import app, { corsOrigin } from './app.js';
import userModel from './models/user.model.js';
import tokenStore from './services/redis.service.js';
import { isMember } from './services/project.service.js';
import projectModel from './models/project.model.js';
import { generateResult } from './services/ai.service.js';

const port = process.env.PORT || 3000;

if (!process.env.JWT_SECRET) {
    console.error('JWT_SECRET is not set. Add it to backend/.env');
    process.exit(1);
}

const server = http.createServer(app);

const io = new Server(server, {
    cors: { origin: corsOrigin, credentials: true },
});

// Handshake: valid, non-revoked JWT + membership of the requested project.
io.use(async (socket, next) => {
    try {
        const token = socket.handshake.auth?.token;
        const projectId = socket.handshake.query.projectId;
        if (!token) return next(new Error('Authentication error'));
        if (await tokenStore.isRevoked(token)) return next(new Error('Authentication error'));

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = decoded._id
            ? { _id: decoded._id, email: decoded.email }
            : await userModel.findOne({ email: decoded.email }).select('_id email').lean();
        if (!user) return next(new Error('Authentication error'));

        const project = await isMember({ projectId, userId: user._id.toString() });
        if (!project) return next(new Error('Project not found'));

        socket.user = { _id: user._id.toString(), email: user.email };
        socket.project = project;
        next();
    } catch {
        next(new Error('Authentication error'));
    }
});

io.on('connection', socket => {
    socket.roomId = socket.project._id.toString();
    socket.join(socket.roomId);

    socket.on('project-message', async data => {
        const message = String(data?.message ?? '').slice(0, 4000);
        if (!message.trim()) return;

        // Sender identity always comes from the verified token, never the client payload.
        const payload = { message, sender: socket.user, at: Date.now() };
        socket.broadcast.to(socket.roomId).emit('project-message', payload);

        if (message.includes('@ai')) {
            io.to(socket.roomId).emit('ai-typing', true);
            const result = await generateResult(message.replace('@ai', '').trim());
            io.to(socket.roomId).emit('ai-typing', false);

            // Persist any files the assistant generated so they survive a reload.
            try {
                const { fileTree } = JSON.parse(result);
                if (fileTree && typeof fileTree === 'object' && Object.keys(fileTree).length) {
                    await projectModel.findById(socket.roomId).then(async (project) => {
                        if (!project) return;
                        project.fileTree = { ...(project.fileTree || {}), ...fileTree };
                        project.markModified('fileTree');
                        await project.save();
                    });
                }
            } catch (err) {
                console.log('Could not save AI files:', err.message);
            }
            io.to(socket.roomId).emit('project-message', {
                message: result,
                sender: { _id: 'ai', email: 'Assistant' },
                at: Date.now(),
            });
        }
    });

    socket.on('disconnect', () => socket.leave(socket.roomId));
});

server.listen(port, () => {
    console.log(`Pairbench API listening on port ${port}`);
});
