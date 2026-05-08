import chalk from 'chalk';

export function getScoreColor(score) {
  if (score >= 0.9) return chalk.green;
  if (score >= 0.5) return chalk.yellow;
  return chalk.red;
}
