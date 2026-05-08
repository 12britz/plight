import fs from 'fs';
import path from 'path';
import os from 'os';
import chalk from 'chalk';
import Table from 'cli-table3';
import { runAudit } from './runner.js';

const HISTORY_DIR = path.join(os.homedir(), '.plight');
const HISTORY_FILE = path.join(HISTORY_DIR, 'history.json');

export async function saveToHistory(lhr) {
  if (!fs.existsSync(HISTORY_DIR)) {
    fs.mkdirSync(HISTORY_DIR, { recursive: true });
  }

  let history = [];
  if (fs.existsSync(HISTORY_FILE)) {
    history = JSON.parse(fs.readFileSync(HISTORY_FILE, 'utf8'));
  }

  const entry = {
    id: history.length + 1,
    url: lhr.requestedUrl,
    timestamp: lhr.fetchTime,
    scores: Object.fromEntries(
      Object.entries(lhr.categories).map(([key, cat]) => [key, cat.score])
    ),
    lighthouseVersion: lhr.lighthouseVersion
  };

  history.unshift(entry);
  history = history.slice(0, 100);
  fs.writeFileSync(HISTORY_FILE, JSON.stringify(history, null, 2));
}

export function getHistoryEntry(id) {
  if (!fs.existsSync(HISTORY_FILE)) {
    return null;
  }
  
  const history = JSON.parse(fs.readFileSync(HISTORY_FILE, 'utf8'));
  return history.find(e => e.id === id) || null;
}

export async function handleHistoryCommand(argv) {
  if (!fs.existsSync(HISTORY_FILE)) {
    console.log(chalk.yellow('No audit history found.'));
    return;
  }

  const history = JSON.parse(fs.readFileSync(HISTORY_FILE, 'utf8'));

  if (argv.history) {
    if (typeof argv.history === 'number') {
      const entry = history.find(e => e.id === argv.history);
      if (!entry) {
        console.error(chalk.red(`History entry #${argv.history} not found`));
        return;
      }
      console.log(chalk.bold(`History Entry #${entry.id}`));
      console.log(`URL: ${entry.url}`);
      console.log(`Time: ${new Date(entry.timestamp).toLocaleString()}`);
      console.log('Scores:');
      Object.entries(entry.scores).forEach(([cat, score]) => {
        console.log(`  ${cat}: ${(score * 100).toFixed(0)}%`);
      });
      return;
    }

    console.log(chalk.bold('Audit History:'));
    const table = new Table({
      head: ['ID', 'URL', 'Time', 'Performance', 'Accessibility', 'SEO'],
      colWidths: [5, 40, 25, 12, 14, 10]
    });

    history.forEach(entry => {
      table.push([
        entry.id,
        entry.url,
        new Date(entry.timestamp).toLocaleString(),
        `${(entry.scores.performance * 100).toFixed(0)}%`,
        `${(entry.scores.accessibility * 100).toFixed(0)}%`,
        `${(entry.scores.seo * 100).toFixed(0)}%`
      ]);
    });

    console.log(table.toString());
    return;
  }

  if (argv.replay || argv['replay-id']) {
    const entryId = argv['replay-id'] || (typeof argv.replay === 'number' ? argv.replay : 1);
    const entry = history.find(e => e.id === entryId);
    if (!entry) {
      console.error(chalk.red(`History entry #${entryId} not found`));
      return;
    }
    console.log(chalk.hex('#8B5CF6')(`Replaying audit for ${entry.url}...`));
    await runAudit({ url: entry.url });
  }
}

export async function clearHistory() {
  if (fs.existsSync(HISTORY_FILE)) {
    fs.unlinkSync(HISTORY_FILE);
  }
  console.log(chalk.green('History cleared successfully.'));
}

export async function replayFromHistory(entryId) {
  const entry = getHistoryEntry(entryId);
  if (!entry) {
    console.error(chalk.red(`History entry #${entryId} not found`));
    return;
  }
  console.log(chalk.hex('#8B5CF6')(`Replaying audit for ${entry.url}...`));
  await runAudit({ url: entry.url });
}
