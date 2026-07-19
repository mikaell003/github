// lib/gitsacco.js
// Turns a GitHub profile into a matatu sacco membership card.

const { getUser, getRepos, getEvents } = require('./github');

// Fixed list keeps route assignment deterministic and recognisable -
// same username always gets the same route/sacco.
const ROUTES = [
  { route: 'Route 58', sacco: 'Embassava' },
  { route: 'Rongai Line', sacco: 'Rongai Shuttle' },
  { route: 'Route 111', sacco: 'Umoja Inner Core' },
  { route: 'Thika Road Super', sacco: 'Super Metro' },
  { route: 'Route 33', sacco: 'KBS Kenya Bus' },
  { route: 'Ngong Road Express', sacco: 'Double M' },
  { route: 'Route 46', sacco: 'City Hoppa' },
  { route: 'Kikuyu Line', sacco: 'Kikuyu Line Sacco' },
  { route: 'Route 24', sacco: 'Forward Travellers' },
  { route: 'Jogoo Road', sacco: 'Jogoo Road Shuttle' },
  { route: 'Route 105', sacco: 'Machakos Sacco' },
  { route: 'Outering Line', sacco: 'Outering Travellers' },
  { route: 'Route 237', sacco: 'Nairobi West Sacco' },
  { route: 'Route 9', sacco: 'Two-NK' },
  { route: 'Ronga Mtaani', sacco: 'Mtaani Riders' },
];

const RANKS = [
  { min: 0, label: 'Conductor in Training' },
  { min: 20, label: 'Fare Collector' },
  { min: 40, label: 'Route Regular' },
  { min: 55, label: 'Stage Manager' },
  { min: 70, label: 'Sacco Chairman' },
  { min: 85, label: 'Route 58 Legend' },
];

function hashString(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

function logScale(value, cap) {
  // Squashes an unbounded count into 0-100 using log growth, so one
  // outlier repo/follower count doesn't blow out the whole scale.
  if (value <= 0) return 0;
  const scaled = (Math.log10(value + 1) / Math.log10(cap + 1)) * 100;
  return Math.min(100, Math.round(scaled));
}

async function buildStats(username) {
  const [user, repos, events] = await Promise.all([
    getUser(username),
    getRepos(username),
    getEvents(username),
  ]);

  const totalStars = repos.reduce((sum, r) => sum + (r.stargazers_count || 0), 0);
  const totalForks = repos.reduce((sum, r) => sum + (r.forks_count || 0), 0);
  const languages = new Set(repos.map((r) => r.language).filter(Boolean));
  const pushEventsLast90d = events.filter((e) => e.type === 'PushEvent').length;

  const mseeWaMsimu = logScale(pushEventsLast90d, 100); // consistency/recent form
  const utility = logScale(languages.size * (repos.length || 1), 200); // diversity
  const fareCollection = logScale(user.followers + totalForks, 500); // reach
  const roadworthiness = logScale(totalStars, 300); // code health/quality proxy

  const overall = Math.round(
    mseeWaMsimu * 0.3 + utility * 0.2 + fareCollection * 0.25 + roadworthiness * 0.25
  );

  const routeIdx = hashString(username) % ROUTES.length;
  const { route, sacco } = ROUTES[routeIdx];
  const rank = [...RANKS].reverse().find((r) => overall >= r.min).label;

  return {
    username: user.login,
    avatarUrl: user.avatar_url,
    name: user.name || user.login,
    overall,
    mseeWaMsimu,
    utility,
    fareCollection,
    roadworthiness,
    route,
    sacco,
    rank,
    repoCount: repos.length,
    followers: user.followers,
  };
}

function renderCard(stats) {
  const {
    username,
    name,
    overall,
    mseeWaMsimu,
    utility,
    fareCollection,
    roadworthiness,
    route,
    sacco,
    rank,
  } = stats;

  const bar = (label, value, y) => `
    <text x="30" y="${y}" font-family="monospace" font-size="12" fill="#e8e8e8">${label}</text>
    <rect x="150" y="${y - 11}" width="180" height="14" rx="3" fill="#2a2a2a"/>
    <rect x="150" y="${y - 11}" width="${(value / 100) * 180}" height="14" rx="3" fill="#f2c14e"/>
    <text x="340" y="${y}" font-family="monospace" font-size="12" fill="#e8e8e8" text-anchor="end">${value}</text>
  `;

  return `
<svg width="420" height="300" viewBox="0 0 420 300" xmlns="http://www.w3.org/2000/svg">
  <rect width="420" height="300" rx="16" fill="#1b1b1b"/>
  <rect x="6" y="6" width="408" height="288" rx="12" fill="none" stroke="#f2c14e" stroke-width="2"/>

  <text x="30" y="38" font-family="monospace" font-size="18" fill="#f2c14e" font-weight="bold">${sacco}</text>
  <text x="30" y="58" font-family="monospace" font-size="12" fill="#9a9a9a">${route}</text>

  <circle cx="370" cy="45" r="26" fill="#2a2a2a" stroke="#f2c14e" stroke-width="2"/>
  <text x="370" y="52" font-family="monospace" font-size="20" fill="#f2c14e" text-anchor="middle" font-weight="bold">${overall}</text>

  <text x="30" y="90" font-family="monospace" font-size="15" fill="#ffffff" font-weight="bold">@${username}</text>
  <text x="30" y="108" font-family="monospace" font-size="11" fill="#9a9a9a">${name}</text>
  <text x="30" y="128" font-family="monospace" font-size="12" fill="#f2c14e">${rank}</text>

  ${bar('Msee wa Msimu', mseeWaMsimu, 165)}
  ${bar('Utility', utility, 190)}
  ${bar('Fare Collection', fareCollection, 215)}
  ${bar('Roadworthy', roadworthiness, 240)}

  <text x="30" y="280" font-family="monospace" font-size="9" fill="#5a5a5a">gitsacco.dev · your github, matatu-rated</text>
</svg>`.trim();
}

async function generateCard(username) {
  const stats = await buildStats(username);
  return renderCard(stats);
}

module.exports = { buildStats, renderCard, generateCard };
