// lib/github.js
// Thin wrapper around the public GitHub REST API.
// Works unauthenticated (60 req/hr/IP) but strongly recommend setting
// GITHUB_TOKEN in production to get 5,000 req/hr and avoid 403s.

const GITHUB_API = 'https://api.github.com';

async function ghFetch(path) {
  const headers = {
    'User-Agent': 'gitkenya-app',
    Accept: 'application/vnd.github+json',
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  const res = await fetch(`${GITHUB_API}${path}`, { headers });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`GitHub API ${res.status} for ${path}: ${body.slice(0, 200)}`);
  }
  return res.json();
}

async function getUser(username) {
  return ghFetch(`/users/${encodeURIComponent(username)}`);
}

// Pulls up to 500 owned repos (5 pages x 100) - enough for scoring purposes.
async function getRepos(username) {
  let repos = [];
  for (let page = 1; page <= 5; page++) {
    const batch = await ghFetch(
      `/users/${encodeURIComponent(username)}/repos?per_page=100&page=${page}&type=owner&sort=updated`
    );
    repos = repos.concat(batch);
    if (batch.length < 100) break;
  }
  return repos;
}

// Public events only cover ~90 days and don't include private activity,
// but they're free (no token needed) and good enough for a "recent form" signal.
async function getEvents(username) {
  try {
    return await ghFetch(`/users/${encodeURIComponent(username)}/events/public?per_page=100`);
  } catch (e) {
    return [];
  }
}

module.exports = { getUser, getRepos, getEvents };
