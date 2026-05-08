import chalk from 'chalk';
import boxen from 'boxen';
import Table from 'cli-table3';
import { runAudit } from './runner.js';
import { getHistoryEntry } from './history.js';
import { getScoreColor } from './utils.js';

export async function runDiffMode(url1, url2, options = {}) {
  console.log(chalk.bold.cyan(`\n📊 Comparing: ${url1} vs ${url2}\n`));
  
  const results = [];
  
  // Extract only the options we need (avoid spreading argv which has url:null)
  const { emulatedFormFactor, throttling, onlyCategories } = options;
  const auditOptions = { json: true, quiet: true };
  if (emulatedFormFactor) auditOptions.emulatedFormFactor = emulatedFormFactor;
  if (throttling !== undefined) auditOptions.throttling = throttling;
  if (onlyCategories) auditOptions.onlyCategories = onlyCategories;
  
  // Audit first URL
  console.log(chalk.cyan(`Auditing ${url1}...`));
  try {
    const lhr1 = await runAudit({ url: url1, ...auditOptions });
    results.push({ url: url1, lhr: lhr1, error: null });
    console.log(chalk.green(`  ✔ ${url1} complete`));
  } catch (err) {
    console.log(chalk.red(`  ✖ ${url1} failed: ${err.message}`));
    results.push({ url: url1, lhr: null, error: err.message });
  }
  
  // Audit second URL
  console.log(chalk.cyan(`\nAuditing ${url2}...`));
  try {
    const lhr2 = await runAudit({ url: url2, ...auditOptions });
    results.push({ url: url2, lhr: lhr2, error: null });
    console.log(chalk.green(`  ✔ ${url2} complete`));
  } catch (err) {
    console.log(chalk.red(`  ✖ ${url2} failed: ${err.message}`));
    results.push({ url: url2, lhr: null, error: err.message });
  }
  
  displayDiff(results);
}

function displayDiff(results) {
  const successful = results.filter(r => r.lhr);
  if (successful.length < 2) {
    console.log(chalk.red('\nNeed at least 2 successful audits to compare.'));
    return;
  }
  
  const [first, second] = successful;
  const url1Short = first.url.replace(/^https?:\/\//, '');
  const url2Short = second.url.replace(/^https?:\/\//, '');
  
  const table = new Table({
    head: ['Metric', url1Short, url2Short, 'Change'],
    colWidths: [25, 12, 12, 12]
  });
  
  const categories = ['performance', 'accessibility', 'best-practices', 'seo'];
  
  for (const cat of categories) {
    const score1 = first.lhr.categories[cat].score;
    const score2 = second.lhr.categories[cat].score;
    const change = score2 - score1;
    const changePercent = (change * 100).toFixed(1);
    
    const changeIcon = change > 0.01 ? '📈' : change < -0.01 ? '📉' : '➡️';
    const changeColor = change > 0.01 ? chalk.green : change < -0.01 ? chalk.red : chalk.gray;
    
    table.push([
      cat.charAt(0).toUpperCase() + cat.slice(1),
      getScoreColor(score1)(`${(score1 * 100).toFixed(0)}%`),
      getScoreColor(score2)(`${(score2 * 100).toFixed(0)}%`),
      changeColor(`${changeIcon} ${changePercent > 0 ? '+' : ''}${changePercent}%`)
    ]);
  }
  
  // Core Web Vitals diff
  const vitals = [
    ['First Contentful Paint', 'first-contentful-paint'],
    ['Largest Contentful Paint', 'largest-contentful-paint'],
    ['Cumulative Layout Shift', 'cumulative-layout-shift'],
    ['Interaction to Next Paint', 'interaction-to-next-paint']
  ];
  
  console.log('\n' + boxen(table.toString(), {
    padding: 1,
    margin: { top: 1, bottom: 1 },
    borderColor: 'cyan',
    title: 'Category Score Comparison',
    titleAlignment: 'center'
  }));
  
  const vitalsTable = new Table({
    head: ['Metric', url1Short, url2Short, 'Change'],
    colWidths: [30, 15, 15, 12]
  });
  
  for (const [name, auditId] of vitals) {
    const val1 = first.lhr.audits[auditId]?.displayValue || 'N/A';
    const val2 = second.lhr.audits[auditId]?.displayValue || 'N/A';
    
    vitalsTable.push([name, val1, val2, '→']);
  }
  
  console.log(boxen(vitalsTable.toString(), {
    padding: 1,
    margin: { top: 0, bottom: 1 },
    borderColor: 'green',
    title: 'Core Web Vitals Comparison',
    titleAlignment: 'center'
  }));
  
  // Show which audits improved/worsened
  const audits1 = first.lhr.audits;
  const audits2 = second.lhr.audits;
  
  const improved = [];
  const worsened = [];
  
  for (const [id, audit1] of Object.entries(audits1)) {
    const audit2 = audits2[id];
    if (!audit2 || audit1.scoreDisplayMode === 'notApplicable') continue;
    
    const change = (audit2.score || 0) - (audit1.score || 0);
    if (change > 0.1) improved.push(audit2.title);
    if (change < -0.1) worsened.push(audit2.title);
  }
  
  if (improved.length > 0 || worsened.length > 0) {
    let content = '';
    if (improved.length > 0) {
      content += chalk.green('\n✅ Improved:\n');
      improved.slice(0, 5).forEach(t => content += `  • ${t}\n`);
    }
    if (worsened.length > 0) {
      content += chalk.red('\n⚠️ Worsened:\n');
      worsened.slice(0, 5).forEach(t => content += `  • ${t}\n`);
    }
    
    console.log(boxen(content.trim(), {
      padding: 1,
      margin: { top: 0, bottom: 1 },
      borderColor: 'yellow',
      title: 'Audit Changes',
      titleAlignment: 'center'
    }));
  }
}
