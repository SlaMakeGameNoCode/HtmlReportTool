// DOC.LAB store: the work pages of a project are plain files, and this module is the only code that writes them.
// The app server (app/server.mjs), the MCP server (app/mcp.mjs) and the command line (app/cli.mjs) all use it.
// No dependencies beyond Node 20+.
//
//   <project>/docs/trang/<job>/viec.json              { version: 1, id, ten, tao, vong: [{ so, ten, tao, loai }] }
//   <project>/docs/trang/<job>/vong-<n>.json          a page written by an agent: { version: 1, ten, tab: [...] }   (loai "trang")
//   <project>/docs/trang/<job>/vong-<n>.tra-loi.json  the owner's answers, written by the app window only
//   <project>/docs/trang/<job>/vong-<n>.html          loai "trang": a read-only copy that opens without the app (rebuilt on every change)
//                                                     loai "html": the page itself, an HTML file an agent or the owner put there
//   <project>/docs/trang/<job>/anh/                   pictures the owner pasted into questions and comments
//
// A job ("việc") is one exchange about one thing; each round ("vòng") of it is one page. Only the newest round takes answers,
// and only while the owner has not sent them can an agent still append an option to one of its questions (addOption).
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { lapKhoi, tenPA, tron } from '../ui/khoi.mjs';

export const VERSION = '0.6.1';
const HOME = os.homedir(), WIN = process.platform === 'win32';
const split = v => String(v).split(path.delimiter).filter(Boolean);
export const DATA = process.env.DOCLAB_DATA || (fs.existsSync(path.join(HOME, 'DataRam')) ? path.join(HOME, 'DataRam', 'doc-lab') : path.join(HOME, '.doc-lab'));
export const ROOTS = split(process.env.DOCLAB_ROOTS || HOME);
export const PORT = +process.env.DOCLAB_PORT || 8161;
export const APP_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ID = /^[a-z0-9][a-z0-9-]{0,63}$/;
const DAI = { nhan: 40, ten: 300, chu: 20000, tab: 40, khoi: 200, ghi: 2000 };

export class DocError extends Error { constructor(message, code = 'BAD_REQUEST') { super(message); this.code = code; } }
const fail = (m, code) => { throw new DocError(m, code); };
const now = () => new Date().toISOString();

/* ───────── paths ───────── */
// On Windows one folder has many spellings: "c:\users\x", "C:/Users/X/", an 8.3 short name, a path through a junction or a
// mapped drive. The native call gives the one spelling the system itself uses (case as on disk, long names, links followed); a
// volume that does not serve that call falls back to the portable one.
const thuc = f => { if (WIN) { try { return fs.realpathSync.native(f); } catch { /* not served there */ } } return fs.realpathSync(f); };
function realish(p) { // realpath of the nearest existing ancestor, plus the rest
  let cur = path.resolve(p); const rest = [];
  for (;;) {
    try { return path.join(thuc(cur), ...rest); }
    catch { const up = path.dirname(cur); if (up === cur) return path.resolve(p); rest.unshift(path.basename(cur)); cur = up; }
  }
}
/** A path as an agent may write it on Windows, where its shell is Git Bash: "/c/Users/x" names C:\Users\x. Left alone when it
 *  exists as written, on any other system, and for every other form. */
export function duongHe(p) {
  const m = WIN && typeof p === 'string' ? /^\/([A-Za-z])(\/.*)?$/.exec(p) : null;
  return m && !fs.existsSync(path.resolve(p)) ? `${m[1].toUpperCase()}:${m[2] || '/'}` : p;
}
const fold = s => (process.platform === 'win32' ? s.toLowerCase() : s);
const within = (p, root) => { const r = fold(realish(p)), rr = fold(realish(root)); return r === rr || r.startsWith(rr.endsWith(path.sep) ? rr : rr + path.sep); };

/** The project folder, checked: absolute, an existing folder, inside the folders the app may use. */
export function checkProject(project) {
  if (typeof project !== 'string' || !project.trim()) fail('project: pass the absolute path of the project folder');
  project = duongHe(project);
  if (!path.isAbsolute(project)) fail(`${project}: use an absolute path for the project folder`);
  let p = path.resolve(project);
  let st; try { st = fs.statSync(p); } catch { fail(`${p}: no such folder`, 'NOT_FOUND'); }
  if (!st.isDirectory()) fail(`${p} is not a folder`);
  if (![...ROOTS, KHO_MAY].some(root => within(p, root))) fail(`${p} is outside the folders DOC.LAB may use (${ROOTS.join(', ')}). Set DOCLAB_ROOTS to change that.`, 'FORBIDDEN');
  // Windows: the one spelling of the folder, whatever the caller wrote. The path is remembered in the list of projects and, on a
  // máy phụ, names the project on the máy chính: two spellings would be two projects there.
  if (WIN) { try { p = fs.realpathSync.native(p); } catch { p = p.replace(/^[a-z]:/, o => o.toUpperCase()); } }
  return p;
}
// Pages written on another machine of the owner (a "máy phụ") are kept under <data>/may/<machine>/<project>/docs/trang, laid
// out like a project, so the window shows them and saves the owner's answers with the code it uses for any project. The door
// in app/may.mjs is the only code that writes those pages; `may.json` in such a folder says whose they are. No tool for agents
// on this machine reads a copy (cuaMayNay in app/tools.mjs) or writes one (khongBanSao): the AI of that machine reads and writes its pages.
export const KHO_MAY = path.join(DATA, 'may');
export const laBanSao = p => within(p, KHO_MAY);
/** For the copy of another machine's project: that machine's name and the project's path there. null for a project of this machine. */
export function banSao(project) {
  if (!laBanSao(project)) return null;
  let m = null; try { m = JSON.parse(fs.readFileSync(path.join(project, 'may.json'), 'utf8')); } catch { /* no marker: a folder no machine sent */ }
  return { ten: typeof m?.may === 'string' ? m.may : '?', duong: typeof m?.duong === 'string' ? m.duong : '', ...(m?.daGo ? { daGo: true } : {}) };
}
// The refusal names the machine and nothing else that machine wrote: what another machine sends is never put into a tool's words.
export function khongBanSao(project) { const m = banSao(project); if (m) fail(`${project} holds DOC.LAB's copy of pages written on the machine "${m.ten}". Only the AI on that machine writes them: here they are read-only.`, 'FORBIDDEN'); }
/** A path inside such a project as that machine writes it: with its separators, not this machine's. */
export const duongMay = (duong, rel) => { const s = duong.includes('\\') && !duong.startsWith('/') ? '\\' : '/'; return duong.replace(/[\\/]+$/, '') + s + rel.split('/').join(s); };
/** The copies that are here: every <data>/may/<machine>/<project> folder that has its marker, in a steady order. */
export function cacBanSao() {
  const thuMuc = d => { try { return fs.readdirSync(d, { withFileTypes: true }).filter(e => e.isDirectory() && !e.name.startsWith('.')).map(e => path.join(d, e.name)).sort(); } catch { return []; } };
  return thuMuc(KHO_MAY).flatMap(thuMuc).filter(p => fs.existsSync(path.join(p, 'may.json')));
}
// Text that is shown on one line and may come from another machine (a job's title, a round's title, a project's path there):
// no control character, no line separator, no character that turns the reading direction, and no character that does not
// show at all (zero-width and tag characters, private-use and unassigned code points, variation selectors other than the two
// used with emoji): it cannot break out of its line, show as something else than it is, or carry words a person does not see
// and a program reads. The two joiners scripts and emoji need (U+200C, U+200D) stay. LA finds such a character; motDong takes
// them out of a title written on this machine.
// The Hangul fillers and the blank Braille pattern are letters and symbols to Unicode, and show as nothing.
export const LA = /[\p{Cc}\p{Zl}\p{Zp}\p{Co}\p{Cs}\p{Cn}\uFE00-\uFE0D\u{E0100}-\u{E01EF}\u115F\u1160\u2800\u3164\uFFA0]|[^\P{Cf}\u200C\u200D]/u;
export const motDong = s => String(s).replace(new RegExp(`(?:${LA.source})+`, 'gu'), ' ').trim();
export const trangDir = project => path.join(project, 'docs', 'trang');
const checkId = (id, what) => { const s = typeof id === 'number' ? String(id) : id; if (typeof s !== 'string' || !ID.test(s)) fail(`${what} ${typeof s === 'string' ? `"${s}"` : '(missing, or not text)'}: use lower-case letters, digits and "-"`); return s; };
export const viecDir = (project, viec) => path.join(trangDir(project), checkId(viec, 'job'));
const checkSo = so => { const n = +so; if (!Number.isInteger(n) || n < 1 || n > 999) fail(`round "${so}": a whole number from 1`); return n; };
/** A file under <project>/docs/trang, by its path relative to the project. Never leaves that folder; no hidden names. */
export function shownFile(project, rel) {
  if (typeof rel !== 'string' || !rel || rel.includes('\0') || path.isAbsolute(rel)) fail('path: a path relative to the project folder');
  const abs = path.resolve(project, rel);
  if (!within(abs, trangDir(project)) || abs === trangDir(project)) fail(`${rel}: only files under docs/trang are shown`, 'FORBIDDEN');
  if (path.relative(project, abs).split(path.sep).some(part => part.startsWith('.'))) fail(`${rel}: hidden files and folders are not shown`, 'FORBIDDEN');
  return abs;
}

/* ───────── small helpers ───────── */
export function slug(s, fallback = 'viec') {
  const t = String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48).replace(/-+$/, '');
  return t || fallback;
}
async function readJSON(file) { return JSON.parse(await fsp.readFile(file, 'utf8')); }
async function readJSONor(file, other) { try { return await readJSON(file); } catch (e) { if (e.code === 'ENOENT') return other; throw e; } }
// Windows refuses to replace or delete a file for as long as another program holds it open without sharing it (a virus scanner
// reading what was just written, an indexer, an editor): "not permitted" or "busy", for a moment. There such a step is tried again
// for about two seconds before it is given up. Elsewhere it is done once, as before.
const BAN_WIN = new Set(['EPERM', 'EACCES', 'EBUSY']), lai = e => WIN && BAN_WIN.has(e?.code);
async function kienTri(lam, lan = 25) {
  for (let i = 0; ; i++) { try { return await lam(); } catch (e) { if (!lai(e) || i >= lan) throw e; await new Promise(r => setTimeout(r, 10 + i * 5)); } }
}
async function writeFileAtomic(file, text) {
  await fsp.mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.${crypto.randomBytes(3).toString('hex')}.tmp`;
  await fsp.writeFile(tmp, text);
  try { await kienTri(() => fsp.rename(tmp, file)); } catch (e) { await fsp.rm(tmp, { force: true }).catch(() => {}); throw e; }
}
const writeJSON = (file, value) => writeFileAtomic(file, JSON.stringify(value, null, 1) + '\n');
// One writer at a time per file, across processes (the app server, MCP servers, the command line).
async function withLock(file, fn) {
  await fsp.mkdir(path.dirname(file), { recursive: true });
  const lock = file + '.lock';
  for (let i = 0; ; i++) {
    try { const h = await fsp.open(lock, 'wx'); await h.close(); break; }
    catch (e) {
      // Windows says "not permitted" in place of "exists" while the lock of another writer is on its way out: a reason to wait
      // too. Should it go on for five seconds, it is no lock: the folder cannot be written, and the error is passed on.
      if (e.code !== 'EEXIST' && !lai(e)) throw e;
      if (WIN && i > (e.code === 'EEXIST' ? 600 : 200)) throw e;
      try { if (Date.now() - (await fsp.stat(lock)).mtimeMs > 15000) { await fsp.rm(lock, { force: true }); continue; } } catch { if (WIN) await new Promise(r => setTimeout(r, 25)); continue; }
      if (i > 200) fail(`${path.basename(file)} is being written by something else; try again`, 'BUSY');
      await new Promise(r => setTimeout(r, 25));
    }
  }
  try { return await fn(); } finally { await kienTri(() => fsp.rm(lock, { force: true })); }
}
// What is written into the copies of one machine's projects goes one at a time, inside the server process: a file that machine
// sends, a job of it being set aside, the removal of the machine (all three in app/may.mjs), and what the server itself writes
// there (the owner's answers, a picture they pasted, the .html copy of a page). None of them ever finds a folder half gone, and
// none writes into a folder that was removed a moment before. A file lock cannot do this: the folder it would lie in is the
// very thing that is moved away.
const hangMay = new Map();   // the name of a machine's folder under <data>/may → the last of those writes
export function lanLuotMay(khoa, lam) {
  const p = (hangMay.get(khoa) || Promise.resolve()).then(() => lam()), q = p.catch(() => {});
  hangMay.set(khoa, q); q.then(() => { if (hangMay.get(khoa) === q) hangMay.delete(khoa); });
  return p;
}
/** Runs `lam` in that order when `project` is the copy of another machine's project; at once for a project of this machine. */
export function lanLuotBanSao(project, lam) {
  const khoa = laBanSao(project) ? path.relative(KHO_MAY, path.resolve(project)).split(path.sep)[0] : '';
  return khoa && khoa !== '..' ? lanLuotMay(khoa, lam) : lam();
}

/* ───────── what the app remembers between runs: the projects it has shown ───────── */
// The list holds this machine's own projects only, the newest 40. The copies of other machines' projects are found on disk
// (cacBanSao) and never take one of the 40 places: however many pages other machines send, no project of this machine drops out.
const stateFile = () => path.join(DATA, 'state.json');
export async function readState() { const s = await readJSONor(stateFile(), {}); return { recent: Array.isArray(s.recent) ? s.recent.filter(p => typeof p === 'string' && !laBanSao(p)) : [] }; }
/** Every project the window lists: this machine's own, newest first, then the copies of other machines' projects. */
export async function duAnHien() { return [...(await readState()).recent, ...cacBanSao()]; }
export async function rememberProject(project) {
  if (laBanSao(project)) return readState();
  return withLock(stateFile(), async () => {
    const s = await readState();
    if (s.recent[0] === project) return s;
    s.recent = [project, ...s.recent.filter(p => p !== project)].slice(0, 40);
    await writeJSON(stateFile(), s);
    return s;
  });
}

/* ───────── a page's content, checked ───────── */
// Text of a page carries no character that does not show and that a program still reads (tag characters, variation selectors
// other than the two used with emoji, direction overrides), and no control character other than a line break or a tab: the
// owner reads the page and may copy from it, and what they copy holds exactly what they saw.
// The set is LA's (above), less the line break, the carriage return and the tab: zero-width spaces, direction marks, invisible
// operators, a soft hyphen, private-use and unassigned characters are out of a page's text as well.
const AN = new RegExp(LA.source.replace('\\p{Cc}', '\\0-\\x08\\x0B\\x0C\\x0E-\\x1F\\x7F-\\x9F'), 'u');
const str = (v, where, max = DAI.chu, need = true) => {
  if (v === undefined || v === null || v === '') { if (need) fail(`${where}: missing`); return undefined; }
  if (typeof v !== 'string') fail(`${where}: must be text`);
  if (v.length > max) fail(`${where}: longer than ${max} characters`);
  if (AN.test(v)) fail(`${where}: holds a character that does not show (a control character, a direction override, a tag character or a variation selector). Write it as plain text.`);
  return v;
};
const motDongThoi = (v, where) => (v !== undefined && LA.test(v) ? fail(`${where}: one line of plain text`) : v);
/** One option of a question, checked and in the stored shape. Only these fields are kept: "moi" (the mark of an option added
 *  to a page later) is set by addOption in app/trang.mjs alone, never taken from a caller. */
export function checkPA(p, w) {
  if (!p || typeof p !== 'object' || Array.isArray(p)) fail(`${w}: an object with "ten", "la" and "hq"`);
  const o = { ten: str(p.ten, `${w}.ten`, DAI.ten), la: str(p.la, `${w}.la`), hq: str(p.hq, `${w}.hq (what follows from choosing it)`) };
  for (const f of ['ah', 'them', 'kt', 'khac']) { const v = str(p[f], `${w}.${f}`, DAI.chu, false); if (v) o[f] = v; }
  return o;
}
/** Checks a page an agent wrote and returns it in the stored shape. Every option of a question must say what follows from it. */
export function checkNoiDung(raw, project) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.tab)) fail('content: an object with "tab": [ ... ] (see the guide: get_guide)');
  if (!raw.tab.length || raw.tab.length > DAI.tab) fail(`content.tab: 1 to ${DAI.tab} tabs`);
  const seen = new Set();
  const tab = raw.tab.map((t, i) => {
    const w = `tab[${i}]`;
    if (!t || typeof t !== 'object') fail(`${w}: an object`);
    const id = checkId(t.id, `${w}.id`);
    if (seen.has(id)) fail(`${w}.id "${id}" is used twice`); seen.add(id);
    const out = { id, nhan: motDongThoi(str(t.nhan, `${w}.nhan`, DAI.nhan), `${w}.nhan`), ten: str(t.ten, `${w}.ten`, DAI.ten) };   // the label of the tab's button is one line
    if (Array.isArray(t.pa)) {
      if (t.pa.length < 2 || t.pa.length > 4) fail(`${w}.pa: 2 to 4 options, only the ones that are real`);
      for (const f of ['loi', 'nhanLo', 'vi']) { const v = str(t[f], `${w}.${f}`, DAI.chu, false); if (v) out[f] = v; }
      out.lo = str(t.lo, `${w}.lo`);
      if (t.thang === true) out.thang = true;
      if (t.nghieng !== undefined && t.nghieng !== null) { if (!Number.isInteger(t.nghieng) || t.nghieng < 0 || t.nghieng >= t.pa.length) fail(`${w}.nghieng: the index of an option`); out.nghieng = t.nghieng; if (!out.vi) fail(`${w}.vi: say why you lean to that option`); }
      out.pa = t.pa.map((p, k) => checkPA(p, `${w}.pa[${k}]`));
    } else if (Array.isArray(t.khoi)) {
      if (!t.khoi.length || t.khoi.length > DAI.khoi) fail(`${w}.khoi: 1 to ${DAI.khoi} blocks`);
      out.khoi = t.khoi.map((b, j) => {
        const wb = `${w}.khoi[${j}]`;
        if (b?.k === 'p' || b?.k === 'h') return { k: b.k, c: str(b.c, `${wb}.c`) };
        if (b?.k === 'q') return { k: 'q', ...(b.t ? { t: str(b.t, `${wb}.t`, 80) } : {}), c: str(b.c, `${wb}.c`) };
        if (b?.k === 'ul' || b?.k === 'ol') { if (!Array.isArray(b.c) || !b.c.length) fail(`${wb}.c: a list of lines`); return { k: b.k, c: b.c.map((c, n) => str(c, `${wb}.c[${n}]`)) }; }
        if (b?.k === 'anh') { const tep = str(b.tep, `${wb}.tep`, 1000); if (project) { const abs = path.resolve(project, tep); if (path.isAbsolute(tep) || !within(abs, project) || !fs.existsSync(abs)) fail(`${wb}.tep "${tep}": a picture file inside the project, by its path relative to the project`); } return { k: 'anh', tep, ...(b.chu ? { chu: str(b.chu, `${wb}.chu`, 500) } : {}) }; }
        if (b?.k === 'video') { const tep = str(b.tep, `${wb}.tep`, 1000); if (project) { const abs = path.resolve(project, tep); if (path.isAbsolute(tep) || !within(abs, project) || !fs.existsSync(abs)) fail(`${wb}.tep "${tep}": a video file inside the project, by its path relative to the project`); } return { k: 'video', tep, ...(b.chu ? { chu: str(b.chu, `${wb}.chu`, 500) } : {}) }; }
        fail(`${wb}.k: one of p, h, q, ul, ol, anh, video`);
      });
    } else fail(`${w}: needs "khoi" (a text tab) or "pa" (a question with options)`);
    return out;
  });
  return { version: 1, ...(raw.ten ? { ten: str(raw.ten, 'ten', DAI.ten) } : {}), tab };
}
export { lapKhoi, tenPA, tron, readJSON, readJSONor, writeJSON, writeFileAtomic, withLock, fail, now, checkSo, within, DAI };
