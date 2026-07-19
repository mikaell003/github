// api/gitplot/[username].js
// Deploy target: Vercel. GET /api/gitplot/torvalds -> SVG shamba.
// No token needed - scrapes GitHub's public (logged-out) contributions page.

const { generatePlot } = require('../../lib/gitplot');

module.exports = async (req, res) => {
  const { username } = req.query;
  if (!username) {
    res.status(400).json({ error: 'username required' });
    return;
  }
  try {
    const svg = await generatePlot(username);
    res.setHeader('Content-Type', 'image/svg+xml');
    res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=86400');
    res.status(200).send(svg);
  } catch (err) {
    res.setHeader('Content-Type', 'image/svg+xml');
    res.status(404).send(
      `<svg width="420" height="80" xmlns="http://www.w3.org/2000/svg"><rect width="420" height="80" fill="#1e1a12"/><text x="20" y="45" font-family="monospace" font-size="13" fill="#dfffb0">Could not find GitHub user "${username}"</text></svg>`
    );
  }
};
