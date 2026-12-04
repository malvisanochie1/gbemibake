import app from './app.js';
import { env } from './config/env.js';

// Local development only: on Vercel, src/app.ts is the entry point.
if (!process.env.VERCEL && env.NODE_ENV !== 'test') {
  app.listen(env.PORT, () => {
    console.info(`GbemiBakes API listening on http://localhost:${env.PORT}`);
  });
}
