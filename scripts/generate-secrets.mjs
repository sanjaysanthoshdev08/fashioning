#!/usr/bin/env node
// Generates strong secrets for local development.
//
//   node scripts/generate-secrets.mjs            print new secrets
//   node scripts/generate-secrets.mjs --write    create .env from .env.example with new secrets
//   node scripts/generate-secrets.mjs --write --force   overwrite an existing .env
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const examplePath = join(root, '.env.example');
const envPath = join(root, '.env');

const args = new Set(process.argv.slice(2));
const write = args.has('--write');
const force = args.has('--force');

// URL-safe characters only, so the password works in JDBC URLs and shells.
const dbPassword = randomBytes(24).toString('base64url');
// 48 random bytes, Base64-encoded (the backend requires at least 32 bytes).
const jwtSecret = randomBytes(48).toString('base64');

const secrets = {
  POSTGRES_PASSWORD: dbPassword,
  DB_PASSWORD: dbPassword, // must match the container password
  JWT_SECRET: jwtSecret,
};

if (!write) {
  for (const [key, value] of Object.entries(secrets)) console.log(`${key}=${value}`);
  console.log('\nRun with --write to create .env from .env.example.');
  process.exit(0);
}

if (existsSync(envPath) && !force) {
  console.error('.env already exists. Use --force to overwrite it (the old database password will stop working).');
  process.exit(1);
}

const lines = readFileSync(examplePath, 'utf8').split(/\r?\n/);
const output = lines.map((line) => {
  const match = line.match(/^([A-Z0-9_]+)=/);
  return match && match[1] in secrets ? `${match[1]}=${secrets[match[1]]}` : line;
});
writeFileSync(envPath, output.join('\n'));
console.log(`Wrote ${envPath} with new secrets.`);
