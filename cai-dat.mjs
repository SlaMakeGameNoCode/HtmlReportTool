#!/usr/bin/env node
// DOC.LAB: bộ cài. Cần Node 20 trở lên, không cần gói ngoài. Bộ cài không bao giờ gọi sudo.
// Linux và Windows: mọi lệnh dưới đây. macOS: chưa. Windows, máy chính: lệnh doc-lab là ba file (doc-lab.mjs, doc-lab.cmd, doc-lab),
// mục DOC.LAB nằm trong menu Start, và máy chủ được giữ chạy bằng một lối tắt trong thư mục Startup thay cho systemd (xem PHAT-TRIEN.md).
//   node cai-dat.mjs             cài, hoặc cập nhật bản đã cài. Chạy lại bao nhiêu lần cũng được.
//   node cai-dat.mjs kiem        chỉ kiểm. Mã thoát 0 khi mọi thứ cần có đều có; thiếu gì thì mỗi thứ một dòng "thiếu: …".
//   node cai-dat.mjs tailscale   đặt đường đọc từ xa qua Tailscale Funnel: một link cố định, mở được từ điện thoại hoặc máy khác.
//                                Dừng ở đâu thì nói rõ phải làm gì; làm xong thì chạy lại đúng lệnh này, tới khi mã thoát là 0.
//   node cai-dat.mjs nhieu-may   biến máy đã cài này thành máy chính: DOC.LAB ở đây nhận trang của các máy khác trong mạng Tailscale.
//   node cai-dat.mjs noi <tên máy chính>
//                                cài máy này làm máy phụ: chỉ có công cụ cho AI (không máy chủ, không cửa sổ app), rồi xin vào DOC.LAB
//                                của máy chính. Chạy lại tới khi mã thoát là 0. Thêm --xin-lai: sau khi bị gỡ, xin lại bằng khoá mới.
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
// Mã thoát: 0 xong · 1 có việc hỏng · 2 tham số sai · 3 hệ điều hành này chưa được hỗ trợ (macOS) · 4 Node cũ hơn 20
//           5 máy chưa cài (tailscale, nhieu-may, go)
//           6 máy đang cài kiểu khác (bản đầy đủ và máy phụ không ở chung một máy): gỡ bằng go rồi cài lại
//   lệnh tailscale: 10 máy chưa có Tailscale · 11 Tailscale chưa chạy hoặc chưa đăng nhập · 12 mạng chưa bật chứng chỉ HTTPS
//                   13 mạng chưa bật Funnel · 14 cần quyền quản trị cho một lệnh · 15 cổng 443 đang phục vụ thứ khác
//   lệnh nhieu-may: 10 và 11 như trên
//   lệnh noi:       20 máy chưa có Tailscale · 21 Tailscale chưa chạy, chưa đăng nhập, chưa có địa chỉ IPv4, hoặc bản Tailscale ở
//                   đây không nêu mã của máy chính · 22 mạng không có máy mang tên đó (tên Tailscale cấp trong mạng, hoặc địa chỉ
//                   của máy trong mạng), hoặc có hơn một máy ứng với tên đó · 23 máy chính không trả lời ở cửa của nó
//                   24 đã xin, đang chờ chủ dự án nhận ở máy chính · 25 chủ dự án đã gỡ máy này · 26 máy chính từ chối lời xin
//                   27 tên máy chính giờ là của một máy khác với máy đã nối
// Khoá của máy phụ nằm trong <thư mục dữ liệu>/may-chinh.json, chỉ người dùng của máy đọc được (Linux: quyền 600; Windows: bộ cài xem
// danh sách quyền của file, và chốt riêng file đó khi thư mục chứa nó cho người khác đọc). Bộ cài không bao giờ in khoá ra.
// Windows: bộ cài và app không bao giờ chạy lệnh nào qua cmd.exe hay PowerShell, và không chạy file .cmd, .bat: xem PHAT-TRIEN.md.
// Link có khoá chỉ hiện ở một chỗ: hai dòng cuối của một lần chạy "tailscale" thành công, không có --xem.
// Chỉ dùng trong phép thử (cong-cu/thu-cai-dat.mjs): các biến DOCLAB_THU_HE, DOCLAB_THU_DOH, DOCLAB_THU_NOI.
import crypto from 'node:crypto';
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
let lenh = 'cai', xem = false, caDuLieu = false, xinLai = false, mayChinh = '';
for (let a = process.argv.slice(2), i = 0; i < a.length; i++) {
  const lay = () => (i + 1 < a.length ? a[++i] : dung(2, `thiếu giá trị sau ${a[i]} (xem: node cai-dat.mjs --help)`));
  if (a[i] === '--help' || a[i] === '-h') {   // lời đầu file này, từ dòng 2 tới hết khối chú thích
    const d = fs.readFileSync(TEP_NAY, 'utf8').split('\n').slice(1);
    console.log(d.slice(0, d.findIndex(x => !x.startsWith('//'))).map(x => x.replace(/^\/\/ ?/, '')).join('\n'));
    process.exit(0);
  } else if (a[i] === '--xem') xem = true;
  else if (a[i] === '--ca-du-lieu') caDuLieu = true;
  else if (a[i] === '--xin-lai') xinLai = true;
  else if (a[i] === 'noi' && lenh === 'cai') { lenh = 'noi'; mayChinh = lay(); }
  else if (a[i] === '--thu-muc') co.thuMuc.push(lay());
  else if (a[i] === '--them-skill') co.themSkill.push(lay());
  else if (a[i] === '--ho-so') co.hoSo.push(lay());
  else if (['kiem', 'tailscale', 'nhieu-may', 'go'].includes(a[i]) && lenh === 'cai') lenh = a[i];
  else dung(2, `không hiểu tham số "${a[i]}" (xem: node cai-dat.mjs --help)`);
}
// Linux và Windows: mọi lệnh. Hệ điều hành khác: không lệnh nào.
const HE = process.env.DOCLAB_THU_HE || process.platform, WIN = HE === 'win32';
if (HE !== 'linux' && !WIN) dung(3, 'Bộ cài DOC.LAB chạy trên Linux và Windows. Hệ điều hành này chưa được hỗ trợ. Chưa có gì được ghi lên máy.');
if (+process.versions.node.split('.')[0] < 20) dung(4, `DOC.LAB cần Node 20 trở lên, còn Node đang chạy là bản ${process.versions.node}. Cài Node mới hơn rồi chạy lại. Chưa có gì được ghi lên máy.`);
const { DATA, PORT, VERSION } = await import('./app/store.mjs');   // nạp sau hai điều kiện trên: mã của app cần Node 20
const { lnk, docLnk, cungViec } = await import('./app/loi-tat.mjs');

/* ───────── đường dẫn và công cụ nhỏ ───────── */
const DL = process.env.XDG_DATA_HOME || path.join(HOME, '.local', 'share'), CH = process.env.XDG_CONFIG_HOME || path.join(HOME, '.config');
const BIN = path.join(HOME, '.local', 'bin'), LENH = path.join(BIN, 'doc-lab'), HINH = path.join(DL, 'icons', 'hicolor', 'scalable', 'apps', 'doc-lab.svg');
// Windows: lệnh là ba file trong thư mục đó. doc-lab.mjs mang thiết lập của máy và là file máy chủ MCP được đăng ký tới;
// doc-lab.cmd (cmd, PowerShell) và doc-lab (Git Bash) chỉ để gọi nó.
const LENH_MJS = path.join(BIN, 'doc-lab.mjs'), LENH_CMD = path.join(BIN, 'doc-lab.cmd');
const KWIN = path.join(CH, 'kwinrulesrc'), KE = path.join(DATA, 'cai-dat.json');
// Windows, máy chính: hai lối tắt thay cho mục menu và dịch vụ systemd. Mục DOC.LAB trong menu Start, và lối tắt trong thư mục Startup
// chạy  doc-lab may-chu --nen  khi người dùng đăng nhập. Cả hai nằm trong thư mục của riêng người dùng: không cần quyền quản trị.
const START = path.join(process.env.APPDATA || path.join(HOME, 'AppData', 'Roaming'), 'Microsoft', 'Windows', 'Start Menu', 'Programs'), ICO = path.join(APP, 'bin', 'doc-lab.ico');
const MUC = WIN ? path.join(START, 'DOC.LAB.lnk') : path.join(DL, 'applications', 'doc-lab.desktop');
const DICH_VU = WIN ? path.join(START, 'Startup', 'DOC.LAB may chu.lnk') : path.join(CH, 'systemd', 'user', 'doc-lab.service');
const LENH_MAY = WIN ? LENH_MJS : LENH;   // file cho biết máy đã có lệnh doc-lab
// Một lệnh cần quyền quản trị: Linux qua sudo; Windows trong một terminal mở bằng "Run as administrator". Bộ cài không tự làm việc đó.
const QUAN_TRI = l => (WIN ? `${l}   (trong một terminal mở bằng "Run as administrator": chuột phải vào Terminal hoặc PowerShell trong menu Start)` : `sudo ${l}`);
const DAU = 'doc-lab-cai-dat';   // lệnh ở ~/.local/bin có dấu này là do bộ cài sinh ra
const gon = f => (f === HOME || f.startsWith(HOME + path.sep) ? '~' + f.slice(HOME.length) : f);
const doc = f => { try { return fs.readFileSync(f, 'utf8'); } catch { return null; } };
// File đang có đúng với nội dung này: từng byte; riêng lối tắt (.lnk) thì so việc nó làm, vì Windows ghi lại file lối tắt sau lần đầu nó
// được mở (cỡ và giờ của chương trình, LinkInfo của riêng nó): file đó vẫn là của bộ cài, không phải ghi lại.
const giongTep = (f, nd) => { let b; try { b = fs.readFileSync(f); } catch { return false; } return b.equals(Buffer.isBuffer(nd) ? nd : Buffer.from(nd)) || (/\.lnk$/i.test(f) && Buffer.isBuffer(nd) && cungViec(docLnk(b), docLnk(nd), d => { try { return fs.realpathSync.native(d).toLowerCase(); } catch { return d.toLowerCase(); } })); };
const coDo = f => !!fs.lstatSync(f, { throwIfNoEntry: false });
const laThuMuc = d => { try { return fs.statSync(d).isDirectory(); } catch { return false; } };
const chayDuoc = f => { try { fs.accessSync(f, fs.constants.X_OK); return fs.statSync(f).isFile(); } catch { return false; } };
const thuc = f => { try { return fs.realpathSync(f); } catch { return path.resolve(f); } };
const cung = (a, b) => (WIN ? thuc(a).toLowerCase() === thuc(b).toLowerCase() : thuc(a) === thuc(b));   // cùng một file hoặc thư mục; Windows không phân biệt chữ hoa chữ thường
const tuyet = d => path.resolve(d === '~' || d.startsWith('~/') || (WIN && d.startsWith('~\\')) ? HOME + d.slice(1) : d);
const gop = (...ds) => [...new Set(ds.flat().filter(Boolean))];
const q = s => `'${String(s).replace(/'/g, `'\\''`)}'`;   // một chuỗi viết cho shell
// Một đường dẫn viết trong lệnh in ra trên Windows: dùng dấu "/", thứ Git Bash, PowerShell và cmd đều nhận trong một tham số, và
// nằm trong dấu nháy kép khi có ký tự nào ngoài các ký tự thường gặp: cách đặt dấu nháy duy nhất cả ba đọc như nhau. Đường dẫn có
// "$" hoặc dấu nháy ngược, thứ Git Bash và PowerShell điền vào cả bên trong dấu nháy kép, thì nằm trong dấu nháy đơn (hai shell đó
// đọc được; cmd thì không).
const qw = f => { const d = String(f).replace(/\\/g, '/'); return /^[\w.:/~@+=,-]+$/.test(d) ? d : /[$`"]/.test(d) ? q(d) : `"${d}"`; };
// Cách một dòng in ra gọi lệnh doc-lab. Windows, khi thư mục của lệnh không nằm trong PATH: Node kèm file, thứ shell nào ở đó cũng chạy được.
const TRONG_PATH = (process.env.PATH || '').split(path.delimiter).some(d => d && cung(d, BIN)), DL_GOI = WIN && !TRONG_PATH ? `node ${qw(LENH_MJS)}` : 'doc-lab';
// Mọi chữ lấy từ lệnh khác đều đi qua đây trước khi in: khoá của link mở từ xa không bao giờ ra màn hình theo đường này.
const che = s => String(s).replace(/([?&]k=|dl_k=)[A-Za-z0-9_-]+/g, '$1…');
const cho = async (dk, ms) => { for (const het = Date.now() + ms; ;) { const v = await dk(); if (v || Date.now() > het) return v; await new Promise(r => setTimeout(r, 200)); } };
// Windows: một chương trình khác có thể đang mở file đích trong chốc lát (trình diệt virus đọc thứ vừa được ghi), và khi đó việc
// thay file bị từ chối; thử lại trong chừng hai giây.
function doiTen(tu, den) {
  for (let i = 0; ; i++) {
    try { return fs.renameSync(tu, den); }
    catch (e) { if (process.platform !== 'win32' || !['EPERM', 'EACCES', 'EBUSY'].includes(e.code) || i >= 25) throw e; Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 10 + i * 5); }
  }
}
function ghi(f, noiDung, mode = 0o644) {   // ghi ra file tạm rồi đổi tên: file đang được dùng không bao giờ ở trạng thái ghi dở
  fs.mkdirSync(path.dirname(f), { recursive: true });
  const tam = `${f}.${process.pid}.tmp`;
  fs.writeFileSync(tam, noiDung, { mode }); fs.chmodSync(tam, mode);
  try { doiTen(tam, f); } catch (e) { try { fs.rmSync(tam, { force: true }); } catch { /* lỗi của việc đổi tên mới là lỗi cần báo */ } throw e; }   // thay không được: file cũ còn nguyên, file tạm không nằm lại
}
// Một lệnh của máy, tìm theo tên trong PATH. Windows: file chương trình mang tên đó (.exe), hoặc, khi `duoi` cho phép, file .cmd
// hay .bat mà một trình quản lý gói ghi ra cho nó (file như vậy được chạy thế nào: lenhThat); PATH không có thì nhìn vào chỗ bộ cài
// riêng của chương trình đó đặt nó (`macDinh`).
const tim = (ten, duoi = WIN ? ['.exe'] : [''], macDinh = []) => {
  for (const d of (process.env.PATH || '').split(path.delimiter).filter(Boolean)) for (const e of duoi) if (chayDuoc(path.join(d, ten + e))) return path.join(d, ten + e);
  return (WIN ? macDinh : []).filter(Boolean).find(chayDuoc) || null;
};
// Chạy một lệnh, không qua shell, có hạn giờ. `ma` là null khi lệnh không chạy được hoặc quá giờ.
function chay(lenhChay, thamSo, { env = process.env, han = 30000 } = {}) {
  const r = spawnSync(lenhChay, thamSo, { encoding: 'utf8', timeout: han, env, cwd: HOME, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
  return { ma: r.error ? null : r.status, ra: r.stdout || '', loi: (r.stderr || '') + (r.error ? r.error.message : '') };
}
// Windows: một file .cmd hay .bat không bao giờ được chạy. Chạy nó là chạy cmd.exe, và cmd.exe đọc cả dòng lệnh như một ngôn ngữ
// riêng: dấu "&" hay "%" trong một đường dẫn (thư mục nhà, thư mục app, thư mục của chính file đó) thành lệnh hoặc biến ở đó, và
// không cách đặt dấu nháy nào đúng cho mọi file mà dòng lệnh ấy được chuyển tiếp tới. Vì vậy, với một file npm, pnpm hay yarn ghi
// ra để gọi lệnh của một gói, bộ cài đọc xem file đó gọi chương trình nào (dòng cuối của nó: "%dp0%\node_modules\…\cli.js" %*) rồi
// tự chạy chương trình ấy: [chương trình, …các tham số đầu của nó]. null khi file không ghi điều đó theo dạng trên; lệnh khi ấy
// được coi là lệnh bộ cài không chạy được, và dòng bộ cài in ra nêu lệnh để người dùng tự gõ.
function lenhThat(f) {
  if (!f || !WIN || !/\.(cmd|bat)$/i.test(f)) return f ? [f] : null;
  const m = [...(doc(f) || '').matchAll(/"%(?:~dp0|dp0%)[\\/]?([^"%]+)"\s+%\*/g)].at(-1), dich = m && path.join(path.dirname(f), ...m[1].split(/[\\/]+/));
  if (!dich || !chayDuoc(dich)) return null;
  if (/\.exe$/i.test(dich)) return [dich];
  let dau = ''; try { const h = fs.openSync(dich, 'r'), b = Buffer.alloc(120); dau = b.toString('utf8', 0, fs.readSync(h, b, 0, 120, 0)); fs.closeSync(h); } catch { /* không đọc được: coi như không phải một file lệnh của Node */ }
  if (!/\.[cm]?js$/i.test(dich) && !/^#!.*\bnode\b/.test(dau.split('\n')[0])) return null;
  const canh = path.join(path.dirname(f), 'node.exe');   // như chính file đó làm: node.exe nằm cạnh nó, không có thì node của PATH
  return [chayDuoc(canh) ? canh : TL.node, dich];
}
// Lệnh doc-lab của máy. Biến DOCLAB_ROOTS và DOCLAB_NODE của lần gọi này bị bỏ đi, để thiết lập bộ cài vừa ghi là thứ được dùng.
const dl = (...thamSo) => { const env = { ...process.env }; delete env.DOCLAB_ROOTS; delete env.DOCLAB_NODE; return WIN ? chay(TL.node, [LENH_MJS, ...thamSo], { env, han: 90000 }) : chay(LENH, thamSo, { env, han: 90000 }); };
const trangThai = () => fetch(`http://127.0.0.1:${PORT}/api/status`, { headers: { 'X-DocLab': '1' }, signal: AbortSignal.timeout(2000) }).then(r => r.json()).then(j => (j && j.app === 'DOC.LAB' ? j : null), () => null);

/* ───────── thiết lập: lựa chọn của lần chạy này cộng với lựa chọn đã nhớ ───────── */
const ke = (() => { try { return JSON.parse(doc(KE)) || {}; } catch { return {}; } })();   // bản kê của lần cài trước
// Windows: claude.exe (bộ cài riêng của nó đặt file vào ~\.local\bin, cả khi PATH chưa có thư mục đó), hoặc file claude.cmd mà
// `npm install -g` ghi ra.
const CLAUDE = tim('claude', WIN ? ['.exe', '.cmd', '.bat'] : [''], [path.join(BIN, 'claude.exe')]), NHA_CLAUDE = path.join(HOME, '.claude'), cu = ke.thietLap || {};
// Hai kiểu cài không ở chung một máy: bản đầy đủ (máy chủ, cửa sổ app) và máy phụ (chỉ công cụ cho AI, trang đi lên DOC.LAB của máy chính).
const PHU = ke.kieu === 'phu', CONG_MAY = +process.env.DOCLAB_MAY_PORT || 8162;
if (lenh === 'noi' && !/^[A-Za-z0-9]([A-Za-z0-9.-]{0,252})$/.test(mayChinh)) dung(2, `"${mayChinh}" không phải tên một máy trong mạng Tailscale (chữ, số, dấu gạch ngang, dấu chấm). Ví dụ: node cai-dat.mjs noi <máy-chính>`);
if (lenh === 'noi' && ke.app && !PHU) dung(6, `Máy này đang cài DOC.LAB bản đầy đủ, có máy chủ và cửa sổ app của riêng nó, nên không làm máy phụ được. Muốn đổi thì gỡ trước bằng  ${DL_GOI} cai-dat go , rồi chạy lại lệnh này. Chưa có gì trên máy bị đổi.`);
// Một máy chính, dù được gọi bằng tên ngắn hay tên đầy đủ. `tenNoi`: máy chính mà máy này đã gửi lời xin vào (file nối đã có).
const nhan1 = t => { const s = String(t).toLowerCase(); return /^\d+(\.\d+){3}$/.test(s) ? s : s.split('.')[0]; };
const tenNoi = (() => { try { return JSON.parse(fs.readFileSync(path.join(DATA, 'may-chinh.json'), 'utf8')).ten || null; } catch { return null; } })();
if (lenh === 'noi' && PHU && tenNoi && nhan1(tenNoi) !== nhan1(mayChinh)) dung(6, `Máy này đang là máy phụ của DOC.LAB trên máy "${tenNoi}". Muốn nối sang máy "${mayChinh}" thì gỡ trước bằng  ${DL_GOI} cai-dat go , rồi chạy lại lệnh này. Chưa có gì trên máy bị đổi.`);
if (PHU && ['cai', 'tailscale', 'nhieu-may'].includes(lenh)) dung(6, `Máy này đang là máy phụ của DOC.LAB trên máy "${ke.mayChinh}": ở đây không có máy chủ và cửa sổ app, nên lệnh này không chạy. Cập nhật máy phụ:  ${DL_GOI} cai-dat noi ${ke.mayChinh} . Muốn cài bản đầy đủ thì gỡ trước bằng  ${DL_GOI} cai-dat go . Chưa có gì trên máy bị đổi.`);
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
// Windows. Thiết lập nằm trong một file Node: ở đó một đường dẫn là một chuỗi trong dấu nháy, dù nó có ký tự gì (thư mục nhà có
// dấu cách, chữ có dấu, "&" hay "%"). Máy chủ MCP được đăng ký là  <node> <file này> mcp : một chương trình kèm tham số của nó,
// được bật không qua shell nào.
const lenhMjs = () => `#!/usr/bin/env node
// DOC.LAB: lệnh doc-lab của máy này. File do bộ cài sinh ra (${DAU}): đừng sửa tay, lần cài sau sẽ ghi lại.
// Nó đặt thiết lập của máy rồi chạy lệnh thật nằm trong thư mục app. Đổi thiết lập, cập nhật, gỡ: doc-lab cai-dat --help
// Hai file nằm cạnh chỉ để gọi file này: doc-lab.cmd (cmd, PowerShell) và doc-lab (Git Bash). Máy chủ MCP được đăng ký thẳng tới file này.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const APP = ${JSON.stringify(APP)};
const THU_MUC = [os.homedir(), ...${JSON.stringify(TL.thuMuc)}];   // các thư mục dự án được nằm
const that = path.join(APP, 'bin', 'doc-lab.mjs');
if (!fs.existsSync(that)) { console.error(\`DOC.LAB: không thấy app ở \${APP} (thư mục đã bị dời hoặc xoá). Tải app về lại, rồi chạy trong thư mục app: node cai-dat.mjs (máy phụ: node cai-dat.mjs noi <tên máy chính>)\`); process.exit(1); }
process.env.DOCLAB_ROOTS ||= THU_MUC.join(path.delimiter);   // biến người gọi đã đặt sẵn thì được giữ
await import(pathToFileURL(that).href);
`;
// cmd.exe đọc file .cmd theo bảng mã của cửa sổ lệnh, nên file này chỉ có chữ ASCII, và không mang đường dẫn nào của máy ngoài
// Node đã ghi lúc cài, mà cũng chỉ khi đường dẫn đó là ASCII thuần. "%~dp0" là thư mục của chính file, cmd.exe tự điền nguyên vẹn
// dù nó có ký tự gì. Node được tìm theo tên chỉ trong PATH (PATH không có thì dùng Node đã ghi lúc cài): gọi trần "node" thì một
// file node.exe nằm ở thư mục người dùng đang đứng sẽ được chạy thay. Dòng cuối rời khỏi file trước rồi mới chạy Node:
// "(goto) 2>nul" kết thúc việc chạy file như "exit /b", mà phần còn lại của dòng vẫn chạy. Node vì vậy là việc cuối cùng cmd.exe
// làm cho lệnh này: mã thoát của Node là mã thoát của lệnh, và cmd.exe không quay lại đọc một file mà `doc-lab cai-dat go` đã xoá
// trong lúc đó (nó đọc file .cmd từng dòng một, và báo "The batch file cannot be found" khi file không còn). Dòng kết thúc bằng
// CR LF.
const lenhCmd = () => ['@echo off', `rem DOC.LAB: lenh doc-lab cho cmd va PowerShell. File do bo cai sinh ra (${DAU}): dung sua tay, lan cai sau se ghi lai.`,
  'rem No goi doc-lab.mjs nam canh no bang Node: node trong PATH; PATH khong co thi Node da ghi luc cai.', 'setlocal', 'set "DL_NODE="', 'for %%I in (node.exe) do set "DL_NODE=%%~$PATH:I"',
  ...(/^[\x20-\x7e]+$/.test(TL.node) && !/["!^]/.test(TL.node) ? [`if not defined DL_NODE set "DL_NODE=${TL.node.replace(/%/g, '%%')}"`] : []),
  'if not defined DL_NODE (', '  echo DOC.LAB: khong thay node trong PATH. Cai Node 20 tro len, hoac them thu muc cua node vao PATH, roi chay lai. 1>&2', '  exit /b 1', ')',
  '(goto) 2>nul & "%DL_NODE%" "%~dp0doc-lab.mjs" %*', ''].join('\r\n');
const lenhSh = () => `#!/bin/sh
# DOC.LAB: lệnh doc-lab cho Git Bash. File do bộ cài sinh ra (${DAU}): đừng sửa tay, lần cài sau sẽ ghi lại.
# Nó gọi doc-lab.mjs nằm cạnh nó bằng Node: node trong PATH; PATH không có thì Node đã ghi lúc cài.
d=$(dirname "$0")
if command -v node >/dev/null 2>&1; then exec node "$d/doc-lab.mjs" "$@"; fi
exec ${q(TL.node.replace(/\\/g, '/'))} "$d/doc-lab.mjs" "$@"
`;
// Các file làm nên lệnh doc-lab của máy này, mỗi file kèm nội dung của nó.
const TEP_LENH = WIN ? [[LENH_MJS, lenhMjs], [LENH_CMD, lenhCmd], [LENH, lenhSh]] : [[LENH, lenhBoc]];
// Windows: lối tắt DOC.LAB trong menu Start chạy lệnh doc-lab (Node kèm doc-lab.mjs) trong một cửa sổ thu nhỏ: lệnh bật máy chủ, mở
// cửa sổ app rồi thoát ngay. Biểu tượng là bin/doc-lab.ico trong thư mục app (dựng từ ui/icon.svg).
const LOI_TAT = (thamSo, moTa) => lnk({ dich: TL.node, thamSo: [`"${LENH_MJS}"`, ...thamSo].join(' '), thuMuc: HOME, bieuTuong: ICO, moTa, thuNho: true });
const mucMenu = () => (WIN ? LOI_TAT([], 'DOC.LAB: trang làm việc. AI viết trang, bạn đọc, chọn phương án, hỏi và góp ý') : `[Desktop Entry]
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
`);
// Máy chủ thoát với mã 0 (doc-lab stop, tự thoát vì rảnh) thì systemd để yên; chết kiểu khác thì 10 giây sau được bật lại.
// Windows: lối tắt trong thư mục Startup chạy  doc-lab may-chu --nen  khi người dùng đăng nhập; lệnh đó làm việc của systemd (bật lại
// máy chủ khi nó chết, để yên khi nó thoát với mã 0; app/khoi-dong.mjs).
const DON_VI_LINUX = `[Unit]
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
const donVi = () => (WIN ? LOI_TAT(['may-chu', '--nen'], 'DOC.LAB: giữ máy chủ của app chạy từ lúc đăng nhập (link đọc từ xa, cửa cho máy khác)') : DON_VI_LINUX);
// Luật cửa sổ của KWin: Chrome bản Flatpak đặt mọi cửa sổ của nó dưới tên com.google.Chrome, kể cả cửa sổ app, nên cửa sổ
// DOC.LAB bị gộp vào biểu tượng Chrome. Luật này ép cửa sổ có tiêu đề kết thúc bằng DOC.LAB dùng mục doc-lab của menu.
// Luật phải khớp ngay từ tên đầu tiên của cửa sổ: thanh tác vụ xếp cửa sổ vào một app lúc nó vừa hiện ra và không xếp lại.
// Tên đầu tiên đó do Chrome lấy từ địa chỉ, nên bin/doc-lab mở cửa sổ ở địa chỉ kết thúc bằng DOC.LAB (PHAT-TRIEN.md).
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
const napLaiKWin = () => { const l = ['qdbus-qt6', 'qdbus6', 'qdbus'].find(t => tim(t)); if (l) chay(l, ['org.kde.KWin', '/KWin', 'reconfigure']); };
const lamMoiMenu = () => { if (WIN) return; if (tim('update-desktop-database')) chay('update-desktop-database', [path.dirname(MUC)]); if (tim('kbuildsycoca6')) chay('kbuildsycoca6', []); };

/* ───────── Claude Code ───────── */
// Hồ sơ mặc định (~/.claude) giữ cấu hình ở ~/.claude.json và chỉ được gọi tới khi KHÔNG đặt CLAUDE_CONFIG_DIR: đặt biến đó
// thành ~/.claude là trỏ sang một file cấu hình khác (~/.claude/.claude.json). Hồ sơ khác thì đặt biến đó thành thư mục của nó.
const macDinh = h => cung(h, NHA_CLAUDE) && !cung(process.env.CLAUDE_CONFIG_DIR || path.sep, h);
const envClaude = h => { const env = { ...process.env }; if (macDinh(h)) delete env.CLAUDE_CONFIG_DIR; else env.CLAUDE_CONFIG_DIR = h; return env; };
// Lệnh claude được chạy thế nào: chính file đó, hoặc trên Windows là chương trình mà file claude.cmd gọi (lenhThat). null: máy
// không có lệnh claude, hoặc có một lệnh mà bộ cài không chạy được.
const CLAUDE_LENH = lenhThat(CLAUDE);
const claude = (h, ...thamSo) => chay(CLAUDE_LENH[0], [...CLAUDE_LENH.slice(1), 'mcp', ...thamSo], { env: envClaude(h), han: 60000 });   // `mcp get` nối thử tới máy chủ MCP rồi mới trả lời
// Dòng lệnh máy chủ MCP được đăng ký. Windows: một chương trình và hai tham số; chương trình và file đều viết bằng đường dẫn đầy
// đủ. Claude Code bật máy chủ MCP không qua shell, và Node không bật được một file .cmd theo cách đó: nên dòng lệnh là node.exe
// kèm file mang thiết lập của máy, không bao giờ là doc-lab.cmd.
const MCP_DONG = WIN ? [TL.node, LENH_MJS, 'mcp'] : [LENH, 'mcp'], MCP_CHU = WIN ? MCP_DONG.map(qw).join(' ') : MCP_DONG.join(' ');
const lenhTay = (h, viecGi) => `${macDinh(h) ? '' : `CLAUDE_CONFIG_DIR=${WIN ? qw(h) : q(h)} `}claude mcp ${viecGi === 'go' ? 'remove doc-lab -s user' : `add --scope user doc-lab -- ${MCP_CHU}`}${WIN ? `  (gõ trong Git Bash${macDinh(h) ? ' hoặc PowerShell' : ''})` : ''}`;
// Dòng lệnh hồ sơ này đang đăng ký cho doc-lab, rỗng khi chưa đăng ký. Hồ sơ chưa có file cấu hình thì không hỏi: lệnh
// `claude mcp get` tự tạo file đó, mà --xem và kiem không được ghi gì. Không bao giờ gọi `claude mcp list`: nó bật mọi máy chủ.
function mcpDang(h) {
  if (!fs.existsSync(macDinh(h) ? path.join(HOME, '.claude.json') : path.join(h, '.claude.json'))) return '';
  const r = claude(h, 'get', 'doc-lab'), l = r.ra.match(/^\s*Command:\s*(.+?)\s*$/m), t = r.ra.match(/^\s*Args:[ \t]*(.*?)\s*$/m);
  return r.ma === 0 && l ? `${l[1]} ${t ? t[1] : ''}`.trim() : '';
}
// Windows: đường dẫn ở đó có dấu cách ("C:\Program Files\nodejs\node.exe"), nên dòng lệnh được so cả dòng, bỏ qua chữ hoa chữ
// thường và chiều của dấu gạch.
const chuanW = d => d.replace(/\//g, '\\').toLowerCase();
const mcpDung = d => { if (WIN) return !!d && chuanW(d) === chuanW(MCP_DONG.join(' ')); const [l, ...t] = d.split(' '); return !!d && thuc(l) === thuc(LENH) && t.join(' ') === 'mcp'; };
const giong = (a, b) => { try { return fs.readdirSync(a, { recursive: true }).every(t => fs.statSync(path.join(a, t)).isDirectory() || fs.readFileSync(path.join(a, t)).equals(fs.readFileSync(path.join(b, t)))); } catch { return false; } };
function chepThuMuc(a, b) {
  fs.rmSync(b, { recursive: true, force: true });
  for (const t of fs.readdirSync(a, { recursive: true })) {
    const tu = path.join(a, t), den = path.join(b, t);
    if (fs.statSync(tu).isDirectory()) fs.mkdirSync(den, { recursive: true }); else { fs.mkdirSync(path.dirname(den), { recursive: true }); fs.copyFileSync(tu, den); }
  }
}

/* ───────── Claude Code: hook Stop đánh thức phiên khi chủ dự án bấm "Gửi cho AI" ───────── */
// Claude Code chạy lệnh của hook qua shell: Linux là bash, Windows là Git Bash hoặc cmd. Đường dẫn Windows được viết bằng dấu "/" trong
// dấu nháy kép (qw), cách viết cả hai đọc như nhau; Linux trong dấu nháy đơn. Lệnh chỉ có hai đường dẫn do bộ cài biết: Node và file.
const HOOK_LENH = WIN ? `${qw(TL.node)} ${qw(path.join(APP, 'app', 'cho-gui.mjs'))}` : `${q(TL.node)} ${q(path.join(APP, 'app', 'cho-gui.mjs'))}`;
const tepCaiDat = h => path.join(h, 'settings.json');
/** settings.json của một hồ sơ: { j, thut, cuoi } (j là {} khi file chưa có), hoặc { loi } khi file có mà không đọc ra một đối tượng
 *  JSON: file đó không bao giờ bị ghi đè. `thut` và `cuoi`: cách thụt dòng và dòng trống cuối file đang có, để ghi lại theo đúng kiểu đó. */
function docCaiDat(h) {
  const f = tepCaiDat(h), chu = doc(f);
  if (chu === null) return coDo(f) ? { loi: 'có mà không đọc được' } : { j: {}, thut: 2, cuoi: '\n' };
  let j; try { j = JSON.parse(chu.replace(/^\uFEFF/, '')); } catch (e) { return { loi: `không phải JSON hợp lệ (${e.message})` }; }
  if (!j || typeof j !== 'object' || Array.isArray(j)) return { loi: 'không phải một đối tượng JSON' };
  if (j.hooks !== undefined && (!j.hooks || typeof j.hooks !== 'object' || Array.isArray(j.hooks))) return { loi: 'có khoá "hooks" không phải một đối tượng' };
  if (j.hooks?.Stop !== undefined && !Array.isArray(j.hooks.Stop)) return { loi: 'có "hooks.Stop" không phải một danh sách' };
  const m = /\n([ \t]+)"/.exec(chu);
  return { j, thut: m ? (m[1][0] === '\t' ? '\t' : m[1].length) : 2, cuoi: chu.endsWith('\n') ? '\n' : '' };
}
const laHookNay = (x, lenh) => !!x && typeof x === 'object' && x.type === 'command' && x.command === lenh;
const coHook = (j, lenh) => (j.hooks?.Stop || []).some(e => Array.isArray(e?.hooks) && e.hooks.some(x => laHookNay(x, lenh) && x.asyncRewake === true));
/** Ghi hook của DOC.LAB vào settings.json của hồ sơ `h`: bỏ mọi hook mang một lệnh trong `bo` (bản cũ của chính nó), rồi thêm `lenh`
 *  (null: chỉ bỏ). Hook khác của người dùng, và mọi khoá khác của file, được giữ nguyên. File được ghi ra file tạm rồi đổi tên. */
function datHook(h, lenh, bo) {
  const d = docCaiDat(h);
  if (d.loi) throw new Error(`${tepCaiDat(h)} ${d.loi}; bộ cài không ghi đè file đó. Sửa nó cho đúng JSON (Claude Code đọc nó lúc mở phiên), rồi chạy lại`);
  const j = d.j, bo1 = [...bo, ...(lenh ? [lenh] : [])], stop = [];
  for (const e of j.hooks?.Stop || []) {
    if (!Array.isArray(e?.hooks) || !e.hooks.some(x => bo1.some(l => laHookNay(x, l)))) { stop.push(e); continue; }
    const con = e.hooks.filter(x => !bo1.some(l => laHookNay(x, l)));
    if (con.length) stop.push({ ...e, hooks: con });
  }
  if (lenh) stop.push({ hooks: [{ type: 'command', command: lenh, asyncRewake: true }] });
  if (stop.length) j.hooks = { ...(j.hooks || {}), Stop: stop };
  else if (j.hooks) { delete j.hooks.Stop; if (!Object.keys(j.hooks).length) delete j.hooks; }
  const f = tepCaiDat(h), mode = (() => { try { return fs.statSync(f).mode & 0o777; } catch { return 0o600; } })();
  // Gỡ xong mà file chỉ còn {}: nó do chính bộ cài tạo (hoặc rỗng như vậy từ trước), bỏ đi cũng như còn.
  if (!lenh && !Object.keys(j).length) { fs.rmSync(f, { force: true }); return; }
  ghi(f, JSON.stringify(j, null, d.thut) + d.cuoi, mode);
}

/* ───────── Claude Code: luật dùng DOC.LAB trong CLAUDE.md của hồ sơ ───────── */
// Skill doc-lab chỉ được mở khi AI tự thấy việc khớp với dòng mô tả của nó, nên một bản viết dài vẫn có lúc bị dán vào chat (chủ
// dự án gặp ở một máy phụ, 2026-12-07). CLAUDE.md của hồ sơ được nạp ở mọi phiên, mọi dự án. Bộ cài ghi một khối nằm giữa hai dòng
// dấu, ở cuối file; mọi chữ khác của file được giữ nguyên. Hồ sơ dùng chung một file qua lối tắt thì file thật được ghi một lần.
const LUAT_DAU = '<!-- DOC.LAB: bắt đầu.', LUAT_HET = '<!-- DOC.LAB: hết -->';
const LUAT_KHOI = [
  `${LUAT_DAU} Phần này do bộ cài DOC.LAB ghi (doc-lab cai-dat): đừng sửa tay, lần cài sau ghi lại; gỡ bằng doc-lab cai-dat go -->`,
  '# DOC.LAB: bản viết dài đưa lên trang',
  '',
  '- Bản viết dài hơn vài đoạn (báo cáo, thống kê, so sánh, spec, plan, danh sách dài) và câu hỏi chủ dự án phải chọn giữa từ hai cách làm: đưa lên một trang DOC.LAB ngay từ đầu (skill `doc-lab`, công cụ MCP `doc-lab`; không có MCP thì lệnh `doc-lab goi`), không dán vào chat. Chat chỉ mang lời báo ngắn: trang nói về gì, chủ dự án cần làm gì trên đó.',
  '- Chủ dự án nhắn đã trả lời xong trên DOC.LAB, hoặc lời nhắn "Tôi trả lời xong trên DOC.LAB" tới: đọc bằng `get_answers` rồi làm tiếp.',
  LUAT_HET].join('\n');
const tepLuat = h => thuc(path.join(h, 'CLAUDE.md'));   // file thật: ghi qua lối tắt thì lối tắt bị thay bằng một file
/** Chữ của file sau khi bỏ khối của DOC.LAB (mọi khối, kể cả bản cũ khác chữ). */
function boKhoi(chu) {
  for (let a; (a = chu.indexOf(LUAT_DAU)) >= 0;) {
    const b = chu.indexOf(LUAT_HET, a); if (b < 0) break;
    chu = chu.slice(0, a).replace(/\n+$/, '\n').replace(/^\n$/, '') + chu.slice(b + LUAT_HET.length).replace(/^\r?\n/, '');
  }
  return chu;
}
const thieuLuat = h => { const c = doc(tepLuat(h)), n = c === null ? 0 : c.split(LUAT_DAU).length - 1; return c === null ? 'chưa có file' : n === 1 && c.includes(LUAT_KHOI) ? '' : n ? 'khác bản của bộ cài' : 'chưa có'; };
function datLuat(h, them) {
  const f = tepLuat(h), cu = doc(f), mode = (() => { try { return fs.statSync(f).mode & 0o777; } catch { return 0o644; } })();
  let moi = boKhoi(cu || '');
  if (them) moi = (moi.trim() ? `${moi.replace(/\n*$/, '')}\n\n` : '') + LUAT_KHOI + '\n';
  else if (!moi.trim()) { fs.rmSync(f, { force: true }); return; }   // file chỉ còn khối của bộ cài: bộ cài đã tạo nó
  if (moi !== cu) ghi(f, moi, mode);
}

/* ───────── cài, cập nhật, và kiểm (lệnh kiem đi cùng các bước này nhưng không làm gì) ───────── */
// `phu`: máy phụ. Chỉ có lệnh doc-lab, skill và đăng ký MCP; không có mục menu, biểu tượng, luật cửa sổ hay dịch vụ.
async function cai(phu = PHU) {
  const co1 = { tep: [], mcp: [], hook: {}, luat: [], kwin: false };   // những gì đang ở đúng chỗ, để ghi vào bản kê
  // Lệnh doc-lab
  await viec(`lệnh doc-lab (${WIN ? `${gon(BIN)}: doc-lab.cmd cho cmd và PowerShell, doc-lab cho Git Bash, doc-lab.mjs` : gon(LENH)})`, () => {
    for (const [f, noiDung] of TEP_LENH) {
      const c = doc(f);
      if (c === noiDung()) { if (!WIN && (fs.statSync(f).mode & 0o777) !== 0o755) return 'chưa có quyền chạy'; continue; }
      if (!coDo(f)) return 'chưa có';
      return (c || '').includes(DAU) ? 'thiết lập hoặc nơi đặt app đã đổi' : 'ở đó đang có một file không do bộ cài sinh ra; nó được dời sang bên cạnh, không bị ghi đè';
    }
    return '';
  }, () => {
    const them = [];
    for (const [f, noiDung] of TEP_LENH) {
      if (coDo(f) && !(doc(f) || '').includes(DAU)) {
        let cat = `${f}.ban-cu`; for (let k = 2; coDo(cat); k++) cat = `${f}.ban-cu-${k}`;
        fs.renameSync(f, cat); them.push(`File có sẵn ở đó không do bộ cài sinh ra, đã được dời sang ${gon(cat)}`);
      }
      ghi(f, noiDung(), 0o755);
    }
    return them.join('. ');
  }, () => co1.tep.push(...TEP_LENH.map(t => t[0])));
  if (WIN && !TRONG_PATH) in1('lưu ý', `${gon(BIN)} chưa nằm trong PATH, nên gõ "doc-lab" sẽ chưa chạy; bộ cài không tự sửa PATH của người dùng. Công cụ của AI không cần PATH: máy chủ MCP được đăng ký bằng đường dẫn đầy đủ. Gọi lệnh bằng đường dẫn đầy đủ: ${DL_GOI} (shell nào cũng được); trong Git Bash còn gọi được ~/.local/bin/doc-lab . Muốn gõ được "doc-lab": người dùng thêm thư mục ${BIN} vào biến PATH của tài khoản (Settings, tìm "environment variables", mục "Edit environment variables for your account"), rồi mở terminal mới.`);
  if (!WIN && !(process.env.PATH || '').split(path.delimiter).some(d => d && thuc(d) === thuc(path.dirname(LENH)))) in1('lưu ý', `${gon(path.dirname(LENH))} chưa nằm trong PATH, nên gõ "doc-lab" sẽ chưa chạy. Thêm dòng  export PATH="$HOME/.local/bin:$PATH"  vào ~/.bashrc (hoặc file tương ứng của shell đang dùng) rồi mở terminal mới. Trước lúc đó gọi bằng đường dẫn đầy đủ: ${gon(LENH)}`);
  // Mục trong menu ứng dụng và biểu tượng
  let doiMenu = false; const hinh = fs.readFileSync(path.join(APP, 'ui', 'icon.svg'));
  if (!phu) await viec(`mục DOC.LAB trong menu ${WIN ? 'Start' : 'ứng dụng'} (${gon(MUC)})`, () => (giongTep(MUC, mucMenu()) ? '' : coDo(MUC) ? 'khác bản của bộ cài' : 'chưa có'), () => { ghi(MUC, mucMenu()); doiMenu = true; }, () => co1.tep.push(MUC));
  if (!phu && !WIN) await viec(`biểu tượng (${gon(HINH)})`, () => { try { return fs.readFileSync(HINH).equals(hinh) ? '' : 'khác bản trong app'; } catch { return 'chưa có'; } }, () => { ghi(HINH, hinh); doiMenu = true; }, () => co1.tep.push(HINH));
  if (doiMenu) lamMoiMenu();
  // Luật cửa sổ KWin
  const tenLuat = 'luật cửa sổ KWin cho biểu tượng riêng trên thanh tác vụ';
  if (phu || WIN) { /* máy phụ không có cửa sổ app; Windows không có KWin */ }
  else if (!tim('kwriteconfig6')) boQua(tenLuat, 'máy không có lệnh kwriteconfig6, tức không dùng KDE Plasma 6');
  else if (!tim('flatpak') || chay('flatpak', ['info', 'com.google.Chrome']).ma !== 0) boQua(tenLuat, 'chỉ cần khi Chrome trên máy là bản Flatpak');
  else await viec(tenLuat, () => { const g = nhomKDE(NHOM); return !Object.entries(LUAT).every(([k, v]) => g[k] === v) ? 'chưa có hoặc khác' : trongDanhSach() ? '' : 'chưa nằm trong danh sách luật'; },
    () => { for (const [k, v] of Object.entries(LUAT)) kwrite(NHOM, k, v); danhSachLuat(true); napLaiKWin(); }, () => { co1.kwin = true; });
  // Claude Code: skill và máy chủ MCP
  const hoSo = TL.hoSo.filter(h => laThuMuc(h) || (cung(h, NHA_CLAUDE) && CLAUDE) || boQua(`hồ sơ Claude Code ${gon(h)}`, 'thư mục này không còn trên máy'));
  if (!hoSo.length) boQua('Claude Code', `không thấy lệnh claude và không thấy thư mục ~/.claude. Có Claude Code rồi thì chạy lại bộ cài. Công cụ AI khác: đăng ký một máy chủ MCP có dòng lệnh  ${MCP_CHU} , hoặc gọi công cụ bằng  ${DL_GOI} goi`);
  const noiSkill = new Map(), khoa = f => (WIN ? thuc(f).toLowerCase() : thuc(f));   // hai hồ sơ có thể dùng chung một thư mục skills qua lối tắt: chỉ chép một lần
  for (const h of hoSo) { const d = path.join(h, 'skills'); if (!noiSkill.has(khoa(d))) noiSkill.set(khoa(d), d); }
  for (const d of noiSkill.values()) for (const s of ['doc-lab', ...TL.themSkill]) {
    const nguon = path.join(APP, 'skill', s), dich = path.join(d, s);
    await viec(`skill ${s} (${gon(dich)})`, () => (giong(nguon, dich) ? '' : coDo(dich) ? 'khác bản trong app' : 'chưa có'), () => chepThuMuc(nguon, dich), () => co1.tep.push(dich));
  }
  const hoSoMCP = [...new Map(hoSo.map(h => [khoa(h), h])).values()];
  if (hoSoMCP.length && !CLAUDE) boQua('đăng ký máy chủ MCP doc-lab với Claude Code', `không thấy lệnh claude trong PATH. Tự đăng ký bằng: ${hoSoMCP.map(h => lenhTay(h)).join('  ;  ')}`);
  else if (hoSoMCP.length && !CLAUDE_LENH) boQua('đăng ký máy chủ MCP doc-lab với Claude Code', `lệnh claude của máy là file ${CLAUDE}, và bộ cài không đọc ra được chương trình nó gọi; bộ cài không chạy file .cmd hay .bat (việc đó phải qua cmd.exe). Tự đăng ký bằng: ${hoSoMCP.map(h => lenhTay(h)).join('  ;  ')}`);
  else for (const h of hoSoMCP) await viec(`máy chủ MCP doc-lab cho Claude Code, hồ sơ ${gon(h)}`, () => { const d = mcpDang(h); return mcpDung(d) ? '' : d ? `đang đăng ký một dòng lệnh khác: ${d}` : 'chưa đăng ký'; }, () => {
    if (mcpDang(h)) claude(h, 'remove', 'doc-lab', '-s', 'user');
    const r = claude(h, 'add', '--scope', 'user', 'doc-lab', '--', ...MCP_DONG);
    if (r.ma !== 0) throw new Error(`${(r.loi || r.ra).trim() || 'lệnh claude không chạy được'}. Tự đăng ký bằng: ${lenhTay(h)}`);
  }, () => co1.mcp.push(h));
  // Hook Stop đánh thức phiên Claude Code khi chủ dự án bấm "Gửi cho AI" (app/cho-gui.mjs), trong settings.json của từng hồ sơ.
  for (const h of hoSoMCP) await viec(`hook đánh thức phiên khi chủ dự án bấm "Gửi cho AI", hồ sơ ${gon(h)} (${gon(tepCaiDat(h))})`, () => {
    const d = docCaiDat(h);
    if (d.loi) return `${gon(tepCaiDat(h))} ${d.loi}`;
    const cu = ke.hook?.[h];
    return !coHook(d.j, HOOK_LENH) ? 'chưa có' : cu && cu !== HOOK_LENH && coHook(d.j, cu) ? 'còn hook trỏ tới chỗ cũ của app' : '';
  }, () => datHook(h, HOOK_LENH, [ke.hook?.[h]].filter(Boolean)), () => { co1.hook[h] = HOOK_LENH; });
  // Lần này không đặt được hook ở một hồ sơ (settings.json hỏng): bản kê vẫn nhớ hook cũ ở đó, để go còn gỡ được nó.
  // Giữ thứ tự hồ sơ như lần đầu, để bản kê không đổi chỉ vì thứ tự.
  co1.hook = Object.fromEntries(hoSoMCP.map(h => [h, co1.hook[h] ?? ke.hook?.[h]]).filter(([, l]) => l));
  // Luật dùng DOC.LAB trong CLAUDE.md của từng hồ sơ (một lần cho mỗi file thật).
  const tepLuatDa = new Set();
  for (const h of hoSo) {
    const f = tepLuat(h), k = WIN ? f.toLowerCase() : f;
    if (tepLuatDa.has(k)) continue; tepLuatDa.add(k);
    await viec(`luật dùng DOC.LAB cho mọi phiên AI, hồ sơ ${gon(h)} (${gon(path.join(h, 'CLAUDE.md'))})`, () => thieuLuat(h), () => datLuat(h, true), () => co1.luat.push(h));
  }
  // Bản kê: thứ lệnh kiem và lệnh go dựa vào. Không có khoá, không có link trong đó. Máy phụ: ghi kiểu cài và tên máy chính.
  const luat = gop(co1.luat, (ke.luat || []).filter(h => !co1.luat.includes(h) && (doc(tepLuat(h)) || '').includes(LUAT_DAU)));   // một hồ sơ lần này bị bỏ qua: bản kê vẫn nhớ khối ở đó, để go còn gỡ được nó
  const moi = phu ? { app: APP, version: VERSION, kieu: 'phu', mayChinh: mayChinh || ke.mayChinh, thietLap: TL, tep: co1.tep, mcp: co1.mcp, hook: co1.hook, luat }
    : { app: APP, version: VERSION, thietLap: TL, tep: gop(co1.tep, (ke.tep || []).filter(f => f === DICH_VU && coDo(f))), mcp: co1.mcp, hook: co1.hook, luat, kwin: co1.kwin, xa: !!ke.xa, ...(ke.nhieuMay ? { nhieuMay: true } : {}) };
  await viec(`bản kê cài đặt (${gon(KE)})`, () => (!ke.app ? 'chưa có' : ke.app !== APP ? `đang ghi app nằm ở ${ke.app}` : ke.version !== VERSION ? `đang ghi bản ${ke.version}, còn file của app là bản ${VERSION}` : lenh === 'kiem' || JSON.stringify(ke) === JSON.stringify(moi) ? '' : 'cần ghi lại'), () => ghi(KE, JSON.stringify(moi, null, 1) + '\n'));
  if (lenh === 'noi') return;   // phần còn lại của lệnh noi (xin vào DOC.LAB của máy chính) nằm ở hàm noi
  // Máy chủ đang chạy: bộ cài không tự khởi động lại nó. Máy phụ không có máy chủ.
  const tt = phu ? null : await trangThai();
  const khoiDongLai = () => (WIN ? `${DL_GOI} stop  rồi  ${DL_GOI} ${giuPid() ? 'may-chu --nen' : '--no-open'}` : tim('systemctl') && sd('is-active', 'doc-lab').ra.trim() === 'active' ? 'systemctl --user restart doc-lab' : 'doc-lab stop  rồi  doc-lab --no-open');
  const trong = (d, ds) => ds.some(g => thuc(d) === thuc(g) || thuc(d).startsWith(thuc(g) + path.sep)), moiCo = [HOME, ...TL.thuMuc], dangCo = tt?.roots || moiCo;
  const ngoai = dangCo.filter(d => laThuMuc(d) && !trong(d, moiCo)), chuaNhan = moiCo.filter(d => !trong(d, dangCo));
  if (tt && tt.version !== VERSION) in1('lưu ý', `máy chủ DOC.LAB đang chạy là bản ${tt.version}, còn file của app là bản ${VERSION}. Khởi động lại nó để dùng bản mới: ${khoiDongLai()}`);
  if (chuaNhan.length) in1('lưu ý', `máy chủ DOC.LAB đang chạy chưa nhận thư mục dự án ${chuaNhan.join(', ')}. Nó nhận sau khi khởi động lại: ${khoiDongLai()}. Phiên AI đang mở thì phải mở phiên mới`);
  if (ngoai.length) in1('lưu ý', `máy chủ đang chạy còn cho dự án nằm ở ${ngoai.join(', ')}, nhưng thiết lập của bộ cài không có ${ngoai.length > 1 ? 'các thư mục' : 'thư mục'} đó: sau lần khởi động lại, dự án ở đó sẽ không mở được. Muốn giữ thì chạy lại bộ cài với ${ngoai.map(r => `--thu-muc ${q(r)}`).join(' ')}`);
  if (lenh === 'kiem') {
    // Lệnh chạy được từ đầu tới cuối. Câu trả lời của `goi status` không bao giờ được in ra: khi mở từ xa đang bật, nó có link kèm khoá.
    await viec('lệnh doc-lab chạy được', () => { const r = dl('--help'); return r.ma === 0 && r.ra.includes('doc-lab') ? '' : r.ma === null ? 'không chạy được lệnh đó' : `doc-lab --help kết thúc với mã ${r.ma}`; });
    await viec(`công cụ trả lời, và báo đúng bản ${VERSION}`, () => { const r = dl('goi', 'status', '{}'); let v = null; try { v = JSON.parse(r.ra).version; } catch { /* không phải JSON */ } return v === VERSION ? '' : v ? `doc-lab goi status báo bản ${v}` : r.ma === null ? 'không chạy được lệnh doc-lab goi status' : `doc-lab goi status kết thúc với mã ${r.ma} mà không trả lời đúng`; });
    const lai = `chạy lại: ${DL_GOI} cai-dat ${ke.xa ? 'tailscale' : 'nhieu-may'}`;
    if ((ke.xa || ke.nhieuMay) && WIN) {
      await viec(`lối tắt giữ máy chủ chạy từ lúc đăng nhập (${gon(DICH_VU)})`, () => (giongTep(DICH_VU, donVi()) ? '' : `chưa có hoặc khác bản của bộ cài; ${lai}`));
      await viec('máy chủ đang được giữ chạy (doc-lab may-chu)', async () => { const t = await thieuGiu(); return t && `${t}; ${lai}`; });
    } else if ((ke.xa || ke.nhieuMay) && coSystemd()) {
      await viec(`file dịch vụ giữ máy chủ chạy (${gon(DICH_VU)})`, () => (doc(DICH_VU) === DON_VI_LINUX ? '' : `chưa có hoặc khác bản của bộ cài; ${lai}`));
      await viec('dịch vụ doc-lab đang chạy và tự bật khi máy khởi động', () => thieuDichVu() && `${thieuDichVu()}; ${lai}`);
    }
    if (ke.nhieuMay) await viec('cửa cho máy khác đang mở', async () => { const m = await cuaMay(); return m?.on && m.address ? '' : `đang tắt, hoặc máy chủ không chạy; chạy lại: ${DL_GOI} cai-dat nhieu-may`; });
    if (phu) {
      const P = await import('./app/phu.mjs'), c = P.cauHinh();
      await viec(`file nối với máy chính (${gon(P.TEP)})`, () => (c ? '' : `chưa có hoặc hỏng; chạy lại: ${DL_GOI} cai-dat noi ${ke.mayChinh}`));
      const t = c ? await P.toi(c, 4000) : null, CHU = { nhan: 'trả lời và đã nhận máy này', cho: `trả lời; máy này đang chờ chủ dự án nhận ở máy đó (doc-lab may cho ${t?.ten})`, go: 'trả lời; chủ dự án đã gỡ máy này', la: `trả lời nhưng không biết máy này; chạy lại: ${DL_GOI} cai-dat noi ${ke.mayChinh}` };
      if (t) in1('lưu ý', `máy chính "${c.ten}" ${t.toi ? CHU[t.tinhTrang] : t.tat ? `chưa gọi được: Tailscale trên máy này đang tắt. Trang viết ở đây sẽ lên khi Tailscale chạy lại (Tailscale đang chạy mà vẫn vậy thì địa chỉ của máy này đã đổi: ${DL_GOI} cai-dat noi ${ke.mayChinh})` : 'không trả lời lúc này (máy đó tắt, hoặc không ở trong mạng Tailscale): trang viết ở đây sẽ lên khi nó chạy lại'}`);
    }
    console.log(hong ? `Thiếu ${hong} thứ. Cài nốt bằng: ${phu ? `${DL_GOI} cai-dat noi ${ke.mayChinh}` : 'node cai-dat.mjs (trong thư mục app), hoặc doc-lab cai-dat'}` : `Bản cài ${phu ? 'máy phụ ' : ''}DOC.LAB ${VERSION} đủ và chạy được.`);
  } else if (xem) console.log('Chỉ xem: chưa có gì trên máy bị đổi.');
  else console.log(hong ? `Còn ${hong} việc hỏng (các dòng "lỗi" ở trên). Làm theo lời từng dòng rồi chạy lại bộ cài.` : `Đã cài DOC.LAB ${VERSION}. Công cụ doc-lab và skill có mặt ở các phiên AI mở sau lúc này. Kiểm lại: ${DL_GOI} cai-dat kiem\nĐọc và trả lời từ điện thoại hoặc máy khác (không bắt buộc): ${DL_GOI} cai-dat tailscale`);
}

/* ───────── dùng chung cho đọc từ xa và nhiều máy: Tailscale có chạy không, và dịch vụ giữ máy chủ chạy ───────── */
const sd = (...thamSo) => chay('systemctl', ['--user', ...thamSo]);
const coSystemd = () => !!tim('systemctl') && sd('show-environment').ma === 0;
const thieuDichVu = () => (sd('is-active', 'doc-lab').ra.trim() !== 'active' ? 'dịch vụ chưa chạy' : sd('is-enabled', 'doc-lab').ra.trim() !== 'enabled' ? 'dịch vụ chưa được đặt tự bật' : '');
// Windows: lệnh  doc-lab may-chu  đang giữ máy chủ chạy. Lệnh đó ghi số tiến trình của nó vào may-chu.json (app/khoi-dong.mjs).
const giuPid = () => { try { const p = JSON.parse(fs.readFileSync(path.join(DATA, 'may-chu.json'), 'utf8')).pid; if (!Number.isInteger(p) || p <= 0) return 0; try { process.kill(p, 0); return p; } catch (e) { return e.code === 'EPERM' ? p : 0; } } catch { return 0; } };
const thieuGiu = async () => (!giuPid() ? 'máy chủ không được giữ chạy' : !(await trangThai()) ? 'lệnh giữ máy chủ đang chạy mà máy chủ không trả lời (đang chờ bật lại sau một lần chết?)' : '');
// Dừng với mã `ma` khi máy chưa có lệnh tailscale, mã `ma + 1` khi Tailscale chưa chạy hoặc chưa đăng nhập.
// Windows: tailscale.exe, được bộ cài của nó đặt vào "Program Files\Tailscale" và thêm vào PATH (một terminal mở từ trước lúc đó
// chưa có PATH mới, nên thư mục ấy cũng được nhìn vào).
const timTS = () => tim('tailscale', undefined, ['ProgramFiles', 'ProgramW6432'].map(b => process.env[b] && path.join(process.env[b], 'Tailscale', 'tailscale.exe')));
function tsChay(ma, lai) {
  const ts = timTS();
  if (!ts) dung(ma, WIN ? `Máy chưa có Tailscale. Người dùng cài nó theo https://tailscale.com/download/windows , rồi đăng nhập trong cửa sổ Tailscale (biểu tượng ở khay hệ thống, cạnh đồng hồ) bằng đúng tài khoản đang dùng ở máy chính; tài khoản miễn phí là đủ. ${lai}`
    : `Máy chưa có Tailscale. Người dùng cài nó theo https://tailscale.com/download/linux rồi đăng nhập bằng  sudo tailscale up  (lệnh đó in ra một link để mở trong trình duyệt); tài khoản miễn phí là đủ. ${lai}`);
  const r = chay(ts, ['status', '--json'], { han: 15000 }); let st = null;
  try { st = JSON.parse(r.ra); } catch { /* không phải JSON: tailscaled không chạy */ }
  if (!st?.Self || st.BackendState !== 'Running') dung(ma + 1, `Tailscale trên máy chưa chạy hoặc chưa đăng nhập (${st?.BackendState ? `trạng thái ${st.BackendState}` : che((r.loi || r.ra).trim().split('\n')[0]) || 'lệnh tailscale status không trả lời'}). ${WIN ? 'Người dùng mở Tailscale (biểu tượng ở khay hệ thống, cạnh đồng hồ) và đăng nhập, hoặc chạy  tailscale up  rồi đăng nhập theo link nó in ra.' : 'Người dùng chạy  sudo tailscale up  rồi đăng nhập theo link nó in ra.'} ${lai}`);
  return { ts, st };
}

/* ───────── Windows: ai đọc được file giữ khoá của máy này ───────── */
// Quyền kiểu 600 không có nghĩa ở đó. Thứ quyết định là danh sách quyền của file, mà một file mới nhận từ thư mục chứa nó. Trong
// thư mục nhà của người dùng, danh sách đó chỉ có người dùng, SYSTEM và nhóm Administrators; một thư mục dữ liệu đặt ở chỗ khác
// (DOCLAB_DATA trên một ổ khác) có thể cho mọi người dùng của máy đọc. Bộ cài không đoán: nó đọc danh sách (icacls ghi danh sách ra
// một dạng không phụ thuộc ngôn ngữ của Windows), và khi có ai khác trong đó thì file được cho một danh sách riêng, chỉ gồm ba bên
// kia. Administrators và SYSTEM vốn đọc được mọi file của máy, như root trên Linux. Cả hai chương trình (icacls, whoami) được gọi
// bằng đường dẫn đầy đủ trong thư mục của Windows.
const SYS32 = path.join(process.env.SystemRoot || process.env.windir || 'C:\\Windows', 'System32'), ICACLS = path.join(SYS32, 'icacls.exe');
const sidNay = () => { const r = chay(path.join(SYS32, 'whoami.exe'), ['/user', '/fo', 'csv', '/nh'], { han: 15000 }); return (r.ma === 0 && r.ra.match(/"(S-1-[0-9-]+)"\s*$/m)?.[1]) || null; };
/** Những ai khác được phép trên `f`: một danh sách SID (rỗng: không ai), hoặc null khi không tìm ra được. Danh sách được đọc ở
 *  dạng icacls lưu: một chuỗi SDDL, "D:" + cờ + mỗi mục một "(kiểu;cờ;quyền;;;ai)". Thứ gì không đọc ra trọn vẹn thì coi là không
 *  tìm ra được, không bao giờ là "không ai". */
function nguoiKhac(f, sid) {
  if (!sid) return null;
  const tam = `${f}.${process.pid}.quyen.tmp`;
  try {
    if (chay(ICACLS, [f, '/save', tam], { han: 15000 }).ma !== 0) return null;
    const b = fs.readFileSync(tam), chu = (b.includes(0) ? b.toString('utf16le') : b.toString('utf8')).replace(/^\uFEFF/, '').trim().split(/\r?\n/).at(-1) || '';
    let k = chu.search(/(?<![A-Za-z])D:/);
    if (k < 0) return null;
    const co = /^[A-Z_]*/.exec(chu.slice(k += 2))[0];
    if (co.includes('NO_ACCESS_CONTROL')) return ['S-1-1-0'];   // không có danh sách nào: ai cũng vào được
    // SYSTEM, Administrators, chủ file, người dùng này. Người dùng là tài khoản Administrator có sẵn của máy thì được viết là "LA" ở đó.
    const QUEN = new Set(['SY', 'BA', 'OW', 'S-1-5-18', 'S-1-5-32-544', 'S-1-3-4', sid, ...(/-500$/.test(sid) ? ['LA'] : [])]), khac = [];
    for (k += co.length; chu[k] === '('; ) {
      let sau = 0, j = k;
      do { sau += chu[j] === '(' ? 1 : chu[j] === ')' ? -1 : 0; j++; } while (sau > 0 && j < chu.length);   // một mục có điều kiện mang dấu ngoặc của riêng nó
      const o = chu.slice(k + 1, j - 1).split(';');
      if (sau || o.length < 6) return null;
      if (!/^(D|OD|XD)$/.test(o[0]) && !QUEN.has(o[5])) khac.push(o[5]);   // mọi mục không phải mục cấm
      k = j;
    }
    return khac;
  } catch { return null; } finally { fs.rmSync(tam, { force: true }); }
}
// Khoá chỉ đi vào một file đã được chốt: file được tạo rỗng, danh sách quyền của nó được xem và thu hẹp, rồi nội dung mới được
// ghi và file được đổi tên vào chỗ. Trả về phần chữ cần thêm vào dòng báo kết quả.
function ghiKin(f, noiDung) {
  fs.mkdirSync(path.dirname(f), { recursive: true });
  const tam = `${f}.${process.pid}.tmp`, sid = sidNay();
  try {
    fs.writeFileSync(tam, '');
    let la = nguoiKhac(tam, sid), chot = false;
    if (la?.length) { chay(ICACLS, [tam, '/inheritance:r', '/grant:r', `*${sid}:F`, '*S-1-5-18:F', '*S-1-5-32-544:F'], { han: 15000 }); la = nguoiKhac(tam, sid); chot = true; }
    if (la?.length) throw new Error(`thư mục ${path.dirname(f)} cho người dùng khác của máy đọc file trong nó (${la.join(', ')}), và bộ cài không chốt riêng được file này bằng icacls. Khoá chưa được ghi ra đĩa. Đặt thư mục dữ liệu vào thư mục nhà của người dùng (bỏ biến DOCLAB_DATA), hoặc sửa quyền của thư mục đó, rồi chạy lại`);
    fs.writeFileSync(tam, noiDung); doiTen(tam, f);
    return chot ? 'Thư mục chứa nó cho người dùng khác của máy đọc, nên file này được chốt riêng: chỉ người dùng này, SYSTEM và nhóm Administrators đọc được' : la ? '' : KHONG_KIEM;
  } catch (e) { fs.rmSync(tam, { force: true }); throw e; }
}
const KHONG_KIEM = 'Không xem được danh sách quyền của file (lệnh whoami hoặc icacls của Windows không trả lời): file nằm trong thư mục nhà của người dùng thì Windows chỉ cho người dùng đó, SYSTEM và nhóm Administrators đọc';
// Dịch vụ giữ máy chủ chạy. Dịch vụ đang chạy thì không bao giờ bị khởi động lại. `khong`: câu in ra khi máy không có systemd của
// người dùng; `cai` và `de`: thứ phụ thuộc vào dịch vụ, để lời về linger nói đúng việc.
async function dichVu(buoc, khong, cai, de) {
  if (WIN) return dichVuWin(buoc, cai);
  if (!coSystemd()) return boQua('dịch vụ giữ máy chủ chạy', khong);
  await buoc(`file dịch vụ (${gon(DICH_VU)})`, () => (doc(DICH_VU) === DON_VI_LINUX ? '' : coDo(DICH_VU) ? 'khác bản của bộ cài' : 'chưa có'), () => { ghi(DICH_VU, DON_VI_LINUX); sd('daemon-reload'); });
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
  else { chay('loginctl', ['--no-ask-password', 'enable-linger', nguoi]); if (linger()) in1('xong', tenLinger); else in1('lưu ý', `chưa bật được linger khi không có quyền quản trị: dịch vụ, và cả ${cai}, chỉ chạy sau khi bạn đăng nhập vào máy. Muốn ${de} ngay từ lúc máy khởi động thì chạy: sudo loginctl enable-linger ${nguoi}`); }
}
// Windows: không có systemd. Lối tắt trong thư mục Startup chạy  doc-lab may-chu --nen  khi người dùng đăng nhập, và lệnh đó giữ máy
// chủ chạy (bật lại khi nó chết). Lần chạy này bật luôn lệnh đó, không chờ lần đăng nhập sau. Đang có lệnh giữ máy chủ thì không đụng
// tới: máy chủ không bị khởi động lại, link đang dùng không đứt.
async function dichVuWin(buoc, cai) {
  await buoc(`lối tắt giữ máy chủ chạy từ lúc đăng nhập (${gon(DICH_VU)})`, () => (giongTep(DICH_VU, donVi()) ? '' : coDo(DICH_VU) ? 'khác bản của bộ cài' : 'chưa có'), () => ghi(DICH_VU, donVi()));
  await buoc('máy chủ được giữ chạy (doc-lab may-chu): chết thì tự bật lại', thieuGiu, async () => {
    // Máy chủ bật theo yêu cầu đang chạy thì tắt nó trước, để lệnh giữ máy chủ là thứ bật nó: lệnh đó thấy đã có máy chủ thì thôi.
    const dangChay = !giuPid() && !!(await trangThai());
    if (dangChay) { dl('stop'); if (await cho(async () => !(await trangThai()), 8000) !== true) throw new Error(`máy chủ đang chạy ở cổng ${PORT} không tắt được. Tắt nó bằng  ${DL_GOI} stop  rồi chạy lại lệnh này`); }
    const b = dl('may-chu', '--nen');
    if (b.ma !== 0 || (await cho(async () => !(await thieuGiu()), 15000)) !== true) throw new Error(`không bật được máy chủ dưới lệnh giữ chạy${b.ma !== 0 ? ` (${(b.loi || b.ra).trim()})` : ''}. Xem nhật ký: ${path.join(DATA, 'server.log')}`);
    return dangChay ? 'Máy chủ bật theo yêu cầu đang chạy đã được tắt, và được bật lại dưới lệnh giữ chạy' : '';
  });
  boQua('chạy từ lúc máy khởi động, chưa cần ai đăng nhập', `trên Windows máy chủ được bật khi người dùng này đăng nhập (lối tắt trong thư mục Startup): ${cai} chỉ chạy sau khi bạn đăng nhập vào máy`);
}
// Cửa cho máy khác, hỏi và đặt qua máy chủ của app ở chính máy này. null khi máy chủ không trả lời.
const cuaMay = than => fetch(`http://127.0.0.1:${PORT}/api/may`, { method: than ? 'POST' : 'GET', headers: { 'X-DocLab': '1', ...(than ? { 'Content-Type': 'application/json' } : {}) }, body: than ? JSON.stringify(than) : undefined, signal: AbortSignal.timeout(20000) }).then(r => (r.ok ? r.json() : null), () => null);

/* ───────── đọc từ xa qua Tailscale Funnel ───────── */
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
  const lai = `Xong thì chạy lại: ${DL_GOI} cai-dat tailscale`;
  if (!chayDuoc(LENH_MAY)) dung(5, `Máy chưa có lệnh doc-lab (${gon(LENH_MAY)}). Cài trước bằng  node cai-dat.mjs  trong thư mục app, rồi chạy lại lệnh này.`);
  const { ts, st } = tsChay(10, lai);
  const ten = String(st.Self.DNSName || '').replace(/\.$/, '').toLowerCase(), coQuyen = c => c in (st.Self.CapMap || {}) || (st.Self.Capabilities || []).includes(c);
  if (!ten || !(coQuyen('https') || (st.CertDomains || []).length)) dung(12, `Mạng Tailscale này chưa bật chứng chỉ HTTPS, thứ Funnel cần. Người dùng mở https://login.tailscale.com/admin/dns bằng tài khoản quản trị mạng, bật MagicDNS nếu chưa bật, rồi bấm "Enable HTTPS" ở mục HTTPS Certificates. ${lai}`);
  in1('đã có', `Tailscale đang chạy và đã đăng nhập; mạng đã bật chứng chỉ HTTPS; tên máy trên Internet là ${ten}`);
  // Funnel nối tên đó tới cổng của app
  let c = cong443(ts, ten);
  if (c.khac) dung(15, `Cổng 443 của ${ten} đang phục vụ thứ khác (${c.khac}); bộ cài không ghi đè lên nó. Xem bằng: tailscale funnel status. Người dùng quyết: giữ thứ đang chạy (khi đó máy này không đặt được đọc từ xa qua Tailscale), hoặc gỡ nó bằng  ${QUAN_TRI('tailscale funnel --https=443 off')} . ${lai}`);
  const tenFunnel = `Funnel nối https://${ten} tới cổng ${PORT} của app`;
  if (c.funnel) in1('đã có', tenFunnel);
  else if (xem) in1('sẽ làm', `${tenFunnel}: tailscale funnel --bg ${PORT} (máy đòi quyền quản trị thì bộ cài dừng và in đúng một lệnh cần chạy)`);
  else {
    const chu = await batFunnel(ts), link = chu.match(/https:\/\/login\.tailscale\.com\/\S+/)?.[0];
    c = cong443(ts, ten);
    if (c.funnel) in1('xong', tenFunnel);
    else if (link || !coQuyen('funnel')) dung(13, `Mạng Tailscale này chưa cho máy dùng Funnel. Người dùng mở link dưới đây bằng tài khoản quản trị mạng và bấm bật${link ? ' (link do Tailscale in ra)' : `; Tailscale nói: ${che(chu.trim()) || 'không nói gì'}`}. ${lai}\n  ${link || 'https://login.tailscale.com/admin/acls/file  (cách làm: https://tailscale.com/kb/1223/funnel)'}`);
    else if (/access denied|sudo tailscale|administrator/i.test(chu)) dung(14, `Nối Funnel tới cổng của app cần quyền quản trị của máy, và bộ cài không tự ${WIN ? 'xin quyền đó' : 'gọi sudo'}. Chạy đúng một lệnh dưới đây. ${lai}\n  ${QUAN_TRI(`tailscale funnel --bg ${PORT}`)}`);
    else dung(1, `Lệnh  tailscale funnel --bg ${PORT}  không nối được. Tailscale nói: ${che(chu.trim()) || 'không nói gì'}`);
  }
  await dichVu(buoc, 'máy không có systemd của người dùng, nên không có gì bật lại máy chủ khi nó tắt: link chỉ vào được khi máy chủ của app đang chạy (bật lại bằng: doc-lab xa)', 'link', 'link vào được');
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

/* ───────── nhiều máy, một DOC.LAB: máy này làm máy chính (nhieu-may), hoặc làm máy phụ của một máy chính (noi) ───────── */
// Tường lửa của máy có chặn cổng của cửa không. Chỉ nói khi biết chắc: firewalld đang chạy, và vùng của giao diện Tailscale (không
// có thì vùng mặc định) không mở cổng đó. Trả về đúng một lệnh cần chạy với quyền quản trị, hoặc rỗng.
// Windows: tường lửa của Windows chặn kết nối tới một chương trình chưa được cho phép, và việc cho phép cần quyền quản trị. Bộ cài chỉ
// hỏi (netsh, không cần quyền) đã có luật mang tên của nó chưa; chưa có thì in lệnh tạo luật đó: chỉ cho cổng của cửa, chỉ từ các
// địa chỉ của mạng Tailscale.
const LUAT_FW = 'DOC.LAB cua may';
function tuongLua(cong) {
  if (WIN) return chay(path.join(SYS32, 'netsh.exe'), ['advfirewall', 'firewall', 'show', 'rule', `name=${LUAT_FW}`], { han: 15000 }).ma === 0 ? ''
    : QUAN_TRI(`netsh advfirewall firewall add rule name="${LUAT_FW}" dir=in action=allow protocol=TCP localport=${cong} remoteip=100.64.0.0/10`);
  const fw = tim('firewall-cmd');
  if (!fw || chay(fw, ['--state']).ra.trim() !== 'running') return '';
  const z = chay(fw, ['--get-zone-of-interface=tailscale0']), vung = (z.ma === 0 && z.ra.trim()) || chay(fw, ['--get-default-zone']).ra.trim();
  if (!/^[\w-]+$/.test(vung) || vung === 'trusted' || chay(fw, [`--zone=${vung}`, `--query-port=${cong}/tcp`]).ra.trim() !== 'no') return '';
  return `sudo sh -c 'firewall-cmd --zone=${vung} --add-port=${cong}/tcp && firewall-cmd --permanent --zone=${vung} --add-port=${cong}/tcp'`;
}
async function nhieuMay() {
  const buoc = async (...a) => { await viec(...a); if (hong) process.exit(1); };
  if (!chayDuoc(LENH_MAY) || !ke.app) dung(5, `Máy chưa cài DOC.LAB bằng bộ cài (chưa có ${!chayDuoc(LENH_MAY) ? `lệnh doc-lab, ${gon(LENH_MAY)}` : `bản kê cài đặt, ${gon(KE)}`}). Cài trước bằng  node cai-dat.mjs  trong thư mục app, rồi chạy lại lệnh này.`);
  const { st } = tsChay(10, 'Xong thì chạy lại: doc-lab cai-dat nhieu-may');
  // Tên để máy khác nối tới là tên Tailscale cấp cho máy này trong mạng (mỗi máy một tên), không phải tên máy tự đặt.
  const tenNay = String(st.Self.DNSName || '').split('.')[0].toLowerCase() || String(st.Self.HostName || os.hostname()), ipTS = [...(st.Self.TailscaleIPs || []), ...(st.TailscaleIPs || [])].find(a => /^\d+(\.\d+){3}$/.test(a)) || '';
  in1('đã có', `Tailscale đang chạy và đã đăng nhập; tên máy này trong mạng là ${tenNay}`);
  await dichVu(buoc, 'máy không có systemd của người dùng, nên không có gì bật lại máy chủ khi nó tắt: máy khác chỉ gửi trang lên được khi máy chủ của app đang chạy (bật lại bằng: doc-lab --no-open)', 'cửa cho máy khác', 'máy khác gửi trang lên được');
  if (!xem && !(await trangThai())) dl('--no-open');
  // Cửa cho máy khác được bật ngay trên máy chủ đang chạy: máy chủ không bị khởi động lại, link đọc từ xa đang dùng không đứt.
  const thieuCua = async () => { const m = await cuaMay(); return !m ? 'máy chủ của app không trả lời, hoặc đang chạy là bản cũ chưa có phần này' : !m.on ? 'đang tắt' : !m.address ? `đã bật nhưng chưa mở được (${m.why || 'chưa rõ lý do'})` : ipTS && m.address.split(':')[0] !== ipTS ? 'đang nghe ở một địa chỉ Tailscale cũ' : ''; };
  await buoc('cửa cho máy khác trong mạng Tailscale', thieuCua, async () => {
    if ((await cuaMay())?.address) await cuaMay({ bat: false });   // đang nghe ở địa chỉ cũ: đóng, rồi mở lại ở địa chỉ mới
    const m = await cuaMay({ bat: true });
    if (!m?.address) throw new Error(m ? `cửa đã bật nhưng chưa mở được: ${m.why || 'chưa rõ lý do'}. Máy chủ tự thử lại 15 giây một lần; chạy lại lệnh này sau ít phút` : `máy chủ của app ở cổng ${PORT} không nhận lệnh bật cửa. Nếu máy chủ đang chạy là bản cũ thì khởi động lại nó (xem dòng lưu ý của  doc-lab cai-dat ), rồi chạy lại lệnh này`);
  });
  if (xem) return console.log('Chỉ xem: chưa có gì trên máy bị đổi.');
  const diaChi = (await cuaMay())?.address || `${ipTS}:${CONG_MAY}`, lenhFW = tuongLua(diaChi.split(':')[1]);
  if (lenhFW && WIN) in1('lưu ý', `tường lửa của Windows chưa có luật cho cửa (cổng ${diaChi.split(':')[1]}): máy khác có thể chưa gọi tới cửa được (Windows có khi hỏi "Allow access" lúc cửa vừa mở; bấm cho phép cũng được). Chạy đúng một lệnh dưới đây; bộ cài không tự xin quyền quản trị.\n  ${lenhFW}`);
  else if (lenhFW) in1('lưu ý', `tường lửa của máy (firewalld) đang chặn cổng ${diaChi.split(':')[1]}, nên máy khác chưa gọi tới cửa được. Chạy đúng một lệnh dưới đây; bộ cài không tự gọi sudo.\n  ${lenhFW}`);
  const moi = { ...ke, tep: gop(ke.tep, coDo(DICH_VU) && DICH_VU), nhieuMay: true };
  if (JSON.stringify(moi) !== JSON.stringify(ke)) ghi(KE, JSON.stringify(moi, null, 1) + '\n');
  console.log(`Máy này (${tenNay}) là máy chính: DOC.LAB ở đây nhận trang của các máy khác trong mạng Tailscale của bạn, qua cửa http://${diaChi}/ . Chỉ máy trong mạng đó gọi tới được, và chỉ máy bạn đã nhận mới gửi được trang.
Ở mỗi máy khác, nói với AI ở đó: "cài DOC.LAB làm máy phụ của máy ${tenNay}" (lệnh: node cai-dat.mjs noi ${tenNay}). Máy đó xin vào; ở máy này xem máy đang chờ bằng  doc-lab may , nhận bằng  doc-lab may cho <tên máy> .
Thử đường đi: từ một máy khác trong mạng, mở http://${diaChi}/ phải thấy một dòng chữ DOC.LAB.`);
}
async function noi() {
  await cai(true);
  if (hong) return console.log(`Còn ${hong} việc hỏng (các dòng "lỗi" ở trên). Làm theo lời từng dòng rồi chạy lại: node cai-dat.mjs noi ${mayChinh}`);
  const P = await import('./app/phu.mjs'), lai = `Xong thì chạy lại: ${DL_GOI} cai-dat noi ${mayChinh}`, k = mayChinh.toLowerCase();
  // Hai địa chỉ IPv4 trong mạng Tailscale, hỏi lệnh tailscale của máy này: của máy chính (cửa của nó không nghe IPv6) và của chính
  // máy này. Công cụ ở đây chỉ gọi máy chính từ địa chỉ của chính máy này: Tailscale tắt thì địa chỉ đó không còn, lời gọi hỏng ngay
  // tại chỗ, và không gói nào mang khoá hay trang đi ra một mạng khác.
  const { st } = tsChay(20, lai), ten1 = m => String(m.DNSName || '').replace(/\.$/, '').toLowerCase(), ds = [...Object.values(st.Peer || {}), st.Self];
  const v4 = x => (x?.TailscaleIPs || []).find(a => /^\d+(\.\d+){3}$/.test(a)) || null;
  // Máy nào mang tên đó. Chỉ xét thứ Tailscale cấp, là thứ một máy không tự đặt được: tên của nó trong mạng (tên đầy đủ, hoặc nhãn
  // đầu của tên đó), hoặc địa chỉ IPv4 của nó trong mạng khi người dùng nêu một địa chỉ. Tên máy tự đặt (HostName) không được dùng
  // để tìm: máy nào cũng tự đặt được một cái tên bất kỳ, kể cả tên của máy chính hay một dãy số giống địa chỉ. Hơn một máy khớp thì
  // dừng, kể cả khi chỉ một máy trong đó có địa chỉ IPv4: khoá và trang không đi tới một máy chỉ vì nó mang cùng một cái tên.
  const laDC = /^\d+(\.\d+){3}$/.test(k), khop = ds.filter(x => (laDC ? (x?.TailscaleIPs || []).includes(k) : !!ten1(x) && (ten1(x) === k || ten1(x).split('.')[0] === k)));
  // Tên máy tự đặt chỉ được in ra làm gợi ý, và chỉ phần chữ, số, dấu chấm, gạch: nó là chữ của máy khác, AI ở đây sẽ đọc dòng này.
  const tuDat = x => String(x.HostName || '').replace(/[^A-Za-z0-9._-]/g, '').slice(0, 63);
  const keTen = (x, ten) => `${ten || '(chưa có tên trong mạng)'}${tuDat(x) && tuDat(x).toLowerCase() !== ten1(x).split('.')[0] ? ` (tên máy tự đặt: ${tuDat(x)})` : ''}`;
  const ke1 = x => keTen(x, ten1(x)), ke0 = x => keTen(x, ten1(x).split('.')[0]);   // bằng tên đầy đủ khi phải phân biệt hai máy, bằng nhãn đầu khi chỉ kể các máy đang thấy
  if (khop.length > 1) dung(22, `Mạng Tailscale của máy này có ${khop.length} máy ứng với tên "${mayChinh}": ${khop.map(ke1).join(', ')}. Hỏi người dùng máy nào đang chạy DOC.LAB, rồi chạy lại với tên đầy đủ của máy đó: node cai-dat.mjs noi <tên đầy đủ>`);
  const m = khop[0], tenNay = String(st.Self.HostName || os.hostname()), ip = v4(m), tu = v4(st.Self), idMay = typeof m?.ID === 'string' && /^[A-Za-z0-9]{1,64}$/.test(m.ID) ? m.ID : '';
  if (!ip) dung(22, `Mạng Tailscale của máy này không có máy nào tên "${mayChinh}"${khop.length ? ' có địa chỉ IPv4' : ''}. Các máy đang thấy: ${ds.filter(x => x !== st.Self && v4(x)).map(ke0).slice(0, 12).join(', ') || 'không có máy nào'}. Dùng tên trong mạng của máy đang chạy DOC.LAB (lệnh doc-lab cai-dat nhieu-may ở máy đó in ra tên này), rồi chạy lại: node cai-dat.mjs noi <tên máy chính>`);
  if (!tu) dung(21, `Tailscale trên máy này chưa có địa chỉ IPv4, nên chưa gọi được máy chính. Người dùng xem lại bằng  tailscale ip -4 . ${lai}`);
  // Mã Tailscale đánh cho máy đó là thứ máy này nhớ về máy chính. Không có mã thì không nối: về sau sẽ không còn gì để nhận ra đúng máy.
  if (!idMay) dung(21, `Tailscale trên máy này không nêu mã của máy "${mayChinh}", nên máy này không ghi nhớ được đó là máy nào. Người dùng cập nhật Tailscale trên máy này. ${lai}`);
  // Khoá riêng của máy này: sinh ở đây, nằm trong thư mục dữ liệu, đi tới máy chính trong lời xin. Không bao giờ được in ra.
  // --xin-lai: khoá mới chỉ được sinh khi máy chính nói máy này đã bị gỡ, nên chạy lại lệnh có --xin-lai không sinh thêm khoá.
  const cu = P.cauHinh(), cungMay = !!cu && nhan1(cu.ten) === nhan1(mayChinh), cong = +process.env.DOCLAB_MAY_PORT || (cungMay && cu.cong) || 8162;
  // File nối ghi cả mã Tailscale đánh cho máy chính. Lần chạy sau, cái tên đó mà trỏ tới một máy mang mã khác thì dừng trước khi
  // gửi bất cứ gì: khoá của máy này và các trang của nó chỉ đi tới đúng máy đã nối. File nối không có mã cũng dừng ở đây: không có
  // gì để so thì không coi là đúng máy.
  if (cungMay && cu.id !== idMay) dung(27, `Tên "${mayChinh}" giờ là của một máy khác với máy chính mà máy này đã nối. Chưa có gì được gửi tới máy đó, và file nối còn nguyên. Hỏi người dùng: máy chính có vừa được cài lại Tailscale hoặc đổi tên không? Đúng vậy thì gỡ bằng  ${DL_GOI} cai-dat go , rồi nối lại: node cai-dat.mjs noi ${mayChinh} (máy này xin vào lại bằng một khoá mới). Không phải vậy thì đừng nối: một máy khác trong mạng đang mang tên của máy chính.`);
  const moi = !cungMay || (xinLai && (await P.toi({ ...cu, ip, tu, cong }, 5000)).tinhTrang === 'go');
  const c = { ten: mayChinh, id: idMay, ip, tu, cong, khoa: moi ? crypto.randomBytes(32).toString('base64url') : cu.khoa };
  // Người khác có đọc được file không: xét quyền của file trên Linux, danh sách quyền của nó trên Windows.
  const hoDuoc = () => (WIN ? !!nguoiKhac(P.TEP, sidNay())?.length : (fs.statSync(P.TEP).mode & 0o777) !== 0o600);
  await viec(`file nối với máy chính, kèm khoá riêng của máy này (${gon(P.TEP)})`, () => (moi ? (cungMay ? 'máy này đã bị gỡ: xin lại bằng một khoá mới' : 'chưa có') : JSON.stringify(cu) !== JSON.stringify(c) ? 'địa chỉ của máy chính hoặc của máy này đã đổi' : hoDuoc() ? 'người khác trên máy còn đọc được file' : ''), () => (WIN ? ghiKin(P.TEP, JSON.stringify(c, null, 1) + '\n') : ghi(P.TEP, JSON.stringify(c, null, 1) + '\n', 0o600)));
  if (hong) return;
  if (xem) { in1('sẽ làm', `xin vào DOC.LAB của máy "${mayChinh}", rồi chờ chủ dự án nhận ở máy đó`); return console.log('Chỉ xem: chưa có gì trên máy bị đổi.'); }
  const t = await P.xin(c, 5000), cua = `http://${ip}:${c.cong}/`;
  if (!t.toi) dung(23, `Máy "${mayChinh}" có trong mạng nhưng cửa DOC.LAB của nó (${cua}) không trả lời. Ở máy đó cần đủ: đã cài DOC.LAB, đã chạy  doc-lab cai-dat nhieu-may , máy chủ của app đang chạy, và tường lửa cho cổng ${c.cong} đi qua. Thử: mở ${cua} trên máy này phải thấy một dòng chữ DOC.LAB. ${lai}. Nếu nhầm tên máy: gỡ bằng  ${DL_GOI} cai-dat go , rồi chạy lại với tên đúng.`);
  if (t.tinhTrang === 'cho') dung(24, `Máy này (tên trong mạng: ${t.ten}) đã xin vào DOC.LAB của máy "${mayChinh}" và đang chờ chủ dự án nhận. Chủ dự án nói với AI ở máy "${mayChinh}": "cho máy ${t.ten} vào DOC.LAB" (lệnh ở máy đó: doc-lab may cho ${t.ten}). Lời xin được giữ 7 ngày. Trang viết trong lúc chờ vẫn nằm trong thư mục dự án và tự lên sau khi được nhận. Được nhận rồi thì chạy lại: ${DL_GOI} cai-dat noi ${mayChinh}`);
  if (t.tinhTrang === 'go') dung(25, `Chủ dự án đã gỡ máy này (${t.ten}) khỏi DOC.LAB của máy "${mayChinh}". Hỏi họ trước; họ đồng ý cho vào lại thì chạy: ${DL_GOI} cai-dat noi ${mayChinh} --xin-lai`);
  if (t.tinhTrang !== 'nhan') dung(26, `Máy "${mayChinh}" trả lời nhưng từ chối lời xin, không nói lý do. Thường là một trong hai: máy này đã xin trước đó bằng một khoá khác (thư mục dữ liệu ở đây đã bị xoá), hoặc ở đó đã đủ 8 máy đang chờ. Chủ dự án nói với AI ở máy "${mayChinh}": "bỏ máy ${tenNay} khỏi DOC.LAB" (lệnh ở máy đó: doc-lab may bo ${tenNay}), rồi chạy lại: ${DL_GOI} cai-dat noi ${mayChinh}`);
  in1('đã có', `máy này (tên trong mạng: ${t.ten}) đã được nhận vào DOC.LAB của máy "${mayChinh}"`);
  const g = await P.guiHet();
  if (g.hong.length) in1('lưu ý', `các trang đã viết ở máy này: ${g.xong.length} việc đã ở máy chính, ${g.hong.length} việc chưa lên (gửi lại bằng: ${DL_GOI} gui)`);
  else if (g.xong.length) in1(g.moi ? 'xong' : 'đã có', g.moi ? `gửi lên máy chính các trang đã viết ở máy này (${g.moi} việc)` : `các trang đã viết ở máy này đều đã ở máy chính (${g.xong.length} việc)`);
  console.log(`Đã cài máy phụ DOC.LAB ${VERSION}. AI ở máy này viết trang như thường: file trang nằm trong thư mục docs của dự án ở đây, và trang hiện trong DOC.LAB của máy "${mayChinh}", có ghi tên máy này. Chủ dự án đọc và trả lời ở đó; AI ở đây đọc câu trả lời bằng công cụ.\nCông cụ doc-lab và skill có mặt ở các phiên AI mở sau lúc này. Kiểm lại: ${DL_GOI} cai-dat kiem`);
}

/* ───────── gỡ ───────── */
async function go() {
  if (!ke.app) dung(5, `Không thấy bản kê cài đặt (${gon(KE)}), nên không biết bộ cài đã ghi những gì: không gỡ gì cả. Bản cài bằng tay thì gỡ theo mục "Gỡ" của PHAT-TRIEN.md.`);
  const bo = async (ten, lam) => {
    if (xem) return in1('sẽ làm', `gỡ ${ten}`);
    try { await lam(); in1('xong', `gỡ ${ten}`); } catch (e) { hong++; in1('lỗi', `gỡ ${ten}: ${che(e.message)}`); }
  };
  const LENH_HET = [LENH, LENH_MJS, LENH_CMD], tep = ke.tep || [], cuaBoCai = f => [...LENH_HET, MUC, HINH].includes(f) || (path.basename(path.dirname(f)) === 'skills' && fs.existsSync(path.join(f, 'SKILL.md')));
  if (tep.includes(DICH_VU) && coDo(DICH_VU) && WIN) await bo(`lối tắt giữ máy chủ chạy từ lúc đăng nhập (${gon(DICH_VU)})`, () => fs.rmSync(DICH_VU, { force: true, maxRetries: 10, retryDelay: 100 }));
  else if (tep.includes(DICH_VU) && coDo(DICH_VU)) await bo(`dịch vụ doc-lab (${gon(DICH_VU)})`, () => { const coSd = coSystemd(); if (coSd) sd('disable', '--now', 'doc-lab'); fs.rmSync(DICH_VU, { force: true }); if (coSd) sd('daemon-reload'); });
  // Windows: máy chủ thoát với mã 0 khi được bảo tắt, nên lệnh đang giữ nó chạy (doc-lab may-chu) cũng thôi theo.
  const tatMayChu = () => (WIN ? chay(TL.node, [chayDuoc(LENH_MJS) ? LENH_MJS : path.join(APP, 'bin', 'doc-lab.mjs'), 'stop'], { han: 30000 }) : chay(chayDuoc(LENH) ? LENH : path.join(APP, 'bin', 'doc-lab'), ['stop']));
  if (!(WIN && PHU) && await trangThai()) await bo('máy chủ DOC.LAB đang chạy (tắt nó)', async () => { tatMayChu(); if (await cho(async () => !(await trangThai()) && !(WIN && giuPid()), 8000) !== true) throw new Error(`máy chủ chưa tắt; tắt bằng: ${DL_GOI} stop`); });
  for (const [h, lenh] of Object.entries(ke.hook || {})) {   // chỉ hook của DOC.LAB: hook khác của người dùng được giữ
    const d = docCaiDat(h);
    if (d.loi) { if (coDo(tepCaiDat(h))) { hong++; in1('lỗi', `gỡ hook của DOC.LAB, hồ sơ ${gon(h)}: ${tepCaiDat(h)} ${d.loi}; bộ cài không ghi đè file đó. Sửa nó cho đúng JSON rồi chạy lại, hoặc tự bỏ khỏi "hooks" > "Stop" mục có lệnh: ${lenh}`); } continue; }
    if (Array.isArray(d.j.hooks?.Stop) && d.j.hooks.Stop.some(e => Array.isArray(e?.hooks) && e.hooks.some(x => laHookNay(x, lenh)))) await bo(`hook đánh thức phiên của DOC.LAB, hồ sơ ${gon(h)} (${gon(tepCaiDat(h))})`, () => datHook(h, null, [lenh]));
  }
  for (const h of ke.luat || []) if ((doc(tepLuat(h)) || '').includes(LUAT_DAU)) await bo(`luật dùng DOC.LAB, hồ sơ ${gon(h)} (${gon(path.join(h, 'CLAUDE.md'))}; phần còn lại của file được giữ)`, () => datLuat(h, false));
  for (const h of ke.mcp || []) {   // trước khi xoá lệnh doc-lab: lệnh claude còn hỏi tới nó
    if (!CLAUDE_LENH) boQua(`đăng ký máy chủ MCP ở hồ sơ ${gon(h)}`, `${CLAUDE ? `bộ cài không chạy được lệnh claude của máy (${CLAUDE})` : 'không thấy lệnh claude'}. Tự gỡ bằng: ${lenhTay(h, 'go')}`);
    else if (mcpDung(mcpDang(h))) await bo(`đăng ký máy chủ MCP doc-lab, hồ sơ ${gon(h)}`, () => { const r = claude(h, 'remove', 'doc-lab', '-s', 'user'); if (r.ma !== 0) throw new Error(`${(r.loi || r.ra).trim()}. Tự gỡ bằng: ${lenhTay(h, 'go')}`); });
  }
  for (const f of tep.filter(f => f !== DICH_VU && coDo(f))) {
    if (!cuaBoCai(f) || (LENH_HET.includes(f) && !(doc(f) || '').includes(DAU))) boQua(gon(f), 'thứ đang ở đó không phải thứ bộ cài ghi, nên được để nguyên');
    else await bo(gon(f), () => fs.rmSync(f, { recursive: true, force: true, ...(WIN ? { maxRetries: 10, retryDelay: 100 } : {}) }));   // Windows: file đang bị chương trình khác mở trong chốc lát thì được thử lại
  }
  if (ke.kwin && tim('kwriteconfig6') && (Object.keys(nhomKDE(NHOM)).length || trongDanhSach())) await bo('luật cửa sổ KWin', () => { for (const k of Object.keys(nhomKDE(NHOM))) kwrite(NHOM, k, null); danhSachLuat(false); napLaiKWin(); });
  if (!xem) lamMoiMenu();
  if (PHU) {   // máy phụ: khoá của máy này không nằm lại trên đĩa
    const P = await import('./app/phu.mjs');
    for (const f of [P.TEP, P.TEP_CHO].filter(coDo)) await bo(f === P.TEP ? `file nối với máy chính, kèm khoá riêng của máy này (${gon(f)})` : `danh sách trang chờ gửi (${gon(f)})`, () => fs.rmSync(f, { force: true }));
    in1('lưu ý', `máy chính "${ke.mayChinh}" vẫn nhớ máy này và giữ các trang nó đã gửi. Muốn máy chính thôi nhận nó thì chủ dự án nói với AI ở máy đó: "bỏ máy này khỏi DOC.LAB" (lệnh ở máy đó: doc-lab may bo <tên máy>)`);
  }
  await bo(`bản kê cài đặt (${gon(KE)})`, () => fs.rmSync(KE, { force: true }));
  if (caDuLieu) await bo(`thư mục dữ liệu ${gon(DATA)}, cùng hồ sơ trình duyệt của cửa sổ app`, () => { fs.rmSync(DATA, { recursive: true, force: true }); fs.rmSync(path.join(HOME, '.var', 'app', 'com.google.Chrome', 'data', 'doc-lab-app'), { recursive: true, force: true }); });
  else boQua(`thư mục dữ liệu ${gon(DATA)}`, 'được giữ lại; muốn xoá cả nó thì thêm --ca-du-lieu');
  // Funnel do tailscaled giữ và gỡ nó cần quyền quản trị: bộ cài chỉ in ra lệnh.
  const ts = WIN && PHU ? null : timTS(); let st = null;   // máy phụ trên Windows không có Funnel nào để nhắc
  if (ts) { try { st = JSON.parse(chay(ts, ['status', '--json'], { han: 15000 }).ra); } catch { /* Tailscale không chạy: không có gì để nhắc */ } }
  const ten = String(st?.Self?.DNSName || '').replace(/\.$/, '').toLowerCase();
  if (ten && cong443(ts, ten).ta) in1('lưu ý', `Tailscale vẫn nối https://${ten} tới cổng ${PORT} của máy này. Gỡ nó cần quyền quản trị; chạy: ${QUAN_TRI('tailscale funnel --https=443 off')}`);
  console.log(xem ? 'Chỉ xem: chưa có gì trên máy bị đổi.' : hong ? `Còn ${hong} thứ chưa gỡ được (các dòng "lỗi" ở trên).` : `Đã gỡ DOC.LAB khỏi máy. Thư mục app (${gon(APP)}) không bị đụng tới: xoá tay nếu không cần nữa.`);
}

// Lỗi không lường trước chỉ được in thành một dòng đã che khoá, không in cả khối lỗi của Node.
try { await ({ cai, kiem: cai, tailscale, 'nhieu-may': nhieuMay, noi, go })[lenh](); } catch (e) { in1('lỗi', che(e?.message || e)); process.exit(1); }
process.exit(hong ? 1 : 0);
