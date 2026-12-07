// DOC.LAB store, second half: jobs, rounds, the owner's answers. See app/store.mjs for the file layout.
// Who writes what: an agent writes pages (createRound, addHtml) and may append an option to a question of a page that
// still waits for the owner (addOption). The owner's choices, their own options, questions and comments are written by
// the app window only (saveTraLoi); no tool for agents calls it.
//
// The answers file: { version, rev, chon, rieng, loi, ghi, nhap, stt, sua, gui }
//   chon   { <question tab id>: the position of the chosen option in the page's "pa", or "rieng" for the owner's own option }
//   rieng  { <question tab id>: { ten, la } }   the option the owner added to that question themselves; one per question.
//          Kept apart from the page's options and never a position: addOption appends to "pa", so positions there grow.
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import os from 'node:os';
import { execFile } from 'node:child_process';
import { DocError, banSao, checkNoiDung, checkPA, checkSo, duAnHien, duongHe, duongMay, fail, khongBanSao, lanLuotBanSao, lapKhoi, motDong, now, readJSON, readJSONor, rememberProject, slug, tenPA, trangDir, viecDir, withLock, within, writeFileAtomic, writeJSON, DAI } from './store.mjs';
export * from './store.mjs';

const viecFile = (project, viec) => path.join(viecDir(project, viec), 'viec.json');
const vongFile = (project, viec, so, ext) => path.join(viecDir(project, viec), `vong-${checkSo(so)}.${ext}`);
const rel = (project, abs) => path.relative(project, abs).split(path.sep).join('/');
const TRONG = () => ({ version: 1, rev: 0, chon: {}, rieng: {}, loi: {}, ghi: [], nhap: null, stt: 0, sua: 0, gui: null });
const RIENG = 'rieng';   // what "chon" holds when the chosen option is the owner's own
const MAX_PA = 4;        // the most options a question takes (checkNoiDung allows 2 to 4)
let dungTinh = null; // set by app/tinh.mjs: rebuilds the read-only .html copy of a round
export const datDungTinh = fn => { dungTinh = fn; };
// For the copy of another machine's page it takes its turn among the writes into that machine's folder (lanLuotBanSao): the copy
// is never built into the folder of a job that was set aside or removed while it waited.
const lamTinh = (project, viec, so) => { if (dungTinh) return lanLuotBanSao(project, () => dungTinh(project, viec, so)).catch(() => {}); };
// The owner's answers are saved several times a minute while they type: rebuild the .html copy once things settle.
const henTinh = new Map(); // "project|job|round" → [timer, project, job, round]
function lamTinhTre(project, viec, so) {
  const k = `${project}|${viec}|${so}`;
  clearTimeout(henTinh.get(k)?.[0]);
  henTinh.set(k, [setTimeout(() => { henTinh.delete(k); lamTinh(project, viec, so); }, 2000), project, viec, so]);
}
/** Rebuilds now every .html copy that is still waiting for its turn. Called before the server exits. */
export async function xaTinh() {
  const cho = [...henTinh.values()]; henTinh.clear();
  for (const [hen, project, viec, so] of cho) { clearTimeout(hen); await lamTinh(project, viec, so); }
}

export async function readViec(project, viec) {
  const m = await readJSONor(viecFile(project, viec), null);
  if (!m) fail(`no job "${viec}" in ${trangDir(project)} (list_jobs shows the jobs)`, 'NOT_FOUND');
  return m;
}
// cho-ban: waits for the owner. cho-ai: the owner pressed "Gửi cho AI". cu: an older round, read-only. xem: an HTML page, nothing to answer.
const tinhTrang = (meta, v, tl) => (v.loai === 'html' ? 'xem' : v.so !== meta.vong.at(-1).so ? 'cu' : tl?.gui ? 'cho-ai' : 'cho-ban');
// xong: the owner marked the round done (button "Đã xong" in the window). It is the owner's mark, a file of its own next to the round
// (vong-<n>.xong.json), so no tool writes it and it never races the answers file. It only changes how the round is listed: a page
// marked done can still be read and answered, and taking the mark off gives the round back its state.
const tepXong = (project, viec, so) => vongFile(project, viec, so, 'xong.json');
const docXong = async (project, viec, so) => (await readJSONor(tepXong(project, viec, so), null).catch(() => null))?.luc || null;
/** Marks a round done or takes the mark off. Returns { xong: when it was marked, or null }. */
export async function datXong(project, viec, so, bat) {
  const meta = await readViec(project, viec), n = checkSo(so);
  if (!meta.vong.some(x => x.so === n)) fail(`job "${viec}" has no round ${n}`, 'NOT_FOUND');
  if (!bat) { await fsp.rm(tepXong(project, viec, n), { force: true }); return { xong: null }; }
  const luc = Date.now();
  await writeJSON(tepXong(project, viec, n), { luc });
  return { xong: luc };
}
// The T3 Code thread the AI worked in when it wrote the round, when it runs in T3 Code: "Gửi cho AI" can then post the message into
// that thread itself (app/server.mjs, POST /api/gui-ai). Only an id of the form T3 Code uses is kept.
const T3_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const threadT3 = () => (T3_ID.test(process.env.T3CODE_THREAD_ID || '') ? process.env.T3CODE_THREAD_ID.toLowerCase() : null);
// The Claude Code session that wrote the round (CLAUDE_CODE_SESSION_ID): the wake-up hook of that session (app/cho-gui.mjs) wakes it
// when the owner presses "Gửi cho AI", in a terminal, in the Desktop app or in an IDE, where nothing can post into the open session.
const phienCC = () => (T3_ID.test(process.env.CLAUDE_CODE_SESSION_ID || '') ? process.env.CLAUDE_CODE_SESSION_ID.toLowerCase() : null);
export const laThreadT3 = id => typeof id === 'string' && T3_ID.test(id);
// The `t3` command of T3 Code on this machine: the one T3 Code named for this process (T3CODE_CLI_PATH), else `t3` on PATH, else
// ~/.t3/bin/t3. Returns { lenh: [program, ...its first arguments], env: { variables to set } }, or null.
// A .cmd or .bat file is never run: running one is running cmd.exe on a command line it reads as a language of its own (a "&" or
// "%" in a path or in the message becomes a command there). On Windows T3 Code writes its `t3` command as such a file
// (%USERPROFILE%\.t3\bin\t3.cmd), which only sets a few variables and starts the app's own program with the CLI's script. So the
// file is read instead (lenhTuCmd), and that program is started directly, with those variables. Nothing of any one machine is
// written here: the paths come from the file T3 Code wrote on the machine this runs on.
const laTep = f => { try { return fs.statSync(f).isFile(); } catch { return false; } };
/** What a .cmd file of the shape T3 Code writes runs: { lenh, env }, or null when the file says anything else. Taken from it: the
 *  `set "NAME=value"` lines of the T3 Code and Electron variables (`if not defined NAME set …` only when the variable is not set
 *  yet), and the last line made only of quoted absolute paths followed by %*: an existing .exe, then its arguments. A line with a
 *  variable (%…%) or any other text is not taken. */
export function lenhTuCmd(f, envDang = process.env) {
  let chu; try { chu = fs.readFileSync(f, 'utf8'); } catch { return null; }
  if (chu.length > 65536) return null;
  const env = {};
  for (const m of chu.matchAll(/^[ \t]*(?:if not defined (\w+) +)?set +"(\w+)=([^"\r\n%]*)"[ \t]*\r?$/gim)) {
    const [, dk, k, v] = m;
    if (!/^(T3CODE_\w+|ELECTRON_RUN_AS_NODE)$/.test(k) || (dk && dk !== k) || (dk && envDang[k])) continue;
    env[k] = v;
  }
  const dong = chu.split(/\r?\n/).map(d => d.trim()).filter(d => /^"[^"%\r\n]+"(?:[ \t]+"[^"%\r\n]+")*[ \t]+%\*$/.test(d)).at(-1);
  if (!dong) return null;
  const ts = [...dong.matchAll(/"([^"]+)"/g)].map(m => m[1]);
  // The arguments need only be absolute paths: the CLI's script lies inside the app's archive (…\resources\server.asar\…), which only
  // the app's own program reads as a folder.
  if (!/\.exe$/i.test(ts[0]) || !path.isAbsolute(ts[0]) || !laTep(ts[0]) || ts.slice(1).some(t => !path.isAbsolute(t))) return null;
  return { lenh: ts, env };
}
export function lenhT3() {
  const win = process.platform === 'win32', ten = win ? ['t3.exe', 't3.cmd', 't3.js', 't3'] : ['t3'];
  for (const f of [process.env.T3CODE_CLI_PATH, ...(process.env.PATH || '').split(path.delimiter).filter(Boolean).flatMap(d => ten.map(t => path.join(d, t))), ...ten.map(t => path.join(os.homedir(), '.t3', 'bin', t))]) {
    if (!f || !path.isAbsolute(f) || !laTep(f)) continue;
    if (/\.(cmd|bat)$/i.test(f)) { const l = lenhTuCmd(f); if (l) return l; continue; }
    if (win && !/\.(exe|[cm]?js)$/i.test(f)) continue;   // a file Windows cannot start by itself (the sh script for Git Bash)
    return { lenh: /\.[cm]?js$/i.test(f) ? [process.execPath, f] : [f], env: {} };
  }
  return null;
}
/** Posts `chu` into the T3 Code thread `thread` with the `t3` command (no shell). Resolves, or rejects with T3 Code's own words. */
export function guiT3(thread, chu) {
  const l = lenhT3();
  if (!l) return Promise.reject(new DocError('the t3 command of T3 Code is not on this machine', 'NOT_FOUND'));
  return new Promise((xong, hong) => execFile(l.lenh[0], [...l.lenh.slice(1), 'thread', 'send', thread, chu], { timeout: 20000, windowsHide: true, env: { ...process.env, ...l.env } }, (e, _out, err) => {
    if (!e) return xong();
    hong(new DocError(`T3 Code did not take the message (${String(err || e.message).trim().split('\n').pop().slice(0, 200)})`, 'BAD'));
  }));
}
/** How DOC.LAB on a máy phụ tells its AI that the owner answered a round: 't3' it posts into the T3 Code thread the page was written
 *  in, 'cc' the wake-up hook of the Claude Code session wakes it, null neither. The máy chính keeps this word, never the id. */
export const baoCua = v => (v?.loai === 'trang' ? (laThreadT3(v.t3) ? 't3' : laThreadT3(v.cc) ? 'cc' : null) : null);
/** The job file as the máy chính keeps it (app/may.mjs), byte for byte: a máy phụ sends this form, so an unchanged job file is not
 *  sent again at every sync. Any field the máy chính does not keep (the thread and session ids) stays on this machine. */
export function viecChoMayChinh(b) {
  let j; try { j = JSON.parse(b.toString('utf8')); } catch { return b; }
  if (!j || !Array.isArray(j.vong)) return b;
  const g = { version: 1, id: j.id, ten: j.ten, tao: j.tao, vong: j.vong.map(v => { const bao = baoCua(v); return { so: v?.so, tao: v?.tao, ten: v?.ten, loai: v?.loai, ...(bao ? { bao } : {}) }; }) };
  return Buffer.from(JSON.stringify(g, null, 1) + '\n');
}
/** The message "the owner has answered", as T3 Code gets it: the job's name, the round and the answers file as a path on this machine. */
export const loiDaTraLoi = (project, tenViec, so, tepTraLoi, nn = 'vi') => (nn === 'en'
  ? `I finished answering on DOC.LAB: job “${tenViec}”, round ${so}. Answers file: ${project}/${tepTraLoi}`
  : `Tôi trả lời xong trên DOC.LAB: việc “${tenViec}”, vòng ${so}. File câu trả lời: ${project}/${tepTraLoi}`);
const mtime = async f => { try { return Math.round((await fsp.stat(f)).mtimeMs); } catch { return 0; } };
// What the catalog needs of a round's page and of its answers, remembered for as long as the file keeps its size and its times.
// The catalog is built again whenever any file changes; reading every page of every job each time would grow with all that was
// ever written, on this machine and on every machine that sends pages here. Returns [what `lam` made of the file, its mtime];
// [null, 0] for a file that is not there or cannot be read.
const NHO = new Map();   // file → { k: size and times, v }
async function tomTat(file, lam) {
  let st; try { st = await fsp.stat(file); } catch { NHO.delete(file); return [null, 0]; }
  const k = `${st.size}:${st.mtimeMs}:${st.ctimeMs}`, c = NHO.get(file), sua = Math.round(st.mtimeMs);
  if (c?.k === k) return [c.v, sua];
  let v = null; try { v = lam(JSON.parse(await fsp.readFile(file, 'utf8'))); } catch { /* unreadable: counts as not there */ }
  if (NHO.size >= 20000) NHO.delete(NHO.keys().next().value);
  NHO.set(file, { k, v });
  return [v, sua];
}

/** The jobs of a project, each with its rounds, newest round last. */
export async function listViec(project) {
  let names; try { names = await fsp.readdir(trangDir(project), { withFileTypes: true }); } catch { return []; }
  const out = [];
  for (const d of names) {
    if (!d.isDirectory() || d.name.startsWith('.')) continue;
    const meta = await readJSONor(path.join(trangDir(project), d.name, 'viec.json'), null).catch(() => null);
    if (!meta || !Array.isArray(meta.vong)) continue;
    const vong = [];
    for (const v of meta.vong) {
      const o = { so: v.so, ten: v.ten, tao: v.tao, loai: v.loai };
      if (v.loai === 'trang') {
        const [tl] = await tomTat(vongFile(project, meta.id, v.so, 'tra-loi.json'), j => ({ gui: j.gui || null, sua: +j.sua || 0, soGhi: Array.isArray(j.ghi) ? j.ghi.length : 0, chon: Object.keys(j.chon || {}).filter(k => j.chon[k] != null) }));
        const [cau, suaTrang] = await tomTat(vongFile(project, meta.id, v.so, 'json'), j => j.tab.filter(t => t.pa).map(t => [t.id, t.pa.length]));   // each question: its tab id and how many options it has
        // daChon counts a question whose chosen option is the owner's own ("rieng") like any other. soPA, the number of options
        // on the page, is how a window whose event stream delivers nothing learns that addOption appended one (ui/app.js).
        const xong = await docXong(project, meta.id, v.so);
        Object.assign(o, { tinhTrang: xong ? 'xong' : tinhTrang(meta, v, tl), soCau: cau?.length || 0, daChon: (cau || []).filter(([id]) => tl?.chon.includes(id)).length, soGhi: tl?.soGhi || 0,
          soPA: (cau || []).reduce((n, [, k]) => n + k, 0), sua: Math.max(suaTrang, tl?.sua || 0) });
      } else Object.assign(o, { tinhTrang: (await docXong(project, meta.id, v.so)) ? 'xong' : 'xem', sua: await mtime(vongFile(project, meta.id, v.so, 'html')) });
      vong.push(o);
    }
    out.push({ id: meta.id, ten: meta.ten, tao: meta.tao, vong });
  }
  return out.sort((a, b) => String(a.tao).localeCompare(String(b.tao)));
}
/** Every project that still has pages: the ones of this machine the app has shown, then the copies of other machines' projects. */
export async function mucLuc() {
  const duAn = [];
  for (const p of await duAnHien()) {
    if (!fs.existsSync(trangDir(p))) continue;
    const m = banSao(p);   // the copy of a project that lives on another machine: named as it is there, with that machine's name
    duAn.push({ duong: p, ten: m ? path.win32.basename(m.duong) || m.duong : path.basename(p), ...(m ? { may: m.ten, duongMay: m.duong, ...(m.daGo ? { daGo: true } : {}) } : {}), viec: await listViec(p) });
  }
  return { duAn };
}

// Adds a round to a job, or starts a job. `viec` names an existing job; `tenViec` starts a new one.
async function themVong(project, { viec, tenViec }, lam) {
  if (!!viec === !!tenViec) fail('pass "job" (the id of an existing job) or "job_title" (to start a new job), not both');
  let id = viec;
  if (tenViec) {
    if (typeof tenViec !== 'string' || tenViec.length > DAI.ten || !motDong(tenViec)) fail('job_title: text, at most 300 characters');
    tenViec = motDong(tenViec);   // a title is one line of text
    const base = slug(tenViec); id = base;
    for (let i = 2; fs.existsSync(viecDir(project, id)); i++) id = `${base.slice(0, 44)}-${i}`;
  } else await readViec(project, viec);
  return withLock(viecFile(project, id), async () => {
    const meta = (await readJSONor(viecFile(project, id), null)) || { version: 1, id, ten: tenViec, tao: now(), vong: [] };
    const so = (meta.vong.at(-1)?.so || 0) + 1;
    const v = await lam(id, so);
    const t3 = threadT3(), cc = phienCC();
    meta.vong.push({ so, tao: now(), ...v, ...(t3 ? { t3 } : {}), ...(cc ? { cc } : {}) });
    await writeJSON(viecFile(project, id), meta);
    await rememberProject(project);
    return { project, job: id, round: so, title: v.ten, folder: rel(project, viecDir(project, id)) };
  });
}
/** A new page for the owner to read and answer. Earlier rounds of the job become read-only. */
export async function createRound(project, { viec, tenViec, ten, noiDung }) {
  khongBanSao(project);
  const nd = checkNoiDung(noiDung, project);
  const r = await themVong(project, { viec, tenViec }, async (id, so) => {
    // A picture named in the page may sit anywhere in the project: copy it into the job, so the page and its .html copy need nothing else.
    // A video goes the same way, into the same folder, under "vd-" (not "nd-": it is not sent on to the main machine, see app/may.mjs).
    for (const t of nd.tab) for (const b of t.khoi || []) {
      const vd = b.k === 'video';
      if ((b.k !== 'anh' && !vd) || /^anh\/[A-Za-z0-9._-]+$/.test(b.tep) && fs.existsSync(path.join(viecDir(project, id), b.tep))) continue;
      const ext = path.extname(b.tep).toLowerCase(), src = path.resolve(project, b.tep);
      if (vd ? !['.mp4', '.webm'].includes(ext) : !['.png', '.jpg', '.jpeg', '.webp', '.gif'].includes(ext)) fail(vd ? `${b.tep}: an MP4 or WebM video` : `${b.tep}: a PNG, JPEG, WebP or GIF picture`);
      if ((await fsp.stat(src)).size > (vd ? 300 << 20 : 12 << 20)) fail(`${b.tep} is larger than ${vd ? 300 : 12} MB`);
      const bytes = await fsp.readFile(src);
      const ten = `anh/${vd ? 'vd' : 'nd'}-${crypto.createHash('sha256').update(bytes).digest('hex').slice(0, 12)}${ext}`;
      await writeFileAtomic(path.join(viecDir(project, id), ten), bytes);
      b.goc = b.tep; b.tep = ten;
    }
    await writeJSON(vongFile(project, id, so, 'json'), nd);
    return { ten: (typeof ten === 'string' && motDong(ten).slice(0, DAI.ten)) || motDong(nd.ten || '') || `Vòng ${so}`, loai: 'trang' };
  });
  await lamTinh(project, r.job, r.round);
  return { ...r, file: `${r.folder}/vong-${r.round}.json`, answersFile: `${r.folder}/vong-${r.round}.tra-loi.json`, tabs: nd.tab.length, questions: nd.tab.filter(t => t.pa).length };
}
/** Puts an existing HTML file into a job as a page to read (a report, an older page). It takes no answers. */
export async function addHtml(project, { viec, tenViec, ten, tep }) {
  khongBanSao(project);
  if (typeof tep !== 'string' || !tep) fail('file: the path of an .html file');
  tep = duongHe(tep);
  const src = path.isAbsolute(tep) ? path.resolve(tep) : path.resolve(project, tep);
  let st; try { st = await fsp.stat(src); } catch { fail(`${src}: no such file`, 'NOT_FOUND'); }
  if (!st.isFile() || !/\.html?$/i.test(src)) fail(`${src}: not an .html file`);
  if (st.size > 20 << 20) fail(`${src} is larger than 20 MB`);
  const r = await themVong(project, { viec, tenViec }, async (id, so) => {
    await fsp.mkdir(viecDir(project, id), { recursive: true });
    await fsp.copyFile(src, vongFile(project, id, so, 'html'));
    return { ten: (typeof ten === 'string' && motDong(ten).slice(0, DAI.ten)) || motDong(path.basename(src)).slice(0, DAI.ten) || `Vòng ${so}`, loai: 'html' };
  });
  return { ...r, file: `${r.folder}/vong-${r.round}.html` };
}
/** Appends one option to a question of a job's newest round while that page still waits for the owner: a way that came up
 *  after the page was written. The options already there keep their positions, so what the owner chose and wrote (kept by
 *  position and by block code) stays attached. Only the page file is written; the answers file is the owner's. */
export async function addOption(project, viec, tab, pa) {
  khongBanSao(project);
  await readViec(project, viec);
  if (tab === undefined || tab === null || String(tab).trim() === '') fail('tab: the id of the question\'s tab (get_round shows the ids), or its position on the page');
  const want = String(tab).trim();
  // The lock every writer of this job's pages takes, so no round is added meanwhile; then the lock of the answers file,
  // so the owner cannot send their answers between the check and the write.
  const r = await withLock(viecFile(project, viec), async () => {
    const v = (await readViec(project, viec)).vong.at(-1);
    if (!v || v.loai !== 'trang') fail(`the newest round of job "${viec}" is a stored HTML page: it has no question to add an option to. Ask the question in a new page (create_round).`);
    const so = v.so, tepTL = vongFile(project, viec, so, 'tra-loi.json'), tep = vongFile(project, viec, so, 'json');
    return withLock(tepTL, async () => {
      if ((await readJSONor(tepTL, null))?.gui) fail(`the owner has already sent their answers to round ${so} of job "${viec}": that page is answered. Put the new option in a new round (create_round).`, 'FORBIDDEN');
      const nd = await readJSON(tep), ke = (x, k) => `${k + 1} "${x.id}" (${x.nhan})`;
      const t = nd.tab.find(x => x.id === want) || (/^\d+$/.test(want) ? nd.tab[Number(want) - 1] : null);
      if (!t) fail(`round ${so} of job "${viec}" has no tab "${want}". Its tabs: ${nd.tab.map(ke).join(', ')}. Pass an id or a position.`, 'NOT_FOUND');
      if (!t.pa) { const cau = nd.tab.map((x, k) => (x.pa ? ke(x, k) : '')).filter(Boolean); fail(`tab "${t.id}" (${t.nhan}) of round ${so} is a text tab: only a question takes options. ${cau.length ? `The questions of this page: ${cau.join(', ')}.` : 'This page has no question: ask it in a new round (create_round).'}`); }
      if (t.pa.length >= MAX_PA) fail(`question "${t.id}" (${t.nhan}) already has ${MAX_PA} options, the most a question takes. Write a new round (create_round) that asks it again with the options that still matter.`);
      const o = checkPA(pa, 'option'), trung = t.pa.findIndex(p => p.ten.trim() === o.ten.trim());
      if (trung >= 0) fail(`question "${t.id}" already has an option named "${o.ten}" (${tenPA(t, trung)}): nothing was added.`);
      o.moi = Date.now();   // shown as "Mới thêm" wherever the option shows
      t.pa.push(o);
      await writeJSON(tep, nd);
      return { round: so, tab: t.id, option: `${tenPA(t, t.pa.length - 1)}: ${o.ten}`, options: t.pa.length };
    });
  });
  await lamTinh(project, viec, r.round);
  return { project, job: viec, ...r };
}

/** One round, as the window shows it. */
export async function readVong(project, viec, so) {
  const meta = await readViec(project, viec), n = checkSo(so), v = meta.vong.find(x => x.so === n);
  if (!v) fail(`job "${viec}" has no round ${n} (it has ${meta.vong.map(x => x.so).join(', ') || 'none'})`, 'NOT_FOUND');
  // `may`: the page belongs to a project on another machine. The window names that machine, and gives the answers file by its path there.
  const m = banSao(project), tepTraLoi = rel(project, vongFile(project, viec, n, 'tra-loi.json'));
  const out = { duAn: project, ...(m ? { may: { ten: m.ten, duong: m.duong, tepTraLoi: duongMay(m.duong, tepTraLoi), ...(m.daGo ? { daGo: true } : {}) } } : {}), viec: { id: meta.id, ten: meta.ten }, vong: v, moiNhat: meta.vong.at(-1).so };
  const xong = await docXong(project, viec, n);
  if (xong) out.xong = xong;
  if (v.loai !== 'trang') return { ...out, tinhTrang: xong ? 'xong' : 'xem', khoa: true };
  // The page file can be gone a moment after the job file was read (the copy of another machine's job being set aside): that is "no such page", not a failure of this server.
  const noiDung = await readJSON(vongFile(project, viec, n, 'json')).catch(e => (e.code === 'ENOENT' ? fail(`round ${n} of job "${viec}" is not there any more`, 'NOT_FOUND') : Promise.reject(e)));
  const traLoi = { ...TRONG(), ...(await readJSONor(vongFile(project, viec, n, 'tra-loi.json'), {})) };
  const tt = tinhTrang(meta, v, traLoi);
  return { ...out, tinhTrang: xong ? 'xong' : tt, khoa: tt === 'cu', noiDung, traLoi, tepTraLoi };
}

const ANH = /^anh\/[A-Za-z0-9._-]{1,80}$/;
function sachGhi(g, KHOI, w, canId) {
  if (!g || typeof g !== 'object') fail(`${w}: an object`);
  if (!KHOI[g.khoi]) fail(`${w}.khoi "${g.khoi}": no such block on this page`);
  if (g.loai !== 'hoi' && g.loai !== 'gopy') fail(`${w}.loai: "hoi" or "gopy"`);
  const chu = typeof g.chu === 'string' ? g.chu.slice(0, DAI.chu) : '', doan = typeof g.doan === 'string' ? g.doan.slice(0, 600) : '';
  const anh = Array.isArray(g.anh) ? g.anh.filter(a => typeof a === 'string' && ANH.test(a)).slice(0, 12) : [];
  return { ...(canId ? { id: Number.isInteger(g.id) ? g.id : fail(`${w}.id: a whole number`) } : {}), khoi: g.khoi, tab: KHOI[g.khoi].tab, loai: g.loai, doan, chu, anh };
}
/** The owner's answers to the newest round. Called by the app window only. `rev` is the revision the window last saw.
 *  `tao`: the page the window shows, named by the time that round was created. A job that was deleted and begun again under the
 *  same name has other pages under the same numbers (the copy of another machine's job is replaced that way, app/may.mjs): an
 *  answer given to the old page is refused, never kept as the answer to the new one.
 *  For the copy of another machine's page it takes its turn among the writes into that machine's folder (lanLuotBanSao): the
 *  job is either still there, whole, or already gone when its turn comes. */
export const saveTraLoi = (project, ...a) => lanLuotBanSao(project, () => luuTraLoi(project, ...a));
async function luuTraLoi(project, viec, so, tl, rev, tao) {
  const r = await readVong(project, viec, so);
  const thay = () => fail('this page was replaced by another one after this window opened it; reload the page', 'CONFLICT');
  if (tao !== undefined && tao !== r.vong.tao) thay();
  if (r.vong.loai !== 'trang') fail('this page takes no answers', 'FORBIDDEN');
  if (r.khoa) fail(`round ${r.vong.so} is closed: the job has a newer round (${r.moiNhat})`, 'FORBIDDEN');
  const KHOI = lapKhoi(r.noiDung.tab), cau = Object.fromEntries(r.noiDung.tab.filter(t => t.pa).map(t => [t.id, t]));
  if (!tl || typeof tl !== 'object') fail('answers: an object');
  const out = TRONG();
  // The owner's own option: on question tabs only, a name is required, both texts cut to the lengths a page's option may have.
  const laCau = k => Object.hasOwn(cau, k);
  for (const [k, v] of Object.entries(tl.rieng && typeof tl.rieng === 'object' ? tl.rieng : {})) {
    if (laCau(k) && v && typeof v.ten === 'string' && v.ten.trim()) out.rieng[k] = { ten: v.ten.trim().slice(0, DAI.ten), la: typeof v.la === 'string' ? v.la.trim().slice(0, DAI.chu) : '' };
  }
  // A choice is a position among the page's options, or "rieng" when that question has an own option.
  for (const [k, v] of Object.entries(tl.chon || {})) if (laCau(k) && (v === RIENG ? Object.hasOwn(out.rieng, k) : Number.isInteger(v) && v >= 0 && v < cau[k].pa.length)) out.chon[k] = v;
  for (const [k, v] of Object.entries(tl.loi || {})) if (cau[k] && typeof v === 'string' && v.trim()) out.loi[k] = v.slice(0, DAI.chu);
  if (!Array.isArray(tl.ghi) || tl.ghi.length > DAI.ghi) fail(`answers.ghi: a list of at most ${DAI.ghi} notes`);
  out.ghi = tl.ghi.map((g, i) => sachGhi(g, KHOI, `ghi[${i}]`, true));
  out.nhap = tl.nhap ? sachGhi(tl.nhap, KHOI, 'nhap', false) : null;
  out.stt = Math.max(Number.isInteger(tl.stt) ? tl.stt : 0, ...out.ghi.map(g => g.id), 0);
  out.sua = Date.now(); out.gui = typeof tl.gui === 'number' ? tl.gui : null;
  const file = vongFile(project, viec, so, 'tra-loi.json');
  // Under the job's lock, the one every writer of its pages takes: the page checked above is still that round of the job at the
  // moment the answers are written. Then the lock of the answers file, in the order addOption takes the two.
  const moi = await withLock(viecFile(project, viec), async () => {
    const meta = await readJSONor(viecFile(project, viec), null).catch(() => null), v = meta?.vong?.find(x => x.so === r.vong.so);
    if (!v || v.tao !== r.vong.tao) thay();
    if (meta.vong.at(-1).so !== v.so) fail(`round ${v.so} is closed: the job has a newer round (${meta.vong.at(-1).so})`, 'FORBIDDEN');
    return withLock(file, async () => {
      const cu = await readJSONor(file, null), revCu = cu?.rev || 0;
      if (revCu !== rev) fail(`the answers changed somewhere else (revision ${revCu}, this window has ${rev}); reload the page`, 'CONFLICT');
      out.rev = revCu + 1;
      await writeJSON(file, out);
      return out.rev;
    });
  });
  lamTinhTre(project, viec, so);
  return { rev: moi, sua: out.sua, gui: out.gui };
}
/** A picture the owner pasted. Returns its name inside the job folder ("anh/..."). In its turn, like saveTraLoi. */
export const saveAnh = (project, ...a) => lanLuotBanSao(project, () => luuAnh(project, ...a));
async function luuAnh(project, viec, bytes) {
  await readViec(project, viec);
  if (!bytes.length || bytes.length > 12 << 20) fail('the picture is empty or larger than 12 MB');
  const h = bytes.subarray(0, 12), ext = h[0] === 0xff && h[1] === 0xd8 ? 'jpg' : h.subarray(1, 4).toString('latin1') === 'PNG' ? 'png' : h.subarray(0, 4).toString('latin1') === 'RIFF' && h.subarray(8, 12).toString('latin1') === 'WEBP' ? 'webp' : h.subarray(0, 3).toString('latin1') === 'GIF' ? 'gif' : null;
  if (!ext) fail('only JPEG, PNG, WebP and GIF pictures');
  const d = new Date(), z = n => String(n).padStart(2, '0');
  const name = `anh/${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}${z(d.getSeconds())}-${crypto.randomBytes(3).toString('hex')}.${ext}`;
  await writeFileAtomic(path.join(viecDir(project, viec), name), bytes);
  return { tep: name };
}

/** What the owner answered, in the short form an agent reads: choices, extra remarks, questions and comments with the passage each one is about. */
export async function traLoiChoAI(project, viec, so) {
  const meta = await readViec(project, viec);
  const n = so ? checkSo(so) : meta.vong.filter(v => v.loai === 'trang').at(-1)?.so;
  if (!n) fail(`job "${viec}" has no page that takes answers`, 'NOT_FOUND');
  const r = await readVong(project, viec, n);
  if (r.vong.loai !== 'trang') fail(`round ${n} of "${viec}" is an HTML page; it takes no answers`);
  const tabs = r.noiDung.tab, KHOI = lapKhoi(tabs), tl = r.traLoi, thuTu = Object.keys(KHOI), dem = { hoi: 0, gopy: 0 };
  const iso = ms => (ms ? new Date(ms).toISOString() : null), cat = (s, k) => (s.length > k ? s.slice(0, k) + '…' : s);
  const ghi = [...tl.ghi].sort((a, b) => thuTu.indexOf(a.khoi) - thuTu.indexOf(b.khoi) || a.id - b.id).map(g => ({
    so: (g.loai === 'hoi' ? 'Hỏi ' : 'Góp ý ') + (++dem[g.loai]), tab: tabs.find(t => t.id === g.tab).nhan, block: g.khoi,
    about: g.doan ? `đoạn “${g.doan}”` : g.khoi.endsWith('/chung') ? 'ghi chung cho cả tab' : cat(String(KHOI[g.khoi].src).split('**').join(''), 200),
    text: g.chu, ...(g.anh.length ? { pictures: g.anh.map(a => rel(project, path.join(viecDir(project, viec), a))) } : {}) }));
  // "chosen" names the page's option, or the owner's own one. "ownOption" is there whenever the owner added an option to the
  // question, chosen or not: it has a name and maybe a description, and no consequences (the owner wrote it, not an agent).
  const chon = t => { const c = tl.chon[t.id], rg = tl.rieng?.[t.id]; return c === RIENG ? (rg ? `Phương án của chủ dự án: ${rg.ten}` : null) : t.pa[c] ? `${tenPA(t, c)}: ${t.pa[c].ten}` : null; };
  const rieng = t => { const rg = tl.rieng?.[t.id]; return rg ? { ownOption: { name: rg.ten, ...(rg.la ? { description: rg.la } : {}) } } : {}; };
  const out = { project, job: viec, round: n, status: r.tinhTrang, sentAt: iso(tl.gui), changedAt: iso(tl.sua),
    choices: tabs.filter(t => t.pa).map(t => ({ tab: t.nhan, question: t.ten, chosen: chon(t), ...rieng(t), ...(tl.loi[t.id] ? { remark: tl.loi[t.id] } : {}) })),
    notes: ghi };
  if (tl.nhap && (tl.nhap.chu.trim() || tl.nhap.anh.length)) out.unsavedDraft = { block: tl.nhap.khoi, text: tl.nhap.chu };
  if (r.tinhTrang === 'cho-ban') out.note = 'The owner has not pressed "Gửi cho AI" on this round yet: these answers may still change. Do not act on them unless the owner says they are done.';
  return out;
}
export { vongFile, viecFile, rel };
