import { createApp } from './create-app.js';
import { env } from './config/env.js';

const app = createApp();

// Vercel imports the default export; locally we listen on a port instead.
if (!process.env.VERCEL && env.NODE_ENV !== 'test') {
  app.listen(env.PORT, () => {
    console.info(`GbemiBakes API listening on http://localhost:${env.PORT}`);
  });
}

export default app;
