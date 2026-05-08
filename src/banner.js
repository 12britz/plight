import chalk from 'chalk';

const B = { tl: "┌", tr: "┐", bl: "└", br: "┘", h: "─", v: "│" };
const P = chalk.hex('#8B5CF6'), W = chalk.white, D = chalk.gray;

export function printBanner() {
  const logo = `
 ██████╗ ██╗     ██╗ ██████╗ ██╗  ██╗████████╗
 ██╔══██╗██║     ██║██╔════╝ ██║  ██║╚══██╔══╝
 ██████╔╝██║     ██║██║  ███╗███████║   ██║   
 ██╔═══╝ ██║     ██║██║   ██║██╔══██║   ██║   
 ██║     ███████╗██║╚██████╔╝██║  ██║   ██║   
 ╚═╝     ╚══════╝╚═╝ ╚═════╝ ╚═╝  ╚═╝   ╚═╝   `;

  const lines = logo.split("\n").filter((l) => l.trim().length > 0);
  const w = 62;

  console.log();
  console.log(D(B.tl + B.h.repeat(w) + B.tr));
  
  const maxLineLen = Math.max(...lines.map(l => l.length));
  const leftPad = Math.floor((w - maxLineLen) / 2);
  
  for (const line of lines) {
    const plainLine = " ".repeat(leftPad) + line;
    const padRight = Math.max(0, w - plainLine.length);
    console.log(D(B.v) + P(plainLine) + " ".repeat(padRight) + D(B.v));
  }
  
  console.log(D(B.v + " ".repeat(w) + B.v));

  const titleLeft = " ".repeat(10);
  const titleText = titleLeft + "plight  pretty Lighthouse CLI";
  const titlePad = Math.max(0, w - titleText.length);
  console.log(D(B.v) + titleLeft + P.bold("plight") + W("  pretty Lighthouse CLI") + " ".repeat(titlePad) + D(B.v));
  
  console.log(D(B.bl + B.h.repeat(w) + B.br));
  console.log();

  const commands = [
    ["plight <url>", "Run Lighthouse audit"],
    ["plight --compare <url1> <url2>", "Compare URLs"],
    ["plight --history", "Show audit history"],
    ["plight --replay", "Replay last audit"],
    ["plight -j <url>", "Output JSON report"],
    ["plight --help", "Show all options"],
  ];

  console.log(D(B.tl + B.h.repeat(w) + B.tr));
  for (const [cmd, desc] of commands) {
    const leftStr = "  " + cmd.padEnd(36);
    const plain = leftStr + desc;
    const padRight = Math.max(0, w - plain.length);
    console.log(D(B.v) + "  " + P(cmd.padEnd(36)) + D(desc) + " ".repeat(padRight) + D(B.v));
  }
  console.log(D(B.bl + B.h.repeat(w) + B.br));
  console.log(D(" ── Run ") + P("plight --help") + D(" for all options ──"));
  console.log();
}

export function printAsciiArt() {
  printBanner();
}
