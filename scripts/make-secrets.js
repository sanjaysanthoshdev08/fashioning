#!/usr/bin/env node
// Generates strong secrets for Fashioning.
//
//   node scripts/make-secrets.js                  print new secrets
//   node scripts/make-secrets.js --write          create .env from .env.example with new secrets
//   node scripts/make-secrets.js --write --force  overwrite an existing .env
//   node scripts/make-secrets.js --update         add settings that are new in .env.example to an existing .env
//                                                 (keeps every value already in .env, including secrets)
'use strict';

const { randomBytes } = require('node:crypto');
const { existsSync, readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');

const root = join(__dirname, '..');
const examplePath = join(root, '.env.example');
const envPath = join(root, '.env');

const args = new Set(process.argv.slice(2));

function newSecrets() {
  // URL-safe characters only, so the password works in JDBC URLs and shells.
  const dbPassword = randomBytes(24).toString('base64url');
  return {
    POSTGRES_PASSWORD: dbPassword,
    DB_PASSWORD: dbPassword, // must match the container password
    JWT_SECRET: randomBytes(48).toString('base64'), // backend requires at least 32 bytes
  };
}

function keyOf(line) {
  const match = line.match(/^([A-Z0-9_]+)=/);
  return match ? match[1] : null;
}

if (args.has('--update')) {
  if (!existsSync(envPath)) {
    console.error('.env does not exist yet. Run: node scripts/make-secrets.js --write');
    process.exit(1);
  }
  const current = readFileSync(envPath, 'utf8');
  const present = new Set(current.split(/\r?\n/).map(keyOf).filter(Boolean));
  const missing = readFileSync(examplePath, 'utf8').split(/\r?\n/).filter((line) => {
    const key = keyOf(line);
    return key && !present.has(key);
  });
  if (missing.length === 0) {
    console.log('.env already has every setting from .env.example.');
  } else {
    writeFileSync(envPath, current.replace(/\s*$/, '\n') + '\n# Added by make-secrets.js --update\n' + missing.join('\n') + '\n');
    console.log(`Added ${missing.length} setting(s) to .env: ${missing.map(keyOf).join(', ')}`);
  }
  process.exit(0);
}

const secrets = newSecrets();

if (!args.has('--write')) {
  for (const [key, value] of Object.entries(secrets)) console.log(`${key}=${value}`);
  console.log('\nRun with --write to create .env from .env.example.');
  process.exit(0);
}

if (existsSync(envPath) && !args.has('--force')) {
  console.error('.env already exists. Use --update to add new settings, or --force to replace it');
  console.error('(--force makes new passwords; an existing database keeps the old one).');
  process.exit(1);
}

const output = readFileSync(examplePath, 'utf8')
  .split(/\r?\n/)
  .map((line) => {
    const key = keyOf(line);
    return key && key in secrets ? `${key}=${secrets[key]}` : line;
  });
writeFileSync(envPath, output.join('\n'));
console.log(`Wrote ${envPath} with new secrets.`);
