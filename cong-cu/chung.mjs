// Dùng chung cho các phép thử: thư mục thử trên đĩa (DataRam, không phải /tmp vì /tmp nằm trong RAM), bật và tắt máy chủ thử
// ở cổng riêng, gọi công cụ qua dòng lệnh, và điều khiển Chrome không màn hình bằng chuột, phím giả lập (CDP).
// Mọi phép thử chạy trên dự án giả trong thư mục thử; không đụng tới dự án thật, không dùng cổng 8161 của app thật.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Bộ thử chạy trong một phiên AI của T3 Code thì biến môi trường mang mã thread thật và lệnh t3 thật: bỏ cả hai trước mọi thứ, để
// không trang thử nào ghi mã thread thật và không máy chủ thử nào gửi lời nhắn vào thread thật. Phép thử cần chúng thì tự đặt.
delete process.env.T3CODE_THREAD_ID; delete process.env.T3CODE_CLI_PATH;
export const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// Máy có ~/DataRam (thư mục trên đĩa dành cho file tạm lớn) thì thử ở đó; máy khác thì ở thư mục tạm của hệ điều hành.
export const THU = process.env.DOCLAB_THU || (fs.existsSync(path.join(os.homedir(), 'DataRam')) ? path.join(os.homedir(), 'DataRam', 'doc-lab-thu') : path.join(os.tmpdir(), 'doc-lab-thu'));
export const nghi = ms => new Promise(r => setTimeout(r, ms));
export async function cho(dk, ms = 8000, ten = 'điều kiện') {
  const het = Date.now() + ms;
  for (;;) { const v = await dk(); if (v) return v; if (Date.now() > het) throw new Error(`hết ${ms} ms mà chưa thấy: ${ten}`); await nghi(60); }
}
// Sổ phép thử: kiem(mô tả, điều kiện) ghi một phép; ket() in tổng kết và trả mã thoát.
export function soThu(ten) {
  let dat = 0; const hong = [];
  const kiem = (mo, dk, them) => { if (dk) dat++; else { hong.push(mo); console.log(`  HỎNG: ${mo}${them === undefined ? '' : ' → ' + (typeof them === 'string' ? them : JSON.stringify(them))}`); } };
  const ket = () => { console.log(hong.length ? `HỎNG ${hong.length} trên ${dat + hong.length} phép thử ${ten}.` : `ĐẠT: ${dat} phép thử ${ten}.`); return hong.length ? 1 : 0; };
  return { kiem, ket };
}

/* ───────── môi trường thử ───────── */
export function moiTruong(ten, cong) {
  const goc = path.join(THU, ten);
  fs.rmSync(goc, { recursive: true, force: true });
  const duAn = path.join(goc, 'du-an');
  fs.mkdirSync(duAn, { recursive: true });
  const env = { ...process.env, DOCLAB_PORT: String(cong), DOCLAB_DATA: path.join(goc, 'du-lieu'), DOCLAB_ROOTS: goc, DOCLAB_IDLE_MIN: '0' };
  delete env.DOCLAB_LAUNCH; delete env.DOCLAB_BROWSER;
  return { goc, duAn, env, cong, url: `http://127.0.0.1:${cong}/` };
}
export function chay(lenh, thamSo, env, vao, han) { // chạy một lệnh, trả { ma, ra, loi }. `han`: quá chừng đó mili giây thì lệnh bị giết (ma là null)
  return new Promise(xong => {
    const p = spawn(lenh, thamSo, { env, stdio: ['pipe', 'pipe', 'pipe'] }), hen = han ? setTimeout(() => p.kill('SIGKILL'), han) : null;
    let ra = '', loi = ''; p.stdout.on('data', d => { ra += d; }); p.stderr.on('data', d => { loi += d; });
    p.on('close', ma => { clearTimeout(hen); xong({ ma, ra, loi }); }); p.stdin.end(vao || '');
  });
}
// Gọi một công cụ qua dòng lệnh (app/cli.mjs), như một AI không dùng MCP sẽ gọi.
export async function goi(mt, ten, thamSo = {}, envThem = {}, han) {
  const r = await chay(process.execPath, [path.join(GOC, 'app/cli.mjs'), ten, JSON.stringify(thamSo)], { ...mt.env, ...envThem }, '', han);
  let kq = null; try { kq = JSON.parse(r.ra); } catch { kq = r.ra.trim() || null; }
  return { ...r, kq };
}
export async function batMayChu(mt, envThem = {}) {
  const p = spawn(process.execPath, [path.join(GOC, 'app/server.mjs')], { env: { ...mt.env, ...envThem }, stdio: ['ignore', 'pipe', 'pipe'] });
  let nhatKy = ''; p.stdout.on('data', d => { nhatKy += d; }); p.stderr.on('data', d => { nhatKy += d; });
  await cho(() => fetch(mt.url + 'api/status', { headers: { 'X-DocLab': '1' } }).then(r => r.ok, () => false), 8000, 'máy chủ thử trả lời');
  return { p, nhatKy: () => nhatKy, tat: () => new Promise(x => { if (p.exitCode !== null || p.signalCode) return x(); p.on('close', x); p.kill(); }) };
}
export const api = (mt, duong, opt = {}) => fetch(mt.url + duong.replace(/^\//, ''), { ...opt, headers: { 'X-DocLab': '1', ...(typeof opt.body === 'string' ? { 'Content-Type': 'application/json' } : {}), ...(opt.headers || {}) } });
export const docJSON = tep => JSON.parse(fs.readFileSync(tep, 'utf8'));
export const MAU = () => docJSON(path.join(GOC, 'cong-cu/mau-trang.json'));
// Một ảnh PNG 2×2 điểm ảnh, đủ để thử lưu ảnh.
export const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAFklEQVQImWP8z8Dwn4GBgYGJAQoAHxcCAr7cSj0AAAAASUVORK5CYII=', 'base64');

/* ───────── máy giả ───────── */
// Một máy giả cho phép thử nhiều máy: thư mục nhà giả, thư mục trạng thái của các lệnh giả (cong-cu/lenh-gia.mjs), và một PATH đóng
// kín như ở cong-cu/thu-cai-dat.mjs: chỉ có các lệnh giả nêu trong `lenh`, node sau một lối tắt, và vài công cụ nền của máy thật.
// Từ PATH đó không với tới được tailscale, claude, systemctl, sudo hay firewall-cmd thật. Môi trường được dựng từ đầu, không thừa
// hưởng biến nào của phiên đang chạy.
const CONG_CU_NEN = ['bash', 'sh', 'readlink', 'dirname', 'basename', 'grep', 'mkdir', 'setsid', 'seq', 'sleep', 'tr', 'cut', 'head', 'tail', 'sed', 'realpath', 'uname', 'ls', 'sort', 'cat', 'curl'];
export function mayGia(goc, lenh = [], envThem = {}) {
  const nha = path.join(goc, 'nha'), gia = path.join(goc, 'gia'), bin = path.join(goc, 'bin'), binHe = path.join(goc, 'bin-he'), node = path.join(goc, 'bin-node', 'node');
  for (const d of [nha, gia, bin, binHe, path.dirname(node)]) fs.mkdirSync(d, { recursive: true });
  const that = t => process.env.PATH.split(path.delimiter).filter(Boolean).map(d => path.join(d, t)).find(f => { try { fs.accessSync(f, fs.constants.X_OK); return fs.statSync(f).isFile(); } catch { return false; } });
  for (const t of CONG_CU_NEN) { const f = that(t); if (f) fs.symlinkSync(f, path.join(binHe, t)); }
  fs.symlinkSync(process.execPath, node);
  for (const t of lenh) fs.writeFileSync(path.join(bin, t), `#!/bin/sh\nexec '${node}' '${path.join(GOC, 'cong-cu/lenh-gia.mjs')}' ${t} "$@"\n`, { mode: 0o755 });
  const tepNK = path.join(gia, 'nhat-ky.jsonl');
  return { goc, nha, gia, bin, env: { HOME: nha, PATH: [bin, path.dirname(node), binHe].join(':'), LANG: 'C.UTF-8', GIA: gia, DOCLAB_IDLE_MIN: '0', ...envThem },
    kichBan: kb => fs.writeFileSync(path.join(gia, 'kich-ban.json'), JSON.stringify(kb)),
    nhatKy: () => (fs.existsSync(tepNK) ? fs.readFileSync(tepNK, 'utf8').trim().split('\n').filter(Boolean).map(d => JSON.parse(d)) : []), xoaNK: () => fs.rmSync(tepNK, { force: true }) };
}

/* ───────── Chrome không màn hình ───────── */
function timChrome() {
  if (process.env.DOCLAB_CHROME) return process.env.DOCLAB_CHROME;
  const goc = path.join(os.homedir(), '.t3/tools/chrome-headless-shell/linux64');
  try { for (const v of fs.readdirSync(goc).sort().reverse()) { const f = path.join(goc, v, 'chrome-headless-shell'); if (fs.existsSync(f)) return f; } } catch { /* không có */ }
  throw new Error('Không thấy chrome-headless-shell. Đặt biến DOCLAB_CHROME trỏ tới một Chrome chạy được không màn hình.');
}
// `co`: tham số thêm cho Chrome (ví dụ dặn nó coi một tên miền là một địa chỉ tại máy).
export async function moChrome(mt, co = []) {
  const cr = spawn(timChrome(), ['--remote-debugging-port=0', `--user-data-dir=${path.join(mt.goc, 'chrome')}`, '--window-size=1680,1000', '--no-first-run', '--lang=vi-VN', ...co, 'about:blank'], { env: { ...process.env, LANGUAGE: 'vi', LANG: 'vi_VN.UTF-8' } });
  // Trình duyệt báo tiếng Việt (navigator.language), để giao diện "tự động" ra tiếng Việt như phần lớn phép thử chờ. Trên Linux
  // Chrome lấy ngôn ngữ từ biến môi trường, không từ cờ --lang. Phép thử tiếng Anh tự chọn English ở ô Cài đặt.
  const ws = await new Promise((ok, hong) => {
    let dem = ''; const t = setTimeout(() => hong(new Error('Chrome không mở cổng điều khiển')), 20000);
    cr.stderr.on('data', d => { dem += d; const m = dem.match(/ws:\/\/[^\s]+/); if (m) { clearTimeout(t); ok(new WebSocket(m[0])); } });
  });
  await new Promise(r => ws.addEventListener('open', r));
  let stt = 0; const doi = new Map(), loiTrang = [], nghe = new Set();
  ws.addEventListener('message', e => {
    const m = JSON.parse(e.data);
    if (m.id && doi.has(m.id)) { const [ok, hong] = doi.get(m.id); doi.delete(m.id); if (m.error) hong(new Error(m.error.message)); else ok(m.result); }
    else if (m.method === 'Runtime.exceptionThrown') loiTrang.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    else if (m.method) for (const f of [...nghe]) f(m);
  });
  // Chờ một sự kiện của trình duyệt (ví dụ Input.dragIntercepted) ở một phiên.
  const choSuKien = (method, sessionId, ms = 4000) => new Promise((ok, hong) => {
    const f = m => { if (m.method === method && m.sessionId === sessionId) { nghe.delete(f); clearTimeout(t); ok(m.params); } };
    const t = setTimeout(() => { nghe.delete(f); hong(new Error(`hết ${ms} ms mà không thấy sự kiện ${method}`)); }, ms);
    nghe.add(f);
  });
  const lenh = (method, params = {}, sessionId) => new Promise((ok, hong) => { const id = ++stt; doi.set(id, [ok, hong]); ws.send(JSON.stringify({ id, method, params, sessionId })); });
  await lenh('Browser.grantPermissions', { permissions: ['clipboardReadWrite', 'clipboardSanitizedWrite'], origin: mt.url.replace(/\/$/, '') }).catch(() => {});
  // `diDong`: giả lập điện thoại (màn cảm ứng, kiểu bày của trình duyệt di động). `tach`: mở trang trong một hồ sơ trình duyệt riêng,
  // không chung cookie với các trang khác.
  const gan = async (targetId, rong, cao, diDong = false) => {
    const { sessionId: s } = await lenh('Target.attachToTarget', { targetId, flatten: true });
    await lenh('Page.enable', {}, s); await lenh('Runtime.enable', {}, s);
    await lenh('Emulation.setFocusEmulationEnabled', { enabled: true }, s);
    if (rong) await lenh('Emulation.setDeviceMetricsOverride', { width: rong, height: cao, deviceScaleFactor: 1, mobile: diDong }, s);
    if (diDong) await lenh('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 }, s);
    return trang(lenh, s, targetId, choSuKien, diDong);
  };
  return {
    lenh, loiTrang, gan,
    moTrang: async (url, rong = 1500, cao = 1000, diDong = false, tach = false) => {
      const browserContextId = tach ? (await lenh('Target.createBrowserContext')).browserContextId : undefined;
      const { targetId } = await lenh('Target.createTarget', { url: 'about:blank', browserContextId }); const t = await gan(targetId, rong, cao, diDong); await t.den(url); return t;
    },
    cacTrang: async () => (await lenh('Target.getTargets')).targetInfos.filter(t => t.type === 'page'),
    dong: () => new Promise(x => { cr.on('close', x); cr.kill(); }),
  };
}
// Một trang đang điều khiển. `khung` là bộ chọn CSS của một khung (iframe) cùng nguồn gốc: có thì mọi thao tác diễn ra trong khung đó.
function trang(lenh, s, targetId, choSuKien, diDong = false) {
  const js = async (b, khung) => {
    const than = khung ? `(async () => { const W = globalThis.document.querySelector(${JSON.stringify(khung)}).contentWindow, document = W.document, window = W, innerHeight = W.innerHeight, getComputedStyle = W.getComputedStyle.bind(W); return (${b}); })()` : b;
    const r = await lenh('Runtime.evaluate', { expression: than, returnByValue: true, awaitPromise: true }, s);
    if (r.exceptionDetails) throw new Error('JS: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
    return r.result.value;
  };
  const lech = khung => (khung ? js(`(() => { const r = document.querySelector(${JSON.stringify(khung)}).getBoundingClientRect(); return { x: r.left, y: r.top }; })()`) : { x: 0, y: 0 });
  const chuot = (type, x, y, them = {}) => lenh('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1, ...them }, s);
  const tam = async (sel, khung) => {   // tâm của một phần tử trong khung nhìn; cuộn tới nó nếu nó nằm ngoài
    const p = await js(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; const r0 = e.getBoundingClientRect(); if (r0.top < 150 || r0.bottom > innerHeight - 10) e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width }; })()`, khung);
    if (!p || !(p.w > 0)) throw new Error('không thấy nút: ' + sel);
    const d = await lech(khung);
    return { x: p.x + d.x, y: p.y + d.y };
  };
  // Bấm chuột; ở trang giả lập điện thoại thì chạm bằng ngón tay.
  const bam = async (sel, khung) => {
    const p = await tam(sel, khung);
    if (diDong) return cham(p.x, p.y);
    await chuot('mousePressed', p.x, p.y); await chuot('mouseReleased', p.x, p.y); await nghi(60);
  };
  // Ngón tay chạm vào một điểm rồi nhả; `giu` > 0: nhấn giữ chừng đó mili giây rồi mới nhả.
  const cham = async (x, y, giu = 0) => {
    await lenh('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: Math.round(x), y: Math.round(y) }] }, s);
    if (giu) await nghi(giu);
    await lenh('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }, s); await nghi(120);
  };
  // Bôi đen một cụm chữ trong khối có mã `ma` bằng cách kéo chuột từ đầu tới cuối cụm.
  const boiDen = async (ma, doan, khung) => {
    const k = await js(`(() => { const kh = document.querySelector('[data-k="${ma}"]'); kh.scrollIntoView({ block: 'center' });
      const w = document.createTreeWalker(kh, 4); let n;
      while ((n = w.nextNode())) { const i = n.data.indexOf(${JSON.stringify(doan)}); if (i < 0) continue; const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + ${doan.length});
        const c = r.getClientRects(), a = c[0], b = c[c.length - 1]; return { x1: a.left + 1, y1: a.top + a.height / 2, x2: b.right - 1, y2: b.top + b.height / 2 }; }
      return null; })()`, khung);
    if (!k) throw new Error('không thấy cụm chữ: ' + doan);
    const d = await lech(khung);
    await chuot('mousePressed', k.x1 + d.x, k.y1 + d.y);
    for (let i = 1; i <= 6; i++) await chuot('mouseMoved', k.x1 + d.x + (k.x2 - k.x1) * i / 6, k.y1 + d.y + (k.y2 - k.y1) * i / 6, { buttons: 1 });
    await chuot('mouseReleased', k.x2 + d.x, k.y2 + d.y); await nghi(150);
  };
  // Kéo thật bằng chuột từ phần tử `selNguon` tới điểm `dich` ({x, y} trong khung nhìn). Chrome không màn hình không có lần kéo
  // của hệ điều hành, nên lần kéo được chặn lại ở trình duyệt rồi phát tiếp các bước vào, lướt qua, thả bằng lệnh.
  const keoChuot = async (selNguon, dich) => {
    const p = await js(`(() => { const e = document.querySelector(${JSON.stringify(selNguon)}); if (!e) return null; e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); return { x: r.left + Math.min(r.width / 2, 60), y: r.top + r.height / 2 }; })()`);
    if (!p) throw new Error('không thấy thứ để kéo: ' + selNguon);
    await lenh('Input.setInterceptDrags', { enabled: true }, s);
    const bat = choSuKien('Input.dragIntercepted', s);
    await chuot('mousePressed', p.x, p.y);
    for (let i = 1; i <= 5; i++) await chuot('mouseMoved', p.x + 5 * i, p.y + 3 * i, { buttons: 1 });
    const { data } = await bat;
    for (const type of ['dragEnter', 'dragOver', 'dragOver', 'drop']) await lenh('Input.dispatchDragEvent', { type, x: dich.x, y: dich.y, data }, s);
    await chuot('mouseReleased', dich.x, dich.y);
    await lenh('Input.setInterceptDrags', { enabled: false }, s);
    await nghi(200);
  };
  return {
    s, targetId, js, bam, cham, boiDen, keoChuot,
    den: url => lenh('Page.navigate', { url }, s),
    go: chu => lenh('Input.insertText', { text: chu }, s),
    phim: async chu => { for (const ch of chu) { await lenh('Input.dispatchKeyEvent', { type: 'keyDown', key: ch, text: ch }, s); await lenh('Input.dispatchKeyEvent', { type: 'keyUp', key: ch }, s); } },
    phimTat: (key, code, modifiers = 0) => lenh('Input.dispatchKeyEvent', { type: 'keyDown', key, code, modifiers, windowsVirtualKeyCode: key === 'Enter' ? 13 : 0 }, s).then(() => lenh('Input.dispatchKeyEvent', { type: 'keyUp', key, code, modifiers }, s)),
    rong: (rong, cao = 1000) => lenh('Emulation.setDeviceMetricsOverride', { width: rong, height: cao, deviceScaleFactor: 1, mobile: false }, s),
    co: (dk, khung, ms = 8000) => cho(() => js(dk, khung).catch(() => false), ms, dk),
    dongLai: () => lenh('Target.closeTarget', { targetId }),
  };
}
