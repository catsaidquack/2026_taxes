// Draws the "Practice Effect by Participant" scatter plot from every
// Results/*_plot_*.csv file, in the same style as practice_effect_scatter_v3.
//
// Usage:  node tools/plot_practice_effect_scatter.js [outputName]
//   outputName defaults to practice_effect_scatter_v4
//   Writes plot_graph/<outputName>.svg and plot_graph/<outputName>.html

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const RESULTS_DIR = path.join(ROOT, 'Results');
const OUT_DIR = path.join(ROOT, 'plot_graph');
const outName = process.argv[2] || 'practice_effect_scatter_v4';

// ---------- 1. Read the practice effect of every participant ----------
const participants = [];
for (const file of fs.readdirSync(RESULTS_DIR)) {
  const m = file.match(/^P(\d+)_v\d+_experiment_(rewarded|unrewarded)_.*_plot_.*\.csv$/);
  if (!m) continue;
  const lines = fs.readFileSync(path.join(RESULTS_DIR, file), 'utf8').split(/\r?\n/);
  const row = lines.find(l => l.startsWith('practice effect,'));
  if (!row) { console.warn('No practice effect row in', file); continue; }
  const effect = parseFloat(row.split(',')[1]);
  if (Number.isNaN(effect)) { console.warn('Bad practice effect in', file); continue; }
  participants.push({ id: Number(m[1]), group: m[2], effect });
}
participants.sort((a, b) => a.id - b.id);

const unrewarded = participants.filter(p => p.group === 'unrewarded');
const rewarded = participants.filter(p => p.group === 'rewarded');
const mean = arr => arr.reduce((s, p) => s + p.effect, 0) / arr.length;
const unrAvg = mean(unrewarded);
const rewAvg = mean(rewarded);

// ---------- 2. Layout ----------
const SLOT = 20;                 // horizontal space per participant (px)
const LEFT = 80, TOP = 50, BOTTOM = 460;
const GAP = 40;                  // space between the two groups
const AVG_SLOT = 95;             // column after each group's dots for its average
const unrWidth = unrewarded.length * SLOT;
const rewWidth = rewarded.length * SLOT;
const RIGHT = LEFT + 10 + unrWidth + AVG_SLOT + GAP + rewWidth + AVG_SLOT;
const W = RIGHT + 130;
const H = 560;

// Y range: round out to the next 200 beyond the data
const STEP = 200;
const allVals = participants.map(p => p.effect);
const yMin = Math.floor(Math.min(...allVals) / STEP) * STEP;
const yMax = Math.ceil(Math.max(...allVals) / STEP) * STEP;
const y = v => TOP + (yMax - v) / (yMax - yMin) * (BOTTOM - TOP);
const r1 = v => Math.round(v * 10) / 10;

const unrX = i => LEFT + 10 + SLOT / 2 + i * SLOT;
const rewStart = LEFT + 10 + unrWidth + AVG_SLOT + GAP;
const rewX = i => rewStart + SLOT / 2 + i * SLOT;
const dividerX = LEFT + 10 + unrWidth + AVG_SLOT + GAP / 2;
const unrMid = LEFT + 10 + (unrWidth + AVG_SLOT) / 2;
const rewMid = rewStart + (rewWidth + AVG_SLOT) / 2;
// The average diamond sits in its own column, just after the group's last dot
const unrAvgX = LEFT + 10 + unrWidth + 20;
const rewAvgX = rewStart + rewWidth + 20;

const UNR = { fill: '#4A90D9', stroke: '#2060A0', avgFill: '#1A60A8', avgStroke: '#0A3070' };
const REW = { fill: '#E05C5C', stroke: '#A02020', avgFill: '#A02020', avgStroke: '#600000' };

// ---------- 3. Build the SVG ----------
let s = '';
s += `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" style="background:#fff; font-family: Arial, sans-serif;">\n\n`;
s += `  <!-- Title -->\n`;
s += `  <text x="${W / 2}" y="32" text-anchor="middle" font-size="16" font-weight="bold" fill="#222">Practice Effect by Participant</text>\n\n`;
s += `  <!-- Y axis label -->\n`;
s += `  <text x="16" y="255" text-anchor="middle" font-size="13" fill="#444" transform="rotate(-90, 16, 255)">Practice Effect (ms/bit)</text>\n\n`;

s += `  <!-- Y gridlines and tick labels -->\n`;
for (let v = yMin; v <= yMax; v += STEP) {
  const yy = r1(y(v));
  if (v === 0) {
    s += `  <line x1="${LEFT}" y1="${yy}" x2="${RIGHT}" y2="${yy}" stroke="#999" stroke-width="1.5" stroke-dasharray="5,3"/>\n`;
  } else {
    s += `  <line x1="${LEFT}" y1="${yy}" x2="${RIGHT}" y2="${yy}" stroke="#eee" stroke-width="1"/>\n`;
  }
  s += `  <line x1="${LEFT - 5}" y1="${yy}" x2="${LEFT}" y2="${yy}" stroke="#888" stroke-width="1"/>\n`;
  s += `  <text x="${LEFT - 8}" y="${yy + 4}" text-anchor="end" font-size="11" fill="#555">${v}</text>\n`;
}

s += `\n  <!-- Axes -->\n`;
s += `  <line x1="${LEFT}" y1="${TOP}" x2="${LEFT}" y2="${BOTTOM}" stroke="#666" stroke-width="2"/>\n`;
s += `  <line x1="${LEFT}" y1="${BOTTOM}" x2="${RIGHT}" y2="${BOTTOM}" stroke="#666" stroke-width="2"/>\n\n`;
s += `  <!-- Divider between Unrewarded / Rewarded groups -->\n`;
s += `  <line x1="${dividerX}" y1="${TOP}" x2="${dividerX}" y2="${BOTTOM + 5}" stroke="#ccc" stroke-width="1.5" stroke-dasharray="6,4"/>\n\n`;

function dots(list, xOf, c, label) {
  let out = `  <!-- ===================== ${label} dots: ${c.fill} ===================== -->\n`;
  list.forEach((p, i) => {
    const cx = r1(xOf(i)), cy = r1(y(p.effect));
    out += `  <!-- P${p.id}: val=${p.effect} -->\n`;
    out += `  <circle cx="${cx}" cy="${cy}" r="7" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.5"/>\n`;
    // Values alternate above/below the dot so neighbouring labels do not overlap
    const ly = i % 2 === 0 ? cy - 11 : cy + 19;
    out += `  <text x="${cx}" y="${r1(ly)}" text-anchor="middle" font-size="8" fill="${c.stroke}" font-weight="bold">${p.effect.toFixed(1)}</text>\n`;
    out += `  <text x="${cx}" y="${BOTTOM + 15}" text-anchor="middle" font-size="9" fill="${c.stroke}" transform="rotate(-45, ${cx}, ${BOTTOM + 15})">P${p.id}</text>\n`;
  });
  return out + '\n';
}

function avgDiamond(avg, x, groupStart, c, label) {
  const yy = r1(y(avg));
  let out = `  <!-- Avg ${label} diamond: avg=${avg.toFixed(1)} -->\n`;
  // Faint dashed line across the group's dots at the average
  out += `  <line x1="${groupStart}" y1="${yy}" x2="${x}" y2="${yy}" stroke="${c.avgFill}" stroke-width="1" stroke-dasharray="3,3" opacity="0.6"/>\n`;
  out += `  <polygon points="${x},${yy - 10} ${x + 10},${yy} ${x},${yy + 10} ${x - 10},${yy}" fill="${c.avgFill}" stroke="${c.avgStroke}" stroke-width="1.5"/>\n`;
  out += `  <text x="${x + 14}" y="${yy + 4}" text-anchor="start" font-size="11" fill="${c.avgFill}" font-weight="bold">Avg: ${avg.toFixed(1)}</text>\n`;
  out += `  <text x="${x}" y="${BOTTOM + 15}" text-anchor="middle" font-size="9" fill="${c.avgFill}" font-weight="bold">Avg</text>\n\n`;
  return out;
}

s += dots(unrewarded, unrX, UNR, 'UNREWARDED');
s += dots(rewarded, rewX, REW, 'REWARDED');
s += avgDiamond(unrAvg, unrAvgX, LEFT + 10, UNR, 'unrewarded');
s += avgDiamond(rewAvg, rewAvgX, rewStart, REW, 'rewarded');

s += `  <!-- Group labels -->\n`;
s += `  <text x="${unrMid}" y="${BOTTOM + 60}" text-anchor="middle" font-size="13" fill="${UNR.stroke}" font-weight="bold">Unrewarded (n=${unrewarded.length})</text>\n`;
s += `  <text x="${rewMid}" y="${BOTTOM + 60}" text-anchor="middle" font-size="13" fill="${REW.stroke}" font-weight="bold">Rewarded (n=${rewarded.length})</text>\n\n`;

s += `  <!-- Legend -->\n`;
const lx = RIGHT + 15;
s += `  <circle cx="${lx}" cy="63" r="7" fill="${UNR.fill}" stroke="${UNR.stroke}" stroke-width="1.5"/>\n`;
s += `  <text x="${lx + 13}" y="67" font-size="12" fill="#333">Unrewarded</text>\n`;
s += `  <circle cx="${lx}" cy="83" r="7" fill="${REW.fill}" stroke="${REW.stroke}" stroke-width="1.5"/>\n`;
s += `  <text x="${lx + 13}" y="87" font-size="12" fill="#333">Rewarded</text>\n`;
s += `  <polygon points="${lx},100 ${lx + 8},108 ${lx},116 ${lx - 8},108" fill="${UNR.avgFill}" stroke="${UNR.avgStroke}" stroke-width="1.2"/>\n`;
s += `  <text x="${lx + 13}" y="112" font-size="12" fill="#333">Group</text>\n`;
s += `  <text x="${lx + 13}" y="126" font-size="12" fill="#333">Average</text>\n`;
s += `</svg>`;

fs.writeFileSync(path.join(OUT_DIR, outName + '.svg'), '<?xml version="1.0" encoding="UTF-8"?>\n' + s);
fs.writeFileSync(path.join(OUT_DIR, outName + '.html'),
  '<!DOCTYPE html><html><body style="margin:0;padding:0;background:white;">' + s + '\n</body></html>\n');

console.log(`Unrewarded n=${unrewarded.length}, avg=${unrAvg.toFixed(1)}`);
console.log(`Rewarded   n=${rewarded.length}, avg=${rewAvg.toFixed(1)}`);
console.log(`Wrote plot_graph/${outName}.svg and .html`);
