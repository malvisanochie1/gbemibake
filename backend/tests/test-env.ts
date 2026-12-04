// Loaded before any test imports the app, so config/env.ts sees these values.
Object.assign(process.env, {
  NODE_ENV: 'test',
  DATABASE_URL: 'postgres://test:test@localhost:54330/gbemibakes_test',
  PUBLIC_SITE_URL: 'https://gbemibakes.test',
  PUBLIC_API_URL: 'https://api.gbemibakes.test',
  // Hash of "correct horse battery staple".
  ADMIN_PASSWORD_HASH:
    '$argon2id$v=19$m=19456,t=2,p=1$f46k9ymjO52JFkNRn9hgvw$5z6IT3KqgdgsEUyk9rhum63PjH5DreigDvwB8jFiwS0',
  SESSION_SECRET: 'test-session-secret-that-is-long-enough-123',
  SIGNING_SECRET: 'test-signing-secret-that-is-long-enough-456',
  CRON_SECRET: 'test-cron-secret',
  WHATSAPP_ALERT_PROVIDER: 'auto',
});
