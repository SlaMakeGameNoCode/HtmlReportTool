// DOC.LAB remote access ("xa"): lets the owner open the running app from a phone or another machine. The app server keeps
// listening on 127.0.0.1 only; a tunnel (cloudflared) carries requests from a public address to that port, and every such
// request has to show a key before it is answered. Used by app/server.mjs only.
//   state: null (off), or { host, key, since, giu }
//   giu: a kept address (see "the kept address" below): the same link after every restart, and no time limit
//   env DOCLAB_XA_IDLE_MIN  minutes with no remote request after which remote access turns itself off (120)
//   env DOCLAB_XA_MAX_H     hours after which it turns itself off whatever happens (12)
//   env DOCLAB_CLOUDFLARED  a cloudflared this server may run, besides the ones it finds by itself (see lenhCloudflared)
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { DATA, DocError, PORT } from './store.mjs';

const duong = (v, macDinh) => (v !== undefined && v.trim() !== '' && isFinite(+v) && +v > 0 ? +v : macDinh);   // no way to turn a limit off
export const IDLE_MIN = duong(process.env.DOCLAB_XA_IDLE_MIN, 120), MAX_H = duong(process.env.DOCLAB_XA_MAX_H, 12);
const IDLE_MS = Math.round(IDLE_MIN * 60000), MAX_MS = Math.round(MAX_H * 3600000);
const log = (...a) => console.log(new Date().toLocaleString('sv-SE'), ...a);
const fail = (m, code) => { throw new DocError(m, code); };

let xa = null;        // null, or { host, key, since }
let proc = null;      // the cloudflared this server started; null when the tunnel is run by something else
let dangMo = null;    // a start that has not finished: a second POST waits for the same one
let lanCuoi = 0;      // when the last remote request that showed the key came in (or when remote access was turned on)
export const luong = new Set();   // event streams opened from far away: closed when remote access goes off
export const dangBat = () => !!xa || !!dangMo;

/* ───────── which requests come from far away, and which of those are answered ───────── */
// A request made on this machine names the server by its loopback address and carries none of the headers a tunnel adds.
// Everything else is remote, also a request that only looks like it: being taken for remote never gives more rights.
const TAI_MAY = new Set([`127.0.0.1:${PORT}`, `localhost:${PORT}`]);
export const tuXa = req => !TAI_MAY.has(req.headers.host || '') || ['cf-connecting-ip', 'cf-ray', 'x-forwarded-for'].some(h => h in req.headers);

const bam = s => crypto.createHash('sha256').update(String(s)).digest();
const bang = (a, b) => crypto.timingSafeEqual(bam(a), bam(b));   // compared as hashes: equal length, so nothing leaks through timing
const cookieKhoa = c => String(c || '').split(';').map(p => p.trim()).filter(p => p.startsWith('dl_k=')).map(p => p.slice(5));

/** Judges a remote request. Returns { tuChoi, cham } (refuse; `cham`: a wrong key was shown, answer slowly), or
 *  { den, hop, khoa } (the link's key was right: set the cookie, then go on to `den`), or {} (answer it). */
export function xet(req, url) {
  const h = req.headers, tuChoi = cham => ({ tuChoi: true, cham });
  if (!xa || (h.host || '') !== xa.host) return tuChoi(false);
  const k = url.searchParams.get('k'), ck = cookieKhoa(h.cookie), site = h['sec-fetch-site'], api = url.pathname.startsWith('/api/');
  // The link "https://<host>/?k=<key>" is taken only when it is opened as a page of its own, never as a part of another page.
  const moLink = req.method === 'GET' && !api && k !== null && (!h['sec-fetch-mode'] || h['sec-fetch-mode'] === 'navigate') && (!h['sec-fetch-dest'] || h['sec-fetch-dest'] === 'document');
  const kDung = moLink && bang(k, xa.key), ckDung = ck.some(v => bang(v, xa.key));
  const sai = !kDung && !ckDung && (k !== null || ck.length > 0);
  // Opening the link from a chat is a navigation from another site: allowed for that one step only.
  if (site && site !== 'same-origin' && site !== 'none' && !(site === 'cross-site' && kDung)) return tuChoi(sai);
  if (h.origin && h.origin !== `https://${xa.host}`) return tuChoi(sai);
  if (!kDung && !ckDung) return tuChoi(sai);
  if (url.pathname === '/api/xa' || url.pathname.startsWith('/api/xa/') || (req.method === 'POST' && url.pathname === '/api/mo')) return tuChoi(false);
  lanCuoi = Date.now();
  if (!kDung) return {};
  const q = new URLSearchParams(url.search); q.delete('k');
  const con = q.toString();
  // `hop`: the browser came from another site, and it would say so again on the request a 302 leads to. A small page
  // that moves on by itself makes that next request come from this site.
  return { den: '/' + url.pathname.replace(/^\/+/, '') + (con ? '?' + con : ''), hop: site === 'cross-site', khoa: xa.key };
}

/* ───────── the kept address ───────── */
// A tunnel that something else runs all the time (Tailscale Funnel, a named Cloudflare tunnel) has an address that does not
// change. Asked to keep it ("keep": true), this server makes the link stay the same too: host and key go into a file only
// this user can read, remote access comes back on when the server starts, and no time limit applies. It is on until it is
// turned off; turned off, the address and its key stay in the file, so turning it on again gives the link the owner has.
const TEP = path.join(DATA, 'xa.json');   // { host, key, on }
const laHost = h => typeof h === 'string' && h.length <= 253 && /^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(h);
const khoaMoi = () => crypto.randomBytes(32).toString('base64url');
function docTep() {
  let j; try { j = JSON.parse(fs.readFileSync(TEP, 'utf8')); } catch { return null; }   // no file, or not one this server wrote: no kept address
  return j && laHost(j.host) && typeof j.key === 'string' && /^[A-Za-z0-9_-]{43}$/.test(j.key) ? { host: j.host, key: j.key, on: j.on === true } : null;
}
function ghiTep(v) {
  fs.mkdirSync(DATA, { recursive: true });
  const tam = `${TEP}.${process.pid}.tmp`;
  fs.writeFileSync(tam, JSON.stringify(v, null, 1) + '\n', { mode: 0o600 });
  fs.renameSync(tam, TEP);
}
/** When the server starts: a kept address that was on comes back on, with the key it had. */
export function khoiDong() {
  const t = docTep();
  if (xa || !t || !t.on) return false;
  lanCuoi = Date.now();
  xa = { host: t.host, key: t.key, since: lanCuoi, giu: true };
  log(`remote on, kept address: https://${t.host}/ (from ${TEP}); on until it is turned off`);
  return true;
}

/* ───────── on and off ───────── */
const link = () => `https://${xa.host}/?k=${xa.key}`;
/** For a request made on this machine: the state with the link (the link holds the key). Off: "keptHost" names the kept address there is. */
export function xem() {
  if (!xa) { const t = docTep(); return { on: false, ...(t ? { keptHost: t.host } : {}) }; }
  const chung = { on: true, host: xa.host, since: new Date(xa.since).toISOString(), url: link(), tunnel: proc ? 'cloudflared' : 'external', kept: !!xa.giu, remoteWindows: luong.size };
  return xa.giu ? chung : { ...chung, idleMin: IDLE_MIN, maxH: MAX_H, closesBy: new Date(xa.since + MAX_MS).toISOString() };
}
/** The state without the key, for /api/status. */
export const trangThai = () => (xa ? { on: true, host: xa.host, since: new Date(xa.since).toISOString(), kept: !!xa.giu } : { on: false, host: null, since: null });

// The path of the command arrives in an HTTP request, and anything on this machine that can reach the port can send one:
// also a program kept in a sandbox, which must not get to run a file of its choice outside it. So the server runs only
// what it could have found by itself: a file named cloudflared in a folder of commands, or the one its own environment names.
const THU_MUC_LENH = () => [...(process.env.PATH || '').split(path.delimiter), '/usr/local/bin', '/usr/bin', '/bin', '/opt/homebrew/bin', '/home/linuxbrew/.linuxbrew/bin', path.join(os.homedir(), '.local', 'bin'), path.join(os.homedir(), 'bin')].filter(d => path.isAbsolute(d)).map(d => path.resolve(d));
function lenhCloudflared(p) {
  if (typeof p !== 'string' || !path.isAbsolute(p)) fail('cloudflared: pass the absolute path of the cloudflared command');
  const f = path.resolve(p), t3 = path.join(os.homedir(), '.t3', 'tools', 'cloudflared') + path.sep;
  const cuaMay = process.env.DOCLAB_CLOUDFLARED && f === path.resolve(process.env.DOCLAB_CLOUDFLARED);
  const quen = /^cloudflared(\.exe)?$/.test(path.basename(f)) && (THU_MUC_LENH().includes(path.dirname(f)) || (f.startsWith(t3) && f.slice(t3.length).split(path.sep).length === 3));
  if (!cuaMay && !quen) fail(`${f}: this server does not run it. It runs a file named cloudflared from a folder on its PATH or from ~/.t3/tools/cloudflared, or the file its own DOCLAB_CLOUDFLARED names. To use this one: stop the server, then start it with DOCLAB_CLOUDFLARED set.`, 'FORBIDDEN');
  let st; try { st = fs.statSync(f); } catch { fail(`${f}: no such file`, 'NOT_FOUND'); }
  if (!st.isFile()) fail(`${f} is not a file`);
  return f;
}
// Starts cloudflared and waits until it has named the public address and joined Cloudflare's network.
function moDuongHam(lenh) {
  return new Promise((xong, hong) => {
    let p; try { p = spawn(lenh, ['tunnel', '--url', `http://127.0.0.1:${PORT}`, '--no-autoupdate'], { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true }); } catch (e) { return hong(new DocError(`${lenh} did not start: ${e.message}`)); }
    proc = p;   // from its first moment: a server that stops while the tunnel is coming up takes it along
    let ra = '', host = null, roi = false;
    const cuoi = () => ra.trim().split('\n').slice(-3).join(' | ').slice(-600).replace(/([?&]k=)[^&\s"]+/g, '$1…');   // cloudflared names the address of a request that failed: never the key
    const thoi = (loi, kq) => {
      if (roi) return; roi = true; clearTimeout(het);
      if (!loi) return xong(kq);
      if (proc === p) proc = null;
      try { p.kill(); } catch { /* already gone */ }
      hong(loi);
    };
    const het = setTimeout(() => thoi(new DocError(`cloudflared did not bring the tunnel up within 45 s. Its last lines: ${cuoi()}`)), 45000);
    const doc = d => {
      ra = (ra + d).slice(-8000);   // its output is read to the end and never kept: an unread pipe would stop it
      if (roi) return;
      host ||= ra.match(/https:\/\/((?!api\.)[a-z0-9-]+\.trycloudflare\.com)\b/)?.[1] || null;
      if (host && /Registered tunnel connection/.test(ra)) thoi(null, { p, host });
    };
    p.stdout.on('data', doc); p.stderr.on('data', doc);
    p.on('error', e => thoi(new DocError(`${lenh} did not start: ${e.message}`)));
    p.on('exit', ma => {
      const tuChet = proc === p;   // false: this server stopped it (tat)
      if (!roi) return thoi(new DocError(`cloudflared stopped before the tunnel was up (code ${ma}). Its last lines: ${cuoi()}`));
      if (tuChet) { proc = null; log(`cloudflared exited by itself (code ${ma}). Its last lines: ${cuoi()}`); tat('cloudflared exited'); }
    });
  });
}
async function moi(b) {
  if (!b || typeof b !== 'object' || (b.host === undefined) === (b.cloudflared === undefined)) fail('pass "cloudflared" (the path of the cloudflared command: this server starts the tunnel) or "host" (the public name of a tunnel something else runs), not both');
  if ((b.keep !== undefined && b.keep !== true) || (b.newKey !== undefined && b.newKey !== true) || (b.keep && b.host === undefined) || (b.newKey && !b.keep)) fail('"keep": true goes with "host", for an address that stays the same (the link is kept between runs of this server, and no time limit applies); "newKey": true goes with "keep" and replaces the key');
  let host, p = null;
  if (b.host !== undefined) {
    host = typeof b.host === 'string' ? b.host.trim().toLowerCase() : '';
    if (!laHost(host)) fail('host: a public host name such as name.example.com, with no scheme, port or path');
  }
  if (b.keep) {
    const t = docTep(), cu = xa && xa.host === host ? xa.key : t && t.host === host ? t.key : null;
    const key = cu && !b.newKey ? cu : khoaMoi();   // the same address keeps its key: the link the owner has goes on working
    ghiTep({ host, key, on: true });
    if (xa && (proc || xa.host !== host || xa.key !== key)) tat('a kept address takes its place');
    if (!xa) { lanCuoi = Date.now(); xa = { host, key, since: lanCuoi }; }
    if (!xa.giu) log(`remote on, kept address: https://${host}/ (the tunnel is run by something else); on until it is turned off`);
    xa.giu = true;
    return xem();
  }
  if (b.host === undefined) {
    ({ p, host } = await moDuongHam(lenhCloudflared(b.cloudflared)));
    if (proc !== p) fail('cloudflared stopped right after the tunnel came up');
  }
  lanCuoi = Date.now();
  xa = { host, key: khoaMoi(), since: lanCuoi };
  log(`remote on: https://${host}/ (${p ? `cloudflared, pid ${p.pid}` : 'the tunnel is run by something else'}); off after ${IDLE_MIN} min with no remote request, and after ${MAX_H} h at most`);
  return xem();
}
/** Turns remote access on. Already on: gives the link it has, unless asked to keep an address ("keep"), which takes the place of whatever is on. */
export function bat(body) {
  const giu = !!body && typeof body === 'object' && body.keep === true;
  if (dangMo) return giu ? dangMo.then(() => bat(body), () => bat(body)) : dangMo;   // a start that has not finished comes first
  if (xa && !giu) return Promise.resolve(xem());
  return (dangMo = moi(body).finally(() => { dangMo = null; }));
}
/** Turns remote access off: the key stops working, streams opened from far away are closed, the tunnel this server started is stopped.
 *  `nho`: asked to turn it off, so a kept address stays off when the server starts again. Without it (the server is stopping,
 *  a limit ran out) the file is left alone. */
export function tat(lyDo, nho = false) {
  if (nho) { const t = docTep(); if (t && t.on) ghiTep({ ...t, on: false }); }
  if (!xa && !proc) return false;
  const p = proc; proc = null; xa = null;
  for (const res of luong) { try { res.end(); } catch { /* already gone */ } } luong.clear();
  if (p) { try { p.kill(); } catch { /* already gone */ } setTimeout(() => { if (p.exitCode === null && p.signalCode === null) p.kill('SIGKILL'); }, 4000).unref(); }
  log(`remote off: ${lyDo}`);
  return true;
}
// An event stream left open far away (a tab forgotten on a phone) is not a new request: it does not keep remote access on.
// A window that is being looked at asks for the list of pages every 10 s when its stream brings nothing, and saves as the owner works.
setInterval(() => {
  if (!xa || xa.giu) return;   // a kept address has no time limit
  if (Date.now() - xa.since >= MAX_MS) tat(`it had been on for ${MAX_H} h (DOCLAB_XA_MAX_H)`);
  else if (Date.now() - lanCuoi >= IDLE_MS) tat(`no remote request for ${IDLE_MIN} min (DOCLAB_XA_IDLE_MIN)`);
}, Math.max(250, Math.min(15000, Math.min(IDLE_MS, MAX_MS) / 4))).unref();
