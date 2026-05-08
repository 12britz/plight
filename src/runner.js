import lighthouse from 'lighthouse';
import { launch, getChromePath } from 'chrome-launcher';
import chalk from 'chalk';
import ora from 'ora';
import { formatReport } from './formatter.js';
import { saveToHistory } from './history.js';
import path from 'path';
import fs from 'fs';

export async function runAudit(argv) {
  const { url, json, output, quiet, onlyCategories, emulatedFormFactor, throttling } = argv;
  
  const spinner = ora({
    text: 'Launching Chrome and running audit...',
    color: 'cyan'
  }).start();

  let chrome = null;
  
  try {
    // Launch Chrome using chrome-launcher
    const chromeOptions = {
      chromeFlags: ['--no-sandbox', '--disable-setuid-sandbox', '--headless']
    };
    
    // Auto-detect Chrome path if CHROME_PATH is not set
    if (process.env.CHROME_PATH) {
      chromeOptions.chromePath = process.env.CHROME_PATH;
    } else {
      const autoPath = getChromePath();
      if (autoPath) {
        chromeOptions.chromePath = autoPath;
      }
    }
    
    chrome = await launch(chromeOptions);
    
    // If output is HTML, run with HTML output format
    const outputFormat = output && path.extname(output) === '.html' ? 'html' : 'json';
    
    const flags = {
      logLevel: 'silent',
      output: outputFormat,
      onlyCategories: onlyCategories,
      emulatedFormFactor: emulatedFormFactor,
      throttling: throttling ? undefined : { method: 'provided' },
      port: chrome.port
    };

    const result = await lighthouse(url, flags);
    const { lhr } = result;
    spinner.succeed(chalk.green('Audit complete!'));

    await saveToHistory(lhr);

    // For watch mode or compare: return lhr without printing
    if (json && quiet) {
      return lhr;
    }

    // Return JSON to caller
    if (json) {
      console.log(JSON.stringify(lhr, null, 2));
      return;
    }

    // Handle output file
    if (output) {
      const ext = path.extname(output) || '.json';
      let content;
      
      if (ext === '.json') {
        content = JSON.stringify(lhr, null, 2);
      } else if (ext === '.html') {
        // Generate minimal HTML report
        const { generateMinimalHtml } = await import('./html-report.js');
        content = generateMinimalHtml(lhr);
      } else {
        // For other formats, use result.report if available
        content = result.report || JSON.stringify(lhr, null, 2);
      }
      
      fs.writeFileSync(output, content);
      console.log(chalk.blue(`Report saved to ${output}`));
      return;
    }

    formatReport(lhr);
  } catch (err) {
    spinner.fail(chalk.red('Audit failed'));
    
    if (err.message.includes('Failed to fetch browser') || 
        err.message.includes('ECONNREFUSED') || 
        err.message.includes('Chrome') ||
        err.message.includes('ENOENT')) {
      console.error(chalk.red('\nError: Chrome/Chromium is not accessible.\n'));
      console.error(chalk.yellow('To fix this, choose one of the following options:\n'));
      
      console.error(chalk.white('1. Set CHROME_PATH environment variable:'));
      console.error(chalk.cyan('     export CHROME_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"  (macOS)'));
      console.error(chalk.cyan('     export CHROME_PATH="/usr/bin/google-chrome"  (Linux)'));
      console.error(chalk.cyan('     set CHROME_PATH="C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"  (Windows)\n'));
      
      console.error(chalk.white('2. Or install Chrome/Chromium if not installed:'));
      console.error(chalk.cyan('     macOS:   brew install --cask google-chrome'));
      console.error(chalk.cyan('     Linux:   sudo apt install google-chrome-stable'));
      console.error(chalk.cyan('     Windows: Download from https://www.google.com/chrome/\n'));
      
      console.error(chalk.gray('After setting CHROME_PATH, restart your terminal or run:'));
      console.error(chalk.cyan('     source ~/.zshrc   (or ~/.bashrc)\n'));
      
      // Check if Chrome exists at the specified path
      if (process.env.CHROME_PATH && !fs.existsSync(process.env.CHROME_PATH)) {
        console.error(chalk.red(`\nThe specified CHROME_PATH does not exist: ${process.env.CHROME_PATH}`));
      }
    } else {
      console.error(chalk.red(`\nError: ${err.message}`));
    }
    
    throw err;
  } finally {
    // Always kill Chrome
    if (chrome) {
      await chrome.kill();
    }
  }
}
