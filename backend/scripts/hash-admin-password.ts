import { hash } from '@node-rs/argon2';

/**
 * Prints the Argon2id hash to paste into ADMIN_PASSWORD_HASH.
 * Usage: npm run admin:hash -- "your long password"
 */
const password = process.argv[2];

if (!password || password.length < 12) {
  console.error('Give a password of at least 12 characters: npm run admin:hash -- "…"');
  process.exit(1);
}

console.info(await hash(password, { memoryCost: 19_456, timeCost: 2, parallelism: 1 }));
