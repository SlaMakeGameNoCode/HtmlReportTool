// DOC.LAB, máy chính chạy Windows: phần của lệnh doc-lab cần máy chủ và cửa sổ app. Trên Linux việc này do file lệnh bin/doc-lab
// làm; ở đây là cùng các lệnh đó, viết bằng Node, vì Windows không chạy được file lệnh bash. bin/doc-lab.mjs chuyển tham số sang:
//   doc-lab                 bật máy chủ nếu chưa chạy và mở cửa sổ app (Chrome, Edge hoặc Brave ở chế độ app, với hồ sơ riêng)
//   doc-lab <thư mục>       như trên, và mở luôn trang mới nhất của dự án ở thư mục đó
//   doc-lab --no-open       chỉ bật máy chủ
//   doc-lab status · stop · xa [tat | co-dinh <tên> | khoa-moi] · may-chu [--nen]
// Trên Windows không có systemd: "may-chu" chạy máy chủ ngay trong lệnh này và tự bật lại nó khi nó chết (không phải khi nó thoát
// với mã 0: doc-lab stop, tự thoát vì rảnh), nhiều nhất 6 lần trong 5 phút, như dịch vụ doc-lab trên Linux. "may-chu --nen" tách
// việc đó ra chạy ngầm rồi trả lời ngay: lối tắt trong thư mục Startup (bộ cài ghi, xem cai-dat.mjs) chạy dòng này khi người dùng
// đăng nhập.
// Như mọi phần khác của app trên Windows: không lệnh nào chạy qua cmd.exe hay PowerShell (PHAT-TRIEN.md, "Không shell nào").
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { DATA, PORT, APP_ROOT } from './store.mjs';
import { lenhMoUrl } from './tools.mjs';

const URL_ = `http://127.0.0.1:${PORT}/`, LOG = path.join(DATA, 'server.log'), APP_LOG = path.join(DATA, 'app.log'), SERVER = path.join(APP_ROOT, 'app', 'server.mjs');
const GIU = path.join(DATA, 'may-chu.json');   // máy chủ đang được giữ chạy: số tiến trình của lệnh "may-chu" đang giữ nó
const [lenh, ...ts] = process.argv.slice(2);
const nghi = ms => new Promise(r => setTimeout(r, ms));
const loi = (chu, ma = 1) => { console.error(chu); process.exit(ma); };
const H = { 'X-DocLab': '1' };
const apiStatus = () => fetch(`${URL_}api/status`, { headers: H, signal: AbortSignal.timeout(2000) }).then(r => (r.ok ? r.json() : null)).then(j => (j?.app === 'DOC.LAB' ? j : null), () => null);
const song = pid => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
const ghiLog = chu => { try { fs.appendFileSync(LOG, `${new Date().toLocaleString('sv-SE')} may-chu: ${chu}\n`); } catch { /* không ghi được nhật ký thì thôi */ } };
/** Lệnh "may-chu" đang giữ máy chủ chạy: số tiến trình của nó, hoặc 0. */
const dangGiu = () => { try { const j = JSON.parse(fs.readFileSync(GIU, 'utf8')); return Number.isInteger(j.pid) && j.pid > 0 && song(j.pid) ? j.pid : 0; } catch { return 0; } };

// Một tiến trình tách hẳn khỏi lệnh này: lệnh thoát, cửa sổ terminal đóng, nó vẫn chạy. Đầu ra vào một file nhật ký.
function tach(chuongTrinh, thamSo, nhatKy, an = true) {
  fs.mkdirSync(DATA, { recursive: true });
  const fd = nhatKy ? fs.openSync(nhatKy, 'a') : 'ignore';
  try {
    const p = spawn(chuongTrinh, thamSo, { detached: true, stdio: ['ignore', fd, fd], windowsHide: an });
    p.on('error', () => {}); p.unref();
    return p;
  } finally { if (typeof fd === 'number') fs.closeSync(fd); }
}
async function batMayChu() {
  if (!fs.existsSync(SERVER)) loi(`Không thấy ${SERVER}`);
  try { fs.mkdirSync(DATA, { recursive: true }); } catch { loi(`Không tạo được thư mục dữ liệu ${DATA}`); }
  if (await apiStatus()) return;
  tach(process.execPath, [SERVER], LOG);
  for (let i = 0; i < 40 && !(await apiStatus()); i++) await nghi(200);
  if (!(await apiStatus())) loi(`Không bật được DOC.LAB ở ${URL_} (xem ${LOG}).`);
}

/* ───────── stop, status ───────── */
async function stop() {
  const tt = await apiStatus();
  if (!tt) { console.log('Máy chủ DOC.LAB không chạy.'); return 0; }
  // Máy chủ tự tắt khi được hỏi (POST /api/dung, chỉ từ chính máy này): đóng đường hầm, dựng xong các bản lưu .html đang chờ, rồi
  // thoát với mã 0. Windows không có tín hiệu nào cho một tiến trình tự dọn trước khi thoát. Máy chủ bản cũ chưa có đường đó thì
  // tiến trình mà chính máy chủ đang trả lời ở cổng này báo là của nó bị tắt.
  const r = await fetch(`${URL_}api/dung`, { method: 'POST', headers: H, signal: AbortSignal.timeout(5000) }).then(x => x.status, () => 0);
  if (r !== 200) { try { process.kill(tt.pid); } catch { loi(`Không tìm được tiến trình của máy chủ ở cổng ${PORT}.`); } }
  for (let i = 0; i < 25 && (song(tt.pid) || (await apiStatus())); i++) await nghi(200);   // chờ nó thoát hẳn: lệnh bật chạy ngay sau đây không gặp máy chủ cũ
  console.log('Đã tắt máy chủ DOC.LAB.');
  if (tt.remote?.kept) console.log('Link mở từ xa ở địa chỉ cố định không vào được cho tới khi máy chủ chạy lại (bật lại: doc-lab xa).');
  return 0;
}
async function status() {
  const tt = await apiStatus();
  if (!tt) { console.log('DOC.LAB không chạy.'); return 0; }
  console.log(JSON.stringify(tt));
  if (tt.remote?.on) console.log(`Mở từ xa: đang bật ở https://${tt.remote.host}/ (${tt.remote.kept ? 'địa chỉ cố định; ' : ''}in lại link có khoá: doc-lab xa; tắt: doc-lab xa tat)`);
  else if (tt.remote) console.log('Mở từ xa: tắt.');
  const g = dangGiu();
  if (g) console.log(`Máy chủ được giữ chạy (tiến trình ${g}): chết thì tự bật lại.`);
  return 0;
}

/* ───────── may-chu: máy chủ chạy trong lệnh này, và được bật lại khi chết ───────── */
async function mayChu() {
  if (ts[0] === '--nen') {
    if (await apiStatus()) { console.log(`Máy chủ DOC.LAB đã chạy ở ${URL_}`); return 0; }
    tach(process.execPath, [process.argv[1], 'may-chu'], null);
    for (let i = 0; i < 60 && !(await apiStatus() && dangGiu()); i++) await nghi(200);
    if (!(await apiStatus())) loi(`Không bật được DOC.LAB ở ${URL_} (xem ${LOG}).`);
    console.log(`DOC.LAB đang chạy ở ${URL_}, được giữ chạy ngầm: chết thì tự bật lại. Tắt: doc-lab stop`);
    return 0;
  }
  if (ts.length) loi(`Không hiểu tham số: may-chu ${ts.join(' ')} (xem doc-lab --help)`, 2);
  if (await apiStatus()) { console.log(`Máy chủ DOC.LAB đã chạy ở ${URL_}`); return 0; }
  try { fs.mkdirSync(DATA, { recursive: true }); } catch { loi(`Không tạo được thư mục dữ liệu ${DATA}`); }
  const g = dangGiu();
  if (g && g !== process.pid) { console.log(`Máy chủ DOC.LAB đang được tiến trình ${g} giữ chạy.`); return 0; }
  fs.writeFileSync(GIU, JSON.stringify({ pid: process.pid, tu: new Date().toISOString() }) + '\n');
  const bo = () => { try { if (JSON.parse(fs.readFileSync(GIU, 'utf8')).pid === process.pid) fs.rmSync(GIU, { force: true }); } catch { /* đã không còn */ } };
  let con = null;
  for (const sig of ['SIGINT', 'SIGTERM', 'SIGBREAK']) process.on(sig, () => { bo(); try { con?.kill(); } catch { /* đã thoát */ } process.exit(0); });
  const hong = [];
  for (;;) {
    const fd = fs.openSync(LOG, 'a');
    con = spawn(process.execPath, [SERVER], { stdio: ['ignore', fd, fd], windowsHide: true });
    fs.closeSync(fd);
    const ma = await new Promise(x => { con.on('error', () => x(-1)); con.on('exit', (m, s) => x(m ?? s)); });
    if (ma === 0) { bo(); return 0; }   // doc-lab stop, hoặc tự thoát vì rảnh: để yên
    const luc = Date.now(); hong.push(luc);
    while (hong.length && luc - hong[0] > 300000) hong.shift();
    if (hong.length > 6) { ghiLog(`máy chủ chết ${hong.length} lần trong 5 phút (lần cuối: ${ma}); thôi không bật lại. Xem nhật ký ở trên.`); bo(); return 1; }
    ghiLog(`máy chủ thoát với ${ma}; bật lại sau 10 giây`);
    await nghi(10000);
    if (await apiStatus()) { ghiLog('đã có một máy chủ khác chạy ở cổng này; thôi giữ'); bo(); return 0; }
  }
}

/* ───────── xa: mở từ xa ───────── */
// Gọi /api/xa. Trả { ma, j }: ma 0 xong, 3 máy chủ không chịu chạy lệnh cloudflared đó, 4 máy chủ là bản cũ chưa có /api/xa, 1 lỗi khác.
async function apiXa(method, kieu, gt, them) {
  const than = kieu === 'cloudflared' ? { cloudflared: gt } : kieu === 'co-dinh' ? { host: gt, keep: true, ...(them === 'khoa-moi' ? { newKey: true } : {}) } : undefined;
  try {
    const r = await fetch(`${URL_}api/xa`, { method, headers: { ...H, ...(than ? { 'Content-Type': 'application/json' } : {}) }, body: than ? JSON.stringify(than) : undefined, signal: AbortSignal.timeout(70000) });
    const chu = await r.text(); let j = {}; try { j = JSON.parse(chu); } catch { j = { error: chu }; }
    return { ma: r.ok ? 0 : r.status === 403 ? 3 : r.status === 404 ? 4 : 1, j };
  } catch (e) { return { ma: 1, j: { error: String(e) } }; }
}
// Hai dòng: link có khoá, rồi link dùng được tới khi nào.
function inLink(x, moi) {
  const d = new Date(x.closesBy), z = n => String(n).padStart(2, '0');
  console.log(x.url);
  if (x.kept) console.log('Địa chỉ cố định: link giữ nguyên qua các lần khởi động lại và không tự tắt. Tắt: doc-lab xa tat. Đổi khoá, link cũ hết dùng được: doc-lab xa khoa-moi');
  else console.log(`Link tự tắt sau ${x.idleMin} phút không có yêu cầu từ xa nào, và muộn nhất lúc ${z(d.getHours())}:${z(d.getMinutes())} ngày ${z(d.getDate())}/${z(d.getMonth() + 1)}. Tắt ngay: doc-lab xa tat${moi ? '. Đường hầm vừa mở: link có thể cần tới một phút mới vào được' : ''}`);
}
const banCu = () => loi(`Máy chủ DOC.LAB đang chạy ở ${URL_} là bản cũ, chưa có mở từ xa. Tắt nó (doc-lab stop) rồi chạy lại lệnh này:\nmáy chủ mới sẽ được bật, và các cửa sổ đang mở tự nối lại với nó.`);
const diaChiCoDinh = x => String(x.on ? (x.kept ? x.host : '') : (x.keptHost || ''));
// Lệnh cloudflared: biến DOCLAB_CLOUDFLARED, rồi PATH, rồi bản mới nhất T3 Code đã tải về. Không thấy thì rỗng.
function timCloudflared() {
  const laTep = f => { try { return fs.statSync(f).isFile(); } catch { return false; } };
  if (process.env.DOCLAB_CLOUDFLARED) return laTep(process.env.DOCLAB_CLOUDFLARED) ? path.resolve(process.env.DOCLAB_CLOUDFLARED) : '';
  for (const d of (process.env.PATH || '').split(path.delimiter).filter(Boolean)) if (laTep(path.join(d, 'cloudflared.exe'))) return path.resolve(d, 'cloudflared.exe');
  const t3 = path.join(os.homedir(), '.t3', 'tools', 'cloudflared'); let ban = [];
  try { ban = fs.readdirSync(t3).sort((a, b) => b.localeCompare(a, 'en', { numeric: true })); } catch { /* không có */ }
  for (const b of ban) { let kieu = []; try { kieu = fs.readdirSync(path.join(t3, b)); } catch { /* không phải thư mục */ } for (const k of kieu) if (laTep(path.join(t3, b, k, 'cloudflared.exe'))) return path.join(t3, b, k, 'cloudflared.exe'); }
  return '';
}
async function xa() {
  const [viec, ten] = ts, coXa = fs.existsSync(path.join(DATA, 'xa.json'));
  if (viec === 'tat') {
    if (!(await apiStatus())) {
      if (!coXa) { console.log('DOC.LAB không chạy, nên mở từ xa cũng không bật.'); return 0; }
      await batMayChu();   // máy chủ là nơi ghi lại rằng địa chỉ cố định đã tắt
    }
    const k = await apiXa('DELETE');
    if (k.ma === 4) banCu();
    if (k.ma) loi(`Không tắt được mở từ xa: ${k.j.error || ''}`);
    console.log(k.j.keptHost && k.j.wasOn ? 'Đã tắt mở từ xa: link hết dùng được. Địa chỉ cố định vẫn được nhớ: doc-lab xa bật lại đúng link cũ.' : k.j.wasOn ? 'Đã tắt mở từ xa: link và khoá cũ hết dùng được.' : 'Mở từ xa không bật.');
    return 0;
  }
  if (viec === 'co-dinh') {
    if (!ten) loi('Thiếu tên công khai của đường hầm, ví dụ: doc-lab xa co-dinh ten-may.ten-mang.ts.net', 2);
    await batMayChu();
    const k = await apiXa('POST', 'co-dinh', ten);
    if (k.ma === 4) banCu();
    if (k.ma) loi(`Không đặt được địa chỉ cố định: ${k.j.error || ''}`);
    if (!k.j.kept) banCu();
    inLink(k.j); return 0;
  }
  if (viec === 'khoa-moi') {
    await batMayChu();
    let k = await apiXa('GET');
    if (k.ma === 4) banCu();
    if (k.ma) loi(`Không hỏi được trạng thái mở từ xa: ${k.j.error || ''}`);
    const h = diaChiCoDinh(k.j);
    if (!h) loi('Máy này chưa đặt địa chỉ cố định. Đặt bằng: doc-lab xa co-dinh <tên công khai của đường hầm>');
    k = await apiXa('POST', 'co-dinh', h, 'khoa-moi');
    if (k.ma) loi(`Không đổi được khoá: ${k.j.error || ''}`);
    inLink(k.j); return 0;
  }
  if (viec !== undefined) loi(`Không hiểu tham số: xa ${viec} (xem doc-lab --help)`, 2);
  if (coXa) await batMayChu();
  if (await apiStatus()) {
    const k = await apiXa('GET');
    if (k.ma === 4) banCu();
    if (k.ma) loi(`Không hỏi được trạng thái mở từ xa: ${k.j.error || ''}`);
    if (k.j.on) { inLink(k.j); return 0; }
    const h = diaChiCoDinh(k.j);
    if (h) { const b = await apiXa('POST', 'co-dinh', h); if (b.ma) loi(`Không bật lại được mở từ xa ở địa chỉ cố định ${h}: ${b.j.error || ''}`); inLink(b.j); return 0; }
  }
  const cf = timCloudflared();
  if (!cf) loi([process.env.DOCLAB_CLOUDFLARED ? `Biến DOCLAB_CLOUDFLARED trỏ tới ${process.env.DOCLAB_CLOUDFLARED}, nhưng đó không phải một file.` : 'Không thấy lệnh cloudflared (đã tìm ở PATH và ở ~/.t3/tools/cloudflared).',
    'Mở từ xa cần cloudflared, chương trình đường hầm của Cloudflare; không cần tài khoản Cloudflare. Cài bằng một trong các cách:',
    '  - winget install --id Cloudflare.cloudflared   (rồi mở terminal mới)',
    '  - tải cloudflared-windows-amd64.exe ở https://github.com/cloudflare/cloudflared/releases, đổi tên thành cloudflared.exe và đặt vào một thư mục trong PATH',
    'Đã có sẵn ở chỗ khác thì đặt biến DOCLAB_CLOUDFLARED trỏ tới file đó rồi chạy lại: doc-lab xa'].join('\n'));
  await batMayChu();
  const k = await apiXa('POST', 'cloudflared', cf);
  if (k.ma === 3) loi(`Máy chủ DOC.LAB đang chạy không chịu chạy ${cf}: nó chỉ chạy lệnh cloudflared nằm ở PATH của nó, ở\n~/.t3/tools/cloudflared, hoặc đúng file mà biến DOCLAB_CLOUDFLARED của chính nó trỏ tới. Tắt máy chủ\n(doc-lab stop) rồi chạy lại doc-lab xa với biến DOCLAB_CLOUDFLARED: máy chủ mới sẽ nhận biến đó.`);
  if (k.ma) loi(/status 429/.test(k.j.error || '') ? 'Cloudflare tạm từ chối mở thêm đường hầm miễn phí từ mạng này (mã 429): đã có quá nhiều lần mở trong thời gian ngắn. Chờ ít phút rồi chạy lại: doc-lab xa' : `Không bật được mở từ xa: ${k.j.error || ''}`);
  inLink(k.j, true); return 0;
}

/* ───────── cửa sổ app ───────── */
// Trình duyệt họ Chromium của máy, theo thứ tự: Chrome, Edge (có sẵn trên Windows 10 và 11), Brave, Chromium. Tìm ở chỗ bộ cài của
// chúng đặt file (cho mọi người dùng, hoặc cho riêng người dùng này), rồi trong PATH.
function timTrinhDuyet(env = process.env) {
  const goc = [env.ProgramFiles, env['ProgramFiles(x86)'], env.ProgramW6432, env.LOCALAPPDATA].filter(Boolean);
  const ds = [['Google', 'Chrome', 'Application', 'chrome.exe'], ['Microsoft', 'Edge', 'Application', 'msedge.exe'], ['BraveSoftware', 'Brave-Browser', 'Application', 'brave.exe'], ['Chromium', 'Application', 'chrome.exe']];
  const laTep = f => { try { return fs.statSync(f).isFile(); } catch { return false; } };
  for (const d of ds) for (const g of goc) { const f = path.join(g, ...d); if (laTep(f)) return f; }
  for (const t of ['chrome.exe', 'msedge.exe', 'brave.exe']) for (const d of (env.PATH || '').split(path.delimiter).filter(Boolean)) if (laTep(path.join(d, t))) return path.join(d, t);
  return null;
}
async function moCuaSo() {
  await batMayChu();
  console.log(`DOC.LAB đang chạy ở ${URL_}`);
  if (lenh === '--no-open') return 0;
  let tham = '';
  if (lenh) {
    // Cùng cách viết đường dẫn với máy chủ (checkProject trong app/store.mjs): trên Windows là cách viết thật của thư mục, nơi khác
    // là đường dẫn như người gọi viết, để danh mục và địa chỉ của cửa sổ gọi dự án bằng cùng một tên.
    let p; try { p = path.resolve(lenh); if (process.platform === 'win32') p = fs.realpathSync.native(p); else fs.statSync(p); } catch { p = ''; }
    if (!p || !fs.statSync(p).isDirectory()) loi(`Không thấy thư mục ${lenh}`);
    // Báo cho máy chủ biết dự án này (nó ghi vào danh sách dự án đã mở); cửa sổ nào đang mở cũng chuyển sang dự án đó.
    const r = await fetch(`${URL_}api/mo`, { method: 'POST', headers: { ...H, 'Content-Type': 'application/json' }, body: JSON.stringify({ duAn: p }), signal: AbortSignal.timeout(3000) })
      .then(async x => (x.ok ? '' : (await x.json().catch(() => ({}))).error || `máy chủ trả mã ${x.status}`), e => String(e));
    if (r) loi(`${r}\nDOC.LAB không mở được dự án ${p} (lý do ở dòng trên).`);
    tham = `?duAn=${encodeURIComponent(p)}`;
  }
  // Cửa sổ app mở ở địa chỉ kết thúc bằng tên app, như trên Linux (bin/doc-lab). Máy chủ bản trước chưa có địa chỉ đó thì mở ở địa chỉ gốc.
  const coTen = await fetch(`${URL_}DOC.LAB`, { signal: AbortSignal.timeout(2000) }).then(r => r.ok, () => false);
  const mo = `${URL_}${tham}`, moApp = coTen ? `${URL_}DOC.LAB${tham}` : mo;
  if (process.env.DOCLAB_BROWSER) { tach(process.env.DOCLAB_BROWSER, [mo], APP_LOG, false); return 0; }
  // Hồ sơ trình duyệt này chỉ chạy app DOC.LAB, nên bỏ chốt chặn cửa sổ bật lên: kéo một trang ra ngoài rồi thả phải mở được cửa sổ riêng.
  const td = timTrinhDuyet();
  if (td) {
    tach(td, [`--app=${moApp}`, `--user-data-dir=${path.join(DATA, 'trinh-duyet')}`, '--no-first-run', '--no-default-browser-check', '--window-size=1680,1000', '--disable-popup-blocking'], APP_LOG, false);
    return 0;
  }
  const l = lenhMoUrl(mo, 'win32', process.env);
  if (!l) loi(`Máy không có trình duyệt họ Chromium nên không mở được cửa sổ app. Mở địa chỉ này trong trình duyệt: ${mo}`);
  tach(l[0], l[1], APP_LOG, false);   // trình duyệt mặc định của máy, như một trang web thường
  return 0;
}

const viec = { stop, status, 'may-chu': mayChu, xa }[lenh];
if (viec) process.exit(await viec());
if (lenh && lenh.startsWith('-') && lenh !== '--no-open') loi(`Không hiểu tham số: ${lenh} (xem doc-lab --help)`, 2);
process.exit(await moCuaSo());
