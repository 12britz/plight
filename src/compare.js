import chalk from 'chalk';
import boxen from 'boxen';
import { runAudit } from './runner.js';
import { getHistoryEntry } from './history.js';
import { getScoreColor } from './utils.js';

export async function compareUrls(items) {
  if (!items || items.length < 2) {
    console.error(chalk.red('Error: Please provide at least 2 URLs or history IDs to compare'));
    console.log(chalk.hex('#8B5CF6')('Usage: plight --compare <url1|id1> <url2|id2> [...]'));
    return;
  }

  console.log(chalk.bold(`\nComparing ${items.length} entries...\n`));

  const results = [];
  
  for (const item of items) {
    // Check if it's a history ID (number)
    if (/^\d+$/.test(item)) {
      const entryId = parseInt(item);
      const entry = getHistoryEntry(entryId);
      if (!entry) {
        console.error(chalk.red(`History entry #${entryId} not found`));
        results.push({ error: `History entry #${entryId} not found` });
        continue;
      }
      console.log(chalk.hex('#8B5CF6')(`Using history entry #${entryId}: ${entry.url}`));
      // Use stored scores directly
      results.push({ 
        url: entry.url, 
        lhr: { 
          categories: {
            performance: { score: entry.scores.performance },
            accessibility: { score: entry.scores.accessibility },
            'best-practices': { score: entry.scores['best-practices'] },
            seo: { score: entry.scores.seo }
          }
        } 
      });
    } else {
      // It's a URL
      console.log(chalk.hex('#8B5CF6')(`Auditing ${item}...`));
      try {
        const lhr = await runAudit({ url: item, json: true, quiet: true });
        results.push({ url: item, lhr });
      } catch (err) {
        console.error(chalk.red(`Failed to audit ${item}: ${err.message}`));
        results.push({ url: item, error: err.message });
      }
    }
  }

  displayComparison(results);
}

function displayComparison(results) {
  for (const { url, lhr, error } of results) {
    const shortUrl = url.replace(/^https?:\/\//, '');
    
    if (error) {
      console.log(boxen(chalk.red(`ERROR: ${error}`), {
        padding: 1,
        borderColor: 'red',
        title: shortUrl
      }));
      continue;
    }

    const perf = lhr.categories.performance.score;
    const a11y = lhr.categories.accessibility.score;
    const bp = lhr.categories['best-practices'].score;
    const seo = lhr.categories.seo.score;

    const content = `
${chalk.bold('URL:')} ${shortUrl}

${chalk.bold('Performance:')}    ${getScoreColor(perf)(`${(perf * 100).toFixed(0)}%`)}
${chalk.bold('Accessibility:')}  ${getScoreColor(a11y)(`${(a11y * 100).toFixed(0)}%`)}
${chalk.bold('Best Practices:')} ${getScoreColor(bp)(`${(bp * 100).toFixed(0)}%`)}
${chalk.bold('SEO:')}            ${getScoreColor(seo)(`${(seo * 100).toFixed(0)}%`)}
    `.trim();

    console.log(boxen(content, {
      padding: 1,
      margin: { top: 0, bottom: 1 },
      borderColor: '#8B5CF6',
      title: 'Comparison',
      titleAlignment: 'center'
    }));
  }
}
