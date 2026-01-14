require('dotenv').config();

const http = require('http');
const { Server } = require('socket.io');

const { createApp } = require('./app');
const { connectDB } = require('./config/db');
const { registerSocketHandlers } = require('./services/socketService');
const { logger } = require('./utils/logger');

async function start() {
	await connectDB();

	const app = createApp();
	const server = http.createServer(app);

	const io = new Server(server, {
		cors: {
			origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : '*',
			credentials: true,
		},
	});

	app.set('io', io);
	registerSocketHandlers(io);

	const port = Number(process.env.PORT || 4000);
	server.listen(port, () => {
		logger.info(`Server listening on :${port}`);
	});
}

start().catch((err) => {
	// eslint-disable-next-line no-console
	console.error('Fatal startup error:', err);
	process.exit(1);
});
