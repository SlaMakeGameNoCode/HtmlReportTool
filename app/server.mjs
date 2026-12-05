// DOC.LAB app server: serves the window, reads pages and saves the owner's answers through app/trang.mjs, and tells
// open windows when files under a project's docs/trang change (an agent's tools write those files directly).
// No dependencies beyond Node 20+.
//   node app/server.mjs            (port 8161, or DOCLAB_PORT)
// Listens on 127.0.0.1 only. Exits by itself after DOCLAB_IDLE_MIN minutes (default 20) with no window open and no
// request, so a forgotten server does not keep running. 0 turns that off.
import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import * as S from './trang.mjs';
import './tinh.mjs';

const PORT = S.PORT, UI = path.join(S.APP_ROOT, 'ui');
const IDLE_MIN = (v => v !== undefined && v.trim() !== '' && isFinite(+v) && +v >= 0 ? +v : 20)(process.env.DOCLAB_IDLE_MIN);
const IDLE_MS = Math.round(IDLE_MIN * 60000);
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.json': 'application/json; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.md': 'text/plain; charset=utf-8', '.txt': 'text/plain; charset=utf-8' };
const log = (...a) => console.log(new Date().toLocaleString('sv-SE'), ...a);

/* ───────── open windows (server-sent events) and file watching ───────── */
const clients = new Map();   // open event streams: response → 'app' (an app window) or 'trang' (a page open in a window of its own, with no app window to relay events)
const soApp = () => [...clients.values()].filter(v => v === 'app').length;
const watchers = new Map();  // project → close()
let lastUse = Date.now();
function emit(event, data) { for (const res of clients.keys()) res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`); }

function watch(project) {
  if (watchers.has(project)) return;
  const dir = S.trangDir(project), pending = new Map();
  let fsw = null;
  const start = () => {
    try {
      fsw = fs.watch(dir, { recursive: true }, (_type, name) => {
        if (!name || /\.(tmp|lock)$/.test(name)) return;
        clearTimeout(pending.get(name));
        pending.set(name, setTimeout(() => { pending.delete(name); emit('doi', { duAn: project, tep: name.split(path.sep).join('/') }); }, 150));
      });
      fsw.on('error', () => { try { fsw.close(); } catch { /* closed */ } fsw = null; });
    } catch { fsw = null; }
  };
  start();
  const timer = setInterval(() => { if (!fsw) start(); }, 3000); // the folder may not exist yet
  watchers.set(project, () => { clearInterval(timer); try { fsw?.close(); } catch { /* closed */ } });
}
// A tool run by an agent may add a project while the window is open: look at the list now and then.
let duAnCu = null; // the list as last seen; null = not looked yet
async function dongBoDuAn() {
  if (!clients.size) { for (const [p, close] of watchers) { close(); watchers.delete(p); } duAnCu = null; return; }
  const ds = (await S.readState()).recent.filter(p => fs.existsSync(S.trangDir(p)));
  for (const p of ds) watch(p);
  const sig = ds.join('\n');
  if (duAnCu !== null && sig !== duAnCu) emit('doi', { duAn: null, tep: null });
  duAnCu = sig;
}
setInterval(() => dongBoDuAn().catch(() => {}), 2500);

if (IDLE_MS > 0) setInterval(() => {
  if (clients.size) { lastUse = Date.now(); return; }
  if (Date.now() - lastUse < IDLE_MS) return;
  log(`no window and no request for ${IDLE_MIN} min: exiting (DOCLAB_IDLE_MIN)`);
  S.xaTinh().finally(() => process.exit(0));
}, Math.max(250, Math.min(15000, IDLE_MS / 4)));

/* ───────── http helpers ───────── */
const send = (res, code, body, headers = {}) => { const data = typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body); res.writeHead(code, { 'Content-Type': typeof body === 'string' ? 'text/plain; charset=utf-8' : 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...headers }); res.end(data); };
const CODES = { NOT_FOUND: 404, FORBIDDEN: 403, CONFLICT: 409, BUSY: 423, BAD_REQUEST: 400 };
function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = []; let size = 0;
    req.on('data', c => { size += c.length; if (size > limit) { reject(new S.DocError(`the request is larger than ${Math.round(limit / 1048576)} MB`)); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks))); req.on('error', reject);
  });
}
const json = async req => { const b = await readBody(req, 8 << 20); try { return b.length ? JSON.parse(b.toString('utf8')) : {}; } catch { throw new S.DocError('the request body is not JSON'); } };

// Only this app's own pages (and local tools that send the header) may talk to the server. A web page open in the
// same browser can't: it is another site, can't set the header, and can't pass the Host check. A stored HTML page
// shown by /api/html runs without an origin of its own, so its requests are refused here too.
function allowed(req, url) {
  const host = req.headers.host || '';
  if (host !== `127.0.0.1:${PORT}` && host !== `localhost:${PORT}`) return 'wrong Host';
  const site = req.headers['sec-fetch-site'];
  if (site && site !== 'same-origin' && site !== 'none') return 'request from another site';
  const origin = req.headers.origin;
  if (origin && origin !== `http://127.0.0.1:${PORT}` && origin !== `http://localhost:${PORT}`) return 'request from another origin';
  const open = req.method === 'GET' && (!url.pathname.startsWith('/api/') || ['/api/file', '/api/html', '/api/events'].includes(url.pathname));
  if (!open && req.headers['x-doclab'] !== '1') return 'missing X-DocLab header';
  return null;
}
async function serveFile(res, abs, extraHeaders = {}) {
  let st; try { st = await fsp.stat(abs); } catch { return send(res, 404, 'not found'); }
  if (!st.isFile()) return send(res, 404, 'not found');
  res.writeHead(200, { 'Content-Type': MIME[path.extname(abs).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Content-Length': st.size, ...extraHeaders });
  fs.createReadStream(abs).pipe(res);
}

/* ───────── routes ───────── */
// Any program on this machine can ask this server for a file, so it hands out only what a page could show: files under
// docs/trang of a project that has pages, and no hidden names.
function duAnCoTrang(p) { const project = S.checkProject(p); if (!fs.existsSync(S.trangDir(project))) throw new S.DocError(`${project} has no docs/trang yet`, 'NOT_FOUND'); return project; }
const KHUNG_TINH = "sandbox allow-scripts; default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data:";
async function api(req, res, url) {
  const q = Object.fromEntries(url.searchParams), route = `${req.method} ${url.pathname}`;
  switch (route) {
    case 'GET /api/status': return send(res, 200, { app: 'DOC.LAB', version: S.VERSION, pid: process.pid, url: `http://127.0.0.1:${PORT}/`, windows: soApp(), pages: clients.size - soApp(), data: S.DATA, roots: S.ROOTS, autoStop: IDLE_MS > 0 ? `after ${IDLE_MIN} min with no window and no request` : 'off' });
    case 'GET /api/muc-luc': return send(res, 200, await S.mucLuc());
    case 'POST /api/mo': { const b = await json(req), p = duAnCoTrang(b.duAn); await S.rememberProject(p); await dongBoDuAn(); emit('mo', { duAn: p, viec: b.viec ?? null, vong: b.vong ?? null }); return send(res, 200, { ok: true, windows: soApp() }); }
    case 'GET /api/vong': return send(res, 200, await S.readVong(duAnCoTrang(q.duAn), q.viec, q.vong));
    case 'PUT /api/tra-loi': { const b = await json(req); return send(res, 200, await S.saveTraLoi(duAnCoTrang(q.duAn), q.viec, q.vong, b.traLoi, b.rev)); }
    case 'POST /api/anh': return send(res, 200, await S.saveAnh(duAnCoTrang(q.duAn), q.viec, await readBody(req, 12 << 20)));
    // A picture of a page, shown inside the app's page. Never run as a page of its own.
    case 'GET /api/file': return serveFile(res, S.shownFile(duAnCoTrang(q.duAn), q.path), { 'Content-Security-Policy': "sandbox; default-src 'none'; style-src 'unsafe-inline'; img-src data:", 'Cross-Origin-Resource-Policy': 'same-origin' });
    // A stored HTML page (an older page, a report), shown in a frame: its scripts run, but it has no origin, no network and no way to call this server.
    case 'GET /api/html': { const p = duAnCoTrang(q.duAn), r = await S.readVong(p, q.viec, q.vong); return serveFile(res, S.vongFile(p, r.viec.id, r.vong.so, 'html'), { 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': KHUNG_TINH }); }
    case 'GET /api/events': {
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
      clients.set(res, q.vai === 'trang' ? 'trang' : 'app'); dongBoDuAn().catch(() => {});
      res.write(`event: hello\ndata: ${JSON.stringify({ version: S.VERSION })}\n\n`);
      const beat = setInterval(() => res.write(': .\n\n'), 20000);
      req.on('close', () => { clearInterval(beat); clients.delete(res); lastUse = Date.now(); });
      return;
    }
    default: return send(res, 404, { error: `no route ${route}` });
  }
}

const CSP_UI = "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; connect-src 'self'; frame-src 'self'; frame-ancestors 'self'; base-uri 'none'; form-action 'none'";
const server = http.createServer(async (req, res) => {
  let url; try { url = new URL(req.url, `http://127.0.0.1:${PORT}`); } catch { return send(res, 400, 'bad url'); }
  const why = allowed(req, url);
  if (why) return send(res, 403, { error: `refused: ${why}` });
  try {
    if (url.pathname.startsWith('/api/')) { if (url.pathname !== '/api/status') lastUse = Date.now(); return await api(req, res, url); }
    if (req.method !== 'GET') return send(res, 405, 'method not allowed');
    const rel = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname.slice(1));
    const abs = path.resolve(UI, rel);
    if (abs !== UI && !abs.startsWith(UI + path.sep)) return send(res, 404, 'not found');
    return await serveFile(res, abs, { 'Content-Security-Policy': CSP_UI });
  } catch (e) {
    if (res.headersSent) return res.end();
    if (e instanceof S.DocError) return send(res, CODES[e.code] || 400, { error: e.message, code: e.code });
    log('error', req.method, url.pathname, e.stack || e);
    return send(res, 500, { error: String(e.message || e) });
  }
});
// Asked to stop (doc-lab stop, Ctrl+C): finish the .html copies that were waiting, then go.
for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, () => { log(`${sig}: exiting`); S.xaTinh().finally(() => process.exit(0)); setTimeout(() => process.exit(0), 3000).unref(); });
server.on('error', e => { console.error(e.code === 'EADDRINUSE' ? `Port ${PORT} is in use. Is DOC.LAB already running? Open http://127.0.0.1:${PORT}/ to see.` : e); process.exit(1); });
server.listen(PORT, '127.0.0.1', () => log(`DOC.LAB ${S.VERSION} at http://127.0.0.1:${PORT}/  data: ${S.DATA}  auto-stop: ${IDLE_MS > 0 ? IDLE_MIN + ' min' : 'off'}`));
