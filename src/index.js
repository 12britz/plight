#!/usr/bin/env node
import { fileURLToPath } from 'url';
import path from 'path';
import chalk from 'chalk';
import { parseArgs } from './args.js';
import { runAudit } from './runner.js';
import { printBanner, printAsciiArt } from './banner.js';
import { handleHistoryCommand, replayFromHistory, clearHistory } from './history.js';
import { compareUrls } from './compare.js';
import { startWatchMode } from './watch.js';
import { runDiffMode } from './diff.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

process.title = 'plight';

async function main() {
  const argv = parseArgs();
  
  // Handle clear-history immediately (before banner)
  if (argv['clear-history']) {
    await clearHistory();
    return;
  }
  
  // Show ASCII art and help if no URL and no flags
  if (!argv.url && !argv.history && !argv.replay && !argv.compare && !argv.monitor && !argv.diff && !argv.help && !argv.version) {
    printAsciiArt();
    console.log('\n' + chalk.bold('Usage: plight <url> [options]'));
    console.log('\n' + chalk.gray('Run "plight --help" to see all options\n'));
    return;
  }

  // Handle diff mode (prioritize over normal audit)
  if (argv.diff && argv.diff.length === 2) {
    await runDiffMode(argv.diff[0], argv.diff[1], argv);
    return;
  }
  
  // Handle monitor mode
  if (argv.monitor) {
    if (!argv.url) {
      console.error(chalk.red('Error: Please provide a URL for monitor mode'));
      console.log(chalk.blue('Usage: plight --monitor http://example.com'));
      process.exit(1);
    }
    await startWatchMode(argv.url, argv.interval * 1000, argv);
    return;
  }
  
  // Don't show banner for compare/diff (they have their own output)
  if (!argv.compare && !argv.diff) {
    printBanner();
  }
  
  if (argv.compare) {
    const { compare } = argv;
    await compareUrls(compare);
    return;
  }
  
  if (argv.history) {
    await handleHistoryCommand(argv);
    return;
  }

  if (argv.replay) {
    await replayFromHistory(argv.replay);
    return;
  }

  if (!argv.url) {
    console.error(chalk.red('Error: Please provide a URL to audit'));
    console.log(chalk.hex('#8B5CF6')('Usage: plight <url>'));
    process.exit(1);
  }

  await runAudit(argv);
}

main().catch((err) => {
  console.error(chalk.red('Fatal error:'), err.message);
  process.exit(1);
});
