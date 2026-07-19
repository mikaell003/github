// lib/gitplot.js
// Turns a GitHub contribution calendar into a growing shamba (farm plot).
// Each day = one tile. Commit count on that day = crop growth stage.

const { getContributions } = require('./contributions');

const SOIL = '#3d2b1f';
const TILE_COLORS = ['#5c4433', '#7a9c4e', '#5da33b', '#3f8c2a', '#2e6e1f'];
// level 0 = bare soil, 1 = seedling, 2 = growing, 3 = mature, 4 = full crop

function levelToTile(level) {
  // level 0-4 comes straight from GitHub's own contribution intensity buckets.
  return TILE_COLORS[level] || TILE_COLORS[0];
}

function cropIcon(level, x, y, size) {
  if (level === 0) return ''; // bare soil, nothing drawn
  const cx = x + size / 2;
  const cy = y + size / 2;
  if (level === 1) {
    // seedling: single short stem
    return `<line x1="${cx}" y1="${y + size - 2}" x2="${cx}" y2="${cy}" stroke="#c8e6a0" stroke-width="1.5"/>`;
  }
  if (level === 2) {
    // growing: stem + small leaf
    return `<line x1="${cx}" y1="${y + size - 2}" x2="${cx}" y2="${y + 2}" stroke="#c8e6a0" stroke-width="1.5"/>
            <circle cx="${cx}" cy="${y + 3}" r="2" fill="#d9f2b0"/>`;
  }
  if (level === 3) {
    // mature: taller stalk with a couple leaves
    return `<line x1="${cx}" y1="${y + size - 2}" x2="${cx}" y2="${y}" stroke="#dfffb0" stroke-width="1.5"/>
            <circle cx="${cx - 2}" cy="${y + 4}" r="2" fill="#eaffc0"/>
            <circle cx="${cx + 2}" cy="${y + 7}" r="2" fill="#eaffc0"/>`;
  }
  // level 4: full harvest - little sun-yellow crop head
  return `<line x1="${cx}" y1="${y + size - 2}" x2="${cx}" y2="${y}" stroke="#fff2b0" stroke-width="1.5"/>
          <circle cx="${cx}" cy="${y + 1}" r="3.5" fill="#f2c14e"/>`;
}

function renderPlot(username, data) {
  const { days, total, longestStreak, currentStreak } = data;
  const tile = 11;
  const gap = 2;
  const cols = Math.ceil(days.length / 7);
  const gridWidth = cols * (tile + gap);
  const gridHeight = 7 * (tile + gap);
  const paddingX = 24;
  const paddingTop = 90;
  const width = gridWidth + paddingX * 2;
  const height = paddingTop + gridHeight + 50;

  let tiles = '';
  days.forEach((d, i) => {
    const col = Math.floor(i / 7);
    const row = i % 7;
    const x = paddingX + col * (tile + gap);
    const y = paddingTop + row * (tile + gap);
    tiles += `<rect x="${x}" y="${y}" width="${tile}" height="${tile}" rx="2" fill="${levelToTile(d.level)}"/>`;
    tiles += cropIcon(d.level, x, y, tile);
  });

  const harvestBadge =
    longestStreak >= 30
      ? `<text x="${paddingX}" y="${paddingTop + gridHeight + 34}" font-family="monospace" font-size="11" fill="#f2c14e">🌾 Harvest badge: ${longestStreak}-day longest streak</text>`
      : `<text x="${paddingX}" y="${paddingTop + gridHeight + 34}" font-family="monospace" font-size="11" fill="#9a9a9a">Longest streak: ${longestStreak} days</text>`;

  return `
<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
  <rect width="${width}" height="${height}" rx="16" fill="#1e1a12"/>
  <rect x="6" y="6" width="${width - 12}" height="${height - 12}" rx="12" fill="none" stroke="#5da33b" stroke-width="2"/>

  <text x="${paddingX}" y="36" font-family="monospace" font-size="18" fill="#dfffb0" font-weight="bold">@${username}'s shamba</text>
  <text x="${paddingX}" y="56" font-family="monospace" font-size="12" fill="#9a9a9a">${total} contributions grown this year · current streak: ${currentStreak}d</text>

  <rect x="${paddingX - 4}" y="${paddingTop - 4}" width="${gridWidth + 8}" height="${gridHeight + 8}" rx="4" fill="${SOIL}"/>
  ${tiles}

  ${harvestBadge}
  <text x="${paddingX}" y="${height - 14}" font-family="monospace" font-size="9" fill="#5a5a5a">gitplot.dev · your github, grown</text>
</svg>`.trim();
}

async function generatePlot(username) {
  const data = await getContributions(username);
  return renderPlot(username, data);
}

module.exports = { renderPlot, generatePlot };
