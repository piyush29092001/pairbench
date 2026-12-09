import { io } from 'socket.io-client';
import { getToken } from './axios';

let socket = null;

export const initializeSocket = (projectId) => {
    socket?.disconnect();
    socket = io(import.meta.env.VITE_API_URL || 'http://localhost:3000', {
        auth: { token: getToken() },
        query: { projectId },
    });
    return socket;
};

export const receiveMessage = (eventName, cb) => socket?.on(eventName, cb);
export const sendMessage = (eventName, data) => socket?.emit(eventName, data);
export const disconnectSocket = () => {
    socket?.disconnect();
    socket = null;
};
