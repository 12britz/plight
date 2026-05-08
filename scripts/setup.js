#!/usr/bin/env node
import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pkg = JSON.parse(fs.readFileSync(path.resolve(__dirname, '..', 'package.json'), 'utf-8'));

const RED = '\x1b[31m';
const GREEN = '\x1b[32m';
const YELLOW = '\x1b[33m';
const CYAN = '\x1b[36m';
const GRAY = '\x1b[90m';
const RESET = '\x1b[0m';
const BOLD = '\x1b[1m';

function ok(msg) {
  console.log(`${GREEN}✓${RESET} ${msg}`);
}

function warn(msg) {
  console.log(`${YELLOW}⚠${RESET} ${msg}`);
}

function fail(msg) {
  console.log(`${RED}✗${RESET} ${msg}`);
}

function info(msg) {
  console.log(`${CYAN}→${RESET} ${msg}`);
}

let exitCode = 0;

console.log(`\n${BOLD}${CYAN}plight setup${RESET} ${GRAY}v${pkg.version}${RESET}\n`);

info('Checking environment...\n');

const nodeVersion = process.versions.node;
const [major] = nodeVersion.split('.').map(Number);
const required = pkg.engines.node.replace('>=', '').replace('.0.0', '');
const requiredMajor = Number(required);

if (major >= requiredMajor) {
  ok(`Node.js ${nodeVersion} (required: >=${required}.0.0)`);
} else {
  fail(`Node.js ${nodeVersion} (required: >=${required}.0.0)`);
  warn('Install a newer Node.js from https://nodejs.org');
  exitCode = 1;
}

let chromeFound = false;

if (process.env.CHROME_PATH) {
  if (fs.existsSync(process.env.CHROME_PATH)) {
    ok(`Chrome/Chromium found at CHROME_PATH: ${process.env.CHROME_PATH}`);
    chromeFound = true;
  } else {
    fail(`CHROME_PATH set but path does not exist: ${process.env.CHROME_PATH}`);
  }
}

if (!chromeFound) {
  const commonPaths = [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  ];

  for (const p of commonPaths) {
    if (fs.existsSync(p)) {
      ok(`Chrome/Chromium found at ${p}`);
      chromeFound = true;
      break;
    }
  }

  if (!chromeFound) {
    try {
      execSync('which google-chrome google-chrome-stable chromium chromium-browser 2>/dev/null', {
        stdio: 'pipe',
        encoding: 'utf-8',
      });
      ok('Chrome/Chromium found in PATH');
      chromeFound = true;
    } catch {
    }
  }
}

if (!chromeFound) {
  warn('Chrome/Chromium not detected. plight requires Chrome to run audits.');
  info('Set CHROME_PATH to your Chrome/Chromium binary.');
  info('macOS: export CHROME_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"');
  info('Linux: export CHROME_PATH="/usr/bin/google-chrome"');
  info('Windows: set CHROME_PATH="C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"');
}

console.log('');

if (exitCode === 0) {
  ok('All checks passed. plight is ready to use!\n');
} else {
  warn('Some checks failed. Review the messages above.\n');
}

process.exit(exitCode);
