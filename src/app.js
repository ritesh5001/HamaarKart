const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const { notFoundHandler } = require('./middlewares/notFoundMiddleware');
const { errorHandler } = require('./middlewares/errorMiddleware');
const apiV1Routes = require('./routes');

function createApp() {
	const app = express();

	app.disable('x-powered-by');

	app.use(
		cors({
			origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : '*',
			credentials: true,
		})
	);

	app.use(helmet());
	app.use(express.json({ limit: '2mb' }));
	app.use(express.urlencoded({ extended: true }));

	app.use(
		rateLimit({
			windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS || 15 * 60 * 1000),
			limit: Number(process.env.RATE_LIMIT_MAX || 200),
			standardHeaders: 'draft-7',
			legacyHeaders: false,
			message: { message: 'Too many requests, please try again later.' },
		})
	);

	app.get('/health', (req, res) => {
		res.json({
			ok: true,
			service: 'HamaarMart Backend',
			env: process.env.NODE_ENV || 'development',
			ts: new Date().toISOString(),
		});
	});

	app.use('/api/v1', apiV1Routes);

	app.use(notFoundHandler);
	app.use(errorHandler);

	return app;
}

module.exports = { createApp };
