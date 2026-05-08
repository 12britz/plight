import chalk from 'chalk';
import boxen from 'boxen';
import Table from 'cli-table3';
import { getScoreColor } from './utils.js';

export function formatReport(lhr) {
  const { requestedUrl, fetchTime, categories, audits } = lhr;

  const headerContent = `
${chalk.bold('Plight Audit Report')}
${chalk.gray('URL:')} ${requestedUrl}
${chalk.gray('Time:')} ${new Date(fetchTime).toLocaleString()}
${chalk.gray('Lighthouse:')} v${lhr.lighthouseVersion}
  `.trim();

  console.log(boxen(headerContent, {
    padding: 1,
    margin: 1,
    borderColor: '#8B5CF6',
    borderStyle: 'round'
  }));

  const categoryTable = new Table({
    head: [chalk.bold('Category'), chalk.bold('Score'), chalk.bold('Status')],
    colWidths: [20, 10, 15]
  });

  Object.values(categories).forEach(category => {
    const score = category.score * 100;
    const color = getScoreColor(category.score);
    categoryTable.push([
      category.title,
      color(score.toFixed(0)),
      category.score >= 0.9 ? chalk.green('PASS') : category.score >= 0.5 ? chalk.yellow('WARN') : chalk.red('FAIL')
    ]);
  });

  console.log(boxen(categoryTable.toString(), {
    padding: 1,
    margin: { top: 0, bottom: 1 },
    borderColor: 'magenta',
    title: 'Category Scores',
    titleAlignment: 'center'
  }));

  const webVitals = {
    'First Contentful Paint': audits['first-contentful-paint']?.displayValue,
    'Largest Contentful Paint': audits['largest-contentful-paint']?.displayValue,
    'Cumulative Layout Shift': audits['cumulative-layout-shift']?.displayValue,
    'Interaction to Next Paint': audits['interaction-to-next-paint']?.displayValue,
    'Time to First Byte': audits['server-response-time']?.displayValue
  };

  const vitalsTable = new Table({
    head: [chalk.bold('Metric'), chalk.bold('Value'), chalk.bold('Threshold')],
    colWidths: [30, 15, 15]
  });

  Object.entries(webVitals).forEach(([name, value]) => {
    if (value) {
      vitalsTable.push([name, chalk.hex('#8B5CF6')(value), getVitalThreshold(name)]);
    }
  });

  console.log(boxen(vitalsTable.toString(), {
    padding: 1,
    margin: { top: 0, bottom: 1 },
    borderColor: 'green',
    title: 'Core Web Vitals',
    titleAlignment: 'center'
  }));

  const auditEntries = Object.values(audits)
    .filter(audit => audit.scoreDisplayMode !== 'notApplicable')
    .sort((a, b) => a.score - b.score)
    .slice(0, 5);

  const auditTable = new Table({
    head: [chalk.bold('Audit'), chalk.bold('Score'), chalk.bold('Status')],
    colWidths: [40, 10, 15]
  });

  auditEntries.forEach(audit => {
    const score = audit.score * 100;
    const color = getScoreColor(audit.score);
    auditTable.push([
      audit.title,
      color(score.toFixed(0)),
      audit.score >= 0.9 ? chalk.green('PASS') : audit.score >= 0.5 ? chalk.yellow('WARN') : chalk.red('FAIL')
    ]);
  });

  console.log(boxen(auditTable.toString(), {
    padding: 1,
    margin: { top: 0, bottom: 1 },
    borderColor: 'yellow',
    title: 'Top Audits',
    titleAlignment: 'center'
  }));

  const duration = lhr.timing.total / 1000;
  console.log(chalk.gray(`\nAudit took ${duration.toFixed(2)} seconds`));
}

function getVitalThreshold(metric) {
  const thresholds = {
    'First Contentful Paint': '≤1.8s',
    'Largest Contentful Paint': '≤2.5s',
    'Cumulative Layout Shift': '≤0.1',
    'Interaction to Next Paint': '≤200ms',
    'Time to First Byte': '≤600ms'
  };
  return thresholds[metric] || '-';
}
