#!/usr/bin/env node
// DOC.LAB: bộ cài cho máy Linux. Cần Node 20 trở lên, không cần gói ngoài. Bộ cài không bao giờ gọi sudo.
//   node cai-dat.mjs             cài, hoặc cập nhật bản đã cài. Chạy lại bao nhiêu lần cũng được.
//   node cai-dat.mjs kiem        chỉ kiểm. Mã thoát 0 khi mọi thứ cần có đều có; thiếu gì thì mỗi thứ một dòng "thiếu: …".
//   node cai-dat.mjs tailscale   đặt đường đọc từ xa qua Tailscale Funnel: một link cố định, mở được từ điện thoại hoặc máy khác.
//                                Dừng ở đâu thì nói rõ phải làm gì; làm xong thì chạy lại đúng lệnh này, tới khi mã thoát là 0.
//   node cai-dat.mjs go          gỡ những gì bộ cài đã cài. Thư mục dữ liệu được giữ, trừ khi thêm --ca-du-lieu.
//   --xem                        dùng với lệnh nào cũng được: chỉ in ra việc sẽ làm, không đổi gì trên máy.
//   --thu-muc <thư mục>          thêm một thư mục dự án được nằm (lặp lại được). Thư mục nhà luôn được phép, không cần nêu.
//   --them-skill <tên>           cài thêm một skill có trong skill/ (lặp lại được), ví dụ spec-truoc-plan-sau, cai-dat-doc-lab.
//   --ho-so <thư mục>            thêm một thư mục cấu hình Claude Code để cài skill và đăng ký MCP (lặp lại được). Luôn được
//                                dùng, không cần nêu: ~/.claude, và thư mục trong biến CLAUDE_CONFIG_DIR khi biến đó có.
// Ba lựa chọn trên được nhớ trong <thư mục dữ liệu>/cai-dat.json và cộng dồn qua các lần chạy: chạy lại không cần nhắc lại.
// Muốn bỏ bớt một lựa chọn thì gỡ (go) rồi cài lại. Máy đã cài thì gọi bộ cài bằng: doc-lab cai-dat [lệnh và tham số như trên].
//
// Mỗi việc in một dòng, bắt đầu bằng một trong các từ: xong, đã có, bỏ qua, lỗi, lưu ý; "sẽ làm" khi có --xem; "thiếu" ở lệnh
// kiem; "dừng" khi phải có người làm một việc thì bộ cài mới chạy tiếp được.
// Mã thoát: 0 xong · 1 có việc hỏng · 2 tham số sai · 3 máy không chạy Linux · 4 Node cũ hơn 20 · 5 máy chưa cài (tailscale, go)
//   lệnh tailscale: 10 máy chưa có Tailscale · 11 Tailscale chưa chạy hoặc chưa đăng nhập · 12 mạng chưa bật chứng chỉ HTTPS
//                   13 mạng chưa bật Funnel · 14 cần quyền quản trị cho một lệnh · 15 cổng 443 đang phục vụ thứ khác
// Link có khoá chỉ hiện ở một chỗ: hai dòng cuối của một lần chạy "tailscale" thành công, không có --xem.
// Chỉ dùng trong phép thử (cong-cu/thu-cai-dat.mjs): các biến DOCLAB_THU_HE, DOCLAB_THU_DOH, DOCLAB_THU_NOI.
import fs from 'node:fs';
import https from 'node:https';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const TEP_NAY = fileURLToPath(import.meta.url), APP = path.dirname(TEP_NAY), HOME = os.homedir();
const in1 = (tu, chu) => console.log(`${tu}: ${chu}`);
const dung = (ma, chu) => { in1(ma <= 2 ? 'lỗi' : 'dừng', chu); process.exit(ma); };

/* ───────── tham số, và hai điều kiện phải có trước khi làm bất cứ việc gì ───────── */
const co = { thuMuc: [], themSkill: [], hoSo: [] };
let lenh = 'cai', xem = false, caDuLieu = false;
for (let a = process.argv.slice(2), i = 0; i < a.length; i++) {
  const lay = () => (i + 1 < a.length ? a[++i] : dung(2, `thiếu giá trị sau ${a[i]} (xem: node cai-dat.mjs --help)`));
  if (a[i] === '--help' || a[i] === '-h') {   // lời đầu file này, từ dòng 2 tới hết khối chú thích
    const d = fs.readFileSync(TEP_NAY, 'utf8').split('\n').slice(1);
    console.log(d.slice(0, d.findIndex(x => !x.startsWith('//'))).map(x => x.replace(/^\/\/ ?/, '')).join('\n'));
    process.exit(0);
  } else if (a[i] === '--xem') xem = true;
  else if (a[i] === '--ca-du-lieu') caDuLieu = true;
  else if (a[i] === '--thu-muc') co.thuMuc.push(lay());
  else if (a[i] === '--them-skill') co.themSkill.push(lay());
  else if (a[i] === '--ho-so') co.hoSo.push(lay());
  else if (['kiem', 'tailscale', 'go'].includes(a[i]) && lenh === 'cai') lenh = a[i];
  else dung(2, `không hiểu tham số "${a[i]}" (xem: node cai-dat.mjs --help)`);
}
if ((process.env.DOCLAB_THU_HE || process.platform) !== 'linux') dung(3, 'Bộ cài DOC.LAB mới chạy trên Linux. Windows và macOS chưa được hỗ trợ. Chưa có gì được ghi lên máy.');
if (+process.versions.node.split('.')[0] < 20) dung(4, `DOC.LAB cần Node 20 trở lên, còn Node đang chạy là bản ${process.versions.node}. Cài Node mới hơn rồi chạy lại. Chưa có gì được ghi lên máy.`);
const { DATA, PORT, VERSION } = await import('./app/store.mjs');   // nạp sau hai điều kiện trên: mã của app cần Node 20

/* ───────── đường dẫn và công cụ nhỏ ───────── */
const DL = process.env.XDG_DATA_HOME || path.join(HOME, '.local', 'share'), CH = process.env.XDG_CONFIG_HOME || path.join(HOME, '.config');
const LENH = path.join(HOME, '.local', 'bin', 'doc-lab'), MUC = path.join(DL, 'applications', 'doc-lab.desktop'), HINH = path.join(DL, 'icons', 'hicolor', 'scalable', 'apps', 'doc-lab.svg');
const DICH_VU = path.join(CH, 'systemd', 'user', 'doc-lab.service'), KWIN = path.join(CH, 'kwinrulesrc'), KE = path.join(DATA, 'cai-dat.json');
const DAU = 'doc-lab-cai-dat';   // lệnh ở ~/.local/bin có dấu này là do bộ cài sinh ra
const gon = f => (f === HOME || f.startsWith(HOME + path.sep) ? '~' + f.slice(HOME.length) : f);
const doc = f => { try { return fs.readFileSync(f, 'utf8'); } catch { return null; } };
const coDo = f => !!fs.lstatSync(f, { throwIfNoEntry: false });
const laThuMuc = d => { try { return fs.statSync(d).isDirectory(); } catch { return false; } };
const chayDuoc = f => { try { fs.accessSync(f, fs.constants.X_OK); return fs.statSync(f).isFile(); } catch { return false; } };
const thuc = f => { try { return fs.realpathSync(f); } catch { return path.resolve(f); } };
const tuyet = d => path.resolve(d === '~' || d.startsWith('~/') ? HOME + d.slice(1) : d);
const gop = (...ds) => [...new Set(ds.flat().filter(Boolean))];
const q = s => `'${String(s).replace(/'/g, `'\\''`)}'`;   // một chuỗi viết cho shell
// Mọi chữ lấy từ lệnh khác đều đi qua đây trước khi in: khoá của link mở từ xa không bao giờ ra màn hình theo đường này.
const che = s => String(s).replace(/([?&]k=|dl_k=)[A-Za-z0-9_-]+/g, '$1…');
const cho = async (dk, ms) => { for (const het = Date.now() + ms; ;) { const v = await dk(); if (v || Date.now() > het) return v; await new Promise(r => setTimeout(r, 200)); } };
function ghi(f, noiDung, mode = 0o644) {   // ghi ra file tạm rồi đổi tên: file đang được dùng không bao giờ ở trạng thái ghi dở
  fs.mkdirSync(path.dirname(f), { recursive: true });
  const tam = `${f}.${process.pid}.tmp`;
  fs.writeFileSync(tam, noiDung, { mode }); fs.chmodSync(tam, mode); fs.renameSync(tam, f);
}
const tim = ten => (process.env.PATH || '').split(path.delimiter).filter(Boolean).map(d => path.join(d, ten)).find(chayDuoc) || null;
// Chạy một lệnh, không qua shell, có hạn giờ. `ma` là null khi lệnh không chạy được hoặc quá giờ.
function chay(lenhChay, thamSo, { env = process.env, han = 30000 } = {}) {
  const r = spawnSync(lenhChay, thamSo, { encoding: 'utf8', timeout: han, env, cwd: HOME, stdio: ['ignore', 'pipe', 'pipe'] });
  return { ma: r.error ? null : r.status, ra: r.stdout || '', loi: (r.stderr || '') + (r.error ? r.error.message : '') };
}
// Lệnh doc-lab của máy. Biến DOCLAB_ROOTS và DOCLAB_NODE của lần gọi này bị bỏ đi, để thiết lập bộ cài vừa ghi là thứ được dùng.
const dl = (...thamSo) => { const env = { ...process.env }; delete env.DOCLAB_ROOTS; delete env.DOCLAB_NODE; return chay(LENH, thamSo, { env, han: 90000 }); };
const trangThai = () => fetch(`http://127.0.0.1:${PORT}/api/status`, { headers: { 'X-DocLab': '1' }, signal: AbortSignal.timeout(2000) }).then(r => r.json()).then(j => (j && j.app === 'DOC.LAB' ? j : null), () => null);

/* ───────── thiết lập: lựa chọn của lần chạy này cộng với lựa chọn đã nhớ ───────── */
const ke = (() => { try { return JSON.parse(doc(KE)) || {}; } catch { return {}; } })();   // bản kê của lần cài trước
const CLAUDE = tim('claude'), NHA_CLAUDE = path.join(HOME, '.claude'), cu = ke.thietLap || {};
for (const d of [...co.thuMuc, ...co.hoSo]) if (!laThuMuc(tuyet(d))) dung(2, `${d} không phải một thư mục có trên máy`);
for (const d of co.thuMuc) if (tuyet(d).includes(path.delimiter)) dung(2, `${d}: tên thư mục dự án không được có dấu "${path.delimiter}"`);
for (const s of co.themSkill) if (!/^[a-z0-9][a-z0-9-]*$/.test(s) || !fs.existsSync(path.join(APP, 'skill', s, 'SKILL.md'))) dung(2, `không có skill "${s}". Các skill đi kèm app: ${fs.readdirSync(path.join(APP, 'skill')).join(', ')}`);
const TL = {
  thuMuc: gop(cu.thuMuc, co.thuMuc.map(tuyet)).filter(d => d !== HOME),
  themSkill: gop(cu.themSkill, co.themSkill).filter(s => s !== 'doc-lab'),
  hoSo: gop((CLAUDE || laThuMuc(NHA_CLAUDE)) && NHA_CLAUDE, cu.hoSo, co.hoSo.map(tuyet), process.env.CLAUDE_CONFIG_DIR && tuyet(process.env.CLAUDE_CONFIG_DIR)),
  // Đường dẫn Node như PATH đang có, không lần theo lối tắt: trình quản lý phiên bản dời file thật đi mỗi lần nâng cấp.
  node: [cu.node, tim('node'), process.execPath].find(f => f && chayDuoc(f)),
};

/* ───────── nội dung các file bộ cài ghi ───────── */
const lenhBoc = () => `#!/usr/bin/env bash
# DOC.LAB: lệnh doc-lab của máy này. File do bộ cài sinh ra (${DAU}): đừng sửa tay, lần cài sau sẽ ghi lại.
# Nó đặt thiết lập của máy rồi chạy lệnh thật nằm trong thư mục app. Đổi thiết lập, cập nhật, gỡ: doc-lab cai-dat --help
APP=${q(APP)}
NODE_SAN=${q(TL.node)}   # Node dùng khi PATH không có node, ví dụ khi mở app từ menu ứng dụng
THU_MUC="$HOME"${TL.thuMuc.length ? q(path.delimiter + TL.thuMuc.join(path.delimiter)) : ''}   # các thư mục dự án được nằm
[ -f "$APP/bin/doc-lab" ] || { echo "DOC.LAB: không thấy app ở $APP (thư mục đã bị dời hoặc xoá). Tải app về lại, rồi chạy trong thư mục app: node cai-dat.mjs" >&2; exit 1; }
# Biến người gọi đã đặt sẵn thì được giữ.
export DOCLAB_NODE="\${DOCLAB_NODE:-$NODE_SAN}" DOCLAB_ROOTS="\${DOCLAB_ROOTS:-$THU_MUC}"
exec "$APP/bin/doc-lab" "$@"
`;
const mucMenu = () => `[Desktop Entry]
Type=Application
Name=DOC.LAB
GenericName=Work pages
Comment=Trang làm việc: AI viết trang, bạn đọc, chọn phương án, hỏi và góp ý ngay cạnh đoạn chữ
Exec=${/^[\w@+=:,./-]+$/.test(LENH) ? LENH : `"${LENH.replace(/(["`$\\])/g, '\\$1').replace(/%/g, '%%')}"`}
Icon=doc-lab
Terminal=false
Categories=Office;
Keywords=doc;trang;spec;plan;hỏi;góp ý;mcp;
StartupWMClass=DOC.LAB
`;
// Máy chủ thoát với mã 0 (doc-lab stop, tự thoát vì rảnh) thì systemd để yên; chết kiểu khác thì 10 giây sau được bật lại.
const DON_VI = `[Unit]
Description=DOC.LAB: máy chủ của app, giữ cho link mở từ xa ở địa chỉ cố định luôn vào được
StartLimitIntervalSec=300
StartLimitBurst=6

[Service]
ExecStart=%h/.local/bin/doc-lab may-chu
Restart=on-failure
RestartSec=10

[Install]
WantedBy=default.target
`;
// Luật cửa sổ của KWin: Chrome bản Flatpak đặt mọi cửa sổ của nó dưới tên com.google.Chrome, kể cả cửa sổ app, nên cửa sổ
// DOC.LAB bị gộp vào biểu tượng Chrome. Luật này ép cửa sổ có tiêu đề kết thúc bằng DOC.LAB dùng mục doc-lab của menu.
const NHOM = 'doc-lab-cua-so';
const LUAT = { Description: 'DOC.LAB: biểu tượng riêng trên thanh tác vụ (cửa sổ app của Chrome có tiêu đề kết thúc bằng DOC.LAB)', desktopfile: 'doc-lab', desktopfilerule: '2', title: 'DOC\\.LAB$', titlematch: '3', wmclass: 'com\\.google\\.[Cc]hrome', wmclasscomplete: 'false', wmclassmatch: '3' };

/* ───────── một việc của bộ cài ───────── */
// `thieu()` trả chuỗi rỗng khi việc đã ở đúng chỗ, hoặc một câu nói còn thiếu gì; `lam()` làm việc đó và có thể trả một câu
// để in thêm; `nho()` chạy khi việc đang ở đúng chỗ (có sẵn, vừa làm xong, hoặc sẽ được làm khi chỉ xem), để ghi nó vào bản kê.
let hong = 0;
async function viec(ten, thieu, lam, nho) {
  let t; try { t = await thieu(); } catch (e) { t = che(e.message); }
  if (t && lenh === 'kiem') { hong++; return in1('thiếu', `${ten} (${t})`); }
  if (t && xem) { nho?.(); return in1('sẽ làm', `${ten} (${t})`); }
  if (!t) in1('đã có', ten);
  else {
    try { const them = await lam(); in1('xong', them ? `${ten}. ${them}` : ten); }
    catch (e) { hong++; return in1('lỗi', `${ten}: ${che(e.message)}`); }
  }
  nho?.();
}
const boQua = (ten, lyDo) => in1('bỏ qua', `${ten}: ${lyDo}`);

/* ───────── KWin ───────── */
// Đọc một nhóm của file cấu hình KDE. Khi ghi, KDE viết dấu \ thành \\.
function nhomKDE(ten) {
  const o = {}; let trong = false;
  for (const d of (doc(KWIN) || '').split('\n')) {
    if (d.startsWith('[')) trong = d.trim() === `[${ten}]`;
    else if (trong && d.includes('=')) o[d.slice(0, d.indexOf('='))] = d.slice(d.indexOf('=') + 1).replace(/\\\\/g, '\\');
  }
  return o;
}
const kwrite = (nhom, khoa, gt) => chay('kwriteconfig6', ['--file', 'kwinrulesrc', '--group', nhom, '--key', khoa, ...(gt === null ? ['--delete', ''] : [gt])]);
// Danh sách luật nằm ở nhóm General: KWin mới giữ nó ở khoá Order, bản trước ở rules kèm count. File đang có khoá nào thì sửa
// khoá đó; file chưa có khoá nào thì ghi cả hai, bản KWin nào cũng đọc được.
function danhSachLuat(coTen) {
  const g = nhomKDE('General');
  for (const k of ['Order', 'rules']) {
    if (!(k in g) && ('Order' in g || 'rules' in g)) continue;
    const dang = (g[k] || '').split(',').filter(Boolean), moi = coTen ? gop(dang, NHOM) : dang.filter(x => x !== NHOM);
    if (moi.join() === dang.join()) continue;
    kwrite('General', k, moi.length ? moi.join(',') : null);
    if (k === 'rules') kwrite('General', 'count', String(moi.length));
  }
}
const trongDanhSach = () => { const g = nhomKDE('General'); return [g.Order, g.rules].some(v => (v || '').split(',').includes(NHOM)); };
const napLaiKWin = () => { const l = ['qdbus-qt6', 'qdbus6', 'qdbus'].find(tim); if (l) chay(l, ['org.kde.KWin', '/KWin', 'reconfigure']); };
const lamMoiMenu = () => { if (tim('update-desktop-database')) chay('update-desktop-database', [path.dirname(MUC)]); if (tim('kbuildsycoca6')) chay('kbuildsycoca6', []); };

/* ───────── Claude Code ───────── */
// Hồ sơ mặc định (~/.claude) giữ cấu hình ở ~/.claude.json và chỉ được gọi tới khi KHÔNG đặt CLAUDE_CONFIG_DIR: đặt biến đó
// thành ~/.claude là trỏ sang một file cấu hình khác (~/.claude/.claude.json). Hồ sơ khác thì đặt biến đó thành thư mục của nó.
const macDinh = h => thuc(h) === thuc(NHA_CLAUDE) && thuc(process.env.CLAUDE_CONFIG_DIR || path.sep) !== thuc(h);
const envClaude = h => { const env = { ...process.env }; if (macDinh(h)) delete env.CLAUDE_CONFIG_DIR; else env.CLAUDE_CONFIG_DIR = h; return env; };
const claude = (h, ...thamSo) => chay(CLAUDE, ['mcp', ...thamSo], { env: envClaude(h), han: 60000 });   // `mcp get` nối thử tới máy chủ MCP rồi mới trả lời
const lenhTay = (h, viecGi) => `${macDinh(h) ? '' : `CLAUDE_CONFIG_DIR=${q(h)} `}claude mcp ${viecGi === 'go' ? 'remove doc-lab -s user' : `add --scope user doc-lab -- ${LENH} mcp`}`;
// Dòng lệnh hồ sơ này đang đăng ký cho doc-lab, rỗng khi chưa đăng ký. Hồ sơ chưa có file cấu hình thì không hỏi: lệnh
// `claude mcp get` tự tạo file đó, mà --xem và kiem không được ghi gì. Không bao giờ gọi `claude mcp list`: nó bật mọi máy chủ.
function mcpDang(h) {
  if (!fs.existsSync(macDinh(h) ? path.join(HOME, '.claude.json') : path.join(h, '.claude.json'))) return '';
  const r = claude(h, 'get', 'doc-lab'), l = r.ra.match(/^\s*Command:\s*(.+?)\s*$/m), t = r.ra.match(/^\s*Args:[ \t]*(.*?)\s*$/m);
  return r.ma === 0 && l ? `${l[1]} ${t ? t[1] : ''}`.trim() : '';
}
const mcpDung = d => { const [l, ...t] = d.split(' '); return !!d && thuc(l) === thuc(LENH) && t.join(' ') === 'mcp'; };
const giong = (a, b) => { try { return fs.readdirSync(a, { recursive: true }).every(t => fs.statSync(path.join(a, t)).isDirectory() || fs.readFileSync(path.join(a, t)).equals(fs.readFileSync(path.join(b, t)))); } catch { return false; } };
function chepThuMuc(a, b) {
  fs.rmSync(b, { recursive: true, force: true });
  for (const t of fs.readdirSync(a, { recursive: true })) {
    const tu = path.join(a, t), den = path.join(b, t);
    if (fs.statSync(tu).isDirectory()) fs.mkdirSync(den, { recursive: true }); else { fs.mkdirSync(path.dirname(den), { recursive: true }); fs.copyFileSync(tu, den); }
  }
}

/* ───────── cài, cập nhật, và kiểm (lệnh kiem đi cùng các bước này nhưng không làm gì) ───────── */
async function cai() {
  const co1 = { tep: [], mcp: [], kwin: false };   // những gì đang ở đúng chỗ, để ghi vào bản kê
  // Lệnh doc-lab
  await viec(`lệnh doc-lab (${gon(LENH)})`, () => {
    const c = doc(LENH);
    if (c === lenhBoc()) return (fs.statSync(LENH).mode & 0o777) === 0o755 ? '' : 'chưa có quyền chạy';
    if (!coDo(LENH)) return 'chưa có';
    return (c || '').includes(DAU) ? 'thiết lập hoặc nơi đặt app đã đổi' : 'ở đó đang có một file không do bộ cài sinh ra; nó được dời sang bên cạnh, không bị ghi đè';
  }, () => {
    let them = '';
    if (coDo(LENH) && !(doc(LENH) || '').includes(DAU)) {
      let cat = `${LENH}.ban-cu`; for (let k = 2; coDo(cat); k++) cat = `${LENH}.ban-cu-${k}`;
      fs.renameSync(LENH, cat); them = `File có sẵn ở đó không do bộ cài sinh ra, đã được dời sang ${gon(cat)}`;
    }
    ghi(LENH, lenhBoc(), 0o755); return them;
  }, () => co1.tep.push(LENH));
  if (!(process.env.PATH || '').split(path.delimiter).some(d => d && thuc(d) === thuc(path.dirname(LENH)))) in1('lưu ý', `${gon(path.dirname(LENH))} chưa nằm trong PATH, nên gõ "doc-lab" sẽ chưa chạy. Thêm dòng  export PATH="$HOME/.local/bin:$PATH"  vào ~/.bashrc (hoặc file tương ứng của shell đang dùng) rồi mở terminal mới. Trước lúc đó gọi bằng đường dẫn đầy đủ: ${gon(LENH)}`);
  // Mục trong menu ứng dụng và biểu tượng
  let doiMenu = false; const hinh = fs.readFileSync(path.join(APP, 'ui', 'icon.svg'));
  await viec(`mục DOC.LAB trong menu ứng dụng (${gon(MUC)})`, () => (doc(MUC) === mucMenu() ? '' : coDo(MUC) ? 'khác bản của bộ cài' : 'chưa có'), () => { ghi(MUC, mucMenu()); doiMenu = true; }, () => co1.tep.push(MUC));
  await viec(`biểu tượng (${gon(HINH)})`, () => { try { return fs.readFileSync(HINH).equals(hinh) ? '' : 'khác bản trong app'; } catch { return 'chưa có'; } }, () => { ghi(HINH, hinh); doiMenu = true; }, () => co1.tep.push(HINH));
  if (doiMenu) lamMoiMenu();
  // Luật cửa sổ KWin
  const tenLuat = 'luật cửa sổ KWin cho biểu tượng riêng trên thanh tác vụ';
  if (!tim('kwriteconfig6')) boQua(tenLuat, 'máy không có lệnh kwriteconfig6, tức không dùng KDE Plasma 6');
  else if (!tim('flatpak') || chay('flatpak', ['info', 'com.google.Chrome']).ma !== 0) boQua(tenLuat, 'chỉ cần khi Chrome trên máy là bản Flatpak');
  else await viec(tenLuat, () => { const g = nhomKDE(NHOM); return !Object.entries(LUAT).every(([k, v]) => g[k] === v) ? 'chưa có hoặc khác' : trongDanhSach() ? '' : 'chưa nằm trong danh sách luật'; },
    () => { for (const [k, v] of Object.entries(LUAT)) kwrite(NHOM, k, v); danhSachLuat(true); napLaiKWin(); }, () => { co1.kwin = true; });
  // Claude Code: skill và máy chủ MCP
  const hoSo = TL.hoSo.filter(h => laThuMuc(h) || (thuc(h) === thuc(NHA_CLAUDE) && CLAUDE) || boQua(`hồ sơ Claude Code ${gon(h)}`, 'thư mục này không còn trên máy'));
  if (!hoSo.length) boQua('Claude Code', `không thấy lệnh claude và không thấy thư mục ~/.claude. Có Claude Code rồi thì chạy lại bộ cài. Công cụ AI khác: đăng ký một máy chủ MCP có dòng lệnh  ${LENH} mcp , hoặc gọi công cụ bằng  doc-lab goi`);
  const noiSkill = new Map();   // hai hồ sơ có thể dùng chung một thư mục skills qua lối tắt: chỉ chép một lần
  for (const h of hoSo) { const d = path.join(h, 'skills'); if (!noiSkill.has(thuc(d))) noiSkill.set(thuc(d), d); }
  for (const d of noiSkill.values()) for (const s of ['doc-lab', ...TL.themSkill]) {
    const nguon = path.join(APP, 'skill', s), dich = path.join(d, s);
    await viec(`skill ${s} (${gon(dich)})`, () => (giong(nguon, dich) ? '' : coDo(dich) ? 'khác bản trong app' : 'chưa có'), () => chepThuMuc(nguon, dich), () => co1.tep.push(dich));
  }
  const hoSoMCP = [...new Map(hoSo.map(h => [thuc(h), h])).values()];
  if (hoSoMCP.length && !CLAUDE) boQua('đăng ký máy chủ MCP doc-lab với Claude Code', `không thấy lệnh claude trong PATH. Tự đăng ký bằng: ${hoSoMCP.map(h => lenhTay(h)).join('  ;  ')}`);
  else for (const h of hoSoMCP) await viec(`máy chủ MCP doc-lab cho Claude Code, hồ sơ ${gon(h)}`, () => { const d = mcpDang(h); return mcpDung(d) ? '' : d ? `đang đăng ký một dòng lệnh khác: ${d}` : 'chưa đăng ký'; }, () => {
    if (mcpDang(h)) claude(h, 'remove', 'doc-lab', '-s', 'user');
    const r = claude(h, 'add', '--scope', 'user', 'doc-lab', '--', LENH, 'mcp');
    if (r.ma !== 0) throw new Error(`${(r.loi || r.ra).trim() || 'lệnh claude không chạy được'}. Tự đăng ký bằng: ${lenhTay(h)}`);
  }, () => co1.mcp.push(h));
  // Bản kê: thứ lệnh kiem và lệnh go dựa vào. Không có khoá, không có link trong đó.
  const moi = { app: APP, version: VERSION, thietLap: TL, tep: gop(co1.tep, (ke.tep || []).filter(f => f === DICH_VU && coDo(f))), mcp: co1.mcp, kwin: co1.kwin, xa: !!ke.xa };
  await viec(`bản kê cài đặt (${gon(KE)})`, () => (!ke.app ? 'chưa có' : ke.app !== APP ? `đang ghi app nằm ở ${ke.app}` : ke.version !== VERSION ? `đang ghi bản ${ke.version}, còn file của app là bản ${VERSION}` : lenh === 'kiem' || JSON.stringify(ke) === JSON.stringify(moi) ? '' : 'cần ghi lại'), () => ghi(KE, JSON.stringify(moi, null, 1) + '\n'));
  // Máy chủ đang chạy: bộ cài không tự khởi động lại nó
  const tt = await trangThai();
  const khoiDongLai = () => (tim('systemctl') && sd('is-active', 'doc-lab').ra.trim() === 'active' ? 'systemctl --user restart doc-lab' : 'doc-lab stop  rồi  doc-lab --no-open');
  const trong = (d, ds) => ds.some(g => thuc(d) === thuc(g) || thuc(d).startsWith(thuc(g) + path.sep)), moiCo = [HOME, ...TL.thuMuc], dangCo = tt?.roots || moiCo;
  const ngoai = dangCo.filter(d => laThuMuc(d) && !trong(d, moiCo)), chuaNhan = moiCo.filter(d => !trong(d, dangCo));
  if (tt && tt.version !== VERSION) in1('lưu ý', `máy chủ DOC.LAB đang chạy là bản ${tt.version}, còn file của app là bản ${VERSION}. Khởi động lại nó để dùng bản mới: ${khoiDongLai()}`);
  if (chuaNhan.length) in1('lưu ý', `máy chủ DOC.LAB đang chạy chưa nhận thư mục dự án ${chuaNhan.join(', ')}. Nó nhận sau khi khởi động lại: ${khoiDongLai()}. Phiên AI đang mở thì phải mở phiên mới`);
  if (ngoai.length) in1('lưu ý', `máy chủ đang chạy còn cho dự án nằm ở ${ngoai.join(', ')}, nhưng thiết lập của bộ cài không có ${ngoai.length > 1 ? 'các thư mục' : 'thư mục'} đó: sau lần khởi động lại, dự án ở đó sẽ không mở được. Muốn giữ thì chạy lại bộ cài với ${ngoai.map(r => `--thu-muc ${q(r)}`).join(' ')}`);
  if (lenh === 'kiem') {
    // Lệnh chạy được từ đầu tới cuối. Câu trả lời của `goi status` không bao giờ được in ra: khi mở từ xa đang bật, nó có link kèm khoá.
    await viec('lệnh doc-lab chạy được', () => { const r = dl('--help'); return r.ma === 0 && r.ra.includes('doc-lab') ? '' : r.ma === null ? 'không chạy được lệnh đó' : `doc-lab --help kết thúc với mã ${r.ma}`; });
    await viec(`công cụ trả lời, và báo đúng bản ${VERSION}`, () => { const r = dl('goi', 'status', '{}'); let v = null; try { v = JSON.parse(r.ra).version; } catch { /* không phải JSON */ } return v === VERSION ? '' : v ? `doc-lab goi status báo bản ${v}` : r.ma === null ? 'không chạy được lệnh doc-lab goi status' : `doc-lab goi status kết thúc với mã ${r.ma} mà không trả lời đúng`; });
    if (ke.xa && coSystemd()) {
      await viec(`file dịch vụ giữ máy chủ chạy (${gon(DICH_VU)})`, () => (doc(DICH_VU) === DON_VI ? '' : 'chưa có hoặc khác bản của bộ cài; chạy lại: doc-lab cai-dat tailscale'));
      await viec('dịch vụ doc-lab đang chạy và tự bật khi máy khởi động', () => thieuDichVu() && `${thieuDichVu()}; chạy lại: doc-lab cai-dat tailscale`);
    }
    console.log(hong ? `Thiếu ${hong} thứ. Cài nốt bằng: node cai-dat.mjs (trong thư mục app), hoặc doc-lab cai-dat` : `Bản cài DOC.LAB ${VERSION} đủ và chạy được.`);
  } else if (xem) console.log('Chỉ xem: chưa có gì trên máy bị đổi.');
  else console.log(hong ? `Còn ${hong} việc hỏng (các dòng "lỗi" ở trên). Làm theo lời từng dòng rồi chạy lại bộ cài.` : `Đã cài DOC.LAB ${VERSION}. Công cụ doc-lab và skill có mặt ở các phiên AI mở sau lúc này. Kiểm lại: doc-lab cai-dat kiem\nĐọc và trả lời từ điện thoại hoặc máy khác (không bắt buộc): doc-lab cai-dat tailscale`);
}

/* ───────── đọc từ xa qua Tailscale Funnel ───────── */
const sd = (...thamSo) => chay('systemctl', ['--user', ...thamSo]);
const coSystemd = () => !!tim('systemctl') && sd('show-environment').ma === 0;
const thieuDichVu = () => (sd('is-active', 'doc-lab').ra.trim() !== 'active' ? 'dịch vụ chưa chạy' : sd('is-enabled', 'doc-lab').ra.trim() !== 'enabled' ? 'dịch vụ chưa được đặt tự bật' : '');
// Cổng 443 của tên Tailscale đang nối tới đâu: `ta` là tới cổng của app, `funnel` là đã mở ra Internet, `khac` tả thứ khác đang ở đó.
function cong443(ts, ten) {
  const r = chay(ts, ['funnel', 'status', '--json']); let c;
  try { c = JSON.parse(r.ra) || {}; } catch { dung(1, `Không đọc được cấu hình Funnel (tailscale funnel status --json): ${che((r.loi || r.ra).trim())}`); }
  const hp = `${ten}:443`, tcp = c.TCP?.['443'], h = c.Web?.[hp]?.Handlers || null;
  const ta = new RegExp(`^http://(127\\.0\\.0\\.1|localhost):${PORT}/?$`).test(h?.['/']?.Proxy || '');
  const khac = ta || (!h && (!tcp || tcp.HTTPS)) ? null : h ? Object.entries(h).map(([m, x]) => `${m} → ${x.Proxy || x.Path || 'một đoạn chữ'}`).join(', ') : `chuyển tiếp TCP${tcp.TCPForward ? ` tới ${tcp.TCPForward}` : ''}`;
  return { ta, funnel: ta && c.AllowFunnel?.[hp] === true, khac };
}
// `tailscale funnel --bg <cổng>`, không sudo. Khi mạng chưa bật Funnel, lệnh này in ra link để bật rồi đứng chờ người dùng bấm:
// đọc được link thì thôi chờ.
function batFunnel(ts) {
  return new Promise(xong => {
    const p = spawn(ts, ['funnel', '--bg', String(PORT)], { cwd: HOME, stdio: ['ignore', 'pipe', 'pipe'] }); let chu = '', hen = null;
    const het = setTimeout(() => p.kill(), 30000);
    const nghe = d => { chu += d; if (!hen && /https:\/\/login\.tailscale\.com\/\S+/.test(chu)) hen = setTimeout(() => p.kill(), 1500); };
    p.stdout.on('data', nghe); p.stderr.on('data', nghe);
    const ket = them => { clearTimeout(het); clearTimeout(hen); xong(chu + them); };
    p.on('error', e => ket(e.message)); p.on('close', () => ket(''));
  });
}
// Kiểm đường đi từ Internet. Trên chính máy này, tên <máy>.<mạng>.ts.net ra một địa chỉ trong mạng Tailscale, nên gọi tên đó
// không chứng minh gì về đường Internet. Vì vậy: hỏi địa chỉ công khai qua DNS-qua-HTTPS, rồi nối thẳng tới địa chỉ đó với đúng
// tên (SNI và Host). Địa chỉ trong mạng Tailscale, mạng riêng hay tại máy thì không bao giờ được tính là "từ Internet".
const KHONG_CONG_KHAI = ip => { const [a, b] = ip.split('.').map(Number); return a === 0 || a === 10 || a === 127 || a >= 224 || (a === 100 && b >= 64 && b <= 127) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 169 && b === 254); };
async function diaChiCongKhai(ten) {
  let loi = '';
  for (const u of (process.env.DOCLAB_THU_DOH || 'https://dns.google/resolve,https://cloudflare-dns.com/dns-query').split(',')) {
    try {
      const j = await (await fetch(`${u}?name=${encodeURIComponent(ten)}&type=A`, { headers: { Accept: 'application/dns-json' }, signal: AbortSignal.timeout(8000) })).json();
      const ds = (j.Answer || []).filter(x => x.type === 1 && /^\d+(\.\d+){3}$/.test(x.data)).map(x => x.data), cong = ds.find(ip => !KHONG_CONG_KHAI(ip));
      if (cong) return { ip: cong };
      return { loi: ds.length ? `DNS công khai trả về ${ds[0]}, không phải một địa chỉ Internet` : `DNS công khai chưa có địa chỉ cho ${ten} (sau lần đầu bật Funnel, Tailscale cần tới 10 phút); chạy lại lệnh này sau ít phút để kiểm lại` };
    } catch (e) { loi = `không hỏi được DNS qua HTTPS ở ${new URL(u).host} (${e.cause?.code || e.name})`; }
  }
  return { loi };
}
function goiTuNgoai(ip, ten, cookie) {
  const [h, p] = (process.env.DOCLAB_THU_NOI || `${ip}:443`).split(':');
  return new Promise(xong => {
    const yc = https.request({ host: h, port: +p, servername: ten, path: '/', method: 'GET', agent: false, timeout: 25000, headers: { Host: ten, ...(cookie ? { Cookie: cookie } : {}) } }, tra => {
      let than = ''; tra.setEncoding('utf8'); tra.on('data', d => { if (than.length < 65536) than += d; }); tra.on('end', () => xong({ ma: tra.statusCode, than }));
    });
    yc.on('timeout', () => yc.destroy(new Error('quá 25 giây không trả lời'))); yc.on('error', e => xong({ loi: e.code || e.message })); yc.end();
  });
}
// Trả { dat: true } khi vào được từ Internet, hoặc { loi } nói vì sao chưa kiểm được. `khoa` là null: chỉ kiểm nửa không có khoá.
async function kiemTuNgoai(ten, khoa) {
  const d = await diaChiCongKhai(ten);
  if (!d.ip) return { loi: d.loi };
  const a = await goiTuNgoai(d.ip, ten);
  if (a.loi) return { loi: `không nối được tới địa chỉ công khai của ${ten} (${a.loi})` };
  if (a.ma !== 403 || a.than !== '') return { loi: `không đưa khoá mà địa chỉ công khai trả mã ${a.ma}${a.than ? ' kèm nội dung' : ''}, trong khi app phải trả mã 403 với thân trống${a.ma === 502 ? ' (mã 502: Funnel đã nối nhưng máy chủ của app không trả lời)' : ''}` };
  if (khoa === null) return { dat: true };
  const b = await goiTuNgoai(d.ip, ten, `dl_k=${khoa}`);
  if (b.loi || b.ma !== 200 || !b.than.includes('<title>DOC.LAB</title>')) return { loi: `đưa khoá mà địa chỉ công khai ${b.loi ? `không trả lời (${b.loi})` : `trả mã ${b.ma}`}, trong khi app phải trả trang của nó` };
  return { dat: true };
}
const THU_NOI = process.env.DOCLAB_THU_NOI ? ` (PHÉP THỬ: yêu cầu được nối tới ${process.env.DOCLAB_THU_NOI}, không phải địa chỉ công khai)` : '';

async function tailscale() {
  const buoc = async (...a) => { await viec(...a); if (hong) process.exit(1); };
  const lai = 'Xong thì chạy lại: doc-lab cai-dat tailscale';
  if (!chayDuoc(LENH)) dung(5, `Máy chưa có lệnh doc-lab (${gon(LENH)}). Cài trước bằng  node cai-dat.mjs  trong thư mục app, rồi chạy lại lệnh này.`);
  const ts = tim('tailscale');
  if (!ts) dung(10, `Máy chưa có Tailscale. Người dùng cài nó theo https://tailscale.com/download/linux rồi đăng nhập bằng  sudo tailscale up  (lệnh đó in ra một link để mở trong trình duyệt); tài khoản miễn phí là đủ. ${lai}`);
  const r = chay(ts, ['status', '--json'], { han: 15000 }); let st = null;
  try { st = JSON.parse(r.ra); } catch { /* không phải JSON: tailscaled không chạy */ }
  if (!st?.Self || st.BackendState !== 'Running') dung(11, `Tailscale trên máy chưa chạy hoặc chưa đăng nhập (${st?.BackendState ? `trạng thái ${st.BackendState}` : che((r.loi || r.ra).trim().split('\n')[0]) || 'lệnh tailscale status không trả lời'}). Người dùng chạy  sudo tailscale up  rồi đăng nhập theo link nó in ra. ${lai}`);
  const ten = String(st.Self.DNSName || '').replace(/\.$/, '').toLowerCase(), coQuyen = c => c in (st.Self.CapMap || {}) || (st.Self.Capabilities || []).includes(c);
  if (!ten || !(coQuyen('https') || (st.CertDomains || []).length)) dung(12, `Mạng Tailscale này chưa bật chứng chỉ HTTPS, thứ Funnel cần. Người dùng mở https://login.tailscale.com/admin/dns bằng tài khoản quản trị mạng, bật MagicDNS nếu chưa bật, rồi bấm "Enable HTTPS" ở mục HTTPS Certificates. ${lai}`);
  in1('đã có', `Tailscale đang chạy và đã đăng nhập; mạng đã bật chứng chỉ HTTPS; tên máy trên Internet là ${ten}`);
  // Funnel nối tên đó tới cổng của app
  let c = cong443(ts, ten);
  if (c.khac) dung(15, `Cổng 443 của ${ten} đang phục vụ thứ khác (${c.khac}); bộ cài không ghi đè lên nó. Xem bằng: tailscale funnel status. Người dùng quyết: giữ thứ đang chạy (khi đó máy này không đặt được đọc từ xa qua Tailscale), hoặc gỡ nó bằng  sudo tailscale funnel --https=443 off . ${lai}`);
  const tenFunnel = `Funnel nối https://${ten} tới cổng ${PORT} của app`;
  if (c.funnel) in1('đã có', tenFunnel);
  else if (xem) in1('sẽ làm', `${tenFunnel}: tailscale funnel --bg ${PORT} (máy đòi quyền quản trị thì bộ cài dừng và in đúng một lệnh cần chạy)`);
  else {
    const chu = await batFunnel(ts), link = chu.match(/https:\/\/login\.tailscale\.com\/\S+/)?.[0];
    c = cong443(ts, ten);
    if (c.funnel) in1('xong', tenFunnel);
    else if (link || !coQuyen('funnel')) dung(13, `Mạng Tailscale này chưa cho máy dùng Funnel. Người dùng mở link dưới đây bằng tài khoản quản trị mạng và bấm bật${link ? ' (link do Tailscale in ra)' : `; Tailscale nói: ${che(chu.trim()) || 'không nói gì'}`}. ${lai}\n  ${link || 'https://login.tailscale.com/admin/acls/file  (cách làm: https://tailscale.com/kb/1223/funnel)'}`);
    else if (/access denied|sudo tailscale/i.test(chu)) dung(14, `Nối Funnel tới cổng của app cần quyền quản trị của máy, và bộ cài không tự gọi sudo. Chạy đúng một lệnh dưới đây. ${lai}\n  sudo tailscale funnel --bg ${PORT}`);
    else dung(1, `Lệnh  tailscale funnel --bg ${PORT}  không nối được. Tailscale nói: ${che(chu.trim()) || 'không nói gì'}`);
  }
  // Dịch vụ giữ máy chủ chạy. Dịch vụ đang chạy thì không bao giờ bị khởi động lại.
  if (!coSystemd()) {
    boQua('dịch vụ giữ máy chủ chạy', 'máy không có systemd của người dùng, nên không có gì bật lại máy chủ khi nó tắt: link chỉ vào được khi máy chủ của app đang chạy (bật lại bằng: doc-lab xa)');
  } else {
    await buoc(`file dịch vụ (${gon(DICH_VU)})`, () => (doc(DICH_VU) === DON_VI ? '' : coDo(DICH_VU) ? 'khác bản của bộ cài' : 'chưa có'), () => { ghi(DICH_VU, DON_VI); sd('daemon-reload'); });
    await buoc('dịch vụ doc-lab giữ máy chủ chạy, và tự bật khi máy khởi động', thieuDichVu, async () => {
      if (sd('is-active', 'doc-lab').ra.trim() === 'active') { sd('enable', 'doc-lab'); return ''; }
      // Máy chủ bật theo yêu cầu đang chạy thì tắt nó trước, để dịch vụ là thứ giữ máy chủ. Không làm vậy thì lệnh của dịch vụ
      // thấy đã có máy chủ, thoát với mã 0, và không ai bật lại khi máy chủ đó tắt.
      const dangChay = !!(await trangThai());
      if (dangChay) { dl('stop'); if (await cho(async () => !(await trangThai()), 8000) !== true) throw new Error(`máy chủ đang chạy ở cổng ${PORT} không tắt được. Tắt nó bằng  doc-lab stop  rồi chạy lại lệnh này`); }
      const b = sd('enable', '--now', 'doc-lab');
      if (b.ma !== 0 || !(await cho(trangThai, 12000))) throw new Error(`dịch vụ không bật được máy chủ${b.ma !== 0 ? ` (${(b.loi || b.ra).trim()})` : ''}. Xem lý do bằng: systemctl --user status doc-lab`);
      return dangChay ? 'Máy chủ bật theo yêu cầu đang chạy đã được tắt, và dịch vụ bật lại máy chủ' : '';
    });
    const nguoi = os.userInfo().username, linger = () => chay('loginctl', ['show-user', nguoi, '--property=Linger', '--value']).ra.trim() === 'yes';
    const tenLinger = 'dịch vụ chạy từ lúc máy khởi động, chưa cần ai đăng nhập (linger)';
    if (!tim('loginctl')) boQua(tenLinger, 'máy không có lệnh loginctl');
    else if (linger()) in1('đã có', tenLinger);
    else if (xem) in1('sẽ làm', `${tenLinger}: loginctl enable-linger ${nguoi}`);
    else { chay('loginctl', ['--no-ask-password', 'enable-linger', nguoi]); if (linger()) in1('xong', tenLinger); else in1('lưu ý', `chưa bật được linger khi không có quyền quản trị: dịch vụ, và cả link, chỉ chạy sau khi bạn đăng nhập vào máy. Muốn link vào được ngay từ lúc máy khởi động thì chạy: sudo loginctl enable-linger ${nguoi}`); }
  }
  // Địa chỉ cố định. Đang bật ở đúng tên này thì không đụng tới: khoá và link người dùng đang cầm phải giữ nguyên.
  if (!xem && !(await trangThai())) dl('--no-open');
  const giu = async () => { const tt = await trangThai(); return !!tt?.remote?.on && tt.remote.kept === true && tt.remote.host === ten; };
  await buoc(`địa chỉ cố định ${ten}`, async () => ((await giu()) ? '' : 'chưa đặt hoặc đang tắt'), async () => {
    const d = dl('xa', 'co-dinh', ten);   // lệnh này in ra link có khoá: không in lại ở đây
    if (d.ma !== 0 || !(await giu())) throw new Error(`lệnh  doc-lab xa co-dinh ${ten}  không đặt được${d.loi.trim() ? ` (${d.loi.trim()})` : ''}`);
  });
  if (xem) {
    if (c.funnel) { const n = await kiemTuNgoai(ten, null); in1(n.dat ? 'đã có' : 'lưu ý', n.dat ? `từ Internet, địa chỉ công khai của ${ten} trả lời và từ chối khi không có khoá (nửa có khoá chỉ kiểm ở lần chạy thật)${THU_NOI}` : `chưa kiểm được từ ngoài: ${n.loi}`); }
    else in1('sẽ làm', 'kiểm từ Internet: không có khoá thì bị từ chối, có khoá thì vào tới app');
    return console.log('Chỉ xem: chưa có gì trên máy bị đổi, và link có khoá chỉ được in ở lần chạy thật.');
  }
  // Link có khoá: lấy từ lệnh doc-lab xa, dùng khoá để kiểm từ Internet (khoá đi trong yêu cầu, không qua tham số của lệnh nào),
  // rồi in nguyên hai dòng của lệnh đó làm hai dòng cuối.
  const x = dl('xa'), khoa = (() => { try { const u = new URL(x.ra.split('\n')[0]); return u.hostname === ten ? u.searchParams.get('k') : null; } catch { return null; } })();
  if (x.ma !== 0 || !khoa) dung(1, `Lệnh  doc-lab xa  không trả link của ${ten}${x.loi.trim() ? ` (${che(x.loi.trim())})` : ''}.`);
  const n = await kiemTuNgoai(ten, khoa);
  in1(n.dat ? 'xong' : 'lưu ý', n.dat ? `từ Internet vào được: không có khoá thì bị từ chối, có khoá thì vào tới app${THU_NOI}` : `chưa kiểm được từ ngoài: ${n.loi}`);
  if (ke.app) { const moi = { ...ke, tep: gop(ke.tep, coDo(DICH_VU) && DICH_VU), xa: true }; if (JSON.stringify(moi) !== JSON.stringify(ke)) ghi(KE, JSON.stringify(moi, null, 1) + '\n'); }
  else in1('lưu ý', `máy chưa có bản kê cài đặt (${gon(KE)}), nên lệnh kiem và go chưa biết tới dịch vụ này. Chạy  doc-lab cai-dat  rồi chạy lại lệnh này để ghi nó vào bản kê.`);
  console.log('Link cho người dùng. Ai cầm link này thì đọc được mọi trang và ghi được câu trả lời như họ: chỉ đưa nó trong chat với họ.');
  process.stdout.write(x.ra);
}

/* ───────── gỡ ───────── */
async function go() {
  if (!ke.app) dung(5, `Không thấy bản kê cài đặt (${gon(KE)}), nên không biết bộ cài đã ghi những gì: không gỡ gì cả. Bản cài bằng tay thì gỡ theo mục "Gỡ" của PHAT-TRIEN.md.`);
  const bo = async (ten, lam) => {
    if (xem) return in1('sẽ làm', `gỡ ${ten}`);
    try { await lam(); in1('xong', `gỡ ${ten}`); } catch (e) { hong++; in1('lỗi', `gỡ ${ten}: ${che(e.message)}`); }
  };
  const tep = ke.tep || [], cuaBoCai = f => [LENH, MUC, HINH].includes(f) || (path.basename(path.dirname(f)) === 'skills' && fs.existsSync(path.join(f, 'SKILL.md')));
  if (tep.includes(DICH_VU) && coDo(DICH_VU)) await bo(`dịch vụ doc-lab (${gon(DICH_VU)})`, () => { const coSd = coSystemd(); if (coSd) sd('disable', '--now', 'doc-lab'); fs.rmSync(DICH_VU, { force: true }); if (coSd) sd('daemon-reload'); });
  if (await trangThai()) await bo('máy chủ DOC.LAB đang chạy (tắt nó)', async () => { chay(chayDuoc(LENH) ? LENH : path.join(APP, 'bin', 'doc-lab'), ['stop']); if (await cho(async () => !(await trangThai()), 8000) !== true) throw new Error('máy chủ chưa tắt; tắt bằng: doc-lab stop'); });
  for (const h of ke.mcp || []) {   // trước khi xoá lệnh doc-lab: lệnh claude còn hỏi tới nó
    if (!CLAUDE) boQua(`đăng ký máy chủ MCP ở hồ sơ ${gon(h)}`, `không thấy lệnh claude. Tự gỡ bằng: ${lenhTay(h, 'go')}`);
    else if (mcpDung(mcpDang(h))) await bo(`đăng ký máy chủ MCP doc-lab, hồ sơ ${gon(h)}`, () => { const r = claude(h, 'remove', 'doc-lab', '-s', 'user'); if (r.ma !== 0) throw new Error(`${(r.loi || r.ra).trim()}. Tự gỡ bằng: ${lenhTay(h, 'go')}`); });
  }
  for (const f of tep.filter(f => f !== DICH_VU && coDo(f))) {
    if (!cuaBoCai(f) || (f === LENH && !(doc(f) || '').includes(DAU))) boQua(gon(f), 'thứ đang ở đó không phải thứ bộ cài ghi, nên được để nguyên');
    else await bo(gon(f), () => fs.rmSync(f, { recursive: true, force: true }));
  }
  if (ke.kwin && tim('kwriteconfig6') && (Object.keys(nhomKDE(NHOM)).length || trongDanhSach())) await bo('luật cửa sổ KWin', () => { for (const k of Object.keys(nhomKDE(NHOM))) kwrite(NHOM, k, null); danhSachLuat(false); napLaiKWin(); });
  if (!xem) lamMoiMenu();
  await bo(`bản kê cài đặt (${gon(KE)})`, () => fs.rmSync(KE, { force: true }));
  if (caDuLieu) await bo(`thư mục dữ liệu ${gon(DATA)}, cùng hồ sơ trình duyệt của cửa sổ app`, () => { fs.rmSync(DATA, { recursive: true, force: true }); fs.rmSync(path.join(HOME, '.var', 'app', 'com.google.Chrome', 'data', 'doc-lab-app'), { recursive: true, force: true }); });
  else boQua(`thư mục dữ liệu ${gon(DATA)}`, 'được giữ lại; muốn xoá cả nó thì thêm --ca-du-lieu');
  // Funnel do tailscaled giữ và gỡ nó cần quyền quản trị: bộ cài chỉ in ra lệnh.
  const ts = tim('tailscale'); let st = null;
  if (ts) { try { st = JSON.parse(chay(ts, ['status', '--json'], { han: 15000 }).ra); } catch { /* Tailscale không chạy: không có gì để nhắc */ } }
  const ten = String(st?.Self?.DNSName || '').replace(/\.$/, '').toLowerCase();
  if (ten && cong443(ts, ten).ta) in1('lưu ý', `Tailscale vẫn nối https://${ten} tới cổng ${PORT} của máy này. Gỡ nó cần quyền quản trị; chạy: sudo tailscale funnel --https=443 off`);
  console.log(xem ? 'Chỉ xem: chưa có gì trên máy bị đổi.' : hong ? `Còn ${hong} thứ chưa gỡ được (các dòng "lỗi" ở trên).` : `Đã gỡ DOC.LAB khỏi máy. Thư mục app (${gon(APP)}) không bị đụng tới: xoá tay nếu không cần nữa.`);
}

// Lỗi không lường trước chỉ được in thành một dòng đã che khoá, không in cả khối lỗi của Node.
try { await ({ cai, kiem: cai, tailscale, go })[lenh](); } catch (e) { in1('lỗi', che(e?.message || e)); process.exit(1); }
process.exit(hong ? 1 : 0);
