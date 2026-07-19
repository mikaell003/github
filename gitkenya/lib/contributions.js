// lib/contributions.js
// GitHub exposes a logged-out-friendly HTML fragment at
// https://github.com/users/{username}/contributions
// with exact daily contribution counts for the last 12 months.
// No GraphQL token needed - this is what most "wrapped" clones use under the hood.

const cheerio = require('cheerio');

async function getContributions(username) {
  const res = await fetch(`https://github.com/users/${encodeURIComponent(username)}/contributions`, {
    headers: { 'User-Agent': 'gitkenya-app' },
  });
  if (!res.ok) {
    throw new Error(`Contributions fetch failed (${res.status}) for ${username}`);
  }
  const html = await res.text();
  const $ = cheerio.load(html);

  // Each day is a <td class="ContributionCalendar-day" data-date="..." data-level="0-4" id="...">
  // Each count lives in a sibling <tool-tip for="{id}">N contributions on ...</tool-tip>
  const idToCount = {};
  $('tool-tip').each((_, el) => {
    const forId = $(el).attr('for');
    const text = $(el).text().trim();
    const match = text.match(/^(\d+)\s+contributions?/);
    idToCount[forId] = match ? parseInt(match[1], 10) : 0;
  });

  const days = [];
  $('td.ContributionCalendar-day').each((_, el) => {
    const $el = $(el);
    const id = $el.attr('id');
    const date = $el.attr('data-date');
    const level = parseInt($el.attr('data-level') || '0', 10);
    if (!date) return;
    days.push({
      date,
      level,
      count: idToCount[id] ?? 0,
    });
  });

  days.sort((a, b) => (a.date < b.date ? -1 : 1));

  const total = days.reduce((sum, d) => sum + d.count, 0);
  const longestStreak = computeLongestStreak(days);
  const currentStreak = computeCurrentStreak(days);

  return { days, total, longestStreak, currentStreak };
}

function computeLongestStreak(days) {
  let longest = 0;
  let running = 0;
  for (const d of days) {
    if (d.count > 0) {
      running++;
      longest = Math.max(longest, running);
    } else {
      running = 0;
    }
  }
  return longest;
}

function computeCurrentStreak(days) {
  let streak = 0;
  for (let i = days.length - 1; i >= 0; i--) {
    if (days[i].count > 0) streak++;
    else break;
  }
  return streak;
}

module.exports = { getContributions };
