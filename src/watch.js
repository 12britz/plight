import chalk from 'chalk';
import ora from 'ora';
import boxen from 'boxen';
import Table from 'cli-table3';
import { runAudit } from './runner.js';
import { getScoreColor } from './utils.js';

export async function startWatchMode(url, intervalMs = 30000, options = {}) {
  console.log(chalk.bold.cyan(`\n🔍 Starting monitor mode for ${url}`));
  console.log(chalk.gray(`Monitoring every ${intervalMs / 1000}s... (Press Ctrl+C to stop)\n`));

  const results = [];
  let runCount = 0;

  const displayResults = () => {
    if (results.length === 0) return;

    const table = new Table({
      head: ['#', 'Time', 'Perf', 'A11y', 'BP', 'SEO', 'Status'],
      colWidths: [4, 12, 8, 8, 8, 8, 12]
    });

    for (const r of results.slice(-10)) { // Last 10 runs
      const status = r.error ? chalk.red('ERROR') : chalk.green('OK');
      const perf = r.lhr ? getScoreColor(r.lhr.categories.performance.score)(`${(r.lhr.categories.performance.score * 100).toFixed(0)}%`) : '-';
      const a11y = r.lhr ? getScoreColor(r.lhr.categories.accessibility.score)(`${(r.lhr.categories.accessibility.score * 100).toFixed(0)}%`) : '-';
      const bp = r.lhr ? getScoreColor(r.lhr.categories['best-practices'].score)(`${(r.lhr.categories['best-practices'].score * 100).toFixed(0)}%`) : '-';
      const seo = r.lhr ? getScoreColor(r.lhr.categories.seo.score)(`${(r.lhr.categories.seo.score * 100).toFixed(0)}%`) : '-';

      table.push([
        r.run,
        new Date(r.timestamp).toLocaleTimeString(),
        perf, a11y, bp, seo,
        status
      ]);
    }

    console.log('\n' + boxen(table.toString(), {
      padding: 1,
      margin: { top: 0, bottom: 1 },
      borderColor: 'cyan',
      title: 'Watch Results (Last 10)',
      titleAlignment: 'center'
    }));

    // Show trend if we have at least 2 successful runs
    const successful = results.filter(r => !r.error);
    if (successful.length >= 2) {
      const latest = successful[successful.length - 1];
      const previous = successful[successful.length - 2];
      const trend = latest.lhr.categories.performance.score - previous.lhr.categories.performance.score;
      const trendIcon = trend > 0 ? '📈' : trend < 0 ? '📉' : '➡️';
      const trendColor = trend > 0 ? chalk.green : trend < 0 ? chalk.red : chalk.gray;
      console.log(chalk.bold(`Performance trend: ${trendIcon} ${trendColor(`${(trend * 100).toFixed(1)}%`)}`));
    }
  };

  const runAuditCycle = async () => {
    runCount++;
    const spinner = ora({
      text: `Run #${runCount} - Auditing ${url}...`,
      color: 'cyan'
    }).start();

    try {
      // Call runAudit with json:true and quiet:true to suppress output
      const lhr = await runAudit({ url, json: true, quiet: true });
      spinner.succeed(chalk.green(`Run #${runCount} complete`));
      results.push({
        run: runCount,
        timestamp: Date.now(),
        lhr,
        error: null
      });
    } catch (err) {
      spinner.fail(chalk.red(`Run #${runCount} failed: ${err.message}`));
      results.push({
        run: runCount,
        timestamp: Date.now(),
        lhr: null,
        error: err.message
      });
    }

    displayResults();
  };

  // Handle Ctrl+C gracefully
  process.on('SIGINT', () => {
    console.log(chalk.yellow('\n\nWatch mode stopped.'));
    
    if (results.length > 0) {
      const successful = results.filter(r => !r.error);
      console.log(chalk.bold(`\nSummary: ${successful.length}/${results.length} successful runs`));
    
      if (successful.length > 0) {
        const avgPerf = successful.reduce((sum, r) => sum + r.lhr.categories.performance.score, 0) / successful.length;
        console.log(chalk.cyan(`Average Performance: ${(avgPerf * 100).toFixed(1)}%`));
      }
    }
    
    process.exit(0);
  });

  // Run first audit immediately
  await runAuditCycle();

  // Set up interval for subsequent runs
  setInterval(async () => {
    await runAuditCycle();
  }, intervalMs);
}
