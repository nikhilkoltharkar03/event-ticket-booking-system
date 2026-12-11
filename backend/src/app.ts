import cors from 'cors';
import express, { Express } from 'express';

/**
 * Creates and configures the Express application instance.
 */
export function createApp(): Express {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  return app;
}
