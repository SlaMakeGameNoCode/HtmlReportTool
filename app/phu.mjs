// DOC.LAB on a "máy phụ": a machine of the owner that has no DOC.LAB of its own. Its AI writes pages into its projects as on
// any machine; this module sends them over the tailnet to the DOC.LAB of the "máy chính" (the door in app/may.mjs there) and
// brings the owner's answers back into the project folder. Plain Node: nothing here belongs to one operating system.
// Loaded by app/tools.mjs only on a machine that has been joined to a máy chính:
//   <data>/may-chinh.json   { ten, id, ip, tu, cong, khoa }  written by `node cai-dat.mjs noi <tên máy chính>`, mode 600. `ip` and
//                           `tu` are the tailnet IPv4 addresses of the máy chính and of this machine; `id` is the máy chính as
//                           Tailscale numbers the device, so a later `noi` never follows the name to another device. `khoa` is
//                           this machine's key: made here, shown to the máy chính in a header, never printed or logged.
//   <data>/cho-gui.json     the jobs that have not reached the máy chính yet: [[project, job], …]
// Page files go up only and answer files come down only, so no file is ever written from both sides.
// A tool never waits long: 2.5 s for one request, 6 s for everything one tool call does here. What did not go up waits for
// the next call, or for `doc-lab gui`, which takes its time.
// Every call is made from this machine's own tailnet address (`tu`). With Tailscale off here that address is not on the machine:
// the call fails at once and nothing leaves, so neither the key nor a page goes to whoever answers at the máy chính's address on
// another network, and no "answer of the owner" is taken from there.
import crypto from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import * as S from './trang.mjs';
import { dungTinh } from './tinh.mjs';

export const TEP = path.join(S.DATA, 'may-chinh.json'), TEP_CHO = path.join(S.DATA, 'cho-gui.json');
const HAN = 2500, TONG = 6000, RA = /^(vong-[1-9]\d{0,2}\.tra-loi\.json|anh\/(?!nd-|\.)[A-Za-z0-9._-]{1,80})$/;   // RA: what comes down, as app/may.mjs gives it
const V4 = /^\d{1,3}(\.\d{1,3}){3}$/, TAT = 'EADDRNOTAVAIL';   // TAT: this machine's tailnet address is not on it now
const bam = b => crypto.createHash('sha256').update(b).digest('hex');
const jp = r => { try { return JSON.parse(r.than.toString('utf8')); } catch { return null; } };
export function cauHinh() {
  try { const j = JSON.parse(fs.readFileSync(TEP, 'utf8')); return typeof j.ten === 'string' && j.ten && V4.test(j.ip) && V4.test(j.tu) && /^[A-Za-z0-9_-]{43}$/.test(j.khoa) && Number.isInteger(j.cong) ? j : null; } catch { return null; }
}
/** One request to the door of the máy chính. Resolves { ma, than } or { loi }; never later than `han` ms, whatever the network does. */
export function goi(c, method, duong, { than = null, han = HAN, dau = {} } = {}) {
  return new Promise(xong => {
    const req = http.request({ host: c.ip, port: c.cong, path: duong, method, agent: false, localAddress: c.tu,
      headers: { ...dau, 'X-DocLab-Khoa': c.khoa, ...(than ? { 'Content-Type': 'application/octet-stream', 'Content-Length': than.length } : {}) } }, res => {
      const ds = []; let n = 0;
      res.on('data', d => { n += d.length; if (n > 13 << 20) req.destroy(new Error('too large')); else ds.push(d); });
      res.on('end', () => { clearTimeout(hen); xong({ ma: res.statusCode, than: Buffer.concat(ds) }); });
      res.on('close', () => { clearTimeout(hen); xong({ loi: 'cut' }); });   // closed before its end: after the end this changes nothing
    });
    const hen = setTimeout(() => req.destroy(new Error('timeout')), Math.max(1, han));
    req.on('error', e => { clearTimeout(hen); xong({ loi: e.code || e.message }); });
    req.end(than || undefined);
  });
}
const hoi = (method, duong) => async (c, han = HAN) => { const r = await goi(c, method, duong, { han }), t = r.ma === 200 ? jp(r) : null; return r.loi ? { toi: false, tat: r.loi === TAT } : { toi: true, tinhTrang: t?.tinhTrang || 'la', ten: t?.ten || null, xa: t?.xa || null }; };
/** Where this machine stands with the máy chính: { toi: false, tat } (no answer; `tat`: not even called, Tailscale is off here), or
 *  tinhTrang 'nhan' (admitted), 'cho' (waits for the owner), 'go' (removed by the owner), 'la' (not known there). `xin` asks to
 *  join; `toi` only asks. */
export const toi = hoi('GET', '/may/toi'), xin = hoi('POST', '/may/xin');

const docCho = async () => { const j = await S.readJSONor(TEP_CHO, []).catch(() => []); return Array.isArray(j) ? j.filter(x => Array.isArray(x) && x.length === 2 && x.every(s => typeof s === 'string')) : []; };
const suaCho = (project, viec, them) => S.withLock(TEP_CHO, async () => {
  const cu = await docCho(), moi = cu.filter(([p, v]) => !(p === project && v === viec));
  if (them) moi.push([project, viec]);
  if (JSON.stringify(cu) !== JSON.stringify(moi)) await S.writeJSON(TEP_CHO, moi);
});

/** One job: the page files the máy chính lacks go up (pictures and rounds first, the job file last, so it never lists a page that is
 *  not there), then the answer files that changed there come down. Returns { len: true, ve, gui, thieu } (the rounds whose answers
 *  came down, the number of files that went up, the number of answer files that differ there and did not come down) or
 *  { len: false, vi, chu }:
 *  vi 'tat' Tailscale is off here · 'khong-toi' no answer · 'tu-choi' refused without a reason · 'chua-xong' reached, not finished
 *  in time, or told to send again in a moment · 'loi' a file, or the question itself, was refused with a reason (`chu`) ·
 *  'doi-viec' the job was deleted or begun again here while this ran. */
async function dongBo(c, project, viec, het, hanMoi = HAN) {
  const han = () => Math.min(hanMoi, het - Date.now()), dir = S.viecDir(project, viec);
  const q = ten => `duAn=${encodeURIComponent(project)}&viec=${encodeURIComponent(viec)}${ten ? `&ten=${encodeURIComponent(ten)}` : ''}`;
  const meta = await S.readJSONor(path.join(dir, 'viec.json'), null).catch(() => null);
  if (!meta || !Array.isArray(meta.vong)) return { len: true, ve: [], gui: 0 };   // the job is no longer here: nothing to send
  if (han() <= 0) return { len: false, vi: 'chua-xong' };
  const r = await goi(c, 'GET', `/may/viec?${q()}${typeof meta.tao === 'string' ? `&tao=${encodeURIComponent(meta.tao)}` : ''}`, { han: han() });
  // 423: too many calls of this machine there at once. An empty 403: not admitted (or no longer). Any other refusal comes with the
  // door's reason (a project path it does not take, a job id): that reason is passed on, not mistaken for "not admitted".
  if (r.loi || r.ma !== 200) return { len: false, vi: r.loi === TAT ? 'tat' : r.loi ? 'khong-toi' : r.ma === 423 ? 'chua-xong' : r.ma === 403 && !r.than.length ? 'tu-choi' : 'loi', chu: jp(r)?.error };
  // The job file goes up in the form the máy chính keeps (S.viecChoMayChinh), so the two compare equal while nothing changed.
  const o = jp(r)?.tep || {}, doc = f => fsp.readFile(f).then(b => (path.basename(f) === 'viec.json' ? S.viecChoMayChinh(b) : b)).then(b => [b, bam(b)], () => [null, null]), len = [];
  // The list above is of the job as it is here now (its `tao` went with the question). Should the job be deleted and begun again
  // while this call runs, nothing more of it goes up and nothing that comes down is kept: those files belong to the other job.
  const conDo = async () => (await S.readJSONor(path.join(dir, 'viec.json'), null).catch(() => null))?.tao === meta.tao;
  for (const v of meta.vong) {
    if (v.loai !== 'trang') { len.push(`vong-${v.so}.html`); continue; }
    const nd = await S.readJSONor(S.vongFile(project, viec, v.so, 'json'), null).catch(() => null);
    for (const t of nd?.tab || []) for (const b of t.khoi || []) if (b.k === 'anh' && String(b.tep).startsWith('anh/nd-')) len.push(b.tep);
    len.push(`vong-${v.so}.json`);
  }
  let gui = 0;
  for (const ten of new Set([...len, 'viec.json'])) {
    const [b, h] = await doc(path.join(dir, ten));
    if (!b || o[ten] === h) continue;
    if (han() <= 0) return { len: false, vi: 'chua-xong' };
    if (!(await conDo())) return { len: false, vi: 'doi-viec' };
    const p = await goi(c, 'PUT', `/may/tep?${q(ten)}`, { than: b, han: han() });
    // 409: the job file names a round another call on this machine is still sending; 423: too many files of this machine on their
    // way at once. Both pass: the job stays in the list of what has not gone up.
    if (p.ma !== 200) return { len: false, vi: p.loi || p.ma === 409 || p.ma === 423 ? 'chua-xong' : p.ma === 403 && !p.than.length ? 'tu-choi' : 'loi', chu: jp(p)?.error };
    gui++;
  }
  const ve = new Set();
  let thieu = 0;   // files of the owner (answers, pasted pictures) that differ on the máy chính and did not come down: what this machine has is then not the newest
  for (const [ten, h] of Object.entries(o)) {
    const f = path.join(dir, ten), so = +(ten.match(/^vong-(\d+)\.tra-loi\.json$/)?.[1] || 0);
    if (!RA.test(ten) || (await doc(f))[1] === h) continue;
    if (han() <= 0) { thieu++; continue; }
    const g = await goi(c, 'GET', `/may/tep?${q(ten)}`, { han: han() });
    if (g.ma !== 200 || (so && !jp(g))) { thieu++; continue; }
    // Written under the job's lock, the one create_round takes, after looking once more that the job is still the one asked about.
    if (!fs.existsSync(dir) || !(await S.withLock(path.join(dir, 'viec.json'), async () => { if (!(await conDo())) return false; await S.withLock(f, () => S.writeFileAtomic(f, g.than)); return true; }))) {
      await fsp.rmdir(dir).catch(() => {});   // the lock may have made the folder of a job that is gone: an empty folder is taken away again
      return { len: false, vi: 'doi-viec' };
    }
    if (so) ve.add(so);
  }
  for (const so of ve) await dungTinh(project, viec, so).catch(() => {});   // the read-only .html copy here shows the owner's answers too
  return { len: true, ve: [...ve], gui, thieu };
}
// The jobs that wait go up too, while there is time left in this tool call.
async function guiCho(c, het, tru) {
  for (const [p, v] of await docCho()) {
    if (tru && p === tru[0] && v === tru[1]) continue;
    if (het - Date.now() < 800) return;
    const k = await dongBo(c, p, v, het).catch(() => null);   // null: not a job this machine can send (a name that is no job): dropped from the list
    if (k && !k.len) return;
    await suaCho(p, v, false);
  }
}
/** For a tool that wrote a job (`doc` false), or is about to read its answers (`doc` true): that job is synced, then the jobs still
 *  waiting. Returns what to tell the agent: { name, synced: true }, or { name, synced: false, note } with the words for it.
 *  `het`: when this must be over. A tool that syncs twice (add_option reads, writes, then sends) gives both the same moment. */
export const hanChot = () => Date.now() + TONG;
export async function dongBoViec(project, viec, doc = false, het = hanChot()) {
  await S.readViec(project, viec);   // no such job: the tool's own refusal
  const c = cauHinh(), ten = c ? `DOC.LAB on "${c.ten}"` : '';
  const sau = doc ? 'These are the answers as last fetched: the owner may have written more since.' : 'The page is saved in the project folder';
  if (!c) return { name: null, synced: false, note: `The file that joins this machine to its main machine (${TEP}) cannot be read. ${sau}${doc ? '' : '.'} Join again with: doc-lab cai-dat noi <tên máy chính>` };
  const r = await dongBo(c, project, viec, het).catch(e => ({ len: false, vi: 'loi', chu: String(e.message || e) }));
  if (r.len || !doc) await suaCho(project, viec, !r.len);   // a read that failed leaves no page waiting to go up
  // A read whose answers did not all come down is not in step: the agent is told so, and does not take an older answer for the newest.
  if (r.len && doc && r.thieu) return { name: c.ten, synced: false, note: `${ten} was reached, but the owner's newest answers did not come down in the few seconds a tool may take. ${sau} Call get_answers again, or fetch them with the command: doc-lab gui` };
  if (r.len) { await guiCho(c, het, [project, viec]); return { name: c.ten, synced: true }; }
  const t = r.vi === 'tu-choi' ? await toi(c, Math.max(1, Math.min(HAN, het - Date.now()))) : {}, roi = doc ? '' : ' and goes up at the next doc-lab tool call, or with the command: doc-lab gui';
  const note = r.vi === 'tat' ? `${ten} was not called: Tailscale is off on this machine (if it is on, this machine's address changed: doc-lab cai-dat noi ${c.ten}). ${sau}${roi}${doc ? '' : '.'}`
    : r.vi === 'khong-toi' ? `${ten} did not answer: that machine is off, or off the tailnet. ${sau}${roi}${doc ? '' : '.'}`
    : r.vi === 'chua-xong' ? `${ten} was reached, but sending did not finish in the few seconds a tool may take (a large file, or another call sending at the same moment). ${sau}${doc ? '' : '. Send it now with the command: doc-lab gui'}`
    : r.vi === 'doi-viec' ? `The job "${viec}" was deleted or begun again on this machine while it was being sent, so this call stopped half-way: nothing of the old job was mixed into the new one. Call the tool again.`
    : r.vi === 'loi' ? `${ten} refused a file: ${r.chu || 'no reason given'}. ${sau}${doc ? '' : ' only.'}`
    : t.tinhTrang === 'cho' ? `This machine still waits for the owner to admit it to ${ten}. The owner says to the AI on "${c.ten}": "cho máy ${t.ten} vào DOC.LAB". ${sau}${doc ? '' : ' and goes up at the first doc-lab tool call after that.'}`
    : t.tinhTrang === 'go' ? `The owner has removed this machine from ${ten}. ${sau}${doc ? '' : ' only.'} To ask to join again: doc-lab cai-dat noi ${c.ten} --xin-lai`
    : `${ten} does not know this machine: it never asked to join, or its request ran out. ${sau}${doc ? '' : '.'} Ask with: doc-lab cai-dat noi ${c.ten}`;
  return { name: c.ten, synced: false, note };
}
/** For the status tool: how this machine stands with the máy chính, its jobs as the máy chính reports them (null when it cannot be
 *  asked), and the jobs that have not gone up. Answers that changed there come down on the way. */
export async function tinhTrang() {
  const c = cauHinh(), het = Date.now() + TONG;
  if (!c) return { main: { name: null, reachable: false, admitted: false, state: `${TEP} cannot be read: join again with doc-lab cai-dat noi <tên máy chính>` }, viec: null, cho: await docCho() };
  const t = await toi(c), CHU = { cho: 'waits for the owner to admit this machine', go: 'the owner has removed this machine', la: 'this machine is not known there: doc-lab cai-dat noi' };
  const nhan = t.tinhTrang === 'nhan';   // what is not known is left out: no answer says nothing about admission, and only an admitted machine is told about the remote link
  const main = !t.toi ? { name: c.ten, reachable: false, state: t.tat ? 'not called: Tailscale is off on this machine' : 'no answer: that machine is off, or off the tailnet' }
    : { name: c.ten, reachable: true, admitted: nhan, ...(nhan ? {} : { state: CHU[t.tinhTrang] }), ...(t.ten ? { thisMachine: t.ten } : {}), ...(nhan ? { remote: t.xa ? { on: true, host: t.xa } : { on: false } } : {}) };
  if (t.tinhTrang !== 'nhan') return { main, viec: null, cho: await docCho() };
  await guiCho(c, het);
  const xem = async () => { const r = await goi(c, 'GET', '/may/ds', { han: Math.max(1, Math.min(HAN, het - Date.now())) }); return r.ma === 200 ? jp(r)?.viec || null : null; };
  let viec = await xem(), doi = false;
  for (const v of viec || []) {
    try {   // a project or a job that is no longer on this machine is passed over
      const project = S.checkProject(v.duAn); let lech = false;
      for (const g of v.vong) if (g.traLoi && g.traLoi !== await fsp.readFile(S.vongFile(project, v.viec, g.so, 'tra-loi.json')).then(bam, () => null)) lech = true;
      if (lech && het - Date.now() > 800) { await dongBo(c, project, v.viec, het); doi = true; }
    } catch { /* not here */ }
  }
  if (doi && het - Date.now() > 800) viec = await xem() || viec;
  return { main, viec, cho: await docCho() };
}
/** For open_viewer: this machine has no window. The page is opened where the owner reads it from far away: the remote link of the
 *  máy chính, when it is on. `mo` opens a URL in this machine's default browser. */
export async function moTrang(project, viec, vong, mo) {
  const c = cauHinh(), t = c ? await toi(c) : { toi: false }, ten = `DOC.LAB on "${c?.ten}"`, enc = encodeURIComponent;
  const khong = why => ({ project, opened: false, note: `${why} This machine has no DOC.LAB window of its own: the owner reads the page in the DOC.LAB window on "${c?.ten}".` });
  if (!t.toi) return khong(t.tat ? `${ten} was not called: Tailscale is off on this machine.` : `${ten} did not answer: that machine is off, or off the tailnet.`);
  if (t.tinhTrang !== 'nhan') return khong(`${ten} has not admitted this machine, so the page is not there.`);
  if (!t.xa || !/^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(t.xa)) return khong(`The remote link of ${ten} is off, so there is no address to open from here. To read on this machine, the owner tells the AI on "${c.ten}": "bật đọc từ xa cho DOC.LAB".`);
  const url = `https://${t.xa}/?may=${enc(t.ten)}&duAn=${enc(project)}${viec ? `&viec=${enc(viec)}` : ''}${vong ? `&vong=${vong}` : ''}`;
  mo(url);
  return { project, ...(viec ? { job: viec } : {}), ...(vong ? { round: vong } : {}), opened: true, url, note: `Opened in this machine's default browser: the page as ${ten} shows it, through its remote link. An empty page means this browser has not opened the owner's DOC.LAB link yet: the owner opens that link in it once.` };
}
/** For the waiting side (app/cho-ai.mjs): the jobs of this machine as the máy chính has them (GET /may/ds, saying it is the waiting
 *  side), or null when it cannot be asked. */
export async function dsCho(c) { const r = await goi(c, 'GET', '/may/ds', { dau: { 'X-DocLab-Cho': '1' } }); return r.ma === 200 ? jp(r)?.viec || null : null; }
/** For the waiting side: one job synced, with time for a large answer. true when everything that changed there came down. */
export async function layVe(c, project, viec) {
  const k = await dongBo(c, project, viec, Date.now() + 30000, 10000).catch(() => null);
  if (k?.len) await suaCho(project, viec, false);
  return !!k?.len && !k.thieu;
}
// The waiting side runs as a process of its own, started from a tool call (app/cho-ai.mjs says why). It writes when it last looked
// into cho-ai.json, and a second one gives way to the first.
export const TEP_NHIP = path.join(S.DATA, 'cho-ai-nhip.json'), TEP_BAO = path.join(S.DATA, 'cho-ai.json');
const conSong = pid => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
/** Whether a waiting side is running: it looked within the last 30 s, and its process is there. */
export function dangChay() {
  try { const j = JSON.parse(fs.readFileSync(TEP_NHIP, 'utf8')); return Date.now() - j.luc < 30000 && Number.isInteger(j.pid) && conSong(j.pid); } catch { return false; }
}
/** Starts the waiting side when none is running. It ends by itself when no page of this machine waits (see app/cho-ai.mjs). */
export const TEP_T3 = path.join(S.DATA, 'cho-ai-t3.json'), CUA_SO = 3 * 86400e3;
export const khoaBao = (p, v, so) => `${p}\n${v}\n${so}`;
export const docBao = async () => { const j = await S.readJSONor(TEP_BAO, null).catch(() => null); return j && typeof j === 'object' && j.bao && typeof j.bao === 'object' ? j.bao : null; };
export const guiCua = async f => (await S.readJSONor(f, null).catch(() => null))?.gui || null;
/** The rounds the waiting side waits for: the newest round of each job of the projects this machine's tools have used, a page with
 *  questions written in T3 Code or Claude Code within the last 3 days, whose sending (the answers' `gui` here) the AI has not been
 *  told of. [{ duAn, viec, ten, so, t3, gui }] */
export async function vongDangCho() {
  const ds = [], bao = (await docBao()) || {};
  for (const duAn of (await S.readState()).recent) {
    let ten; try { ten = await fsp.readdir(S.trangDir(duAn)); } catch { continue; }
    for (const id of ten) {
      if (id.startsWith('.')) continue;
      const meta = await S.readJSONor(path.join(S.viecDir(duAn, id), 'viec.json'), null).catch(() => null), v = meta?.vong?.at?.(-1);
      if (!v || v.loai !== 'trang' || !S.baoCua(v) || !(Date.now() - Date.parse(v.tao) < CUA_SO)) continue;
      const gui = await guiCua(S.vongFile(duAn, meta.id, v.so, 'tra-loi.json'));
      if (gui && bao[khoaBao(duAn, meta.id, v.so)] === gui) continue;
      ds.push({ duAn, viec: meta.id, ten: meta.ten, so: v.so, t3: S.laThreadT3(v.t3) ? v.t3 : null, gui });
    }
  }
  return ds;
}
export async function batCho() {
  if (!cauHinh()) return false;
  // The `t3` command T3 Code names for this tool call: kept for the waiting side, which may have been started from elsewhere.
  const t3 = process.env.T3CODE_CLI_PATH;
  if (t3 && path.isAbsolute(t3) && fs.existsSync(t3) && (await S.readJSONor(TEP_T3, null).catch(() => null))?.t3 !== t3) await S.writeJSON(TEP_T3, { t3 }).catch(() => {});
  if (dangChay() || !(await vongDangCho()).length) return false;   // nothing to wait for: no process is started
  const { spawn } = await import('node:child_process');
  const p = spawn(process.execPath, [path.join(S.APP_ROOT, 'app', 'cho-ai.mjs')], { detached: true, stdio: 'ignore', windowsHide: true, cwd: S.DATA, env: process.env });
  p.on('error', () => {}); p.unref();
  return true;
}
/** get_answers on this machine: the AI has read this sending of the answers, so the waiting side does not post about it again. */
export async function ghiDaDoc(project, viec, so, gui) {
  if (!gui) return;
  await S.withLock(TEP_BAO, async () => { const j = await S.readJSONor(TEP_BAO, {}).catch(() => ({})); const bao = j && typeof j.bao === 'object' && j.bao ? j.bao : {}; bao[`${project}\n${viec}\n${so}`] = gui; await S.writeJSON(TEP_BAO, { ...j, bao }); });
}

/** For `doc-lab gui`: every job of every project this machine's tools have written is synced, with time to spare for large files.
 *  Returns { toi, tinhTrang, ten, xong: [[project, job]], hong: [[project, job, why]], moi: how many jobs had a file to send }. */
export async function guiHet() {
  const c = cauHinh(), t = c ? await toi(c, 5000) : { toi: false }, xong = [], hong = [];
  let moi = 0;
  if (t.tinhTrang !== 'nhan') return { ...t, mayChinh: c?.ten || null, xong, hong, moi };
  const ds = new Map((await docCho()).map(x => [x.join('\n'), x]));
  for (const p of (await S.readState()).recent) for (const v of await S.listViec(p).catch(() => [])) ds.set(`${p}\n${v.id}`, [p, v.id]);
  for (const [p, v] of ds.values()) {
    const k = await dongBo(c, p, v, Date.now() + 180000, 60000).catch(e => ({ len: false, vi: 'loi', chu: String(e.message || e) }));
    await suaCho(p, v, !k.len);
    if (k.len && !k.thieu) { xong.push([p, v]); if (k.gui) moi++; }
    else hong.push([p, v, k.len ? 'trang đã lên, nhưng câu trả lời mới của chủ dự án chưa về kịp' : k.vi === 'loi' ? k.chu || 'máy chính từ chối một file' : k.vi === 'tu-choi' ? 'máy chính từ chối' : k.vi === 'doi-viec' ? 'việc vừa bị xoá hoặc làm lại ở máy này trong lúc gửi; chạy lại lệnh' : 'máy chính không trả lời kịp']);
  }
  return { ...t, mayChinh: c.ten, xong, hong, moi };
}
