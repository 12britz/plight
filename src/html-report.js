import chalk from 'chalk';
import boxen from 'boxen';

export function generateMinimalHtml(lhr) {
  const { requestedUrl, fetchTime, categories, audits } = lhr;
  const date = new Date(fetchTime).toLocaleString();
  
  // Extract key metrics
  const metrics = {
    'First Contentful Paint': audits['first-contentful-paint']?.displayValue || 'N/A',
    'Largest Contentful Paint': audits['largest-contentful-paint']?.displayValue || 'N/A',
    'Cumulative Layout Shift': audits['cumulative-layout-shift']?.displayValue || 'N/A',
    'Interaction to Next Paint': audits['interaction-to-next-paint']?.displayValue || 'N/A',
    'Time to First Byte': audits['server-response-time']?.displayValue || 'N/A'
  };
  
  // Generate HTML
  let html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Lighthouse Report - ${requestedUrl}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 1200px; margin: 0 auto; padding: 20px; background: #f5f5f5; color: #333; }
    h1 { color: #1a73e8; }
    .header { background: white; padding: 20px; border-radius: 8px; margin-bottom: 20px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
    .score-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px; margin-bottom: 20px; }
    .score-card { background: white; padding: 20px; border-radius: 8px; text-align: center; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
    .score-card h3 { margin: 0 0 10px; font-size: 14px; color: #666; }
    .score-card .score { font-size: 48px; font-weight: bold; margin: 10px 0; }
    .score-90 { color: #0cce6; }
    .score-50 { color: #ffa400; }
    .score-0 { color: #ff3e00; }
    .metrics { background: white; padding: 20px; border-radius: 8px; margin-bottom: 20px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
    .metric-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #eee; }
    .metric-row:last-child { border-bottom: none; }
    .pass { color: #0cce6; }
    .warn { color: #ffa400; }
    .fail { color: #ff3e00; }
    table { width: 100%; border-collapse: collapse; background: white; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
    th, td { padding: 12px 20px; text-align: left; border-bottom: 1px solid #eee; }
    th { background: #1a73e8; color: white; }
  </style>
</head>
<body>
  <div class="header">
    <h1>🎨 Plight Audit Report</h1>
    <p><strong>URL:</strong> ${requestedUrl}</p>
    <p><strong>Time:</strong> ${date}</p>
    <p><strong>Lighthouse:</strong> ${lhr.lighthouseVersion}</p>
  </div>

  <div class="score-grid">
`;

  // Add score cards
  Object.values(categories).forEach(cat => {
    const score = (cat.score * 100).toFixed(0);
    const scoreClass = score >= 90 ? 'score-90' : score >= 50 ? 'score-50' : 'score-0';
    html += `    <div class="score-card">
      <h3>${cat.title}</h3>
      <div class="score ${scoreClass}">${score}</div>
      <p>${score >= 90 ? 'PASS' : score >= 50 ? 'WARN' : 'FAIL'}</p>
    </div>
`;
  });

  html += `  </div>

  <div class="metrics">
    <h2>📊 Core Web Vitals</h2>
`;

  // Add metrics
  Object.entries(metrics).forEach(([name, value]) => {
    html += `    <div class="metric-row">
      <span>${name}</span>
      <span><strong>${value}</strong></span>
    </div>
`;
  });

  html += `  </div>

  <table>
    <thead>
      <tr>
        <th>Audit</th>
        <th>Score</th>
        <th>Status</th>
      </tr>
    </thead>
    <tbody>
`;

  // Add top audits
  Object.values(audits)
    .filter(audit => audit.scoreDisplayMode !== 'notApplicable')
    .sort((a, b) => a.score - b.score)
    .slice(0, 10)
    .forEach(audit => {
      const score = (audit.score * 100).toFixed(0);
      const statusClass = audit.score >= 0.9 ? 'pass' : audit.score >= 0.5 ? 'warn' : 'fail';
      const status = audit.score >= 0.9 ? 'PASS' : audit.score >= 0.5 ? 'WARN' : 'FAIL';
      
      html += `      <tr>
        <td>${audit.title}</td>
        <td>${score}</td>
        <td class="${statusClass}">${status}</td>
      </tr>
`;
    });

  html += `    </tbody>
  </table>

</body>
</html>`;

  return html;
}
