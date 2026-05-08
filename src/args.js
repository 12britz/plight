import yargs from 'yargs/yargs';

export function parseArgs() {
  const args = process.argv.slice(2);
  
  // Extract URL (first argument that looks like a URL, not after --compare)
  let url = null;
  const otherArgs = [];
  let i = 0;
  
  while (i < args.length) {
    const arg = args[i];
    
    // Handle --compare specially to capture all URLs/IDs after it
    if (arg === '--compare' || arg === '-c') {
      otherArgs.push(arg);
      i++;
      // Collect all items that follow --compare (URLs or numbers)
      while (i < args.length && (args[i].startsWith('http://') || args[i].startsWith('https://') || /^\d+$/.test(args[i]))) {
        otherArgs.push(args[i]);
        i++;
      }
      continue;
    }
    
    // Handle --diff specially to capture all URLs after it
    if (arg === '--diff' || arg === '-d') {
      otherArgs.push(arg);
      i++;
      // Collect all URLs that follow --diff
      while (i < args.length && (args[i].startsWith('http://') || args[i].startsWith('https://'))) {
        otherArgs.push(args[i]);
        i++;
      }
      continue;
    }
    
    if (!url && (arg.startsWith('http://') || arg.startsWith('https://'))) {
      url = arg;
    } else {
      otherArgs.push(arg);
    }
    i++;
  }
  
  const argv = yargs(otherArgs)
    .usage('Usage: plight <url> [options]')
    .option('history', {
      type: 'boolean',
      description: 'View audit history',
      alias: 'H'
    })
    .option('clear-history', {
      type: 'boolean',
      description: 'Clear all audit history',
      alias: 'C'
    })
    .option('monitor', {
      type: 'boolean',
      description: 'Monitor mode: continuously monitor URL',
      alias: 'w'
    })
    .option('interval', {
      type: 'number',
      description: 'Monitor mode interval in seconds (default: 30)',
      default: 30
    })
    .option('replay', {
      type: 'number',
      description: 'Replay specific history entry (default: 1)',
      alias: 'r',
      default: null
    })
    .option('compare', {
      type: 'array',
      description: 'Compare two or more audit URLs (diff mode for 2 URLs)',
      alias: 'c'
    })
    .option('diff', {
      type: 'array',
      description: 'Diff mode: compare 2 URLs and show score changes',
      alias: 'd'
    })
    .option('output', {
      type: 'string',
      description: 'Save report to file (json, html, csv)',
      alias: 'o'
    })
    .option('json', {
      type: 'boolean',
      description: 'Output raw JSON report',
      alias: 'j'
    })
    .option('quiet', {
      type: 'boolean',
      description: 'Suppress progress output',
      alias: 'q'
    })
    .option('only-categories', {
      type: 'array',
      description: 'Only run specified categories (performance, accessibility, best-practices, seo)',
      choices: ['performance', 'accessibility', 'best-practices', 'seo']
    })
    .option('emulated-form-factor', {
      type: 'string',
      description: 'Device emulation (mobile, desktop)',
      choices: ['mobile', 'desktop'],
      default: 'desktop'
    })
    .option('throttling', {
      type: 'boolean',
      description: 'Enable network/CPU throttling',
      default: true
    })
    .help('help', 'Show help')
    .alias('help', 'h')
    .version('version', 'Show version', '1.0.0')
    .alias('version', 'v')
    .strict()
    .argv;
  
  return { ...argv, url };
}
