const fs = require('fs');
const path = require('path');

// Data extracted from plot CSVs
const rewarded = [
  { participant: 'P2', effect: -610.5 },
  { participant: 'P3', effect: 498.5 },
  { participant: 'P4', effect: -38.5 },
];

const unrewarded = [
  { participant: 'P1', effect: 241.5 },
  { participant: 'P5', effect: 27.5 },
  { participant: 'P6', effect: -446.5 },
  { participant: 'P7', effect: 202.5 },
];

const rewAvg = rewarded.reduce((s, d) => s + d.effect, 0) / rewarded.length;
const unrAvg = unrewarded.reduce((s, d) => s + d.effect, 0) / unrewarded.length;

// Chart dimensions
const W = 700, H = 500;
const marginLeft = 80, marginRight = 30, marginTop = 50, marginBottom = 80;
const chartW = W - marginLeft - marginRight;
const chartH = H - marginTop - marginBottom;

// All values for scale
const allValues = [...rewarded.map(d => d.effect), ...unrewarded.map(d => d.effect), rewAvg, unrAvg];
const minVal = Math.min(...allValues);
const maxVal = Math.max(...allValues);
const padding = (maxVal - minVal) * 0.15 || 50;
const yMin = minVal - padding;
const yMax = maxVal + padding;

function yScale(val) {
  return marginTop + chartH - ((val - yMin) / (yMax - yMin)) * chartH;
}

// X positions: unrewarded (P1,P5,P6,P7) then gap then rewarded (P2,P3,P4)
const totalPoints = unrewarded.length + rewarded.length;
const slotW = chartW / (totalPoints + 2); // +2 for spacing between groups and avg bars

// Slots: 0..3 = unrewarded, 4 = gap, 5..7 = rewarded
// We'll use 9 slots total
const nSlots = 10;
const slotWidth = chartW / nSlots;

function xSlot(i) {
  return marginLeft + (i + 0.5) * slotWidth;
}

// Unrewarded at slots 0,1,2,3; avg at slot 4; rewarded at 5,6,7; avg at 8
const unrX = unrewarded.map((_, i) => xSlot(i));
const unrAvgX = xSlot(4);
const rewX = rewarded.map((_, i) => xSlot(5 + i));
const rewAvgX = xSlot(8);

const rewColor = '#E05C5C';    // red for rewarded
const unrColor = '#4A90D9';    // blue for unrewarded
const rewAvgColor = '#B02020';
const unrAvgColor = '#1A5FA0';

const barW = slotWidth * 0.55;

function bar(x, val, color, opacity = 1) {
  const y0 = yScale(0);
  const y1 = yScale(val);
  const top = Math.min(y0, y1);
  const height = Math.abs(y0 - y1);
  return `<rect x="${x - barW / 2}" y="${top}" width="${barW}" height="${height}" fill="${color}" opacity="${opacity}" stroke="${color}" stroke-width="1"/>`;
}

function label(x, val, color) {
  const y = yScale(val);
  const offset = val >= 0 ? -8 : 12;
  return `<text x="${x}" y="${y + offset}" text-anchor="middle" font-size="12" fill="${color}" font-weight="bold">${val.toFixed(1)}</text>`;
}

// Y axis ticks
const tickCount = 8;
const tickStep = (yMax - yMin) / tickCount;
let yTicks = '';
for (let i = 0; i <= tickCount; i++) {
  const val = yMin + i * tickStep;
  const y = yScale(val);
  yTicks += `<line x1="${marginLeft - 5}" y1="${y}" x2="${marginLeft}" y2="${y}" stroke="#666" stroke-width="1"/>`;
  yTicks += `<text x="${marginLeft - 10}" y="${y + 4}" text-anchor="end" font-size="11" fill="#444">${Math.round(val)}</text>`;
  yTicks += `<line x1="${marginLeft}" y1="${y}" x2="${marginLeft + chartW}" y2="${y}" stroke="#eee" stroke-width="1"/>`;
}

// Zero line
const zeroY = yScale(0);
const zeroLine = `<line x1="${marginLeft}" y1="${zeroY}" x2="${marginLeft + chartW}" y2="${zeroY}" stroke="#999" stroke-width="1.5" stroke-dasharray="4,3"/>`;

// Participant x-labels
let xLabels = '';
unrewarded.forEach((d, i) => {
  xLabels += `<text x="${unrX[i]}" y="${H - marginBottom + 18}" text-anchor="middle" font-size="12" fill="${unrColor}">${d.participant}</text>`;
});
xLabels += `<text x="${unrAvgX}" y="${H - marginBottom + 18}" text-anchor="middle" font-size="12" fill="${unrAvgColor}" font-weight="bold">Avg</text>`;
rewarded.forEach((d, i) => {
  xLabels += `<text x="${rewX[i]}" y="${H - marginBottom + 18}" text-anchor="middle" font-size="12" fill="${rewColor}">${d.participant}</text>`;
});
xLabels += `<text x="${rewAvgX}" y="${H - marginBottom + 18}" text-anchor="middle" font-size="12" fill="${rewAvgColor}" font-weight="bold">Avg</text>`;

// Group labels
const unrGroupX = (unrX[0] + unrAvgX) / 2;
const rewGroupX = (rewX[0] + rewAvgX) / 2;
const groupLabelY = H - marginBottom + 40;
xLabels += `<text x="${unrGroupX}" y="${groupLabelY}" text-anchor="middle" font-size="13" fill="${unrAvgColor}" font-weight="bold">Unrewarded</text>`;
xLabels += `<text x="${rewGroupX}" y="${groupLabelY}" text-anchor="middle" font-size="13" fill="${rewAvgColor}" font-weight="bold">Rewarded</text>`;

// Divider line between groups
const dividerX = (unrAvgX + rewX[0]) / 2;
const dividerLine = `<line x1="${dividerX}" y1="${marginTop}" x2="${dividerX}" y2="${marginTop + chartH}" stroke="#ccc" stroke-width="1.5" stroke-dasharray="6,4"/>`;

// Build bars
let bars = '';
unrewarded.forEach((d, i) => {
  bars += bar(unrX[i], d.effect, unrColor);
  bars += label(unrX[i], d.effect, unrColor);
});
bars += bar(unrAvgX, unrAvg, unrAvgColor, 0.85);
bars += label(unrAvgX, unrAvg, unrAvgColor);

rewarded.forEach((d, i) => {
  bars += bar(rewX[i], d.effect, rewColor);
  bars += label(rewX[i], d.effect, rewColor);
});
bars += bar(rewAvgX, rewAvg, rewAvgColor, 0.85);
bars += label(rewAvgX, rewAvg, rewAvgColor);

// Axes
const axes = `
  <line x1="${marginLeft}" y1="${marginTop}" x2="${marginLeft}" y2="${marginTop + chartH}" stroke="#666" stroke-width="2"/>
  <line x1="${marginLeft}" y1="${marginTop + chartH}" x2="${marginLeft + chartW}" y2="${marginTop + chartH}" stroke="#666" stroke-width="2"/>
`;

// Legend
const legend = `
  <rect x="${W - marginRight - 160}" y="${marginTop}" width="14" height="14" fill="${unrColor}"/>
  <text x="${W - marginRight - 142}" y="${marginTop + 11}" font-size="12" fill="#333">Unrewarded</text>
  <rect x="${W - marginRight - 160}" y="${marginTop + 22}" width="14" height="14" fill="${rewColor}"/>
  <text x="${W - marginRight - 142}" y="${marginTop + 33}" font-size="12" fill="#333">Rewarded</text>
`;

const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" style="background:#fff; font-family: Arial, sans-serif;">
  <!-- Title -->
  <text x="${W / 2}" y="30" text-anchor="middle" font-size="16" font-weight="bold" fill="#222">Practice Effect by Participant</text>
  <!-- Y axis label -->
  <text x="16" y="${marginTop + chartH / 2}" text-anchor="middle" font-size="13" fill="#444" transform="rotate(-90, 16, ${marginTop + chartH / 2})">Practice Effect (ms/bit)</text>
  ${yTicks}
  ${zeroLine}
  ${dividerLine}
  ${axes}
  ${bars}
  ${xLabels}
  ${legend}
</svg>`;

const outPath = path.join(__dirname, '..', 'Results', 'practice_effect_plot.svg');
fs.writeFileSync(outPath, svg, 'utf8');
console.log('Saved to:', outPath);
console.log('\nData summary:');
console.log('Unrewarded:', unrewarded.map(d => `${d.participant}: ${d.effect}`).join(', '));
console.log(`Unrewarded avg: ${unrAvg.toFixed(2)}`);
console.log('Rewarded:', rewarded.map(d => `${d.participant}: ${d.effect}`).join(', '));
console.log(`Rewarded avg: ${rewAvg.toFixed(2)}`);
