// DOC.LAB for several machines, the side of the "máy chính": the one machine that keeps DOC.LAB. The owner's other machines
// ("máy phụ") run their own AI on their own projects; through the door in this file such a machine sends the pages of its
// projects and reads the owner's answers back (its side is app/phu.mjs). Used by app/server.mjs only, and loaded only on a
// machine whose door has been turned on, or that is asked about it.
//
// The door is a second listener of the server process: bound to this machine's Tailscale IPv4 address and to nothing else, on
// a port of its own (DOCLAB_MAY_PORT, default 8162). It serves these routes and nothing else: no window, no /api.
//   GET  /                         one line that names the app. No proof asked: it shows the way through the firewall is open
//   POST /may/xin                  a device asks to join, showing the key it made               → { tinhTrang, ten }
//   GET  /may/toi                  a device that asked, with that key: where it stands          → { tinhTrang, ten, xa }
//   GET  /may/ds                   its jobs here, each round with its state                     → { viec: [...] }
//   GET  /may/viec?duAn&viec&tao   the files this DOC.LAB has of one of its jobs, by hash       → { tep: { <name>: <sha256> } }
//   PUT  /may/tep?duAn&viec&ten    one file of a job: the job file, a round's page, the .html of an html round, a page's picture
//   GET  /may/tep?duAn&viec&ten    an answers file, or a picture the owner pasted
// Every route but the first asks three things. The caller's address is a device of this tailnet (`tailscale whois`; no answer
// from whois is a refusal). The request carries a key (header X-DocLab-Khoa). And, for the last four, the owner has admitted
// that device and the key is the one it asked with. Whoever fails gets the same empty 403, whatever the reason.
// A machine works inside its own space only, <data>/may/<its folder>/: the folder follows from the device Tailscale names,
// never from the request. Nothing it sends is trusted: a name must be one of the few files a job is made of, a page goes
// through checkNoiDung like a page written here, a title or a path is one line of plain text, sizes and counts are capped, and
// so is the room one machine takes here (DOCLAB_MAY_MAX_MB, 2048). Page files come in only; answers go out only.
// Writes and the removal of a machine go one at a time per machine (lanLuot): nothing is written for a machine after the owner
// removed it, also not a file that was on its way at that moment.
//   <data>/nhieu-may.json   { on, may: { <node id>: { ten, os, taiKhoan, bam, tu } }, cho: { … }, go: { … } }
//                           `bam` is the SHA-256 of a machine's key. The key itself is never stored, logged or printed here.
import crypto from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { execFile } from 'node:child_process';
import * as S from './trang.mjs';

export const CONG = +process.env.DOCLAB_MAY_PORT || 8162;
const TEP = path.join(S.DATA, 'nhieu-may.json'), CHO_TOI_DA = 8, CHO_HAN = 7 * 86400000;   // waiting requests: at most 8, each for 7 days
const MAX = { 'viec.json': 1 << 20, trang: 8 << 20, html: 20 << 20, anh: 12 << 20, duAn: 200, viec: 500, anhMoiViec: 1000, duong: 400,
  cungLuc: 4, viecMay: 2000, vongMay: 20000, noiMotMay: 8, noi: 256, may: (+process.env.DOCLAB_MAY_MAX_MB > 0 ? +process.env.DOCLAB_MAY_MAX_MB : 2048) * 1048576 };
// cungLuc: requests of one machine answered at one moment; viecMay, vongMay: jobs and rounds one machine may have here, over all its
// projects (the catalog lists every one of them); noiMotMay, noi: connections the door holds for one address, and in all; may: bytes
// one machine's space may hold.
const CODES = { NOT_FOUND: 404, FORBIDDEN: 403, CONFLICT: 409, BUSY: 423, BAD_REQUEST: 400 }, KHOA = /^[A-Za-z0-9_-]{43}$/;
const log = (...a) => console.log(new Date().toLocaleString('sv-SE'), ...a);
const bam = s => crypto.createHash('sha256').update(s).digest('hex');
const bang = (a, b) => typeof a === 'string' && a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
const cua = (ds, id) => (Object.hasOwn(ds, id) ? ds[id] : null);
let tt = { on: false, may: {}, cho: {}, go: {} };   // may: admitted, cho: waiting for the owner, go: removed by the owner
let noi = { xa: () => null, doi: () => {}, duAnMoi: () => {} };   // what the server lends: the remote link's host, "the catalog changed", "watch this project"

function doc() {
  let j; try { j = JSON.parse(fs.readFileSync(TEP, 'utf8')); } catch { return; }   // no file: the door was never turned on
  const sach = ds => Object.fromEntries(Object.entries(ds && typeof ds === 'object' ? ds : {}).filter(([, m]) => m && typeof m.ten === 'string' && /^[0-9a-f]{64}$/.test(m.bam)));
  tt = { on: j?.on === true, may: sach(j?.may), cho: sach(j?.cho), go: sach(j?.go) };
}
function ghi() {
  fs.mkdirSync(S.DATA, { recursive: true });
  const tam = `${TEP}.${process.pid}.tmp`;
  fs.writeFileSync(tam, JSON.stringify(tt, null, 1) + '\n', { mode: 0o600 }); fs.renameSync(tam, TEP);
}
const hetHan = () => { let doi = false; for (const [id, c] of Object.entries(tt.cho)) if (!(Date.now() - c.luc < CHO_HAN)) { delete tt.cho[id]; doi = true; } if (doi) ghi(); };

/* ───────── who is calling ───────── */
// The tailscale command: a file of that name on PATH. Windows: tailscale.exe, on PATH or where its installer puts it (Program Files\
// Tailscale; a server started from a terminal opened before Tailscale was installed has no such PATH entry yet).
const WIN = process.platform === 'win32';
const lenhTS = () => [...(process.env.PATH || '').split(path.delimiter).filter(Boolean).map(d => path.join(d, WIN ? 'tailscale.exe' : 'tailscale')), ...(WIN ? ['ProgramFiles', 'ProgramW6432'].filter(b => process.env[b]).map(b => path.join(process.env[b], 'Tailscale', 'tailscale.exe')) : [])]
  .find(f => { try { fs.accessSync(f, fs.constants.X_OK); return fs.statSync(f).isFile(); } catch { return false; } });
const ts = (...a) => new Promise(xong => { const l = lenhTS(); if (!l) return xong(null); execFile(l, a, { timeout: 5000, encoding: 'utf8', windowsHide: true }, (e, ra) => xong(e ? null : String(ra))); });
const chu = (v, dai, bo) => String(v ?? '').replace(bo, '').slice(0, dai);
const quen = new Map();   // address → { p: the device there (null: whois does not know the address, or did not answer), het }
/** The device behind an address, as Tailscale names it. Asked once per address every 30 s; a refusal is asked again after 2 s. */
function aiGoi(ip) {
  const c = quen.get(ip);
  if (c && Date.now() < c.het) return c.p;
  if (quen.size > 500) quen.clear();
  const o = { het: Date.now() + 30000 };
  o.p = /^\d{1,3}(\.\d{1,3}){3}$/.test(ip) ? ts('whois', '--json', ip).then(ra => {
    let j = null; try { j = JSON.parse(ra); } catch { /* not an answer */ }
    const id = j?.Node?.StableID;
    if (typeof id !== 'string' || !/^[A-Za-z0-9]{1,64}$/.test(id)) { o.het = Date.now() + 2000; return null; }
    // The name is the one Tailscale gives the device in the tailnet: letters, digits and "-". Anything else is dropped, so a name can
    // neither read as a sentence nor look like another machine's through letters of another script.
    return { id, ten: chu(j.Node.ComputedName || String(j.Node.Name || '').split('.')[0], 63, /[^A-Za-z0-9._-]/g) || id, os: chu(j.Node.Hostinfo?.OS, 20, /[^\w .-]/g), taiKhoan: chu(j.UserProfile?.LoginName, 100, /[^\w.@+-]/g) };
  }) : Promise.resolve(null);
  quen.set(ip, o);
  return o.p;
}

/* ───────── joining: asked by the machine, decided by the owner on this machine ───────── */
function xin(ai, h) {
  hetHan();
  const m = cua(tt.may, ai.id), c = cua(tt.cho, ai.id), g = cua(tt.go, ai.id);
  if (m && bang(m.bam, h)) return { tinhTrang: 'nhan', ten: m.ten };
  if (c) return bang(c.bam, h) ? { tinhTrang: 'cho', ten: c.ten } : null;   // one request a device: another key waits until that one is admitted, dropped or expired
  if (g && bang(g.bam, h)) return { tinhTrang: 'go', ten: g.ten };          // removed by the owner: asking again takes a new key
  if (Object.keys(tt.cho).length >= CHO_TOI_DA) return null;
  tt.cho[ai.id] = { ten: ai.ten, os: ai.os, taiKhoan: ai.taiKhoan, bam: h, luc: Date.now() }; ghi(); noi.doi();
  log(`machines: "${ai.ten}" asks to join. The owner admits it with: doc-lab may cho ${ai.ten}`);
  return { tinhTrang: 'cho', ten: ai.ten };
}
function toi(ai, h) {
  hetHan();
  for (const [ds, tinhTrang] of [[tt.may, 'nhan'], [tt.cho, 'cho'], [tt.go, 'go']]) { const m = cua(ds, ai.id); if (m && bang(m.bam, h)) return { tinhTrang, ten: m.ten, ...(tinhTrang === 'nhan' ? { xa: noi.xa() } : {}) }; }
  return null;
}
function idCua(ten, ...ds) {
  const k = ten.trim().toLowerCase(), ids = [...new Set(ds.flatMap(d => Object.keys(d).filter(id => id.toLowerCase() === k || d[id].ten.toLowerCase() === k)))];
  if (!ids.length) S.fail(`no machine named "${ten}" ${ds.length === 1 ? `is waiting to be admitted (waiting: ${Object.values(tt.cho).map(c => c.ten).join(', ') || 'none'})` : 'is known here'}`, 'NOT_FOUND');
  if (ids.length > 1) S.fail(`${ids.length} machines are named "${ten}": pass the id of the one you mean (${ids.join(', ')})`, 'CONFLICT');
  return ids[0];
}
// A machine's space here. Its name is a hash of the id Tailscale gives the device: no text from outside is ever part of the path.
const khoCua = id => path.join(S.KHO_MAY, bam(id).slice(0, 16));
// The marker of each copied project says whether its machine has been removed: the window shows that next to the machine's name.
function dau(id, daGo) {
  let ds = []; try { ds = fs.readdirSync(khoCua(id)); } catch { /* it has no page here */ }
  for (const d of ds) { const f = path.join(khoCua(id), d, 'may.json'); try { const m = JSON.parse(fs.readFileSync(f, 'utf8')); if (!!m.daGo !== daGo) fs.writeFileSync(f, JSON.stringify({ may: m.may, duong: m.duong, ...(daGo ? { daGo: true } : {}) }, null, 1) + '\n'); } catch { /* not a copy */ } }
}
function nhanVao(ten) {
  hetHan();
  const id = idCua(ten, tt.cho), c = tt.cho[id];   // a machine that comes back finds its pages: its space follows from its id
  tt.may[id] = { ten: c.ten, os: c.os, taiKhoan: c.taiKhoan, bam: c.bam, tu: S.now() };
  delete tt.cho[id]; delete tt.go[id]; ghi(); dau(id, false); noi.doi();
  log(`machines: "${c.ten}" is admitted`);
}
// One write or removal at a time per machine, in the order the server keeps for everything written into that machine's folder
// (lanLuotMay in app/store.mjs: the owner's answers to its pages take their turn there too). A file that was on its way when the
// owner removed the machine finds it gone when its turn comes (conNhan) and is dropped; a file never lands in a space that is
// being emptied.
const lanLuot = (id, lam) => S.lanLuotMay(path.basename(khoCua(id)), lam);
const conNhan = m => cua(tt.may, m.id)?.bam === m.bam;   // still the machine this request was admitted as
function bo(ten, xoa) {
  const id = idCua(ten, tt.cho, tt.may, tt.go);
  return lanLuot(id, async () => {
    const m = cua(tt.may, id);
    delete tt.cho[id];
    if (m) { tt.go[id] = { ten: m.ten, os: m.os, taiKhoan: m.taiKhoan, bam: m.bam, luc: Date.now() }; delete tt.may[id]; }
    for (const cu of Object.keys(tt.go).sort((a, b) => tt.go[b].luc - tt.go[a].luc).slice(20)) delete tt.go[cu];
    ghi();   // first of all the machine is out, on disk too: whatever becomes of its files below, its key stays dead after a restart
    if (m) { log(`machines: "${m.ten}" is removed: its key no longer works`); try { dau(id, true); } catch { /* a marker that cannot be written leaves the pages readable */ } }
    if (xoa && cua(tt.go, id)) {
      // Moved out of sight in one step, then deleted: nothing lists or opens a folder that is half gone.
      const rac = path.join(S.KHO_MAY, `.xoa-${path.basename(khoCua(id))}-${Date.now()}`);
      const coDo = await fsp.rename(khoCua(id), rac).then(() => true, e => (e.code === 'ENOENT' ? false : Promise.reject(e)));
      dung.delete(id);
      if (coDo) await fsp.rm(rac, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }).catch(e => log(`machines: the pages of a removed machine are out of the catalog, but their folder could not be deleted yet (${e.code || e.message}); it is deleted when the server starts`));
    }
    noi.doi();
  });
}
// Folders of removed machines that could not be deleted at the time (the server stopped in the middle) go when the door module loads.
async function donRac() { for (const d of await fsp.readdir(S.KHO_MAY).catch(() => [])) if (d.startsWith('.xoa-')) await fsp.rm(path.join(S.KHO_MAY, d), { recursive: true, force: true, maxRetries: 3, retryDelay: 100 }).catch(() => {}); }
// What one machine's space holds: bytes (`n`), jobs (`v`, the folders under docs/trang of its projects, those set aside too) and
// rounds (`r`, counted once whether a round has a page, an .html file or both). Counted on disk at most once a minute, and added
// to as its files come in. A file counts as the 4 KB blocks it takes, so a flood of tiny files fills the space as one large file
// would, and the number of files a machine can leave here is bounded too.
const chiem = n => Math.max(1, Math.ceil(n / 4096)) * 4096;
const dung = new Map();   // machine id → { n, v, r, het }
async function dungLuong(id) {
  const c = dung.get(id);
  if (c && Date.now() < c.het) return c;
  const o = { n: 0, v: 0, r: 0, het: Date.now() + 60000 };
  // sau: how deep `d` is below the machine's space. 0 holds its projects, 3 (<project>/docs/trang) its jobs, 4 the files of one job.
  const dem = async (d, sau) => {
    const vong = new Set();
    for (const e of await fsp.readdir(d, { withFileTypes: true }).catch(() => [])) {
      const f = path.join(d, e.name);
      if (e.isDirectory()) { if (sau === 3) o.v++; await dem(f, sau + 1); }
      else if (e.isFile()) { o.n += chiem(await fsp.stat(f).then(s => s.size, () => 0)); const so = sau === 4 && e.name.match(/^vong-(\d+)\.(json|html)$/)?.[1]; if (so) vong.add(so); }
    }
    o.r += vong.size;
  };
  await dem(khoCua(id), 0);
  dung.set(id, o);
  return o;
}

/* ───────── what an admitted machine may do, inside its own space. `m` is { id, ten }: the device as Tailscale names it ───────── */
// The project is named by its path on that machine. Here the path is a label and the seed of a folder name, nothing more.
// It is shown to the owner and stands in the sentence they paste into a chat: one line of plain text, and not long.
function gocDuAn(m, duAn) {
  if (typeof duAn !== 'string' || !duAn.trim() || duAn.length > MAX.duong || S.LA.test(duAn)) S.fail(`duAn: the path of the project folder on your machine, on one line, at most ${MAX.duong} characters`);
  return path.join(khoCua(m.id), `${S.slug(path.win32.basename(duAn), 'du-an').slice(0, 30).replace(/-+$/, '')}-${bam(duAn).slice(0, 12)}`);
}
const VAO = [[/^viec\.json$/, 'viec.json'], [/^vong-[1-9]\d{0,2}\.json$/, 'trang'], [/^vong-[1-9]\d{0,2}\.html$/, 'html'], [/^anh\/nd-[0-9a-f]{12}\.(png|jpe?g|webp|gif)$/, 'anh']];
const RA = /^(vong-[1-9]\d{0,2}\.tra-loi\.json|anh\/(?!nd-|\.)[A-Za-z0-9._-]{1,80})$/;   // what goes out: the owner's answers and the pictures they pasted
// The body of a request, at most `toiDa` bytes. A larger one is refused with the reason: for the sender to hear it, the rest of
// what it sends is let through unread, up to 32 MB more; past that the connection is cut.
function than(req, toiDa) {
  const qua = new S.DocError(`larger than ${Math.round(toiDa / 1048576)} MB`);
  return new Promise((xong, hong) => {
    const ds = []; let n = 0;
    req.on('data', d => { n += d.length; if (n <= toiDa) ds.push(d); else { ds.length = 0; if (n > toiDa + (32 << 20)) req.destroy(); } });
    req.on('end', () => (n > toiDa ? hong(qua) : xong(Buffer.concat(ds)))); req.on('error', () => hong(qua)); req.on('close', () => hong(qua));
  });
}
// A round's page: the checks a page written on this machine goes through, then the two things the store itself adds to a page
// after that check are kept: the mark of an option added later, and where a picture was taken from.
function trang(b) {
  let raw; try { raw = JSON.parse(b.toString('utf8')); } catch { S.fail('the page is not JSON'); }
  const nd = S.checkNoiDung(raw);   // no project given: a picture is judged when its own file comes
  nd.tab.forEach((t, i) => {
    (t.pa || []).forEach((p, k) => { const moi = raw.tab[i].pa[k].moi; if (Number.isFinite(moi) && moi > 0) p.moi = moi; });
    (t.khoi || []).forEach((kh, j) => {
      if (kh.k !== 'anh' && kh.k !== 'video') return;
      if (!/^anh\/(?!\.)[A-Za-z0-9._-]{1,200}$/.test(kh.tep)) S.fail(`tab[${i}].khoi[${j}].tep "${kh.tep}": a ${kh.k === 'video' ? 'video' : 'picture'} inside the job's anh folder`);
      const goc = raw.tab[i].khoi[j].goc; if (typeof goc === 'string' && goc.length <= 1000 && !S.LA.test(goc)) kh.goc = goc;   // the picture's name where it was taken from: one line of plain text, or it is left out
    });
  });
  return nd;
}
// The job file comes last: every round it lists must have its file here already, so the catalog never names a page that is not there.
function viecJson(b, goc, id) {
  let raw; try { raw = JSON.parse(b.toString('utf8')); } catch { S.fail('viec.json is not JSON'); }
  const ten = (v, w) => (typeof v === 'string' && v.trim() && v.length <= S.DAI.ten && !S.LA.test(v) ? v : S.fail(`${w}: one line of text, at most ${S.DAI.ten} characters`)), luc = (v, w) => (typeof v === 'string' && v && v.length <= 40 && !S.LA.test(v) ? v : S.fail(`${w}: a time`));
  if (!raw || raw.id !== id || !Array.isArray(raw.vong) || !raw.vong.length || raw.vong.length > 999) S.fail(`viec.json: the job file of "${id}", with its rounds`);
  let truoc = 0;
  const vong = raw.vong.map((v, i) => {
    const w = `vong[${i}]`, so = v?.so, co = ext => fs.existsSync(S.vongFile(goc, id, so, ext));
    if (!Number.isInteger(so) || so <= truoc || so > 999) S.fail(`${w}.so: round numbers go up from 1`);
    truoc = so;
    if (v.loai !== 'trang' && v.loai !== 'html') S.fail(`${w}.loai: "trang" or "html"`);
    if (v.loai === 'trang' ? !co('json') : !co('html') || co('json')) S.fail(`${w}: send the file of round ${so} (vong-${so}.${v.loai === 'trang' ? 'json' : 'html'}) before the job file that lists it`, 'CONFLICT');
    // `bao`: how DOC.LAB on that machine tells its AI that the owner answered: 't3' it posts into the T3 Code thread the page was
    // written in, 'cc' the wake-up hook of the Claude Code session wakes it. Only that word is kept here, never the thread or session id.
    // A máy phụ sends the word itself (S.viecChoMayChinh); an older one sends the ids, and the word is made from them here.
    const bao = v.bao === 't3' || v.bao === 'cc' ? v.bao : S.baoCua(v);
    return { so, tao: luc(v.tao, `${w}.tao`), ten: ten(v.ten, `${w}.ten`), loai: v.loai, ...(bao ? { bao } : {}) };
  });
  return { version: 1, id, ten: ten(raw.ten, 'ten'), tao: luc(raw.tao, 'tao'), vong };
}
async function nhanTep(m, q, req) {
  const ten = String(q.ten), loai = VAO.find(([mau]) => mau.test(ten))?.[1];
  if (!loai) S.fail(`ten "${ten}": not a file a job is made of (viec.json, vong-<n>.json, vong-<n>.html of a stored HTML page, anh/nd-<hash>.<ext> of a page's picture)`, 'FORBIDDEN');
  const goc = gocDuAn(m, q.duAn), dir = S.viecDir(goc, q.viec), so = +(ten.match(/^vong-(\d+)\./)?.[1] || 0), dem = async d => (await fsp.readdir(d).catch(() => [])).length;
  const b = await than(req, MAX[loai]);
  return lanLuot(m.id, async () => {
    if (!conNhan(m)) return null;   // the owner removed this machine while the file was on its way: nothing of it is kept
    const cho = await dungLuong(m.id), viecMoi = !fs.existsSync(dir);
    if (!fs.existsSync(goc) && await dem(khoCua(m.id)) >= MAX.duAn) S.fail(`this machine already has ${MAX.duAn} projects here`, 'FORBIDDEN');
    if (viecMoi && await dem(S.trangDir(goc)) >= MAX.viec) S.fail(`this project already has ${MAX.viec} jobs here`, 'FORBIDDEN');
    if (viecMoi && cho.v >= MAX.viecMay) S.fail(`this machine already has ${MAX.viecMay} jobs here, over all its projects`, 'FORBIDDEN');
    const vongMoi = so > 0 && !['json', 'html'].some(d => fs.existsSync(S.vongFile(goc, q.viec, so, d)));
    if (vongMoi && cho.r >= MAX.vongMay) S.fail(`this machine already has ${MAX.vongMay} rounds here, over all its jobs`, 'FORBIDDEN');
    // No room left: said before the file is read as a page, so a machine that is full cannot keep this server busy checking pages.
    const day = n => S.fail(`the pages of this machine already take ${Math.round(cho.n / 1048576)} MB here (${n} more would not fit), and ${Math.round(MAX.may / 1048576)} MB is the most one machine may take. To free room the owner removes this machine together with its pages on the main machine (doc-lab may bo ${m.ten} --xoa) and admits it again; single jobs cannot be removed there yet.`, 'FORBIDDEN');
    if (cho.n + chiem(b.length) > MAX.may + 65536) day(`${Math.ceil(b.length / 1024)} KB`);
    const json = v => JSON.stringify(v, null, 1) + '\n';   // written as the store writes, so an unchanged file has the same bytes on both machines
    let ra = b;
    if (loai === 'trang') ra = json(trang(b));
    else if (loai === 'viec.json') {
      // The job copied here under this name is the same job for as long as its file is here: a job begun again there (another
      // `tao`) comes in by way of /may/viec, which sets the old copy and the answers given to it aside first. A round keeps its
      // `tao` too: the answers stored next to it were given to that page.
      const moi = viecJson(b, goc, q.viec), cu = await S.readJSONor(S.viecFile(goc, q.viec), null).catch(() => null);
      if (cu && (cu.tao !== moi.tao || moi.vong.some(v => { const c = Array.isArray(cu.vong) ? cu.vong.find(x => x?.so === v.so) : null; return c && c.tao !== v.tao; })))
        S.fail(`the job "${q.viec}" copied here is another one (begun at another time, or a round of it was): ask GET /may/viec with this job's tao first, so the old copy is set aside`, 'CONFLICT');
      ra = json(moi);
    }
    else if (loai === 'html') { if (fs.existsSync(S.vongFile(goc, q.viec, so, 'json'))) S.fail(`round ${so} is a page with questions: its .html copy is built on this machine, never taken from another`, 'FORBIDDEN'); }
    else {   // a page's picture: named by the hash of its bytes, so it can never take the place of another file
      const h = b.subarray(0, 12), laAnh = (h[0] === 0xff && h[1] === 0xd8) || h.subarray(1, 4).toString('latin1') === 'PNG' || (h.subarray(0, 4).toString('latin1') === 'RIFF' && h.subarray(8, 12).toString('latin1') === 'WEBP') || h.subarray(0, 3).toString('latin1') === 'GIF';
      if (!laAnh || bam(b).slice(0, 12) !== ten.slice(7, 19)) S.fail(`${ten}: a JPEG, PNG, WebP or GIF picture, named by the hash of its bytes`);
      if (!fs.existsSync(path.join(dir, ten)) && await dem(path.join(dir, 'anh')) >= MAX.anhMoiViec) S.fail(`this job already has ${MAX.anhMoiViec} pictures here`, 'FORBIDDEN');
    }
    const nang = chiem(Buffer.byteLength(ra));
    if (cho.n + nang > MAX.may) day(`${Math.ceil(nang / 1024)} KB`);
    await S.writeFileAtomic(path.join(dir, ten), ra); cho.n += nang; if (viecMoi) cho.v++; if (vongMoi) cho.r++;
    // A round with questions has no .html of that machine's making: one sent before the page itself is dropped as the page arrives.
    if (loai === 'trang') await fsp.rm(S.vongFile(goc, q.viec, so, 'html'), { force: true });
    if (loai !== 'viec.json') return { ok: true };
    const dauMoi = { may: m.ten, duong: q.duAn }, tepDau = path.join(goc, 'may.json');
    if (JSON.stringify(await S.readJSONor(tepDau, null).catch(() => null)) !== JSON.stringify(dauMoi)) await S.writeJSON(tepDau, dauMoi);
    noi.duAnMoi();   // the window lists copies by looking at this folder (cacBanSao in app/store.mjs): nothing to remember
    return { ok: true };
  });
}
async function lietKe(m, q) {
  const goc = gocDuAn(m, q.duAn), dir = S.viecDir(goc, q.viec), tepViec = S.viecFile(goc, q.viec);
  // The job that machine has now is not the one copied here under this name (its folder was deleted there and the job begun
  // again): the old copy, with the answers given to those pages, is set aside in a hidden folder, so no old answer ever shows
  // as the answer to a new page. Done in this machine's turn, which saving an answer takes too (saveTraLoi in app/trang.mjs): an
  // answer on its way to the old page is written into the old copy before this, or refused after it, never kept in the new job's
  // folder. No file lock is held in a copy while its folder is moved: nothing but this server writes there.
  const khac = async () => { const cu = await S.readJSONor(tepViec, null).catch(() => null); return !!cu && typeof q.tao === 'string' && !!q.tao && cu.tao !== q.tao; };
  if (await khac()) await lanLuot(m.id, async () => {
    if (!conNhan(m) || !(await khac())) return;
    await fsp.rename(dir, path.join(S.trangDir(goc), `.cu-${q.viec}-${Date.now()}`));
  });
  const tep = {};
  for (const d of ['', 'anh/']) for (const e of await fsp.readdir(path.join(dir, d), { withFileTypes: true }).catch(() => [])) {
    if (e.isFile() && !e.name.startsWith('.') && !/\.(tmp|lock)$/.test(e.name)) tep[d + e.name] = bam(await fsp.readFile(path.join(dir, d, e.name)));
  }
  return { tep };
}
async function duaTep(m, q, _req, res) {
  if (!RA.test(String(q.ten))) S.fail(`ten "${q.ten}": only an answers file (vong-<n>.tra-loi.json) or a picture the owner pasted is given out`, 'FORBIDDEN');
  const dir = S.viecDir(gocDuAn(m, q.duAn), q.viec);
  let b; try { b = await fsp.readFile(path.join(dir, q.ten)); } catch { S.fail(`${q.ten}: no such file here`, 'NOT_FOUND'); }
  if (!conNhan(m)) return null;   // the owner removed this machine while the file was being read: nothing of it leaves (the usual empty 403)
  res.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Content-Length': b.length, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }); res.end(b);
}
// When each machine last asked for its list as the waiting side of DOC.LAB there (app/cho-ai.mjs, header X-DocLab-Cho): that one
// asks every few seconds while a page waits for the owner. Kept in memory only.
const nhipCho = new Map();   // machine id → when
/** Whether DOC.LAB on the machine whose copy `project` is waits for the owner's answers right now (asked within the last 20 s). */
export const dangCho = project => [...nhipCho].some(([id, luc]) => Date.now() - luc < 20000 && Object.hasOwn(tt.may, id) && S.within(project, khoCua(id)));
async function danhSach(m, _q, req) {
  if (req?.headers['x-doclab-cho'] === '1') nhipCho.set(m.id, Date.now());
  const viec = [];
  for (const d of await fsp.readdir(khoCua(m.id)).catch(() => [])) {
    const goc = path.join(khoCua(m.id), d), duAn = S.banSao(goc)?.duong;
    if (!duAn) continue;
    for (const v of await S.listViec(goc)) viec.push({ duAn, viec: v.id, ten: v.ten, vong: await Promise.all(v.vong.map(async g => ({ so: g.so, ten: g.ten, loai: g.loai, tinhTrang: g.tinhTrang, traLoi: g.loai === 'trang' ? await fsp.readFile(S.vongFile(goc, v.id, g.so, 'tra-loi.json')).then(bam, () => null) : null }))) });
  }
  return { viec };
}

/* ───────── the door ───────── */
const tra = (res, ma, v) => { res.writeHead(ma, { 'Content-Type': typeof v === 'string' ? 'text/plain; charset=utf-8' : 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...(ma === 403 ? { Connection: 'close' } : {}) }); res.end(typeof v === 'string' ? v : JSON.stringify(v)); };
const dangLam = new Map();   // machine id → how many of its requests are being answered right now
const DUONG = { 'POST /may/xin': [xin], 'GET /may/toi': [toi], 'GET /may/ds': [danhSach, true], 'GET /may/viec': [lietKe, true], 'PUT /may/tep': [nhanTep, true], 'GET /may/tep': [duaTep, true] };   // true: for an admitted machine only
async function xuLy(req, res) {
  let url; try { url = new URL(req.url, 'http://cua'); } catch { return tra(res, 403, ''); }
  if (req.method === 'GET' && url.pathname === '/') return tra(res, 200, 'DOC.LAB\n');
  const d = cua(DUONG, `${req.method} ${url.pathname}`), k = req.headers['x-doclab-khoa'];
  const ai = d && typeof k === 'string' && KHOA.test(k) ? await aiGoi(String(req.socket.remoteAddress)) : null;
  if (!ai) return tra(res, 403, '');
  const h = bam(k), m = cua(tt.may, ai.id), nhan = m && bang(m.bam, h) ? m : null;
  if (d[1] && !nhan) return tra(res, 403, '');
  // What one admitted machine can make this server hold in memory and do at one moment is a few requests, whatever it opens:
  // a file on its way in, a job being listed (every file of it is read), a file on its way out.
  const dangCo = d[1] ? dangLam.get(ai.id) || 0 : 0;
  if (dangCo >= MAX.cungLuc) return tra(res, 423, { error: `at most ${MAX.cungLuc} requests at a time from one machine: ask again in a moment`, code: 'BUSY' });
  if (d[1]) dangLam.set(ai.id, dangCo + 1);
  try {
    const ma = d[1] ? { id: ai.id, ten: nhan.ten, bam: nhan.bam } : null, kq = ma ? await d[0](ma, Object.fromEntries(url.searchParams), req, res) : d[0](ai, h);
    // a file was sent, or the request is refused; and a machine the owner removed while its request was being served gets nothing
    if (!kq || (ma && !conNhan(ma))) { if (!res.headersSent) tra(res, 403, ''); return; }
    tra(res, 200, kq);
  } catch (e) {
    if (res.headersSent) return res.end();
    if (e instanceof S.DocError) return tra(res, CODES[e.code] || 400, { error: e.message, code: e.code });   // said to an admitted machine only: what was wrong with what it sent
    log('machines: error', req.method, url.pathname, e.stack || e);
    tra(res, 500, { error: 'DOC.LAB could not do that' });
  } finally {
    if (d[1]) { const n = dangLam.get(ai.id) - 1; if (n > 0) dangLam.set(ai.id, n); else dangLam.delete(ai.id); }
  }
}
let nghe = null, ipNghe = null, loi = '', hen = null, dangMo = null;
function thuLai(lyDo) {
  if (lyDo && lyDo !== loi) log(`machines: the door is not open: ${lyDo}. Trying again every 15 s.`);
  loi = lyDo || loi;
  if (tt.on && !nghe) { hen = setTimeout(mo, 15000); hen.unref(); }
}
/** Opens the door when it is turned on and not open yet. Tailscale not up, or the port taken: tries again later, and never throws. */
function mo() {
  return (dangMo ||= (async () => {
    clearTimeout(hen); hen = null;
    if (!tt.on || nghe) return;
    const ra = await ts('ip', '-4'), ip = String(ra ?? '').trim().split(/\s+/)[0] || '';
    const hong = ra === null ? 'the tailscale command gave no address for this machine (Tailscale is not installed, not running or not logged in)'
      : !/^\d{1,3}(\.\d{1,3}){3}$/.test(ip) || ip === '0.0.0.0' || ip === '127.0.0.1' ? `tailscale named "${ip.slice(0, 40)}", which is not an address the door may listen on` : '';
    if (hong || !tt.on) return thuLai(hong);
    await new Promise(xong => {
      // A request has two minutes to arrive whole, and the door holds a bounded number of connections, a few for each address: a
      // device that opens many and sends slowly, or sends nothing, takes neither the server's memory nor its file handles, nor the
      // place of another machine (any device of the tailnet reaches this port, also one that was never admitted). What is not a
      // well-formed request gets no answer.
      const s = http.createServer({ requestTimeout: 120000, headersTimeout: 15000, keepAliveTimeout: 5000, connectionsCheckingInterval: 5000 }, (req, res) => { xuLy(req, res).catch(() => res.destroy()); });
      s.maxConnections = MAX.noi;
      const noiTu = new Map();   // address → connections open from it
      s.on('connection', sk => {
        const a = sk.remoteAddress || '?', n = (noiTu.get(a) || 0) + 1;
        if (n > MAX.noiMotMay) return sk.destroy();
        noiTu.set(a, n);
        sk.once('close', () => { const k = noiTu.get(a) - 1; if (k > 0) noiTu.set(a, k); else noiTu.delete(a); });
      });
      s.on('clientError', (_e, sk) => sk.destroy());
      s.on('checkContinue', (_req, res) => tra(res, 403, ''));
      s.on('error', e => { if (nghe === s) { nghe = null; ipNghe = null; } thuLai(`${ip}:${CONG}: ${e.code || e.message}`); xong(); });
      s.listen(CONG, ip, () => { nghe = s; ipNghe = ip; loi = ''; log(`machines: the door is open at http://${ip}:${CONG}/ for the devices of this tailnet the owner admits`); xong(); });
    });
    if (!tt.on) dong();
  })().finally(() => { dangMo = null; }));
}
function dong() { clearTimeout(hen); hen = null; const s = nghe; nghe = null; ipNghe = null; if (s) { s.close(); s.closeAllConnections(); } }

/* ───────── for the server: start, and what its routes for this machine's owner call (GET and POST /api/may) ───────── */
export function khoiDong(muon) { noi = { ...noi, ...muon }; doc(); donRac().catch(() => {}); if (tt.on) mo(); }
export const dangBat = () => tt.on;   // while the door is on, the server does not exit for idleness
/** Whether the copy at `project` (<data>/may/<machine>/<project>) is of a machine that is admitted now. This list decides, not the mark in the copy. */
export const dangNhan = project => Object.keys(tt.may).some(id => S.within(project, khoCua(id)));
export const tomTat = () => ({ on: tt.on, address: ipNghe ? `${ipNghe}:${CONG}` : null, admitted: Object.keys(tt.may).length, waiting: Object.keys(tt.cho).length });
export function xem() {
  hetHan();
  const ke = (ds, them) => Object.entries(ds).map(([id, m]) => ({ id, name: m.ten, os: m.os || '', account: m.taiKhoan || '', ...them(m, id) }));
  return { ...tomTat(), port: CONG, ...(tt.on && !ipNghe && loi ? { why: loi } : {}), admitted: ke(tt.may, m => ({ since: m.tu })),
    waiting: ke(tt.cho, (c, id) => ({ askedAt: new Date(c.luc).toISOString(), until: new Date(c.luc + CHO_HAN).toISOString(), ...(cua(tt.may, id) ? { alreadyAdmitted: true } : {}) })),
    removed: ke(tt.go, (g, id) => ({ removedAt: new Date(g.luc).toISOString(), pagesKept: fs.existsSync(khoCua(id)) })) };
}
export async function dat(b) {
  if (b?.bat === true || b?.bat === false) { tt.on = b.bat; ghi(); log(`machines: the door is turned ${tt.on ? 'on' : 'off'}`); if (tt.on) await mo(); else dong(); }
  else if (typeof b?.cho === 'string' && b.cho.trim()) nhanVao(b.cho);
  else if (typeof b?.bo === 'string' && b.bo.trim()) await bo(b.bo, b.xoa === true);
  else S.fail('pass "bat": true or false (the door), "cho": "<machine>" (admit a machine that waits), or "bo": "<machine>" (remove one; with "xoa": true, its pages here too)');
  return xem();
}
