// api/gitsacco/[username].js
// Deploy target: Vercel. GET /api/gitsacco/torvalds -> SVG card.
// Set GITHUB_TOKEN in your Vercel project env vars to avoid rate limits.

const { generateCard } = require('../../lib/gitsacco');

module.exports = async (req, res) => {
  const { username } = req.query;
  if (!username) {
    res.status(400).json({ error: 'username required' });
    return;
  }
  try {
    const svg = await generateCard(username);
    res.setHeader('Content-Type', 'image/svg+xml');
    // Cache at the edge for a day - GitHub stats don't need to be real-time.
    res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=86400');
    res.status(200).send(svg);
  } catch (err) {
    res.setHeader('Content-Type', 'image/svg+xml');
    res.status(404).send(
      `<svg width="420" height="80" xmlns="http://www.w3.org/2000/svg"><rect width="420" height="80" fill="#1b1b1b"/><text x="20" y="45" font-family="monospace" font-size="13" fill="#f2c14e">Could not find GitHub user "${username}"</text></svg>`
    );
  }
};
