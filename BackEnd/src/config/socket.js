import { Server } from 'socket.io';

let ioInstance = null;

/**
 * Initializes the Socket.IO server and binds connection event handlers.
 *
 * @param {import('http').Server} httpServer - Primary Node.js HTTP server
 * @returns {Server} Configured Socket.IO server
 */
export function initSocketServer(httpServer) {
    const allowedOrigins = [
        'http://localhost:5173',
        'http://127.0.0.1:5173',
        ...(process.env.FRONTEND_URL
            ? process.env.FRONTEND_URL.split(',').map((u) => u.trim().replace(/\/$/, ''))
            : []),
    ].filter(Boolean);

    ioInstance = new Server(httpServer, {
        cors: {
            origin: allowedOrigins,
            credentials: true
        }
    });

    ioInstance.on('connection', (socket) => {
        // Client joins a specific problem discussion room
        socket.on('join_problem', (problemId) => {
            if (problemId) {
                const roomName = `problem_${problemId}`;
                socket.join(roomName);
            }
        });

        // Client leaves problem discussion room
        socket.on('leave_problem', (problemId) => {
            if (problemId) {
                const roomName = `problem_${problemId}`;
                socket.leave(roomName);
            }
        });
    });

    return ioInstance;
}

/**
 * Returns the active Socket.IO server instance.
 */
export function getIO() {
    return ioInstance;
}
