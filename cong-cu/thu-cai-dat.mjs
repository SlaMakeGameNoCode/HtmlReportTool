// Thử bộ cài (cai-dat.mjs) và các phần của lệnh doc-lab đi cùng nó, trên một máy giả.
//   node cong-cu/thu-cai-dat.mjs      cần lệnh openssl để dựng chứng chỉ thử
// Máy giả gồm một thư mục nhà giả và một PATH đóng kín: trong đó chỉ có các lệnh giả (cong-cu/lenh-gia.mjs) và vài công cụ
// nền (bash, sed, grep…). Từ PATH đó không với tới được lệnh thật nào của máy: claude, tailscale, systemctl, loginctl,
// kwriteconfig6, flatpak, trình duyệt, sudo. Môi trường của mọi lệnh được dựng từ đầu, không thừa hưởng biến nào của phiên
// đang chạy (HOME, CLAUDE_CONFIG_DIR, XDG_*…). Máy chủ thử chạy ở cổng 8170. DNS-qua-HTTPS và "địa chỉ công khai" của máy
// là hai máy chủ giả tại máy: phép thử không gửi gì ra khỏi máy.
import fs from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { GOC, THU, chay, cho, soThu } from './chung.mjs';

const { kiem, ket } = soThu('bộ cài');
const CONG = 8170, TEN = 'may-thu.mang-thu.ts.net', URL_MC = `http://127.0.0.1:${CONG}/`, BAN = '0.6.4';
const goc = path.join(THU, 'cai-dat'), nha = path.join(goc, 'nha'), gia = path.join(goc, 'gia'), ngoai = path.join(goc, 'du-an-ngoai');
const BIN = path.join(goc, 'bin'), BIN_NODE = path.join(goc, 'bin-node'), BIN_HE = path.join(goc, 'bin-he'), NODE_GIA = path.join(BIN_NODE, 'node');
const CAI = path.join(GOC, 'cai-dat.mjs'), LENH = path.join(nha, '.local/bin/doc-lab'), DU_LIEU = path.join(nha, '.doc-lab'), KE = path.join(DU_LIEU, 'cai-dat.json');
const MUC = path.join(nha, '.local/share/applications/doc-lab.desktop'), HINH = path.join(nha, '.local/share/icons/hicolor/scalable/apps/doc-lab.svg');
const KWIN = path.join(nha, '.config/kwinrulesrc'), DON_VI = path.join(nha, '.config/systemd/user/doc-lab.service'), TEP_XA = path.join(DU_LIEU, 'xa.json');
const NGUOI = os.userInfo().username, co = f => !!fs.lstatSync(f, { throwIfNoEntry: false });
// Đọc file kiểu không bao giờ hỏng: file không có thì ra rỗng. Một điều kiện không đạt phải thành một dòng HỎNG, không làm bộ thử dừng giữa chừng.
const byte = f => { try { return fs.readFileSync(f); } catch { return Buffer.alloc(0); } }, doc = f => byte(f).toString('utf8'), jp = chu => { try { return JSON.parse(chu) ?? {}; } catch { return {}; } }, docJSON = f => jp(doc(f));
const stt = f => fs.statSync(f, { bigint: true, throwIfNoEntry: false }) || { ino: -1n, mtimeNs: -1n }, quyen = f => { const st = fs.statSync(f, { throwIfNoEntry: false }); return st ? st.mode & 0o777 : -1; };
const song = pid => { if (!(pid > 1)) return false; try { process.kill(pid, 0); return true; } catch { return false; } };

/* ───────── máy giả ───────── */
fs.rmSync(goc, { recursive: true, force: true });
for (const d of [nha, gia, ngoai, BIN, BIN_NODE, BIN_HE]) fs.mkdirSync(d, { recursive: true });
const lenhThat = t => process.env.PATH.split(path.delimiter).filter(Boolean).map(d => path.join(d, t)).find(f => { try { fs.accessSync(f, fs.constants.X_OK); return fs.statSync(f).isFile(); } catch { return false; } });
// Công cụ nền mà lệnh doc-lab cần. Chỉ những thứ này của máy thật có mặt trong PATH giả.
for (const t of ['bash', 'readlink', 'dirname', 'basename', 'grep', 'mkdir', 'setsid', 'seq', 'sleep', 'tr', 'cut', 'head', 'tail', 'sed', 'realpath', 'uname', 'ls', 'sort', 'cat', 'curl']) { const f = lenhThat(t); if (f) fs.symlinkSync(f, path.join(BIN_HE, t)); }
fs.symlinkSync(process.execPath, NODE_GIA);   // node nằm sau một lối tắt: bộ cài phải ghi lại đường dẫn này, không phải file thật
const LENH_GIA = ['claude', 'tailscale', 'systemctl', 'loginctl', 'kwriteconfig6', 'qdbus-qt6', 'kbuildsycoca6', 'update-desktop-database', 'flatpak', 'xdg-open', 'sudo'];
const datLenhGia = (thuMuc, ds) => { fs.mkdirSync(thuMuc, { recursive: true }); for (const t of ds) fs.writeFileSync(path.join(thuMuc, t), `#!/bin/sh\nexec '${NODE_GIA}' '${path.join(GOC, 'cong-cu/lenh-gia.mjs')}' ${t} "$@"\n`, { mode: 0o755 }); };
datLenhGia(BIN, LENH_GIA);
let soBin = 0;
// Một PATH giả khác: bỏ bớt vài lệnh giả, thêm vài lệnh giả (trình duyệt), hoặc không có node.
function duongDan({ bo = [], them = [], node = true } = {}) {
  let d = BIN;
  if (bo.length || them.length) { d = path.join(goc, `bin-${++soBin}`); datLenhGia(d, [...LENH_GIA.filter(t => !bo.includes(t)), ...them]); }
  return [d, ...(node ? [BIN_NODE] : []), BIN_HE].join(':');
}

/* ───────── DNS-qua-HTTPS giả và "địa chỉ công khai" giả ───────── */
const cc = spawnSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '2', '-subj', `/CN=${TEN}`, '-addext', `subjectAltName=DNS:${TEN}`, '-keyout', path.join(goc, 'khoa.pem'), '-out', path.join(goc, 'chung-chi.pem')], { encoding: 'utf8' });
if (cc.status !== 0) { console.log(`  DỪNG: không dựng được chứng chỉ thử bằng openssl (${cc.error?.message || cc.stderr.trim().split('\n').pop()}). Bộ này cần lệnh openssl.`); process.exit(1); }
let dohTra = ['203.0.113.10']; const dohHoi = [];   // dohTra: các địa chỉ DNS giả trả về; đường /hong thì luôn hỏng
const doh = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x'); dohHoi.push(`${u.pathname} ${u.searchParams.get('name')} ${u.searchParams.get('type')} ${req.headers.accept}`);
  if (u.pathname === '/hong') { res.writeHead(500); return res.end('hỏng'); }
  res.writeHead(200, { 'Content-Type': 'application/dns-json' });
  res.end(JSON.stringify({ Status: 0, Question: [{ name: `${TEN}.`, type: 1 }], ...(dohTra.length ? { Answer: dohTra.map(ip => ({ name: `${TEN}.`, type: 1, TTL: 60, data: ip })) } : {}) }));
});
await new Promise(x => doh.listen(0, '127.0.0.1', x));
// Đóng vai Funnel: nhận HTTPS với chứng chỉ của tên máy, ghi lại SNI và Host, rồi chuyển tới máy chủ thử kèm tiêu đề Tailscale gắn vào.
// ngoaiTra: null thì chuyển tiếp; là hàm thì nó trả { ma, than } cho yêu cầu đó (hoặc null để chuyển tiếp).
let ngoaiTra = null; const ngoaiNhan = [];
const funnelGia = https.createServer({ key: doc(path.join(goc, 'khoa.pem')), cert: doc(path.join(goc, 'chung-chi.pem')) }, (req, res) => {
  ngoaiNhan.push({ sni: req.socket.servername, host: req.headers.host, url: req.url, cookie: req.headers.cookie || null });
  const tra = ngoaiTra && ngoaiTra(req);
  if (tra) { res.writeHead(tra.ma); return res.end(tra.than); }
  const len = http.request({ host: '127.0.0.1', port: CONG, path: req.url, method: req.method, headers: { ...req.headers, 'x-forwarded-for': '203.0.113.9', 'x-forwarded-host': TEN, 'x-forwarded-proto': 'https' } }, t => { res.writeHead(t.statusCode, t.headers); t.pipe(res); });
  len.on('error', () => { res.writeHead(502); res.end(); }); req.pipe(len);
});
await new Promise(x => funnelGia.listen(0, '127.0.0.1', x));
const DOH = `http://127.0.0.1:${doh.address().port}`, congDong = await new Promise(x => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => x(p)); }); });

/* ───────── môi trường của mọi lệnh được thử, và các chốt giữ cho phép thử không đụng tới máy thật ───────── */
const ENV = { HOME: nha, PATH: duongDan(), LANG: 'C.UTF-8', GIA: gia, DOCLAB_PORT: String(CONG), DOCLAB_IDLE_MIN: '0',
  DOCLAB_THU_DOH: `${DOH}/resolve`, DOCLAB_THU_NOI: `127.0.0.1:${funnelGia.address().port}`, NODE_EXTRA_CA_CERTS: path.join(goc, 'chung-chi.pem') };
const kin = nha.startsWith(THU + path.sep) && nha !== os.homedir() && CONG !== 8161 && ENV.PATH.split(':').every(d => d.startsWith(goc + path.sep))
  && !Object.keys(ENV).some(k => /^(CLAUDE_CONFIG_DIR|XDG_|DBUS_)/.test(k)) && LENH_GIA.every(t => fs.existsSync(path.join(BIN, t)));
const congBan = await new Promise(x => { const s = net.connect(CONG, '127.0.0.1', () => { s.destroy(); x(true); }); s.on('error', () => x(false)); });
if (!kin || congBan) { console.log(congBan ? `  DỪNG: cổng ${CONG} đang có thứ khác dùng.` : '  DỪNG: môi trường thử không kín; không chạy gì.'); process.exit(1); }
// Các file của bản cài thật trên máy này (nếu có): chỉ xem kích thước và giờ sửa, không đọc nội dung. Cuối bộ phải y nguyên.
const THAT = ['.local/bin/doc-lab', '.local/share/applications/doc-lab.desktop', '.local/share/icons/hicolor/scalable/apps/doc-lab.svg', '.config/kwinrulesrc', '.config/systemd/user/doc-lab.service', 'DataRam/doc-lab/xa.json', 'DataRam/doc-lab/cai-dat.json', '.doc-lab/xa.json', '.doc-lab/cai-dat.json'];
const dauThat = () => THAT.map(f => { const st = fs.statSync(path.join(os.homedir(), f), { throwIfNoEntry: false, bigint: true }); return st ? `${st.size}:${st.mtimeNs}:${st.ino}` : '-'; }).join(' ');
const thatTruoc = dauThat();

const cai = (thamSo = [], envThem = {}) => chay(process.execPath, [CAI, ...thamSo], { ...ENV, ...envThem });
const dl = (thamSo = [], envThem = {}) => chay(LENH, thamSo, { ...ENV, ...envThem });
const tepNK = path.join(gia, 'nhat-ky.jsonl'), tatCa = [];   // tatCa: mọi lần một lệnh giả được gọi trong cả bộ
const nhatKy = () => (fs.existsSync(tepNK) ? doc(tepNK).trim().split('\n').filter(Boolean).map(d => JSON.parse(d)) : []);
const goiGia = (ten, mau) => nhatKy().filter(g => g.ten === ten && (!mau || mau.test(g.ts.join(' '))));
const xoaNK = () => { tatCa.push(...nhatKy()); fs.rmSync(tepNK, { force: true }); };
const KB = { chromeFlatpak: true };   // tình trạng mặc định của máy giả: KDE có Chrome Flatpak; Tailscale chạy, có HTTPS và Funnel; systemd có; linger chưa bật
const kichBan = kb => fs.writeFileSync(path.join(gia, 'kich-ban.json'), JSON.stringify(kb));
// Những lần gọi lệnh giả chỉ đọc, không đổi gì trên máy.
const chiDoc = g => (g.ten === 'flatpak' && g.ts[0] === 'info') || (g.ten === 'claude' && g.ts.join(' ') === 'mcp get doc-lab') || (g.ten === 'tailscale' && /^(status --json|funnel status --json)$/.test(g.ts.join(' ')))
  || (g.ten === 'systemctl' && /^--user (show-environment|is-active doc-lab|is-enabled doc-lab)$/.test(g.ts.join(' '))) || (g.ten === 'loginctl' && g.ts[0] === 'show-user');
// Ảnh chụp một thư mục: mọi đường dẫn kèm loại, kích thước, giờ sửa và số inode. Hai ảnh giống nhau là không file nào bị ghi.
function chup(thuMuc, bo = /^$/) {
  const o = {};
  const di = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name), ten = path.relative(thuMuc, f), st = fs.lstatSync(f, { bigint: true }); if (bo.test(ten)) continue; o[ten] = `${e.isDirectory() ? 'd' : e.isSymbolicLink() ? 'l' : 'f'}:${e.isDirectory() ? '' : st.size}:${st.mtimeNs}:${st.ino}`; if (e.isDirectory()) di(f); } };
  if (fs.existsSync(thuMuc)) di(thuMuc);
  return o;
}
const giongAnh = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const NHAT_KY_APP = /^\.doc-lab\/(server|app)\.log$/;
const trangThai = () => fetch(`${URL_MC}api/status`, { headers: { 'X-DocLab': '1' }, signal: AbortSignal.timeout(1500) }).then(r => r.json(), () => null);
async function tatMayChu() { for (let k = 0; k < 3; k++) { const tt = await trangThai(); if (!song(tt?.pid)) return; process.kill(tt.pid); await cho(async () => !(await trangThai()), 6000, 'máy chủ thử đã tắt').catch(() => {}); } }
// Một máy giả mới: thư mục nhà trống (có hoặc không có Claude Code), trạng thái của các lệnh giả về lúc đầu.
async function mayMoi({ claude = true } = {}) {
  await tatMayChu();
  fs.rmSync(nha, { recursive: true, force: true }); fs.mkdirSync(nha, { recursive: true });
  xoaNK(); for (const f of fs.readdirSync(gia)) fs.rmSync(path.join(gia, f), { recursive: true, force: true });
  kichBan(KB); dohTra = ['203.0.113.10']; ngoaiTra = null; ngoaiNhan.length = 0; dohHoi.length = 0;
  if (claude) { fs.mkdirSync(path.join(nha, '.claude')); fs.writeFileSync(path.join(nha, '.claude.json'), '{}\n'); }
}
const dong = r => r.ra.trimEnd().split('\n'), coDong = (r, mau) => dong(r).some(d => mau.test(d));
let r, j, anh;
// Bộ thử hỏng giữa chừng (một lỗi không lường trước): báo thành một dòng HỎNG, tắt máy chủ thử đang chạy, rồi thoát với mã 1.
process.on('uncaughtException', async e => { console.log(`  HỎNG: bộ thử dừng giữa chừng → ${e?.stack || e}\n  (thư mục thử được giữ lại để xem: ${goc})`); await tatMayChu().catch(() => {}); process.exit(1); });

/* 1) Từ chối trước khi làm bất cứ việc gì */
await mayMoi();
anh = chup(nha);
// Windows: bộ cài chạy mọi lệnh ở đó, máy chính cũng như máy phụ (cong-cu/thu-windows.mjs thử phần đó). Ở đây chỉ xem rằng trên một
// máy Windows chưa cài, các lệnh cần một bản cài dừng với mã 5, --xem chỉ kể việc, và không lệnh nào ghi gì. Hệ khác (macOS): mã 3.
r = await cai(['tailscale'], { DOCLAB_THU_HE: 'darwin' });
const rMac = await cai(['noi', 'may-chinh'], { DOCLAB_THU_HE: 'darwin' });
kiem('macOS: lệnh nào của bộ cài cũng dừng với mã 3, nói bộ cài chạy trên Linux và Windows; không ghi gì và không gọi lệnh nào', [r, rMac].every(k => k.ma === 3 && /^dừng: Bộ cài DOC\.LAB chạy trên Linux và Windows\. Hệ điều hành này chưa được hỗ trợ\. Chưa có gì được ghi lên máy\.\n$/.test(k.ra)) && giongAnh(chup(nha), anh) && nhatKy().length === 0, r.ra + r.loi + rMac.ra);
const maWin = [];
for (const ts of [['go'], ['tailscale'], ['nhieu-may'], ['--xem'], ['kiem', '--xem']]) { const k = await cai(ts, { DOCLAB_THU_HE: 'win32' }); maWin.push(k.ma); }
kiem('Windows, máy chưa cài: go, tailscale, nhieu-may dừng với mã 5; --xem chỉ kể việc (mã 0); kiem báo thiếu (mã 1); không ghi gì', JSON.stringify(maWin) === '[5,5,5,0,1]' && giongAnh(chup(nha), anh), maWin);
xoaNK();
const maSai = [];
for (const ts of [['--thu-muc', path.join(goc, 'khong-co')], ['--them-skill', 'khong-co'], ['--them-skill', '../app'], ['--ho-so', path.join(goc, 'khong-co')], ['--la'], ['--thu-muc'], ['kiem', 'go']]) maSai.push((await cai(ts)).ma);
kiem('tham số sai (thư mục không có, skill không có, tên skill có dấu chấm, cờ lạ, cờ thiếu giá trị, hai lệnh cùng lúc): mã 2, không ghi gì', maSai.every(m => m === 2) && giongAnh(chup(nha), anh) && nhatKy().length === 0, maSai);
r = await cai(['--help']);
kiem('--help: in cách dùng, không còn dấu chú thích, không ghi gì', r.ma === 0 && /node cai-dat\.mjs tailscale/.test(r.ra) && /--them-skill <tên>/.test(r.ra) && /Mã thoát: 0 xong/.test(r.ra) && dong(r).every(d => !d.startsWith('//')) && giongAnh(chup(nha), anh), r.ra);

/* 2) --xem trên máy chưa cài: liệt kê việc sẽ làm, không ghi gì */
const hoSoA = path.join(nha, '.claude'), hoSoB = path.join(nha, '.claude-b'), hoSoC = path.join(nha, '.claude-c'), envB = { CLAUDE_CONFIG_DIR: hoSoB };
fs.mkdirSync(hoSoB); fs.writeFileSync(path.join(hoSoB, '.claude.json'), '{}\n'); fs.mkdirSync(hoSoC);   // hồ sơ C chưa có file cấu hình
const THAM_SO = ['--thu-muc', ngoai, '--them-skill', 'spec-truoc-plan-sau', '--ho-so', hoSoC];
xoaNK(); anh = chup(nha);
r = await cai(['--xem', ...THAM_SO], envB);
kiem('--xem trên máy chưa cài: mã 0, mỗi việc một dòng "sẽ làm", dòng cuối nói chưa đổi gì', r.ma === 0 && ['lệnh doc-lab (~/.local/bin/doc-lab) (chưa có)', 'mục DOC.LAB trong menu ứng dụng', 'biểu tượng', 'luật cửa sổ KWin', 'skill doc-lab (~/.claude/skills/doc-lab)', 'skill spec-truoc-plan-sau', 'máy chủ MCP doc-lab cho Claude Code, hồ sơ ~/.claude (chưa đăng ký)', 'bản kê cài đặt'].every(t => dong(r).some(d => d.startsWith(`sẽ làm: ${t}`))) && !coDong(r, /^(xong|lỗi|đã có):/) && dong(r).at(-1) === 'Chỉ xem: chưa có gì trên máy bị đổi.', r.ra + r.loi);
kiem('--xem không ghi gì vào thư mục nhà', giongAnh(chup(nha), anh));
kiem('--xem chỉ gọi lệnh đọc; hồ sơ chưa có file cấu hình thì không hỏi lệnh claude (lệnh đó sẽ tự tạo file)', nhatKy().length > 0 && nhatKy().every(chiDoc) && goiGia('claude').length === 2 && !goiGia('claude').some(g => g.cfg === hoSoC) && !fs.existsSync(path.join(hoSoC, '.claude.json')), nhatKy());

/* 3) Cài lần đầu */
// Hồ sơ B đã có settings.json của người dùng: một hook Stop khác, một khoá khác, thụt dòng 4 dấu cách. Chúng phải còn nguyên.
const HOOK_NGUOI = { matcher: '', hooks: [{ type: 'command', command: 'echo cua-nguoi-dung' }] }, CD_B = path.join(hoSoB, 'settings.json');
fs.writeFileSync(CD_B, JSON.stringify({ model: 'opus', hooks: { Stop: [HOOK_NGUOI], PreToolUse: [] } }, null, 4) + '\n');
// Hồ sơ B cũng đã có CLAUDE.md của người dùng: chữ đó phải còn nguyên, khối luật của DOC.LAB nằm sau nó.
const LUAT_B = path.join(hoSoB, 'CLAUDE.md'), CHU_B = '# Luật của người dùng\n\n- Viết tiếng Việt.\n'; fs.writeFileSync(LUAT_B, CHU_B);
const coKhoi = f => { const c = doc(f); return c.split('<!-- DOC.LAB: bắt đầu.').length === 2 && c.includes('# DOC.LAB: bản viết dài đưa lên trang') && c.trimEnd().endsWith('<!-- DOC.LAB: hết -->'); };
const HOOK_DL = `'${NODE_GIA}' '${path.join(GOC, 'app', 'cho-gui.mjs')}'`, hookDL = h => (docJSON(path.join(h, 'settings.json')).hooks?.Stop || []).filter(e => e.hooks?.some(x => x.command === HOOK_DL));
xoaNK();
r = await cai(THAM_SO, envB);
kiem('cài lần đầu: mã 0, mỗi việc một dòng "xong", không dòng lỗi', r.ma === 0 && dong(r).filter(d => d.startsWith('xong: ')).length === 20 && !coDong(r, /^(lỗi|sẽ làm|thiếu|dừng):/) && dong(r).some(d => d.startsWith(`Đã cài DOC.LAB ${BAN}.`)), r.ra + r.loi);
kiem('luật dùng DOC.LAB: mỗi hồ sơ có đúng một khối trong CLAUDE.md; hồ sơ chưa có file thì file chỉ có khối đó; chữ có sẵn của người dùng còn nguyên ở đầu file, cách khối một dòng trống; bản kê nhớ cả ba hồ sơ', [hoSoA, hoSoB, hoSoC].every(h => coKhoi(path.join(h, 'CLAUDE.md'))) && doc(LUAT_B).startsWith(CHU_B + '\n<!-- DOC.LAB: bắt đầu.') && doc(path.join(hoSoA, 'CLAUDE.md')).startsWith('<!-- DOC.LAB: bắt đầu.') && docJSON(KE).luat?.length === 3, [doc(LUAT_B).slice(0, 200), docJSON(KE).luat]);
const boc = doc(LENH);
kiem('lệnh ~/.local/bin/doc-lab: chạy được (755), ghi rõ là do bộ cài sinh ra, trỏ tới thư mục app', quyen(LENH) === 0o755 && boc.startsWith('#!/usr/bin/env bash\n') && /File do bộ cài sinh ra \(doc-lab-cai-dat\)/.test(boc) && boc.includes(`\nAPP='${GOC}'\n`) && boc.trimEnd().endsWith('exec "$APP/bin/doc-lab" "$@"'), boc);
kiem('lệnh bọc ghi đường dẫn Node như PATH đang có (lối tắt), không lần ra file thật', boc.includes(`\nNODE_SAN='${NODE_GIA}'`) && !boc.includes(fs.realpathSync(NODE_GIA)) && boc.includes('DOCLAB_NODE="${DOCLAB_NODE:-$NODE_SAN}"'), boc);
kiem('lệnh bọc đặt thư mục dự án: thư mục nhà và thư mục thêm bằng --thu-muc; biến của người gọi vẫn thắng', boc.includes(`\nTHU_MUC="$HOME"':${ngoai}'`) && boc.includes('DOCLAB_ROOTS="${DOCLAB_ROOTS:-$THU_MUC}"'), boc);
kiem('~/.local/bin chưa nằm trong PATH: có dòng lưu ý kèm cách thêm', coDong(r, /^lưu ý: ~\/\.local\/bin chưa nằm trong PATH.*export PATH="\$HOME\/\.local\/bin:\$PATH"/), r.ra);
kiem('mục trong menu ứng dụng và biểu tượng', doc(MUC) === `[Desktop Entry]\nType=Application\nName=DOC.LAB\nGenericName=Work pages\nComment=Trang làm việc: AI viết trang, bạn đọc, chọn phương án, hỏi và góp ý ngay cạnh đoạn chữ\nExec=${LENH}\nIcon=doc-lab\nTerminal=false\nCategories=Office;\nKeywords=doc;trang;spec;plan;hỏi;góp ý;mcp;\nStartupWMClass=DOC.LAB\n` && byte(HINH).equals(byte(path.join(GOC, 'ui/icon.svg'))), doc(MUC));
kiem('làm mới bộ nhớ đệm của menu sau khi ghi', goiGia('update-desktop-database')[0]?.ts.join() === path.dirname(MUC) && goiGia('kbuildsycoca6').length === 1, nhatKy().filter(g => /desktop|sycoca/.test(g.ten)));
const kw = doc(KWIN);
kiem('luật cửa sổ KWin: nhóm doc-lab-cua-so đủ khoá, có trong danh sách luật theo cả hai kiểu, và KWin được bảo nạp lại', /\[doc-lab-cua-so\]\n/.test(kw) && kw.includes('\ndesktopfile=doc-lab\n') && kw.includes('\ndesktopfilerule=2\n') && kw.includes('\ntitle=DOC\\\\.LAB$\n') && kw.includes('\nwmclass=com\\\\.google\\\\.[Cc]hrome\n') && kw.includes('\nwmclasscomplete=false\n') && kw.includes('Order=doc-lab-cua-so\n') && kw.includes('rules=doc-lab-cua-so\n') && kw.includes('count=1\n') && goiGia('kwriteconfig6').every(g => g.ts.slice(0, 2).join(' ') === '--file kwinrulesrc') && goiGia('qdbus-qt6')[0]?.ts.join(' ') === 'org.kde.KWin /KWin reconfigure', kw);
const giongNguon = (thuMuc, s) => byte(path.join(thuMuc, 'skills', s, 'SKILL.md')).length > 0 && byte(path.join(thuMuc, 'skills', s, 'SKILL.md')).equals(byte(path.join(GOC, 'skill', s, 'SKILL.md')));
kiem('skill doc-lab và skill thêm được chép vào cả ba hồ sơ', [hoSoA, hoSoB, hoSoC].every(h => giongNguon(h, 'doc-lab') && giongNguon(h, 'spec-truoc-plan-sau')));
const dangKy = h => docJSON(path.join(h === hoSoA ? nha : h, '.claude.json')).mcpServers?.['doc-lab'];
kiem('máy chủ MCP được đăng ký ở cả ba hồ sơ với dòng lệnh "<lệnh bọc> mcp"', [hoSoA, hoSoB, hoSoC].every(h => dangKy(h)?.command === LENH && dangKy(h).args.join() === 'mcp'), [hoSoA, hoSoB, hoSoC].map(dangKy));
const them = goiGia('claude', /^mcp add /);
kiem('lệnh đăng ký đúng như đã định; hồ sơ mặc định được gọi KHÔNG kèm CLAUDE_CONFIG_DIR, hồ sơ khác thì kèm thư mục của nó', them.length === 3 && them.every(g => g.ts.join(' ') === `mcp add --scope user doc-lab -- ${LENH} mcp`) && them.map(g => g.cfg).join() === [null, hoSoC, hoSoB].join(), them);
kiem('hook Stop của DOC.LAB (Node và app/cho-gui.mjs, asyncRewake) có đúng một lần trong settings.json của cả ba hồ sơ; ở hồ sơ B, hook của người dùng, các khoá khác và cách thụt dòng 4 dấu cách còn nguyên', [hoSoA, hoSoB, hoSoC].every(h => hookDL(h).length === 1 && JSON.stringify(hookDL(h)[0]) === JSON.stringify({ hooks: [{ type: 'command', command: HOOK_DL, asyncRewake: true }] }))
  && JSON.stringify(docJSON(CD_B)) === JSON.stringify({ model: 'opus', hooks: { Stop: [HOOK_NGUOI, { hooks: [{ type: 'command', command: HOOK_DL, asyncRewake: true }] }], PreToolUse: [] } }) && doc(CD_B).startsWith('{\n    "model"') && coDong(r, new RegExp(`^xong: hook đánh thức phiên khi chủ dự án bấm "Gửi cho AI", hồ sơ ~/\\.claude-b \\(~/\\.claude-b/settings\\.json\\)$`)), [doc(CD_B), r.ra]);
const ke1 = docJSON(KE), chuKe = doc(KE);
kiem('bản kê: nơi đặt app, bản, thiết lập, mọi đường dẫn đã ghi, các hồ sơ đã đăng ký; không có khoá hay link', ke1.app === GOC && ke1.version === BAN && ke1.thietLap?.thuMuc.join() === ngoai && ke1.thietLap.themSkill.join() === 'spec-truoc-plan-sau' && ke1.thietLap.hoSo.join() === [hoSoA, hoSoC, hoSoB].join() && ke1.thietLap.node === NODE_GIA
  && ke1.tep.length === 9 && [LENH, MUC, HINH, path.join(hoSoA, 'skills/doc-lab'), path.join(hoSoB, 'skills/spec-truoc-plan-sau')].every(f => ke1.tep.includes(f)) && ke1.mcp.join() === [hoSoA, hoSoC, hoSoB].join() && Object.keys(ke1.hook || {}).join() === [hoSoA, hoSoC, hoSoB].join() && Object.values(ke1.hook).every(l => l === HOOK_DL) && ke1.kwin === true && ke1.xa === false && !/k=|https?:/.test(chuKe), chuKe);

/* 4) Lệnh bọc chạy thật */
const envKhongNode = { PATH: duongDan({ node: false }) };
r = await dl(['--help'], envKhongNode);
kiem('lệnh bọc chạy được: doc-lab --help in cách dùng của lệnh thật, có lệnh cai-dat', r.ma === 0 && /doc-lab cai-dat \.\.\./.test(r.ra) && /doc-lab xa khoa-moi/.test(r.ra) && r.ra.trim().endsWith('~/.t3/tools/cloudflared.'), r.ra + r.loi);
r = await dl(['goi', 'status', '{}'], envKhongNode); j = jp(r.ra);
kiem('PATH không có node: lệnh bọc dùng Node đã ghi; công cụ báo đúng bản, và dự án được nằm ở thư mục nhà cùng thư mục thêm', r.ma === 0 && j.version === BAN && JSON.stringify(j.mayUse) === JSON.stringify([nha, ngoai]) && j.viewer?.running === false, r.ra + r.loi);
r = await dl(['goi', 'status', '{}'], { DOCLAB_ROOTS: path.join(goc, 'x') });
kiem('biến DOCLAB_ROOTS của người gọi thắng thiết lập trong lệnh bọc', jp(r.ra).mayUse?.join() === path.join(goc, 'x'), r.ra + r.loi);
r = await dl(['goi', 'list_jobs', JSON.stringify({ project: ngoai })]); const r2 = await dl(['goi', 'list_jobs', JSON.stringify({ project: goc })]);
kiem('dự án ở thư mục thêm thì công cụ nhận, ở thư mục khác ngoài nhà thì từ chối', r.ma === 0 && r2.ma === 1 && /outside the folders/.test(r2.loi), r.loi + r2.loi);
const lenhLac = path.join(goc, 'lenh-lac');
fs.writeFileSync(lenhLac, boc.replace(/^APP=.*$/m, `APP='${path.join(goc, 'app-da-doi')}'`), { mode: 0o755 });
r = await chay(lenhLac, ['status'], ENV);
kiem('thư mục app không còn: lệnh bọc nói rõ và chỉ cách cài lại, mã 1', r.ma === 1 && /không thấy app ở .*app-da-doi/.test(r.loi) && /node cai-dat\.mjs/.test(r.loi), r.ra + r.loi);

/* 5) Chạy lại: không đổi file nào, lựa chọn cũ được nhớ */
xoaNK(); anh = chup(nha);
r = await cai();   // không tham số, không có biến CLAUDE_CONFIG_DIR: mọi lựa chọn lấy từ bản kê
kiem('chạy lại không tham số: mọi việc "đã có", không dòng xong, sẽ làm hay lỗi nào', r.ma === 0 && dong(r).filter(d => d.startsWith('đã có: ')).length === 20 && !coDong(r, /^(xong|sẽ làm|lỗi|thiếu|dừng):/), r.ra + r.loi);
kiem('chạy lại không đổi file nào trong thư mục nhà', giongAnh(chup(nha), anh));
kiem('chạy lại chỉ gọi lệnh đọc, và vẫn xét đủ ba hồ sơ đã nhớ', nhatKy().every(chiDoc) && goiGia('claude').length === 3, nhatKy());
// settings.json của một hồ sơ hỏng (không phải JSON): bộ cài không ghi đè nó, báo lỗi kèm việc phải làm; sửa xong thì chạy lại là xong.
{
  const CD_C = path.join(hoSoC, 'settings.json'), cdC = byte(CD_C), hong1 = '{ "model": "opus", }\n';
  fs.writeFileSync(CD_C, hong1);
  const y = await cai([], envB), yk = await cai(['kiem'], envB), hongSau = doc(CD_C);
  fs.writeFileSync(CD_C, cdC); const y2 = await cai([], envB);
  kiem('settings.json không phải JSON: không bị ghi đè; cài báo một dòng lỗi nói sửa file đó (mã 1), kiem báo thiếu; sửa xong chạy lại thì hook có lại và không gì khác bị ghi', y.ma === 1 && coDong(y, /^lỗi: hook đánh thức phiên .* hồ sơ ~\/\.claude-c .*settings\.json không phải JSON hợp lệ .*bộ cài không ghi đè file đó\. Sửa nó cho đúng JSON/) && hongSau === hong1 && yk.ma === 1 && coDong(yk, /^thiếu: hook đánh thức phiên .*hồ sơ ~\/\.claude-c/) && y2.ma === 0 && dong(y2).filter(d => d.startsWith('xong: ')).length === 0 && hookDL(hoSoC).length === 1, [y.ra, yk.ra, y2.ra]);
  anh = chup(nha);
}
r = await cai(['kiem']);
kiem('kiem trên máy cài đủ: mã 0, lệnh chạy được từ đầu tới cuối và công cụ báo đúng bản; không ghi gì', r.ma === 0 && coDong(r, /^đã có: lệnh doc-lab chạy được$/) && dong(r).includes(`đã có: công cụ trả lời, và báo đúng bản ${BAN}`) && dong(r).at(-1) === `Bản cài DOC.LAB ${BAN} đủ và chạy được.` && !coDong(r, /^thiếu:/) && giongAnh(chup(nha), anh), r.ra + r.loi);
const ngoai2 = path.join(goc, 'du-an-ngoai-2'); fs.mkdirSync(ngoai2);
r = await cai(['--thu-muc', ngoai2]);
kiem('thêm một thư mục ở lần chạy sau: nó được cộng vào, thư mục cũ vẫn còn; chỉ lệnh bọc và bản kê được ghi lại', r.ma === 0 && doc(LENH).includes(`\nTHU_MUC="$HOME"':${ngoai}:${ngoai2}'`) && docJSON(KE).thietLap?.thuMuc.join() === [ngoai, ngoai2].join() && dong(r).filter(d => d.startsWith('xong: ')).length === 2 && coDong(r, /^xong: lệnh doc-lab/) && coDong(r, /^xong: bản kê cài đặt/), r.ra + r.loi);

/* 6) kiem nêu tên thứ bị thiếu; cài lại thì bù đúng thứ đó */
fs.rmSync(HINH); fs.rmSync(path.join(hoSoA, 'skills/doc-lab/SKILL.md'));
r = await cai(['kiem']);
kiem('kiem khi mất biểu tượng và một file skill: mã khác 0, mỗi thứ thiếu một dòng nêu tên', r.ma === 1 && coDong(r, /^thiếu: biểu tượng \(~\/\.local\/share\/icons\/hicolor\/scalable\/apps\/doc-lab\.svg\) \(chưa có\)$/) && coDong(r, /^thiếu: skill doc-lab \(~\/\.claude\/skills\/doc-lab\) \(khác bản trong app\)$/) && dong(r).filter(d => d.startsWith('thiếu: ')).length === 2 && /^Thiếu 2 thứ\./.test(dong(r).at(-1)) && !fs.existsSync(HINH), r.ra + r.loi);
r = await cai(['--xem']);
kiem('--xem lúc đó: đúng hai việc sẽ làm; bản kê không bị kể là phải ghi lại, vì sau khi bù nó vẫn như cũ', r.ma === 0 && dong(r).filter(d => d.startsWith('sẽ làm: ')).join(' | ') === 'sẽ làm: biểu tượng (~/.local/share/icons/hicolor/scalable/apps/doc-lab.svg) (chưa có) | sẽ làm: skill doc-lab (~/.claude/skills/doc-lab) (khác bản trong app)' && coDong(r, /^đã có: bản kê cài đặt/) && !fs.existsSync(HINH), r.ra + r.loi);
r = await cai();
kiem('cài lại sau đó: chỉ hai thứ thiếu được làm, rồi kiem đạt', r.ma === 0 && dong(r).filter(d => d.startsWith('xong: ')).length === 2 && coDong(r, /^xong: biểu tượng/) && coDong(r, /^xong: skill doc-lab \(~\/\.claude\/skills\/doc-lab\)$/) && (await cai(['kiem'])).ma === 0, r.ra + r.loi);

/* 7) Lệnh tailscale: mỗi chỗ phải dừng có mã thoát riêng, nói phải làm gì, và chưa đổi gì trên máy */
const tepFunnel = path.join(gia, 'funnel.json'), HP = `${TEN}:443`;
const chuaDung = async () => !co(TEP_XA) && !co(DON_VI) && !(await trangThai());
async function dungO(ten, kb, ma, mau, envThem = {}, themDK = () => true) {
  kichBan({ ...KB, ...kb }); xoaNK();
  const y = await cai(['tailscale'], envThem);
  kiem(ten, y.ma === ma && dong(y).some(d => d.startsWith(ma === 1 ? 'lỗi: ' : 'dừng: ')) && mau.test(y.ra) && !/[?&]k=/.test(y.ra + y.loi) && await chuaDung() && goiGia('sudo').length === 0 && themDK(y), y.ra + y.loi);
  return y;
}
await dungO('máy chưa có lệnh tailscale: mã 10, chỉ chỗ tải và lệnh đăng nhập', {}, 10, /Máy chưa có Tailscale\..*https:\/\/tailscale\.com\/download\/linux.*sudo tailscale up.*chạy lại: doc-lab cai-dat tailscale/, { PATH: duongDan({ bo: ['tailscale'] }) });
await dungO('tailscaled không chạy: mã 11, kèm lời của chính Tailscale', { tailscale: 'khong-chay' }, 11, /chưa chạy hoặc chưa đăng nhập \(failed to connect to local tailscaled.*sudo tailscale up/);
await dungO('Tailscale chưa đăng nhập: mã 11, nêu trạng thái', { trangThai: 'NeedsLogin' }, 11, /chưa chạy hoặc chưa đăng nhập \(trạng thái NeedsLogin\)/);
await dungO('mạng chưa bật chứng chỉ HTTPS: mã 12, chỉ đúng trang quản trị; chưa gọi lệnh nối Funnel', { quyen: [] }, 12, /chưa bật chứng chỉ HTTPS.*https:\/\/login\.tailscale\.com\/admin\/dns.*Enable HTTPS/, {}, () => goiGia('tailscale', /funnel --bg/).length === 0);
let luc = Date.now();
r = await dungO('mạng chưa bật Funnel: mã 13, chuyển lại đúng link Tailscale in ra', { quyen: ['https'], funnel: 'chua-bat' }, 13, /chưa cho máy dùng Funnel.*\(link do Tailscale in ra\).*\n {2}https:\/\/login\.tailscale\.com\/f\/funnel\?node=nGiaLapCNTRL$/m);
const pidCho = +doc(path.join(gia, 'funnel-cho.pid'));
kiem('lệnh tailscale đứng chờ người dùng bấm link: bộ cài không chờ theo (xong trong vài giây) và không để lệnh đó chạy lại phía sau', Date.now() - luc < 9000 && pidCho > 1 && await cho(() => !song(pidCho), 3000, 'lệnh tailscale giả đã dừng').then(() => true, () => false), Date.now() - luc);
await dungO('nối Funnel cần quyền quản trị: mã 14, in đúng một lệnh sudo để người dùng chạy; bộ cài không tự gọi sudo', { funnel: 'can-quyen' }, 14, /cần quyền quản trị của máy, và bộ cài không tự gọi sudo\..*\n {2}sudo tailscale funnel --bg 8170$/m);
await dungO('lệnh nối Funnel hỏng kiểu khác: mã 1, kèm lời của Tailscale', { funnel: 'hong' }, 1, /không nối được\. Tailscale nói: error: the serve config could not be saved/);
const khac1 = JSON.stringify({ TCP: { 443: { HTTPS: true } }, Web: { [HP]: { Handlers: { '/': { Proxy: 'http://127.0.0.1:3000' } } } }, AllowFunnel: { [HP]: true } });
fs.writeFileSync(tepFunnel, khac1);
await dungO('cổng 443 đang nối tới một app khác: mã 15, không ghi đè, không gọi lệnh nối Funnel', {}, 15, /Cổng 443 của may-thu\.mang-thu\.ts\.net đang phục vụ thứ khác \(\/ → http:\/\/127\.0\.0\.1:3000\); bộ cài không ghi đè/, {}, () => goiGia('tailscale', /funnel --bg/).length === 0 && doc(tepFunnel) === khac1);
fs.writeFileSync(tepFunnel, JSON.stringify({ TCP: { 443: { TCPForward: '127.0.0.1:22' } } }));
await dungO('cổng 443 đang chuyển tiếp TCP: mã 15', {}, 15, /đang phục vụ thứ khác \(chuyển tiếp TCP tới 127\.0\.0\.1:22\)/, {}, () => goiGia('tailscale', /funnel --bg/).length === 0);

/* 8) Lệnh tailscale: xem trước, rồi chạy thật tới khi có link */
// Lúc đầu cổng 443 mới nối trong mạng Tailscale tới cổng của app (tailscale serve), chưa mở ra Internet: đó không phải "thứ khác".
fs.writeFileSync(tepFunnel, JSON.stringify({ TCP: { 443: { HTTPS: true } }, Web: { [HP]: { Handlers: { '/': { Proxy: `http://127.0.0.1:${CONG}` } } } } }));
kichBan(KB); xoaNK(); anh = chup(nha); dohHoi.length = 0;
r = await cai(['tailscale', '--xem']);
kiem('tailscale --xem trên máy chưa đặt: liệt kê từng việc sẽ làm, không in link, không ghi gì, không gửi yêu cầu nào ra ngoài', r.ma === 0 && coDong(r, /^đã có: Tailscale đang chạy và đã đăng nhập; mạng đã bật chứng chỉ HTTPS; tên máy trên Internet là may-thu\.mang-thu\.ts\.net$/) && coDong(r, /^sẽ làm: Funnel nối https:\/\/may-thu\.mang-thu\.ts\.net tới cổng 8170 của app: tailscale funnel --bg 8170 /)
  && coDong(r, /^sẽ làm: file dịch vụ \(~\/\.config\/systemd\/user\/doc-lab\.service\) \(chưa có\)$/) && coDong(r, /^sẽ làm: dịch vụ doc-lab giữ máy chủ chạy, và tự bật khi máy khởi động \(dịch vụ chưa chạy\)$/) && coDong(r, new RegExp(`^sẽ làm: dịch vụ chạy từ lúc máy khởi động, chưa cần ai đăng nhập \\(linger\\): loginctl enable-linger ${NGUOI}$`)) && coDong(r, /^sẽ làm: địa chỉ cố định may-thu\.mang-thu\.ts\.net \(chưa đặt hoặc đang tắt\)$/) && coDong(r, /^sẽ làm: kiểm từ Internet/)
  && !/[?&]k=|dl_k/.test(r.ra + r.loi) && giongAnh(chup(nha), anh) && nhatKy().every(chiDoc) && ngoaiNhan.length === 0 && dohHoi.length === 0 && await chuaDung(), r.ra + r.loi);
xoaNK();
r = await cai(['tailscale']);
const link = dong(r).at(-2) || '', khoa = link.split('?k=')[1] || 'chua-co-khoa';
kiem('tailscale chạy thật: mã 0; hai dòng cuối là link có khoá và lời dặn, đúng như lệnh doc-lab xa in', r.ma === 0 && r.loi === '' && /^https:\/\/may-thu\.mang-thu\.ts\.net\/\?k=[A-Za-z0-9_-]{43}$/.test(link) && dong(r).at(-1) === 'Địa chỉ cố định: link giữ nguyên qua các lần khởi động lại và không tự tắt. Tắt: doc-lab xa tat. Đổi khoá, link cũ hết dùng được: doc-lab xa khoa-moi', r.ra + r.loi);
kiem('từng bước in một dòng "xong"', ['Funnel nối https://may-thu.mang-thu.ts.net tới cổng 8170 của app', 'file dịch vụ (~/.config/systemd/user/doc-lab.service)', 'dịch vụ doc-lab giữ máy chủ chạy, và tự bật khi máy khởi động', 'dịch vụ chạy từ lúc máy khởi động, chưa cần ai đăng nhập (linger)', 'địa chỉ cố định may-thu.mang-thu.ts.net'].every(t => dong(r).includes(`xong: ${t}`)) && !coDong(r, /^(lỗi|dừng|sẽ làm):/), r.ra);
const moiFile = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? moiFile(path.join(d, e.name)) : e.isFile() ? [path.join(d, e.name)] : []));
kiem('khoá chỉ hiện đúng một lần, ở dòng link; không có trong bản kê, trong tham số của lệnh nào, hay trong file nào ngoài xa.json', khoa.length === 43 && r.ra.split(khoa).length === 2 && !doc(KE).includes(khoa) && !JSON.stringify(nhatKy()).includes(khoa) && moiFile(nha).filter(f => byte(f).includes(khoa)).join() === TEP_XA && quyen(TEP_XA) === 0o600, moiFile(nha).filter(f => byte(f).includes(khoa)));
kiem('file dịch vụ đúng nội dung đã định, và được systemd nạp rồi bật một lần', doc(DON_VI) === '[Unit]\nDescription=DOC.LAB: máy chủ của app, giữ cho link mở từ xa ở địa chỉ cố định luôn vào được\nStartLimitIntervalSec=300\nStartLimitBurst=6\n\n[Service]\nExecStart=%h/.local/bin/doc-lab may-chu\nRestart=on-failure\nRestartSec=10\n\n[Install]\nWantedBy=default.target\n' && goiGia('systemctl', /daemon-reload/).length === 1 && goiGia('systemctl', /^--user enable --now doc-lab$/).length === 1, goiGia('systemctl'));
kiem('các lệnh làm đổi máy được gọi đúng một lần mỗi lệnh, không qua sudo', goiGia('tailscale', /^funnel --bg 8170$/).length === 1 && goiGia('loginctl', new RegExp(`^--no-ask-password enable-linger ${NGUOI}$`)).length === 1 && goiGia('sudo').length === 0 && docJSON(tepFunnel).AllowFunnel?.[HP] === true, nhatKy().filter(g => !chiDoc(g)));
let tt1 = await trangThai(); const sd1 = docJSON(path.join(gia, 'systemd.json'));
kiem('máy chủ do dịch vụ giữ (cùng số tiến trình), địa chỉ cố định đang bật ở đúng tên máy', song(tt1?.pid) && tt1.pid === sd1.pid && sd1.enabled === true && tt1.remote?.on === true && tt1.remote.kept === true && tt1.remote.host === TEN && tt1.version === BAN, [tt1, sd1]);
kiem('kiểm từ Internet: hỏi DNS-qua-HTTPS đúng tên, rồi nối tới địa chỉ đó với SNI và Host là tên máy; lần đầu không khoá, lần sau khoá đi trong cookie', coDong(r, /^xong: từ Internet vào được: không có khoá thì bị từ chối, có khoá thì vào tới app \(PHÉP THỬ: yêu cầu được nối tới 127\.0\.0\.1:\d+, không phải địa chỉ công khai\)$/)
  && dohHoi.join() === `/resolve ${TEN} A application/dns-json` && ngoaiNhan.length === 2 && ngoaiNhan.every(y => y.sni === TEN && y.host === TEN && y.url === '/') && ngoaiNhan[0].cookie === null && ngoaiNhan[1].cookie === `dl_k=${khoa}`, [dohHoi, ngoaiNhan.map(y => ({ ...y, cookie: y.cookie && 'có' }))]);
const ke2 = docJSON(KE);
kiem('bản kê ghi thêm file dịch vụ và việc đã đặt đọc từ xa; phần còn lại giữ nguyên', ke2.xa === true && ke2.tep?.at(-1) === DON_VI && ke2.tep.length === 10 && JSON.stringify(ke2.thietLap) === JSON.stringify(ke1.thietLap && { ...ke1.thietLap, thuMuc: [ngoai, ngoai2] }) && ke2.mcp?.length === 3, ke2);
r = await cai(['kiem']);
kiem('kiem sau khi đặt đọc từ xa: xét thêm file dịch vụ và dịch vụ đang chạy; mã 0, không in khoá', r.ma === 0 && coDong(r, /^đã có: file dịch vụ giữ máy chủ chạy/) && coDong(r, /^đã có: dịch vụ doc-lab đang chạy và tự bật khi máy khởi động$/) && !r.ra.includes(khoa) && !/[?&]k=/.test(r.ra + r.loi), r.ra + r.loi);

/* 9) Chạy lại trên máy đã đặt xong: không đổi gì, link cũ giữ nguyên */
const xaTruoc = byte(TEP_XA), stXa = stt(TEP_XA);
const yNguyen = async () => { const st = stt(TEP_XA), tt = await trangThai(); return xaTruoc.length > 0 && byte(TEP_XA).equals(xaTruoc) && st.ino === stXa.ino && st.mtimeNs === stXa.mtimeNs && tt?.pid === tt1?.pid && tt?.remote?.since === tt1?.remote?.since; };
const BUOC_XA = ['Tailscale đang chạy', 'Funnel nối', 'file dịch vụ', 'dịch vụ doc-lab giữ máy chủ chạy', 'dịch vụ chạy từ lúc máy khởi động', 'địa chỉ cố định'];
xoaNK(); ngoaiNhan.length = 0;
r = await cai(['tailscale']);
kiem('tailscale chạy lại: mọi bước "đã có", in lại đúng link cũ', r.ma === 0 && dong(r).at(-2) === link && BUOC_XA.every(t => dong(r).some(d => d.startsWith(`đã có: ${t}`))) && dong(r).filter(d => /^(xong|lỗi|dừng|sẽ làm|lưu ý):/.test(d)).join() === dong(r).filter(d => d.startsWith('xong: từ Internet vào được')).join(), r.ra + r.loi);
kiem('… xa.json nguyên từng byte và không bị ghi lại (cùng inode, cùng giờ sửa); máy chủ không khởi động lại; mở từ xa không tắt rồi bật', await yNguyen());
kiem('… chỉ gọi lệnh đọc: không nối lại Funnel, không bật hay nạp lại dịch vụ, không đặt lại linger', nhatKy().length > 0 && nhatKy().every(chiDoc), nhatKy().filter(g => !chiDoc(g)));
xoaNK();
r = await dl(['cai-dat', 'tailscale']);
kiem('doc-lab cai-dat tailscale (gọi bộ cài qua lệnh đã cài): cùng kết quả, cùng link, vẫn không đổi gì', r.ma === 0 && dong(r).at(-2) === link && await yNguyen() && nhatKy().every(chiDoc), r.ra + r.loi);
r = await dl(['cai-dat', 'kiem']); const r3 = await dl(['cai-dat', '--help']);
kiem('doc-lab cai-dat kiem và doc-lab cai-dat --help chạy bộ cài của app đã cài', r.ma === 0 && dong(r).at(-1) === `Bản cài DOC.LAB ${BAN} đủ và chạy được.` && r3.ma === 0 && /node cai-dat\.mjs go/.test(r3.ra), r.ra + r.loi + r3.loi);

/* 10) Phép kiểm từ Internet không được nói dối: chỉ báo "vào được" khi yêu cầu thật sự đi tới một địa chỉ Internet */
// Mỗi lượt là một lần chạy lại trên máy đã đặt xong: mã vẫn 0, link vẫn được in, chỉ dòng kết quả kiểm từ ngoài đổi.
async function kiemNgoai(ten, sua, mau, soYeuCau, envThem = {}) {
  dohTra = ['203.0.113.10']; ngoaiTra = null; sua(); ngoaiNhan.length = 0;
  const y = await cai(['tailscale'], envThem);
  kiem(ten, y.ma === 0 && dong(y).filter(d => mau.test(d)).length === 1 && !/từ Internet vào được/.test(y.ra) && ngoaiNhan.length === soYeuCau && dong(y).at(-2) === link && y.ra.split(khoa).length === 2 && !y.loi.includes(khoa), y.ra + y.loi);
}
await kiemNgoai('DNS công khai trả một địa chỉ trong mạng Tailscale: không gọi tới đó, và không báo là vào được', () => { dohTra = ['100.101.102.103']; }, /^lưu ý: chưa kiểm được từ ngoài: DNS công khai trả về 100\.101\.102\.103, không phải một địa chỉ Internet$/, 0);
await kiemNgoai('DNS công khai trả địa chỉ tại máy: cũng không tính', () => { dohTra = ['127.0.0.1']; }, /^lưu ý: chưa kiểm được từ ngoài: DNS công khai trả về 127\.0\.0\.1,/, 0);
await kiemNgoai('DNS công khai trả địa chỉ mạng riêng: cũng không tính', () => { dohTra = ['192.168.1.5', '10.0.0.7', '172.20.0.1', '169.254.1.1']; }, /^lưu ý: chưa kiểm được từ ngoài: DNS công khai trả về 192\.168\.1\.5,/, 0);
await kiemNgoai('DNS công khai chưa có tên này: nói rõ là chưa kiểm được và khi nào nên chạy lại', () => { dohTra = []; }, /^lưu ý: chưa kiểm được từ ngoài: DNS công khai chưa có địa chỉ cho may-thu\.mang-thu\.ts\.net .*chạy lại lệnh này sau ít phút/, 0);
await kiemNgoai('không hỏi được DNS-qua-HTTPS ở cả hai nơi: chưa kiểm được, kèm lý do', () => {}, /^lưu ý: chưa kiểm được từ ngoài: không hỏi được DNS qua HTTPS ở 127\.0\.0\.1:\d+ \(/, 0, { DOCLAB_THU_DOH: `${DOH}/hong,http://127.0.0.1:${congDong}/resolve` });
await kiemNgoai('địa chỉ công khai không nối được: chưa kiểm được, kèm lý do', () => {}, /^lưu ý: chưa kiểm được từ ngoài: không nối được tới địa chỉ công khai của may-thu\.mang-thu\.ts\.net \(ECONNREFUSED\)$/, 0, { DOCLAB_THU_NOI: `127.0.0.1:${congDong}` });
await kiemNgoai('không đưa khoá mà địa chỉ công khai vẫn trả một trang: không phải app đang đứng sau, không báo là vào được', () => { ngoaiTra = () => ({ ma: 200, than: 'trang của ai đó' }); }, /^lưu ý: chưa kiểm được từ ngoài: không đưa khoá mà địa chỉ công khai trả mã 200 kèm nội dung, trong khi app phải trả mã 403 với thân trống$/, 1);
await kiemNgoai('Funnel đã nối nhưng máy chủ của app không trả lời (502): nói đúng điều đó', () => { ngoaiTra = () => ({ ma: 502, than: '' }); }, /^lưu ý: chưa kiểm được từ ngoài: không đưa khoá mà địa chỉ công khai trả mã 502, .*\(mã 502: Funnel đã nối nhưng máy chủ của app không trả lời\)$/, 1);
await kiemNgoai('không khoá thì bị từ chối đúng, nhưng có khoá vẫn không vào được: chưa kiểm được', () => { ngoaiTra = req => (req.headers.cookie ? { ma: 500, than: 'hỏng' } : null); }, /^lưu ý: chưa kiểm được từ ngoài: đưa khoá mà địa chỉ công khai trả mã 500, trong khi app phải trả trang của nó$/, 2);
dohTra = ['100.64.0.9', '203.0.113.10']; ngoaiTra = null; ngoaiNhan.length = 0; dohHoi.length = 0;
r = await cai(['tailscale'], { DOCLAB_THU_DOH: `${DOH}/hong,${DOH}/resolve` });
kiem('nơi hỏi DNS thứ nhất hỏng thì hỏi nơi thứ hai; trong các địa chỉ trả về, chỉ địa chỉ Internet được dùng', r.ma === 0 && coDong(r, /^xong: từ Internet vào được/) && dohHoi.map(d => d.split(' ')[0]).join() === '/hong,/resolve' && ngoaiNhan.length === 2, r.ra + r.loi);
dohTra = ['203.0.113.10']; ngoaiNhan.length = 0; xoaNK(); anh = chup(nha, NHAT_KY_APP);
r = await cai(['tailscale', '--xem']);
kiem('tailscale --xem trên máy đã đặt xong: mọi bước "đã có"; chỉ kiểm nửa không khoá từ Internet; không in link, không ghi gì', r.ma === 0 && BUOC_XA.every(t => dong(r).some(d => d.startsWith(`đã có: ${t}`))) && coDong(r, /^đã có: từ Internet, địa chỉ công khai của may-thu\.mang-thu\.ts\.net trả lời và từ chối khi không có khoá \(nửa có khoá chỉ kiểm ở lần chạy thật\)/)
  && !/[?&]k=/.test(r.ra + r.loi) && !(r.ra + r.loi).includes(khoa) && ngoaiNhan.length === 1 && ngoaiNhan[0].cookie === null && giongAnh(chup(nha, NHAT_KY_APP), anh) && nhatKy().every(chiDoc) && await yNguyen(), r.ra + r.loi);

/* 11) Máy cài tay từ trước khi có bộ cài (lệnh đặt tay, không có bản kê; máy chủ và link từ xa đang chạy): ba lệnh chỉ xem không ghi gì */
// Đây là tình trạng của một máy đang dùng bản 0.2.0. Ba lệnh này là ba lệnh duy nhất được chạy tay trên máy thật.
const keGiu = byte(KE), bocGiu = byte(LENH);
fs.rmSync(KE); fs.writeFileSync(LENH, `#!/bin/sh\n# lệnh đặt tay, không do bộ cài sinh ra\nexec '${path.join(GOC, 'bin/doc-lab')}' "$@"\n`);
xoaNK(); ngoaiNhan.length = 0; anh = chup(nha, NHAT_KY_APP);
r = await cai(['--xem']); const rK = await cai(['kiem']), rT = await cai(['tailscale', '--xem']);
kiem('máy cài tay, --xem: đúng hai việc sẽ làm (dời lệnh đặt tay sang bên cạnh, ghi bản kê); thứ đã đúng chỗ là "đã có"; nhắc thư mục dự án mà thiết lập mới chưa có', r.ma === 0 && dong(r).filter(d => d.startsWith('sẽ làm: ')).length === 2 && coDong(r, /^sẽ làm: lệnh doc-lab .*không do bộ cài sinh ra; nó được dời sang bên cạnh, không bị ghi đè\)$/) && coDong(r, /^sẽ làm: bản kê cài đặt .*\(chưa có\)$/)
  && ['mục DOC.LAB trong menu ứng dụng', 'biểu tượng', 'luật cửa sổ KWin', 'skill doc-lab', 'máy chủ MCP doc-lab'].every(t => dong(r).some(d => d.startsWith(`đã có: ${t}`))) && coDong(r, new RegExp(`^lưu ý: máy chủ đang chạy còn cho dự án nằm ở ${ngoai}, ${ngoai2}, .*--thu-muc '${ngoai}' --thu-muc '${ngoai2}'$`)), r.ra + r.loi);
kiem('máy cài tay, kiem: mã 1, thiếu đúng hai thứ đó; lệnh đặt tay vẫn được chạy thử và công cụ trả lời', rK.ma === 1 && dong(rK).filter(d => d.startsWith('thiếu: ')).length === 2 && coDong(rK, /^thiếu: lệnh doc-lab /) && coDong(rK, /^thiếu: bản kê cài đặt /) && coDong(rK, /^đã có: lệnh doc-lab chạy được$/) && dong(rK).includes(`đã có: công cụ trả lời, và báo đúng bản ${BAN}`) && /^Thiếu 2 thứ\./.test(dong(rK).at(-1)), rK.ra + rK.loi);
kiem('máy cài tay, tailscale --xem: mọi bước "đã có", kiểm nửa không khoá từ Internet', rT.ma === 0 && BUOC_XA.every(t => dong(rT).some(d => d.startsWith(`đã có: ${t}`))) && coDong(rT, /^đã có: từ Internet, địa chỉ công khai của may-thu\.mang-thu\.ts\.net trả lời và từ chối khi không có khoá/) && !coDong(rT, /^(xong|lỗi|dừng|sẽ làm):/) && ngoaiNhan.length === 1 && ngoaiNhan[0].cookie === null, rT.ra + rT.loi);
kiem('máy cài tay: cả ba lệnh không ghi file nào trong thư mục nhà, chỉ gọi lệnh đọc, không in khoá hay link; máy chủ, link và xa.json y nguyên', giongAnh(chup(nha, NHAT_KY_APP), anh) && nhatKy().length > 0 && nhatKy().every(chiDoc) && ![r, rK, rT].some(y => (y.ra + y.loi).includes(khoa) || /[?&]k=|dl_k/.test(y.ra + y.loi)) && await yNguyen(), nhatKy().filter(g => !chiDoc(g)));
fs.writeFileSync(KE, keGiu); fs.writeFileSync(LENH, bocGiu);

/* 12) Gỡ: đúng những gì bản kê ghi, giữ dữ liệu và mọi thứ không phải của bộ cài */
fs.mkdirSync(path.join(hoSoA, 'skills/skill-khac')); fs.writeFileSync(path.join(hoSoA, 'skills/skill-khac/SKILL.md'), 'của người dùng\n');
fs.writeFileSync(KWIN, doc(KWIN).replace('Order=doc-lab-cua-so', 'Order=luat-khac,doc-lab-cua-so').replace('rules=doc-lab-cua-so', 'rules=luat-khac,doc-lab-cua-so').replace('count=1', 'count=2') + '\n[luat-khac]\nDescription=luật của người dùng\n');
const keGo = docJSON(KE), duoi = f => (fs.statSync(f, { throwIfNoEntry: false })?.isDirectory() ? [f, ...fs.readdirSync(f, { recursive: true }).map(t => path.join(f, t))] : [f]);
// settings.json do chính bộ cài tạo (hồ sơ A, C chưa có file đó): gỡ hook xong nó chỉ còn {} nên cũng bị bỏ. Hồ sơ B giữ file của người dùng.
const phaiMat = [...(keGo.tep || []).flatMap(duoi), KE, path.join(hoSoA, 'settings.json'), path.join(hoSoC, 'settings.json'), path.join(hoSoA, 'CLAUDE.md'), path.join(hoSoC, 'CLAUDE.md')].map(f => path.relative(nha, f)).sort();
xoaNK(); anh = chup(nha, NHAT_KY_APP);
r = await cai(['go', '--xem']);
kiem('go --xem: liệt kê từng thứ sẽ gỡ, không đổi gì, máy chủ vẫn chạy', r.ma === 0 && ['dịch vụ doc-lab (~/.config/systemd/user/doc-lab.service)', 'máy chủ DOC.LAB đang chạy (tắt nó)', 'đăng ký máy chủ MCP doc-lab, hồ sơ ~/.claude', '~/.local/bin/doc-lab', '~/.claude/skills/doc-lab', 'luật cửa sổ KWin', 'bản kê cài đặt (~/.doc-lab/cai-dat.json)'].every(t => dong(r).includes(`sẽ làm: gỡ ${t}`)) && giongAnh(chup(nha, NHAT_KY_APP), anh) && nhatKy().every(chiDoc) && await yNguyen(), r.ra + r.loi);
const truocGo = Object.keys(chup(nha));
xoaNK();
r = await cai(['go']);
const sauGo = Object.keys(chup(nha)), daMat = truocGo.filter(f => !sauGo.includes(f)).sort();
kiem('go: mã 0, mỗi thứ một dòng "xong: gỡ …", dòng cuối nói đã gỡ', r.ma === 0 && [21, 22].includes(dong(r).filter(d => d.startsWith('xong: gỡ ')).length) && !coDong(r, /^(lỗi|sẽ làm):/) && /^Đã gỡ DOC\.LAB khỏi máy\. Thư mục app \(.*\) không bị đụng tới/.test(dong(r).at(-1)), r.ra + r.loi);
kiem('go xoá đúng những đường dẫn bản kê ghi, cùng chính bản kê, không hơn', JSON.stringify(daMat) === JSON.stringify(phaiMat) && sauGo.filter(f => !truocGo.includes(f)).length === 0, [daMat.filter(f => !phaiMat.includes(f)), phaiMat.filter(f => !daMat.includes(f))]);
kiem('go bỏ khối luật của DOC.LAB: CLAUDE.md của người dùng trở lại đúng từng byte như trước khi cài; file chỉ có khối đó thì bị xoá', doc(LUAT_B) === CHU_B && !co(path.join(hoSoA, 'CLAUDE.md')) && coDong(r, /^xong: gỡ luật dùng DOC\.LAB, hồ sơ .*\.claude-b/), doc(LUAT_B));
kiem('go giữ thư mục dữ liệu (kể cả địa chỉ cố định đã nhớ) và nói cách xoá cả nó', xaTruoc.length > 0 && byte(TEP_XA).equals(xaTruoc) && coDong(r, /^bỏ qua: thư mục dữ liệu ~\/\.doc-lab: được giữ lại; muốn xoá cả nó thì thêm --ca-du-lieu$/), r.ra);
kiem('go giữ skill của người dùng và luật KWin của người dùng; luật của bộ cài được rút khỏi danh sách', co(path.join(hoSoA, 'skills/skill-khac/SKILL.md')) && !doc(KWIN).includes('doc-lab-cua-so') && doc(KWIN).includes('[luat-khac]') && doc(KWIN).includes('Order=luat-khac\n') && doc(KWIN).includes('rules=luat-khac\n') && doc(KWIN).includes('count=1\n'), doc(KWIN));
kiem('go gỡ đăng ký MCP ở cả ba hồ sơ, tắt và bỏ dịch vụ, tắt máy chủ', [hoSoA, hoSoB, hoSoC].every(h => !dangKy(h)) && goiGia('claude', /^mcp remove doc-lab -s user$/).map(g => g.cfg).join() === [null, hoSoC, hoSoB].join() && goiGia('systemctl', /^--user disable --now doc-lab$/).length === 1 && !(await trangThai()) && !song(tt1?.pid), nhatKy().filter(g => !chiDoc(g)));
kiem('go gỡ hook của DOC.LAB ở cả ba hồ sơ và chỉ hook đó: hook Stop của người dùng và các khoá khác ở hồ sơ B còn nguyên', [hoSoA, hoSoB, hoSoC].every(h => hookDL(h).length === 0) && JSON.stringify(docJSON(CD_B)) === JSON.stringify({ model: 'opus', hooks: { Stop: [HOOK_NGUOI], PreToolUse: [] } }) && coDong(r, /^xong: gỡ hook đánh thức phiên của DOC\.LAB, hồ sơ ~\/\.claude-b/), [doc(CD_B), r.ra]);
kiem('go không chạy lệnh cần quyền quản trị: Funnel còn nối thì chỉ in ra lệnh gỡ', coDong(r, /^lưu ý: Tailscale vẫn nối https:\/\/may-thu\.mang-thu\.ts\.net tới cổng 8170 của máy này\. Gỡ nó cần quyền quản trị; chạy: sudo tailscale funnel --https=443 off$/) && goiGia('sudo').length === 0 && docJSON(tepFunnel).AllowFunnel?.[HP] === true, r.ra);
r = await cai(['go']); const r4 = await cai(['tailscale']);
kiem('máy không còn bản cài: go và tailscale dừng với mã 5, nói phải làm gì', r.ma === 5 && /^dừng: Không thấy bản kê cài đặt/.test(r.ra) && r4.ma === 5 && /^dừng: Máy chưa có lệnh doc-lab .*Cài trước bằng {2}node cai-dat\.mjs/.test(r4.ra), r.ra + r4.ra);

/* 13) Máy chủ bật theo yêu cầu đang chạy: bộ cài tắt nó rồi mới bật dịch vụ */
await mayMoi(); await cai();
r = await dl(['--no-open']); const ttA = await trangThai();
kichBan({ ...KB, linger: 'yes' }); xoaNK();
r = await cai(['tailscale']);
let ttB = await trangThai(), sdB = docJSON(path.join(gia, 'systemd.json'));
kiem('máy chủ bật theo yêu cầu đang chạy: nó bị tắt trước, rồi dịch vụ bật máy chủ mới và giữ nó (không để lệnh của dịch vụ thoát vì thấy đã có máy chủ)', r.ma === 0 && ttA?.pid > 1 && song(ttA.pid) === false && song(ttB?.pid) && ttB.pid !== ttA.pid && ttB.pid === sdB.pid && dong(r).includes('xong: dịch vụ doc-lab giữ máy chủ chạy, và tự bật khi máy khởi động. Máy chủ bật theo yêu cầu đang chạy đã được tắt, và dịch vụ bật lại máy chủ') && ttB.remote?.kept === true, r.ra + r.loi);
kiem('linger đã bật sẵn: "đã có", không gọi lệnh bật', dong(r).includes('đã có: dịch vụ chạy từ lúc máy khởi động, chưa cần ai đăng nhập (linger)') && goiGia('loginctl', /enable-linger/).length === 0, r.ra);
fs.writeFileSync(path.join(gia, 'systemd.json'), JSON.stringify({ ...sdB, enabled: false })); xoaNK();
r = await cai(['tailscale']);
kiem('dịch vụ đang chạy nhưng chưa được đặt tự bật: chỉ đặt tự bật, không khởi động lại máy chủ', r.ma === 0 && goiGia('systemctl', /^--user enable doc-lab$/).length === 1 && goiGia('systemctl', /--now/).length === 0 && ttB?.pid > 1 && (await trangThai())?.pid === ttB.pid && docJSON(path.join(gia, 'systemd.json')).enabled === true, r.ra + r.loi);
fs.mkdirSync(path.join(nha, '.var/app/com.google.Chrome/data/doc-lab-app'), { recursive: true }); fs.writeFileSync(path.join(nha, '.var/app/com.google.Chrome/data/doc-lab-app/x'), 'x');
r = await cai(['go', '--ca-du-lieu']);
kiem('go --ca-du-lieu: xoá cả thư mục dữ liệu và hồ sơ trình duyệt của cửa sổ app', r.ma === 0 && !co(DU_LIEU) && !co(path.join(nha, '.var/app/com.google.Chrome/data/doc-lab-app')) && co(path.join(nha, '.var/app/com.google.Chrome/data')) && !(await trangThai()), r.ra + r.loi);

/* 14) Máy không có systemd của người dùng; máy không cho bật linger */
await mayMoi(); await cai(); kichBan({ ...KB, systemd: false }); xoaNK();
r = await cai(['tailscale']);
ttB = await trangThai();
kiem('máy không có systemd của người dùng: bỏ qua dịch vụ, nói rõ link chỉ vào được khi máy chủ chạy; vẫn đặt địa chỉ cố định và in link', r.ma === 0 && coDong(r, /^bỏ qua: dịch vụ giữ máy chủ chạy: máy không có systemd của người dùng, .*link chỉ vào được khi máy chủ của app đang chạy \(bật lại bằng: doc-lab xa\)$/) && !co(DON_VI) && /^https:\/\/may-thu\.mang-thu\.ts\.net\/\?k=[A-Za-z0-9_-]{43}$/.test(dong(r).at(-2)) && ttB?.remote?.kept === true && docJSON(KE).xa === true && !(docJSON(KE).tep || [DON_VI]).includes(DON_VI) && goiGia('loginctl').length === 0, r.ra + r.loi);
const xa13 = stt(TEP_XA), link13 = dong(r).at(-2);
r = await cai(['tailscale']);
kiem('… chạy lại trên máy đó: cùng link, xa.json không bị ghi lại, máy chủ vẫn là tiến trình cũ', r.ma === 0 && dong(r).at(-2) === link13 && xa13.ino > 0n && stt(TEP_XA).ino === xa13.ino && ttB?.pid > 1 && (await trangThai())?.pid === ttB.pid, r.ra + r.loi);
await tatMayChu();
r = await cai(['tailscale']);
kiem('… máy chủ đã tắt: bộ cài bật nó lên, địa chỉ cố định tự bật lại với đúng link cũ, xa.json vẫn không bị ghi lại', r.ma === 0 && dong(r).at(-2) === link13 && stt(TEP_XA).ino === xa13.ino && dong(r).some(d => d.startsWith('đã có: địa chỉ cố định')), r.ra + r.loi);
await mayMoi(); await cai(); kichBan({ ...KB, lingerDuoc: false }); xoaNK();
r = await cai(['tailscale']);
kiem('không bật được linger khi không có quyền quản trị: nói rõ hệ quả và lệnh cần chạy, các bước khác vẫn xong', r.ma === 0 && coDong(r, new RegExp(`^lưu ý: chưa bật được linger khi không có quyền quản trị: .*chỉ chạy sau khi bạn đăng nhập vào máy\\. .*sudo loginctl enable-linger ${NGUOI}$`)) && /\?k=/.test(dong(r).at(-2)) && goiGia('sudo').length === 0, r.ra + r.loi);

/* 15) Ở chỗ của lệnh doc-lab đang có một file không do bộ cài sinh ra: dời sang bên cạnh, không ghi đè */
await mayMoi();
fs.mkdirSync(path.dirname(LENH), { recursive: true }); fs.writeFileSync(LENH, '#!/bin/sh\necho lệnh của người khác\n', { mode: 0o755 });
anh = chup(nha);
r = await cai(['--xem']);
kiem('--xem khi ở đó có file lạ: báo trước là nó sẽ được dời sang bên cạnh; chưa đụng tới nó', r.ma === 0 && coDong(r, /^sẽ làm: lệnh doc-lab \(~\/\.local\/bin\/doc-lab\) \(ở đó đang có một file không do bộ cài sinh ra; nó được dời sang bên cạnh, không bị ghi đè\)$/) && giongAnh(chup(nha), anh), r.ra + r.loi);
r = await cai();
kiem('cài khi ở đó có file lạ: file đó được dời sang doc-lab.ban-cu nguyên nội dung, và dòng kết quả nói rõ', r.ma === 0 && dong(r).includes('xong: lệnh doc-lab (~/.local/bin/doc-lab). File có sẵn ở đó không do bộ cài sinh ra, đã được dời sang ~/.local/bin/doc-lab.ban-cu') && doc(`${LENH}.ban-cu`) === '#!/bin/sh\necho lệnh của người khác\n' && doc(LENH).includes('doc-lab-cai-dat'), r.ra + r.loi);
fs.rmSync(LENH); fs.symlinkSync(path.join(GOC, 'bin/doc-lab'), LENH);   // một lối tắt trỏ thẳng vào lệnh trong thư mục app
const lenhApp = fs.readFileSync(path.join(GOC, 'bin/doc-lab'));
r = await cai();
kiem('ở đó là một lối tắt trỏ vào thư mục app: lối tắt được dời sang doc-lab.ban-cu-2, file trong thư mục app không bị ghi đè qua lối tắt', r.ma === 0 && !!fs.lstatSync(`${LENH}.ban-cu-2`, { throwIfNoEntry: false })?.isSymbolicLink() && !!fs.lstatSync(LENH, { throwIfNoEntry: false })?.isFile() && doc(LENH).includes('doc-lab-cai-dat') && byte(path.join(GOC, 'bin/doc-lab')).equals(lenhApp) && co(`${LENH}.ban-cu`), r.ra + r.loi);
r = await cai(['go']);
kiem('go không đụng tới các file đã dời sang bên cạnh', r.ma === 0 && !co(LENH) && co(`${LENH}.ban-cu`) && co(`${LENH}.ban-cu-2`), r.ra + r.loi);

/* 16) Claude Code: không có lệnh claude, đã đăng ký sẵn, đăng ký lệnh khác, hai hồ sơ chung thư mục skills, đăng ký hỏng */
await mayMoi(); const khongClaude = { PATH: duongDan({ bo: ['claude'] }) };
r = await cai([], khongClaude);
kiem('không có lệnh claude (nhưng có ~/.claude): vẫn chép skill; bỏ qua đăng ký MCP và in dòng lệnh để tự đăng ký', r.ma === 0 && dong(r).includes(`bỏ qua: đăng ký máy chủ MCP doc-lab với Claude Code: không thấy lệnh claude trong PATH. Tự đăng ký bằng: claude mcp add --scope user doc-lab -- ${LENH} mcp`) && giongNguon(hoSoA, 'doc-lab') && docJSON(KE).mcp?.length === 0 && !dangKy(hoSoA), r.ra + r.loi);
r = await cai(['kiem'], khongClaude);
kiem('… kiem trên máy đó vẫn đạt: đăng ký MCP không kiểm được thì không tính là thiếu', r.ma === 0 && coDong(r, /^bỏ qua: đăng ký máy chủ MCP/), r.ra + r.loi);
await mayMoi({ claude: false });
r = await cai([], khongClaude);
kiem('máy không có Claude Code: bỏ qua cả phần đó với một dòng, không tạo thư mục ~/.claude; lệnh và menu vẫn được cài', r.ma === 0 && coDong(r, /^bỏ qua: Claude Code: không thấy lệnh claude và không thấy thư mục ~\/\.claude\. .*doc-lab mcp , hoặc gọi công cụ bằng {2}doc-lab goi$/) && !co(hoSoA) && co(LENH) && co(MUC) && (await cai(['kiem'], khongClaude)).ma === 0, r.ra + r.loi);
await mayMoi();
fs.writeFileSync(path.join(nha, '.claude.json'), JSON.stringify({ mcpServers: { 'doc-lab': { type: 'stdio', command: LENH, args: ['mcp'], env: {} } } }));
r = await cai();
kiem('hồ sơ đã đăng ký sẵn đúng dòng lệnh: "đã có", không gọi lệnh đăng ký', r.ma === 0 && dong(r).includes('đã có: máy chủ MCP doc-lab cho Claude Code, hồ sơ ~/.claude') && goiGia('claude', /^mcp (add|remove)/).length === 0, r.ra + r.loi);
await mayMoi();
fs.writeFileSync(path.join(nha, '.claude.json'), JSON.stringify({ mcpServers: { 'doc-lab': { type: 'stdio', command: '/cho-cu/doc-lab', args: ['mcp'], env: {} } } }));
r = await cai(['--xem']); const r5 = await cai();
kiem('hồ sơ đang đăng ký một dòng lệnh khác: nói rõ, rồi gỡ cái cũ và đăng ký lại', coDong(r, /^sẽ làm: máy chủ MCP doc-lab cho Claude Code, hồ sơ ~\/\.claude \(đang đăng ký một dòng lệnh khác: \/cho-cu\/doc-lab mcp\)$/) && r5.ma === 0 && dangKy(hoSoA)?.command === LENH && goiGia('claude', /^mcp (add|remove)/).map(g => g.ts[1]).join() === 'remove,add', r.ra + r5.ra);
await mayMoi();
fs.mkdirSync(hoSoB); fs.writeFileSync(path.join(hoSoB, '.claude.json'), '{}\n'); fs.mkdirSync(path.join(hoSoA, 'skills')); fs.symlinkSync(path.join(hoSoA, 'skills'), path.join(hoSoB, 'skills'));
r = await cai([], envB);
kiem('hai hồ sơ dùng chung một thư mục skills qua lối tắt: skill chỉ chép một lần, MCP vẫn đăng ký cho từng hồ sơ', r.ma === 0 && dong(r).filter(d => d.startsWith('xong: skill doc-lab')).join() === 'xong: skill doc-lab (~/.claude/skills/doc-lab)' && dong(r).filter(d => d.startsWith('xong: máy chủ MCP')).length === 2 && giongNguon(hoSoB, 'doc-lab') && fs.lstatSync(path.join(hoSoB, 'skills')).isSymbolicLink() && (docJSON(KE).tep || []).filter(f => f.includes('skills')).length === 1, r.ra + r.loi);
await mayMoi(); fs.writeFileSync(path.join(hoSoA, '.claude.json'), '{}\n');
r = await cai([], { CLAUDE_CONFIG_DIR: hoSoA });
kiem('biến CLAUDE_CONFIG_DIR của phiên trỏ đúng vào ~/.claude: lệnh claude được gọi kèm biến đó, như phiên ấy vẫn chạy', r.ma === 0 && goiGia('claude', /^mcp add/).map(g => g.cfg).join() === hoSoA && docJSON(path.join(hoSoA, '.claude.json')).mcpServers?.['doc-lab']?.command === LENH, nhatKy().filter(g => g.ten === 'claude'));
await mayMoi(); kichBan({ ...KB, claudeAddHong: true });
r = await cai();
kiem('lệnh đăng ký hỏng: một dòng "lỗi" kèm lời của lệnh claude và dòng lệnh để tự đăng ký; mã 1; các việc khác vẫn xong', r.ma === 1 && dong(r).includes(`lỗi: máy chủ MCP doc-lab cho Claude Code, hồ sơ ~/.claude: Error: could not write the configuration file. Tự đăng ký bằng: claude mcp add --scope user doc-lab -- ${LENH} mcp`) && /^Còn 1 việc hỏng/.test(dong(r).at(-1)) && co(LENH) && docJSON(KE).mcp?.length === 0, r.ra + r.loi);
kichBan(KB); r = await cai();
kiem('… chạy lại khi lệnh claude đã chạy được: chỉ việc đó được làm nốt', r.ma === 0 && dong(r).filter(d => d.startsWith('xong: ')).length === 2 && coDong(r, /^xong: máy chủ MCP/) && docJSON(KE).mcp?.join() === hoSoA, r.ra + r.loi);

/* 17) Luật cửa sổ KWin: lúc nào thì bỏ qua, và danh sách luật của người dùng được giữ */
await mayMoi();
r = await cai([], { PATH: duongDan({ bo: ['kwriteconfig6'] }) });
kiem('máy không có kwriteconfig6: bỏ qua luật KWin kèm lý do, không tạo file cấu hình', r.ma === 0 && dong(r).includes('bỏ qua: luật cửa sổ KWin cho biểu tượng riêng trên thanh tác vụ: máy không có lệnh kwriteconfig6, tức không dùng KDE Plasma 6') && !co(KWIN) && docJSON(KE).kwin === false, r.ra + r.loi);
await mayMoi(); kichBan({ chromeFlatpak: false });
r = await cai();
kiem('Chrome không phải bản Flatpak: bỏ qua luật KWin kèm lý do', r.ma === 0 && dong(r).includes('bỏ qua: luật cửa sổ KWin cho biểu tượng riêng trên thanh tác vụ: chỉ cần khi Chrome trên máy là bản Flatpak') && !co(KWIN) && goiGia('kwriteconfig6').length === 0, r.ra + r.loi);
await mayMoi(); fs.mkdirSync(path.dirname(KWIN), { recursive: true }); fs.writeFileSync(KWIN, '[General]\nOrder=luat-a\n\n[luat-a]\nDescription=a\n');
r = await cai();
kiem('file luật kiểu mới (khoá Order): tên luật được nối vào Order, không thêm khoá kiểu cũ; luật có sẵn còn nguyên', r.ma === 0 && doc(KWIN).includes('Order=luat-a,doc-lab-cua-so\n') && !/^(rules|count)=/m.test(doc(KWIN)) && doc(KWIN).includes('[luat-a]\nDescription=a\n'), doc(KWIN));
await mayMoi(); fs.mkdirSync(path.dirname(KWIN), { recursive: true }); fs.writeFileSync(KWIN, '[General]\ncount=2\nrules=a,b\n\n[a]\nDescription=a\n\n[b]\nDescription=b\n');
r = await cai();
kiem('file luật kiểu cũ (rules và count): tên luật được nối vào rules, count tăng theo, không thêm khoá Order', r.ma === 0 && doc(KWIN).includes('rules=a,b,doc-lab-cua-so\n') && doc(KWIN).includes('count=3\n') && !/^Order=/m.test(doc(KWIN)), doc(KWIN));
fs.writeFileSync(KWIN, doc(KWIN).replace('title=DOC\\\\.LAB$', 'title=khác')); xoaNK();
r = await cai(['kiem']); const r6 = await cai();
kiem('luật bị sửa tay: kiem báo thiếu, cài lại thì ghi lại đúng', r.ma === 1 && coDong(r, /^thiếu: luật cửa sổ KWin .*\(chưa có hoặc khác\)$/) && r6.ma === 0 && doc(KWIN).includes('title=DOC\\\\.LAB$\n') && doc(KWIN).includes('rules=a,b,doc-lab-cua-so\n') && doc(KWIN).includes('count=3\n'), r.ra + r6.ra);

/* 18) Máy chủ đang chạy là bản khác, hoặc đang cho phép thư mục mà thiết lập mới không có: chỉ nói, không tự khởi động lại */
await mayMoi();
const mayCu = http.createServer((req, res) => { const tt = req.url === '/api/status'; res.writeHead(tt ? 200 : 404, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(tt ? { app: 'DOC.LAB', version: '0.2.0', pid: 1, windows: 1, pages: 0, roots: [nha, ngoai, path.join(nha, 'Documents'), path.join(goc, 'khong-con')] } : { error: 'không có' })); });
await new Promise(x => mayCu.listen(CONG, '127.0.0.1', x));
r = await cai();
kiem('máy chủ đang chạy là bản khác: nói rõ hai bản và in lệnh khởi động lại; không tự làm', r.ma === 0 && dong(r).includes(`lưu ý: máy chủ DOC.LAB đang chạy là bản 0.2.0, còn file của app là bản ${BAN}. Khởi động lại nó để dùng bản mới: doc-lab stop  rồi  doc-lab --no-open`) && (await trangThai())?.version === '0.2.0', r.ra + r.loi);
kiem('máy chủ đang cho dự án nằm ở một thư mục ngoài nhà mà thiết lập mới không có: nhắc đúng thư mục đó và cờ cần thêm', dong(r).filter(d => d.startsWith('lưu ý: máy chủ đang chạy còn cho dự án nằm ở')).join() === `lưu ý: máy chủ đang chạy còn cho dự án nằm ở ${ngoai}, nhưng thiết lập của bộ cài không có thư mục đó: sau lần khởi động lại, dự án ở đó sẽ không mở được. Muốn giữ thì chạy lại bộ cài với --thu-muc '${ngoai}'`, r.ra);
fs.writeFileSync(path.join(gia, 'systemd.json'), JSON.stringify({ enabled: true, pid: process.pid }));
r = await cai(['--thu-muc', ngoai]);
kiem('dịch vụ đang giữ máy chủ thì lệnh khởi động lại là của systemd; đã thêm thư mục thì hết nhắc', r.ma === 0 && coDong(r, /Khởi động lại nó để dùng bản mới: systemctl --user restart doc-lab$/) && !coDong(r, /^lưu ý: máy chủ đang chạy còn cho dự án/), r.ra + r.loi);
r = await cai(['kiem']);
kiem('kiem cũng nhắc máy chủ bản khác, nhưng không tính là thiếu', r.ma === 0 && coDong(r, /^lưu ý: máy chủ DOC\.LAB đang chạy là bản 0\.2\.0/), r.ra + r.loi);
await new Promise(x => { mayCu.closeAllConnections(); mayCu.close(x); });

/* 19) Lệnh doc-lab mở cửa sổ app bằng trình duyệt nào */
await mayMoi(); await cai();
const CO = '--class=DOC.LAB --no-first-run --no-default-browser-check --window-size=1680,1000 --disable-popup-blocking';
const moCuaSo = async (kb, envThem, thamSo = []) => { kichBan(kb); xoaNK(); const y = await dl(thamSo, envThem); await cho(() => nhatKy().some(g => /^(flatpak|xdg-open|chromium|google-chrome-stable|brave-browser)$/.test(g.ten) && g.ts[0] !== 'info'), 4000, 'lệnh mở cửa sổ được gọi').catch(() => {}); return y; };
// Máy chủ đang chạy là bản chưa có địa chỉ kết thúc bằng tên app (vừa cập nhật app mà chưa khởi động lại máy chủ): cửa sổ mở ở địa chỉ gốc như
// trước, không mở vào một trang báo "not found". Máy chủ giả của mục 18 chỉ trả lời /api/status, như một bản cũ.
await new Promise(x => mayCu.listen(CONG, '127.0.0.1', x));
r = await moCuaSo(KB, {});
kiem('máy chủ đang chạy là bản trước, chưa có địa chỉ kết thúc bằng tên app: cửa sổ app mở ở địa chỉ gốc như trước', r.ma === 0 && goiGia('flatpak', /^run /).map(g => g.ts.join(' ')).join() === `run com.google.Chrome --app=${URL_MC} --user-data-dir=${nha}/.var/app/com.google.Chrome/data/doc-lab-app ${CO}`, nhatKy());
await new Promise(x => { mayCu.closeAllConnections(); mayCu.close(x); });
r = await moCuaSo(KB, {});
kiem('có Chrome bản Flatpak: cửa sổ app mở bằng flatpak run ở địa chỉ kết thúc bằng tên app, hồ sơ riêng trong thư mục của Chrome Flatpak', r.ma === 0 && goiGia('flatpak', /^run /).map(g => g.ts.join(' ')).join() === `run com.google.Chrome --app=${URL_MC}DOC.LAB --user-data-dir=${nha}/.var/app/com.google.Chrome/data/doc-lab-app ${CO}`, nhatKy());
// Trình duyệt họ Chromium đặt tên cho cửa sổ app theo địa chỉ trước khi trang có tiêu đề: "<máy>_<đường dẫn>", rồi tới địa chỉ, rồi tới tiêu đề
// của trang. Thanh tác vụ xếp cửa sổ vào một app theo tên lúc nó vừa hiện ra, nên luật cửa sổ đã cài phải khớp ngay tên đầu tiên đó.
const luatTen = new RegExp((/^title=(.*)$/m.exec(doc(KWIN) || '') || [])[1]?.replace(/\\\\/g, '\\') ?? '$^'), diaChiApp = new URL((goiGia('flatpak', /^run /)[0]?.ts.find(x => x.startsWith('--app=')) || '--app=http://x/').slice(6));
kiem('tên đầu tiên của cửa sổ app (máy và đường dẫn của địa chỉ được mở, lúc trang chưa có tiêu đề) khớp luật cửa sổ đã cài, tên kế tiếp (địa chỉ) cũng khớp; tên lấy từ địa chỉ gốc thì không', luatTen.test(`${diaChiApp.hostname}_${diaChiApp.pathname}`) && luatTen.test(`${diaChiApp.host}${diaChiApp.pathname}`) && luatTen.test('DOC.LAB') && !luatTen.test('127.0.0.1_/') && !luatTen.test(`127.0.0.1:${CONG}/`), [String(luatTen), diaChiApp.href]);
const coTrinhDuyet = { PATH: duongDan({ them: ['chromium', 'brave-browser'] }) };
r = await cai(['--thu-muc', ngoai]);
kiem('thêm một thư mục dự án khi máy chủ đang chạy: nhắc là máy chủ chưa nhận thư mục đó, kèm lệnh khởi động lại', r.ma === 0 && dong(r).includes(`lưu ý: máy chủ DOC.LAB đang chạy chưa nhận thư mục dự án ${ngoai}. Nó nhận sau khi khởi động lại: doc-lab stop  rồi  doc-lab --no-open. Phiên AI đang mở thì phải mở phiên mới`), r.ra + r.loi);
await dl(['stop']); await dl(['--no-open']); r = await cai();
kiem('… chạy đúng hai lệnh đó liền nhau: máy chủ mới bật lên (lệnh stop chờ máy chủ cũ thoát hẳn), nhận thư mục, và hết nhắc', r.ma === 0 && !coDong(r, /^lưu ý: máy chủ/) && (await trangThai())?.roots?.join() === [nha, ngoai].join(), r.ra + r.loi);
r = await moCuaSo({ chromeFlatpak: false }, coTrinhDuyet);
kiem('không có Chrome Flatpak: trình duyệt họ Chromium đầu tiên trong danh sách mở ở chế độ app, hồ sơ riêng trong thư mục dữ liệu, cùng các cờ', r.ma === 0 && goiGia('chromium').map(g => g.ts.join(' ')).join() === `--app=${URL_MC}DOC.LAB --user-data-dir=${DU_LIEU}/trinh-duyet ${CO}` && goiGia('brave-browser').length === 0 && goiGia('xdg-open').length === 0 && goiGia('flatpak', /^run/).length === 0 && fs.existsSync(path.join(DU_LIEU, 'trinh-duyet')), nhatKy());
r = await moCuaSo({ chromeFlatpak: false }, { PATH: duongDan({ them: ['chromium', 'google-chrome-stable'] }) });
kiem('có cả google-chrome-stable lẫn chromium: dùng google-chrome-stable', goiGia('google-chrome-stable').length === 1 && goiGia('chromium').length === 0, nhatKy());
fs.mkdirSync(path.join(nha, 'du-an/docs/trang'), { recursive: true });
r = await moCuaSo({ chromeFlatpak: false }, coTrinhDuyet, [path.join(nha, 'du-an')]);
kiem('doc-lab <thư mục dự án>: cửa sổ app mở đúng dự án đó', r.ma === 0 && goiGia('chromium')[0]?.ts[0] === `--app=${URL_MC}DOC.LAB?duAn=${encodeURIComponent(fs.realpathSync(path.join(nha, 'du-an')))}`, r.ra + r.loi + JSON.stringify(nhatKy()));
r = await moCuaSo({ chromeFlatpak: false }, {});
kiem('không có trình duyệt họ Chromium nào: mở bằng trình duyệt mặc định (xdg-open)', r.ma === 0 && goiGia('xdg-open').map(g => g.ts.join()).join() === URL_MC, nhatKy());
r = await moCuaSo({ chromeFlatpak: false }, { PATH: duongDan({ bo: ['xdg-open'] }) });
kiem('không có cả xdg-open: nói rõ và in địa chỉ để mở tay, mã 1', r.ma === 1 && /không tự mở được cửa sổ\. Mở địa chỉ này trong trình duyệt: http:\/\/127\.0\.0\.1:8170\/$/m.test(r.loi), r.ra + r.loi);

/* Cuối bộ: không lệnh cấm nào được gọi, máy thật y nguyên, dọn thư mục thử */
xoaNK(); await tatMayChu();
kiem('cả bộ: bộ cài không lần nào gọi sudo, claude mcp list, hay bảo systemd khởi động lại, dừng, bật dịch vụ', !tatCa.some(g => g.ten === 'sudo' || (g.ten === 'claude' && (g.ts[0] !== 'mcp' || g.ts.includes('list'))) || (g.ten === 'systemctl' && /\b(restart|stop|start|try-restart|reload-or-restart)\b/.test(g.ts.join(' ')))), tatCa.filter(g => g.ten === 'sudo'));
kiem('cả bộ: các file của bản cài thật trên máy này không bị đụng tới', dauThat() === thatTruoc);
await new Promise(x => { doh.close(x); doh.closeAllConnections(); }); await new Promise(x => { funnelGia.close(x); funnelGia.closeAllConnections(); });
const ma = ket();
if (ma === 0) fs.rmSync(goc, { recursive: true, force: true }); else console.log(`  (thư mục thử được giữ lại để xem: ${goc})`);
process.exit(ma);
