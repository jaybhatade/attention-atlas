const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const api = require('./api/translate');
const assets = {'/': ['index.html','text/html'], '/app.js': ['app.js','text/javascript'], '/style.css': ['style.css','text/css']};
http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/api/translate') {
    req.query = Object.fromEntries(url.searchParams);
    res.status = code => { res.statusCode = code; return res; };
    res.json = value => { res.setHeader('Content-Type','application/json'); res.end(JSON.stringify(value)); };
    return api(req, res);
  }
  const asset = Object.hasOwn(assets, url.pathname) && assets[url.pathname];
  if (!asset) { res.writeHead(404); return res.end(); }
  res.setHeader('Content-Type', asset[1] + '; charset=utf-8');
  fs.createReadStream(path.join(__dirname, 'public', asset[0])).pipe(res);
}).listen(process.env.PORT || 3000, () => console.log('Attention visualizer listening on port', process.env.PORT || 3000));
