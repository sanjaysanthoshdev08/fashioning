#!/usr/bin/env node
// Starts the backend for LOCAL development with this project's own .env values.
//
//   node scripts/run-backend.js
//
// Why: Spring lets real environment variables win over .env. If Windows has variables like JWT_SECRET or
// SPRING_MAIL_HOST set for another project, Fashioning would silently use them. This script copies every
// value from the root .env into the backend's environment first, so the projects stay separate.
// Servers do not use this script; there, real environment variables are the configuration.
'use strict';

const { existsSync, readFileSync } = require('node:fs');
const { join } = require('node:path');
const { spawn } = require('node:child_process');

const root = join(__dirname, '..');
const envPath = join(root, '.env');
if (!existsSync(envPath)) {
  console.error('.env not found. Create it first: node scripts/make-secrets.js --write');
  process.exit(1);
}

const env = { ...process.env };
const overridden = [];
for (const line of readFileSync(envPath, 'utf8').split(/\r?\n/)) {
  const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (!match) continue;
  const [, key, value] = match;
  if (process.env[key] !== undefined && process.env[key] !== value) overridden.push(key);
  env[key] = value;
}
if (overridden.length) {
  console.log(`Using .env instead of these Windows/shell variables: ${overridden.join(', ')}`);
}

const isWindows = process.platform === 'win32';
const command = isWindows ? 'mvnw.cmd' : './mvnw';
const child = spawn(command, ['spring-boot:run'], {
  cwd: join(root, 'backend'),
  env,
  stdio: 'inherit',
  shell: isWindows, // .cmd files need a shell on Windows
});
child.on('exit', (code) => process.exit(code ?? 1));
