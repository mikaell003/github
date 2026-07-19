// server.js
// Local dev server so you can test both tools before deploying to Vercel.
// Run: node server.js, then open http://localhost:3000
// On Vercel, the /api/*.js files are picked up automatically as serverless
// functions and this file is not used.

const http = require('http');
const fs = require('fs');
const path = require('path');
const { generateCard } = require('./lib/gitsacco');
const { generatePlot } = require('./lib/gitplot');

const PORT = process.env.PORT || 3000;

function sendSvg(res, status, svg) {
  res.writeHead(status, { 'Content-Type': 'image/svg+xml' });
  res.end(svg);
}

function errorSvg(username, bg, fg) {
  return `<svg width="420" height="80" xmlns="http://www.w3.org/2000/svg"><rect width="420" height="80" fill="${bg}"/><text x="20" y="45" font-family="monospace" font-size="13" fill="${fg}">Could not find GitHub user "${username}"</text></svg>`;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);

  if (url.pathname.startsWith('/api/gitsacco/')) {
    const username = decodeURIComponent(url.pathname.split('/').pop());
    try {
      const svg = await generateCard(username);
      sendSvg(res, 200, svg);
    } catch (e) {
      console.error(e.message);
      sendSvg(res, 404, errorSvg(username, '#1b1b1b', '#f2c14e'));
    }
    return;
  }

  if (url.pathname.startsWith('/api/gitplot/')) {
    const username = decodeURIComponent(url.pathname.split('/').pop());
    try {
      const svg = await generatePlot(username);
      sendSvg(res, 200, svg);
    } catch (e) {
      console.error(e.message);
      sendSvg(res, 404, errorSvg(username, '#1e1a12', '#dfffb0'));
    }
    return;
  }

  // Static file serving for the landing page
  let filePath = url.pathname === '/' ? '/index.html' : url.pathname;
  filePath = path.join(__dirname, 'public', filePath);
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    const ext = path.extname(filePath);
    const type = ext === '.html' ? 'text/html' : ext === '.js' ? 'text/javascript' : 'text/plain';
    res.writeHead(200, { 'Content-Type': type });
    res.end(data);
  });
});

server.listen(PORT, () => {
  console.log(`gitkenya running at http://localhost:${PORT}`);
});
