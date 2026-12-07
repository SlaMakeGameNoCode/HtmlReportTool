// DOC.LAB app server: serves the window, reads pages and saves the owner's answers through app/trang.mjs, and tells
// open windows when files under a project's docs/trang change (an agent's tools write those files directly).
// No dependencies beyond Node 20+.
//   node app/server.mjs            (port 8161, or DOCLAB_PORT)
// Listens on 127.0.0.1 only. Exits by itself after DOCLAB_IDLE_MIN minutes (default 20) with no window open and no
// request, so a forgotten server does not keep running. 0 turns that off.
// Remote access (app/xa.mjs) does not change where it listens: a tunnel brings requests to the same port, and those
// requests follow rules of their own (see the request handler at the end).
// On a machine made the "máy chính" of several (app/may.mjs), the same process has a second listener, the door for the
// owner's other machines. It has its own handler: nothing that arrives here is ever answered as a machine, and nothing
// that arrives there gets the window or /api.
// Those two modules are the network side of the app. Each is loaded only on a machine where it is set up (its file is in
// the data folder), or when this machine's owner asks for it; until then X and M below are null.
import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { pipeline } from 'node:stream';
import { execFile } from 'node:child_process';
import * as S from './trang.mjs';
import './tinh.mjs';

const PORT = S.PORT, UI = path.join(S.APP_ROOT, 'ui');
const IDLE_MIN = (v => v !== undefined && v.trim() !== '' && isFinite(+v) && +v >= 0 ? +v : 20)(process.env.DOCLAB_IDLE_MIN);
const IDLE_MS = Math.round(IDLE_MIN * 60000);
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.json': 'application/json; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.mp4': 'video/mp4', '.webm': 'video/webm', '.md': 'text/plain; charset=utf-8', '.txt': 'text/plain; charset=utf-8' };
const log = (...a) => console.log(new Date().toLocaleString('sv-SE'), ...a);

/* ───────── open windows (server-sent events) and file watching ───────── */
const clients = new Map();   // open event streams: response → 'app' (an app window), 'trang' (a page open in a window of its own, with no app window to relay events) or 'xa' (opened from far away)
const dem = vai => [...clients.values()].filter(v => v === vai).length;
const soApp = () => dem('app');   // windows on this machine: one opened from far away is not a window an agent can show a page in
const watchers = new Map();  // project → close()
let lastUse = Date.now();
// A window that stopped reading its stream is let go, not fed: what it has not read would pile up in this server's memory without
// end. The browser connects again by itself, and a window asks for what it missed whenever its stream opens.
function viet(res, chu) { if (res.writableLength > 262144) { clients.delete(res); res.destroy(); return; } res.write(chu); }
function emit(event, data) { const chu = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`; for (const res of [...clients.keys()]) viet(res, chu); }

function watch(project) {
  if (watchers.has(project)) return;
  const dir = S.trangDir(project), pending = new Map();
  let fsw = null, lut = null;   // lut: while changes pour in, the timer of the one event that stands for all of them
  const start = () => {
    try {
      fsw = fs.watch(dir, { recursive: true }, (_type, name) => {
        if (!name || /\.(tmp|lock)$/.test(name)) return;
        // Very many files changing at once (a machine sending a whole project, or one that does not stop writing): the windows get
        // one event a second that says "look again" (tep "*"), not one per file. Neither this server nor a window is kept busy.
        if (lut || pending.size >= 100) {
          for (const t of pending.values()) clearTimeout(t); pending.clear();
          lut ||= setTimeout(() => { lut = null; emit('doi', { duAn: project, tep: '*' }); }, 1000);
          return;
        }
        clearTimeout(pending.get(name));
        pending.set(name, setTimeout(() => { pending.delete(name); emit('doi', { duAn: project, tep: name.split(path.sep).join('/') }); }, 150));
      });
      fsw.on('error', () => { try { fsw.close(); } catch { /* closed */ } fsw = null; });
    } catch { fsw = null; }
  };
  start();
  const timer = setInterval(() => { if (!fsw) start(); }, 3000); // the folder may not exist yet
  watchers.set(project, () => { clearInterval(timer); clearTimeout(lut); for (const t of pending.values()) clearTimeout(t); try { fsw?.close(); } catch { /* closed */ } });
}
// A tool run by an agent may add a project while the window is open: look at the list now and then.
let duAnCu = null; // the list as last seen; null = not looked yet
async function dongBoDuAn() {
  if (!clients.size) { for (const [p, close] of watchers) { close(); watchers.delete(p); } duAnCu = null; return; }
  const ds = (await S.duAnHien()).filter(p => fs.existsSync(S.trangDir(p)));   // this machine's projects, and the copies of other machines' projects
  for (const p of ds) watch(p);
  const sig = ds.join('\n');
  if (duAnCu !== null && sig !== duAnCu) emit('doi', { duAn: null, tep: null });
  duAnCu = sig;
}
setInterval(() => dongBoDuAn().catch(() => {}), 2500);

// The network side: remote access (X, app/xa.mjs) and the door for the owner's other machines (M, app/may.mjs). Each is
// loaded once, the first time it is needed; the door is started as it is loaded.
let X = null, M = null, napXa = null, napMay = null;
const xaMod = () => (napXa ||= import('./xa.mjs').then(x => (X = x)));
const may = () => (napMay ||= import('./may.mjs').then(m => { m.khoiDong({ xa: () => X?.trangThai().host ?? null, doi: () => emit('doi', { duAn: null, tep: null }), duAnMoi: () => { dongBoDuAn().catch(() => {}); } }); return (M = m); }));

if (IDLE_MS > 0) setInterval(() => {
  if (clients.size || X?.dangBat() || M?.dangBat()) { lastUse = Date.now(); return; }   // remote access and the door keep the server up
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
// These are the rules for a request made on this machine. One that comes from far away is judged by X.xet instead
// (the tunnel's host name, the key, its own Origin), and by thieuDau like any other.
// A request made on this machine names the server by its loopback address and carries none of the headers a tunnel adds.
// Everything else is from far away, also a request that only looks like it: being taken for remote never gives more rights.
const TAI_MAY = new Set([`127.0.0.1:${PORT}`, `localhost:${PORT}`]);
const tuXa = req => !TAI_MAY.has(req.headers.host || '') || ['cf-connecting-ip', 'cf-ray', 'x-forwarded-for'].some(h => h in req.headers);
const thieuDau = (req, url) => !(req.method === 'GET' && (!url.pathname.startsWith('/api/') || ['/api/file', '/api/html', '/api/events'].includes(url.pathname))) && req.headers['x-doclab'] !== '1';
function allowed(req, url) {
  const host = req.headers.host || '';
  if (host !== `127.0.0.1:${PORT}` && host !== `localhost:${PORT}`) return 'wrong Host';
  const site = req.headers['sec-fetch-site'];
  if (site && site !== 'same-origin' && site !== 'none') return 'request from another site';
  const origin = req.headers.origin;
  if (origin && origin !== `http://127.0.0.1:${PORT}` && origin !== `http://localhost:${PORT}`) return 'request from another origin';
  if (thieuDau(req, url)) return 'missing X-DocLab header';
  return null;
}
// A remote request that is refused learns nothing: the same empty 403 whatever the reason, late when it showed a wrong key.
const tro = (res, cham) => { setTimeout(() => send(res, 403, ''), cham ? 500 : 0); };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// The link's key was right: the browser keeps it as a cookie and goes on to the same address without the key.
function vaoBangLink(req, res, r) {
  // Who opened it, as the tunnel names them (Cloudflare in one header, Tailscale Funnel in another). Kept to what an address looks like.
  const tu = String(req.headers['cf-connecting-ip'] || String(req.headers['x-forwarded-for'] || '').split(',')[0]).replace(/[^0-9a-fA-F.:]/g, '').slice(0, 45);
  log(`remote: the link was opened from ${tu || 'an address the tunnel did not name'}`);
  const cookie = { 'Set-Cookie': `dl_k=${r.khoa}; Path=/; HttpOnly; Secure; SameSite=Lax` };
  if (!r.hop) return send(res, 302, '', { ...cookie, Location: r.den });
  const den = esc(r.den);
  return send(res, 200, `<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="refresh" content="0;url=${den}"><title>DOC.LAB</title><p><a href="${den}">Mở DOC.LAB</a></p>`,
    { ...cookie, 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'" });
}
// The stream is tied to the response both ways (pipeline): a file that went away since it was looked up (a job set aside, a
// machine removed), or any other error while reading, ends the response; a reader who leaves early closes the file. Nothing
// here can raise an error that no one listens for, and no file stays open.
// A video is asked for in parts (a Range header): the player reads the start, then jumps to wherever the owner seeks. One range
// of the form "bytes=a-b", "bytes=a-" or "bytes=-n" is answered with that part; anything else gets the whole file, as before.
async function serveFile(res, abs, extraHeaders = {}, range) {
  let st; try { st = await fsp.stat(abs); } catch { return send(res, 404, 'not found'); }
  if (!st.isFile()) return send(res, 404, 'not found');
  const head = { 'Content-Type': MIME[path.extname(abs).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Accept-Ranges': 'bytes', ...extraHeaders };
  const m = /^bytes=(\d*)-(\d*)$/.exec(String(range || '').trim());
  if (m && (m[1] || m[2])) {
    let a = m[1] ? +m[1] : Math.max(0, st.size - +m[2]), b = m[1] && m[2] ? Math.min(+m[2], st.size - 1) : st.size - 1;
    if (a >= st.size || a > b) { res.writeHead(416, { ...head, 'Content-Range': `bytes */${st.size}`, 'Content-Length': 0 }); return res.end(); }
    res.writeHead(206, { ...head, 'Content-Range': `bytes ${a}-${b}/${st.size}`, 'Content-Length': b - a + 1 });
    return pipeline(fs.createReadStream(abs, { start: a, end: b }), res, () => {});
  }
  res.writeHead(200, { ...head, 'Content-Length': st.size });
  pipeline(fs.createReadStream(abs), res, () => {});
}

/* ───────── routes ───────── */
// Any program on this machine can ask this server for a file, so it hands out only what a page could show: files under
// docs/trang of a project that has pages, and no hidden names.
function duAnCoTrang(p) { const project = S.checkProject(p); if (!fs.existsSync(S.trangDir(project))) throw new S.DocError(`${project} has no docs/trang yet`, 'NOT_FOUND'); return project; }
const KHUNG_TINH = "sandbox allow-scripts; default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data:";
// A stored HTML page sent by a machine the owner admitted is shown like one of this machine's, in the same locked frame: the owner
// reads every machine's reports here and nowhere else, so a report has to work here (their decision, 2026-12-07). What that leaves
// open, for a page of this machine as well: a script in the page can, at one click of the owner inside it, put words of its own into
// the clipboard. Once the owner has removed a machine, its pages are shown without running anything in them.
const KHUNG_DA_GO = "sandbox; default-src 'none'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data:";
// Removed or not is read from the list of admitted machines (app/may.mjs), and from the mark in the copy as well: the mark is what
// the catalog shows, and one that could not be written, or was lost, must not let a removed machine's page run.
const daGo = async (p, m) => !!m && (!!m.daGo || !(await may()).dangNhan(p));
const vongCua = async (p, viec, vong) => { const r = await S.readVong(p, viec, vong); if (await daGo(p, r.may)) r.may.daGo = true; return r; };
// "Gửi cho AI" posts the message into the T3 Code thread the AI wrote the round in (S.readVong gives it as vong.t3). The message
// is made here from the round's own data, never taken from the request, and goes through the `t3` command of this machine:
// the one T3 Code named for this server (T3CODE_CLI_PATH), else `t3` on PATH, else ~/.t3/bin/t3. No shell: the program is
// started with its arguments as they are. One message a round every 10 seconds, so a double press does not post twice.
const T3_TEN = process.platform === 'win32' ? 't3.exe' : 't3';
const timT3 = () => [process.env.T3CODE_CLI_PATH, ...(process.env.PATH || '').split(path.delimiter).filter(Boolean).map(d => path.join(d, T3_TEN)), path.join(os.homedir(), '.t3', 'bin', T3_TEN)]
  .find(f => f && path.isAbsolute(f) && fs.existsSync(f)) || null;
const guiLuc = new Map();   // "<project>|<job>|<round>" → when the last message went out
async function guiVaoThread(project, viec, so, nn) {
  const r = await S.readVong(project, viec, so);
  if (r.vong.loai !== 'trang' || r.may) throw new S.DocError('this page has no T3 Code thread to post into', 'BAD');
  if (!S.laThreadT3(r.vong.t3)) throw new S.DocError('the AI did not write this page from a T3 Code thread', 'NOT_FOUND');
  const t3 = timT3();
  if (!t3) throw new S.DocError('the t3 command of T3 Code is not on this machine', 'NOT_FOUND');
  const khoa = `${project}|${r.viec.id}|${r.vong.so}`;
  if (Date.now() - (guiLuc.get(khoa) || 0) < 10000) return { ok: true, daGui: true };
  guiLuc.set(khoa, Date.now());
  const tep = `${project}/${r.tepTraLoi}`;
  const chu = nn === 'en' ? `I finished answering on DOC.LAB: job “${r.viec.ten}”, round ${r.vong.so}. Answers file: ${tep}` : `Tôi trả lời xong trên DOC.LAB: việc “${r.viec.ten}”, vòng ${r.vong.so}. File câu trả lời: ${tep}`;
  await new Promise((xong, hong) => execFile(t3, ['thread', 'send', r.vong.t3, chu], { timeout: 20000, windowsHide: true }, (e, _out, err) => {
    if (!e) return xong();
    guiLuc.delete(khoa);
    hong(new S.DocError(`T3 Code did not take the message (${String(err || e.message).trim().split('\n').pop().slice(0, 200)})`, 'BAD'));
  }));
  log(`sent the "answered" message of ${r.viec.id} round ${r.vong.so} into its T3 Code thread`);
  return { ok: true };
}
async function api(req, res, url, xa) {
  const q = Object.fromEntries(url.searchParams), route = `${req.method} ${url.pathname}`;
  switch (route) {
    case 'GET /api/status': {
      const chung = { app: 'DOC.LAB', version: S.VERSION }, cuaSo = { windows: soApp(), pages: dem('trang') };
      if (xa) return send(res, 200, { ...chung, ...cuaSo });   // from far away: nothing about this machine
      return send(res, 200, { ...chung, pid: process.pid, url: `http://127.0.0.1:${PORT}/`, ...cuaSo, data: S.DATA, roots: S.ROOTS, autoStop: IDLE_MS > 0 ? `after ${IDLE_MIN} min with no window and no request` : 'off', remote: X ? X.trangThai() : { on: false, host: null, since: null }, machines: M ? M.tomTat() : { on: false } });
    }
    // The door for the owner's other machines is turned on and off, and machines are admitted and removed, from this machine only:
    // nobody who comes through the remote link can let a machine in.
    case 'GET /api/may': case 'POST /api/may': { if (xa) return tro(res); const m = await may(); return send(res, 200, req.method === 'GET' ? m.xem() : await m.dat(await json(req))); }
    // Remote access is turned on, looked at and turned off from this machine only (X.xet refuses these routes from far away).
    case 'POST /api/xa': return xa ? tro(res) : send(res, 200, await (await xaMod()).bat(await json(req)));
    case 'GET /api/xa': return xa ? tro(res) : send(res, 200, (await xaMod()).xem());
    case 'DELETE /api/xa': { if (xa) return tro(res); const x = await xaMod(), wasOn = x.tat('asked to (DELETE /api/xa)', true); return send(res, 200, { ...x.xem(), wasOn }); }
    // Asked to stop, from this machine only (doc-lab stop on Windows, where a process gets no signal it could clean up on): the
    // same way out as SIGTERM. Nobody who comes through the remote link can stop the server.
    case 'POST /api/dung': { if (xa) return tro(res); res.on('finish', () => dung('asked to (POST /api/dung)')); return send(res, 200, { ok: true, pid: process.pid }); }
    case 'GET /api/muc-luc': return send(res, 200, await S.mucLuc());
    case 'POST /api/mo': { const b = await json(req), p = duAnCoTrang(b.duAn); await S.rememberProject(p); await dongBoDuAn(); emit('mo', { duAn: p, viec: b.viec ?? null, vong: b.vong ?? null }); return send(res, 200, { ok: true, windows: soApp() }); }
    case 'GET /api/vong': return send(res, 200, await vongCua(duAnCoTrang(q.duAn), q.viec, q.vong));
    case 'PUT /api/tra-loi': { const b = await json(req); return send(res, 200, await S.saveTraLoi(duAnCoTrang(q.duAn), q.viec, q.vong, b.traLoi, b.rev, typeof b.tao === 'string' ? b.tao : undefined)); }
    // The owner marks a round done, or takes the mark off: { xong: true | false }.
    case 'POST /api/xong': { const b = await json(req); return send(res, 200, await S.datXong(duAnCoTrang(q.duAn), q.viec, q.vong, b.xong === true)); }
    case 'POST /api/gui-ai': { const b = await json(req); return send(res, 200, await guiVaoThread(duAnCoTrang(q.duAn), q.viec, q.vong, b.nn === 'en' ? 'en' : 'vi')); }
    case 'POST /api/anh': return send(res, 200, await S.saveAnh(duAnCoTrang(q.duAn), q.viec, await readBody(req, 12 << 20)));
    // A picture of a page, shown inside the app's page. Never run as a page of its own.
    case 'GET /api/file': return serveFile(res, S.shownFile(duAnCoTrang(q.duAn), q.path), { 'Content-Security-Policy': "sandbox; default-src 'none'; style-src 'unsafe-inline'; img-src data:", 'Cross-Origin-Resource-Policy': 'same-origin' }, req.headers.range);
    // A stored HTML page (an older page, a report), shown in a frame: its scripts run, but it has no origin, no network and no way to call this server.
    // Always in a frame: as a window's own document its script could send that window to any address, and an app window shows
    // no address. A browser that asks for it as a document is sent to the page that frames it (ui/trang.js).
    case 'GET /api/html': {
      const p = duAnCoTrang(q.duAn), r = await vongCua(p, q.viec, q.vong);
      if (req.headers['sec-fetch-dest'] === 'document') return send(res, 302, '', { Location: `/trang.html?duAn=${encodeURIComponent(p)}&viec=${encodeURIComponent(r.viec.id)}&vong=${r.vong.so}` });
      return serveFile(res, S.vongFile(p, r.viec.id, r.vong.so, 'html'), { 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': r.may?.daGo ? KHUNG_DA_GO : KHUNG_TINH });
    }
    case 'GET /api/events': {
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
      clients.set(res, xa ? 'xa' : q.vai === 'trang' ? 'trang' : 'app'); dongBoDuAn().catch(() => {});
      if (xa) X?.luong.add(res);
      res.write(`event: hello\ndata: ${JSON.stringify({ version: S.VERSION })}\n\n`);
      // The beat is an event, not a comment: a window can tell a stream that is open but delivers nothing (some tunnels hold it back).
      const beat = setInterval(() => viet(res, 'event: nhip\ndata: 1\n\n'), 20000);
      req.on('close', () => { clearInterval(beat); clients.delete(res); X?.luong.delete(res); lastUse = Date.now(); });
      return;
    }
    default: return send(res, 404, { error: `no route ${route}` });
  }
}

const CSP_UI = "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; connect-src 'self'; frame-src 'self'; frame-ancestors 'self'; base-uri 'none'; form-action 'none'";
// The app page answers at "/" and at "/DOC.LAB". The launcher opens the app window at the second (bin/doc-lab): a browser of
// the Chromium family names an app window after its address before the page has a title ("127.0.0.1_/DOC.LAB"), and the
// desktop files a window under an app by the name it has when it first shows (the window rule in cai-dat.mjs).
const TRANG_APP = new Set(['/', '/DOC.LAB']);
const server = http.createServer(async (req, res) => {
  const xa = tuXa(req);   // from far away (through the tunnel, or made to look like it): its own rules, and no reason given when refused
  if (xa) res.setHeader('Referrer-Policy', 'no-referrer');
  let url; try { url = new URL(req.url, `http://127.0.0.1:${PORT}`); } catch { return xa ? tro(res) : send(res, 400, 'bad url'); }
  if (xa) {
    const r = X ? X.xet(req, url) : { tuChoi: true };   // remote access was never set up on this machine: nothing from far away is answered
    if (r.tuChoi || thieuDau(req, url)) return tro(res, r.cham);
    if (r.den) return vaoBangLink(req, res, r);
  } else {
    const why = allowed(req, url);
    if (why) return send(res, 403, { error: `refused: ${why}` });
  }
  try {
    if (url.pathname.startsWith('/api/')) { if (url.pathname !== '/api/status') lastUse = Date.now(); return await api(req, res, url, xa); }
    if (req.method !== 'GET') return send(res, 405, 'method not allowed');
    const rel = TRANG_APP.has(url.pathname) ? 'index.html' : decodeURIComponent(url.pathname.slice(1));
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
// An error nothing caught does not take the window, the remote link and the door down together: it is written to the log and the
// server goes on. Many of them in one minute mean something is really broken; then the server exits, to be started afresh.
let loiLot = [];
for (const loai of ['uncaughtException', 'unhandledRejection']) process.on(loai, e => {
  log(`error not caught (${loai}); the server goes on:`, e?.stack || e);
  const luc = Date.now(); loiLot = loiLot.filter(t => luc - t < 60000); loiLot.push(luc);
  if (loiLot.length > 20) { log('more than 20 such errors in a minute: exiting'); process.exit(1); }
});
// Asked to stop (doc-lab stop, Ctrl+C): close the tunnel first, finish the .html copies that were waiting, then go.
function dung(vi) { log(`${vi}: exiting`); X?.tat('the server is stopping'); S.xaTinh().finally(() => process.exit(0)); setTimeout(() => process.exit(0), 3000).unref(); }
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sig, () => dung(sig));
process.on('exit', () => { X?.tat('the server is stopping'); });   // whatever the way out, the tunnel this server started does not outlive it
server.on('error', e => { console.error(e.code === 'EADDRINUSE' ? `Port ${PORT} is in use. Is DOC.LAB already running? Open http://127.0.0.1:${PORT}/ to see.` : e); process.exit(1); });
// A machine with a kept address has remote access loaded before the port opens, so that the first request already finds it on.
if (fs.existsSync(path.join(S.DATA, 'xa.json'))) await xaMod().catch(e => log('remote access was not loaded:', e.message || e));
server.listen(PORT, '127.0.0.1', () => {
  log(`DOC.LAB ${S.VERSION} at http://127.0.0.1:${PORT}/  data: ${S.DATA}  auto-stop: ${IDLE_MS > 0 ? IDLE_MIN + ' min' : 'off'}`);
  try { X?.khoiDong(); } catch (e) { log('the kept address was not turned on:', e.message || e); }   // only once the port is this server's
  if (fs.existsSync(path.join(S.DATA, 'nhieu-may.json'))) may().catch(e => log('the door for other machines was not started:', e.message || e));
});
