/*
 * Serves site/ the way GitHub Pages does: a folder without its slash is sent to the one with it,
 * and an unknown address gets 404.html. That is what the forward to the game needs to be tried.
 *
 *     node tools/serve.cjs        then open http://localhost:8000/
 */
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'site');
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.xml': 'application/xml', '.txt': 'text/plain', '.gif': 'image/gif', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.zip': 'application/zip' };
http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  let f = path.join(root, decodeURIComponent(u.pathname));
  if (!f.startsWith(root)) f = root;
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) {
    if (!u.pathname.endsWith('/')) { res.writeHead(301, { Location: u.pathname + '/' + u.search }); return res.end(); }
    f = path.join(f, 'index.html');
  }
  if (!fs.existsSync(f)) { res.writeHead(404, { 'Content-Type': 'text/html' }); return res.end(fs.readFileSync(path.join(root, '404.html'))); }
  res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' });
  res.end(fs.readFileSync(f));
}).listen(8000, () => console.log('http://localhost:8000/'));
