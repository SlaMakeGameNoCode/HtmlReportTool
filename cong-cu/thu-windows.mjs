// Thử máy phụ chạy Windows: bộ cài (noi, kiem, go), lệnh doc-lab của Windows (doc-lab.mjs, doc-lab.cmd, doc-lab), công cụ cho AI và
// doc-lab gui, cùng với mã thật của máy chính (máy chủ của app ở cổng 8169, cửa cho máy khác ở 127.0.0.2:8175). Mục 18 thử một máy
// chính chạy Windows: bộ cài bản đầy đủ, cửa sổ app, máy chủ được giữ chạy, mở từ xa, cửa của nó (máy chủ ở cổng 8179, cửa ở
// 127.0.0.14:8175), và một máy phụ Windows nối vào nó.
//   node cong-cu/thu-windows.mjs
// Bộ này chạy theo hai kiểu, tuỳ hệ điều hành của máy đang chạy nó:
//   Windows ("Windows thật", là máy thử của GitHub): bộ cài và app chạy đúng như trên một máy Windows. Thật: Node, cmd.exe,
//     PowerShell, Git Bash, icacls, whoami, rundll32, hệ thống file. Giả: hai lệnh ngoài tailscale và claude. Một lệnh giả là một
//     bản node.exe mang tên lệnh đó (cong-cu/gia-win.cjs chuyển lời gọi sang cong-cu/lenh-gia.mjs); lệnh claude còn có dạng file
//     claude.cmd như npm ghi ra. Máy chính cũng chạy trên chính máy đó, bằng mã của app, không sửa gì.
//   Linux ("giả lập"): bộ cài chạy với DOCLAB_THU_HE=win32, tức đi đúng các nhánh của Windows, còn mọi lệnh ngoài là file lệnh giả
//     mang tên Windows (tailscale.exe, icacls.exe, whoami.exe, claude.cmd). Kiểu này thử phần quyết định của bộ cài; nó không thử
//     được cmd.exe, PowerShell, danh sách quyền thật, đường dẫn Windows và rundll32: các phép thử đó chỉ có ở kiểu Windows thật.
// Mỗi máy giả có thư mục nhà riêng, PATH đóng kín và môi trường dựng từ đầu, như ở cong-cu/thu-cai-dat.mjs. Các địa chỉ 127.0.0.x
// đóng vai địa chỉ Tailscale. Không yêu cầu nào ra khỏi máy.
// Trên Windows thật, bộ thử còn đụng ba thứ ngoài thư mục thử, và trả lại cả ba: một khoá trong registry của người đang chạy
// (HKCU\Software\Classes\doclab-thu-…, cho phép thử mở địa chỉ), hai chữ ổ đĩa còn trống (một đặt bằng subst, một gán bằng net use,
// để ghi lại công cụ gọi dự án ở đó bằng đường dẫn nào), và nó mở trình duyệt mặc định của máy một lần ở một địa chỉ 127.0.0.1.
//   node cong-cu/thu-windows.mjs --claude <file lệnh claude thật>   chỉ thử việc đăng ký MCP với Claude Code thật (không đăng nhập)
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { GOC, MAU, PNG, THU, api, batMayChu, chay, cho, nghi, soThu } from './chung.mjs';

const THAT = process.platform === 'win32', CLAUDE_THAT = process.argv[2] === '--claude' ? process.argv[3] : '';
const { kiem, ket } = soThu(CLAUDE_THAT ? 'máy phụ Windows với Claude Code thật' : THAT ? 'máy phụ Windows (Windows thật)' : 'máy phụ Windows (giả lập trên Linux)');
const goc = path.join(THU, CLAUDE_THAT ? 'windows-claude' : 'windows'), CONG = 8169, CUA = 8175, IP = '127.0.0.2', BAN = '0.6.3';
const CAI = path.join(GOC, 'cai-dat.mjs'), LENH_GIA = path.join(GOC, 'cong-cu', 'lenh-gia.mjs'), NAP = path.join(GOC, 'cong-cu', 'gia-win.cjs');
const CHINH = { id: 'nChinh00CNTRL', ten: 'may-chinh', os: 'linux', ip: IP }, HG = 'may-chinh.mang-thu.ts.net';
const byte = f => { try { return fs.readFileSync(f); } catch { return Buffer.alloc(0); } }, doc = f => byte(f).toString('utf8'), jp = chu => { try { return JSON.parse(chu) ?? {}; } catch { return {}; } }, dj = f => jp(doc(f));
const co = f => !!fs.lstatSync(f, { throwIfNoEntry: false }), bam = b => crypto.createHash('sha256').update(b).digest('hex'), enc = encodeURIComponent;
const dong = r => r.ra.trimEnd().split(/\r?\n/), coDong = (r, mau) => dong(r).some(d => (typeof mau === 'string' ? d === mau : mau.test(d)));
const rx = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const ghiChu = chu => console.log(`  (ghi: ${chu})`);   // điều bộ thử thấy về máy đang chạy nó; không phải một phép thử
const congBan = c => new Promise(x => { const s = net.connect(c, '127.0.0.1', () => { s.destroy(); x(true); }); s.on('error', () => x(false)); });
// Đường dẫn như hệ thống tự viết nó (Windows: đúng chữ hoa chữ thường trên đĩa, tên dài).
const chuan = f => (THAT ? fs.realpathSync.native(f) : f);
fs.rmSync(goc, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
if (await congBan(CONG)) { console.log(`  DỪNG: cổng ${CONG} đang có thứ khác dùng.`); process.exit(1); }
// Windows thật: node của từng máy giả và mọi lệnh giả là tên thứ hai (hard link) của MỘT bản sao node.exe nằm trong thư mục thử,
// không phải của chính node.exe đang chạy bộ thử. Windows không cho xoá file của một chương trình đang chạy, và với Node 20 điều đó
// đúng cả với một tên thứ hai của file ấy (đo trên máy thử của GitHub: EPERM; Node 22 thì xoá được): làm bằng tên thứ hai của
// node.exe đang chạy thì cuối bộ, thư mục thử không dọn được. Với bản sao riêng, file nào trong thư mục thử còn bị giữ là của một
// tiến trình do bộ cài hay app để lại.
const NODE_RIENG = path.join(goc, 'node-rieng.exe');
if (THAT) { fs.mkdirSync(goc, { recursive: true }); fs.copyFileSync(process.execPath, NODE_RIENG); }

/* ───────── máy giả ───────── */
// Biến môi trường của Windows mà chương trình nào cũng cần; mọi biến khác được dựng từ đầu cho từng máy giả.
const GIU = new Set(['systemroot', 'windir', 'systemdrive', 'pathext', 'temp', 'tmp', 'number_of_processors', 'processor_architecture', 'processor_identifier', 'os', 'programdata', 'allusersprofile', 'public', 'commonprogramfiles', 'commonprogramfiles(x86)', 'commonprogramw6432', 'username', 'userdomain', 'computername']);
const envNen = () => ({ ...(THAT ? Object.fromEntries(Object.entries(process.env).filter(([k]) => GIU.has(k.toLowerCase()))) : {}), LANG: 'C.UTF-8' });
const SYS32 = THAT ? path.join(process.env.SystemRoot, 'System32') : '';
const thatTim = ten => (process.env.PATH || '').split(path.delimiter).filter(Boolean).map(d => path.join(d, ten)).find(f => { try { return fs.statSync(f).isFile(); } catch { return false; } }) || '';
let kieuLien = '';
// Một lệnh giả tên `ten` trong thư mục `d`. Windows: một bản node.exe mang tên đó. Linux: một file lệnh.
function datLenh(d, ten, tenTep = `${ten}.exe`) {
  fs.mkdirSync(d, { recursive: true });
  const f = path.join(d, tenTep);
  if (!THAT) fs.writeFileSync(f, `#!/bin/sh\nexec '${process.execPath}' '${LENH_GIA}' ${ten} "$@"\n`, { mode: 0o755 });
  else { try { fs.linkSync(NODE_RIENG, f); kieuLien ||= 'tên thứ hai (hard link) của một bản sao'; } catch { fs.copyFileSync(NODE_RIENG, f); kieuLien = 'bản sao'; } }
  return f;
}
// File claude.cmd đúng như npm ghi ra cho một gói cài chung (npm install -g), và gói giả mà nó gọi.
const SHIM_NPM = ['@ECHO off', 'GOTO start', ':find_dp0', 'SET dp0=%~dp0', 'EXIT /b', ':start', 'SETLOCAL', 'CALL :find_dp0', '', 'IF EXIST "%dp0%\\node.exe" (', '  SET "_prog=%dp0%\\node.exe"', ') ELSE (', '  SET "_prog=node"', '  SET PATHEXT=%PATHEXT:;.JS;=;%', ')', '',
  'endLocal & goto #_undefined_# 2>NUL || title %COMSPEC% & "%_prog%"  "%dp0%\\node_modules\\@anthropic-ai\\claude-code\\cli.js" %*', ''].join('\r\n');
function datClaudeNpm(npm) {
  const goi = path.join(npm, 'node_modules', '@anthropic-ai', 'claude-code');
  fs.mkdirSync(goi, { recursive: true });
  fs.writeFileSync(path.join(npm, 'claude.cmd'), SHIM_NPM, { mode: 0o755 });
  fs.writeFileSync(path.join(goi, 'package.json'), JSON.stringify({ name: '@anthropic-ai/claude-code', version: '0.0.0-gia', bin: { claude: 'cli.js' } }) + '\n');
  fs.writeFileSync(path.join(goi, 'cli.js'), `#!/usr/bin/env node\n// Claude Code giả cho phép thử (cong-cu/thu-windows.mjs): chuyển lời gọi sang cong-cu/lenh-gia.mjs.\nprocess.argv.splice(2, 0, 'claude');\nimport(${JSON.stringify(pathToFileURL(LENH_GIA).href)});\n`, { mode: 0o755 });
}
// `kieu` 'chinh': máy chính (chỉ có lệnh tailscale). 'win': một máy Windows. `claude`: 'cmd' (file claude.cmd của npm), 'exe' (claude.exe
// trong PATH), 'exe-nha' (claude.exe trong ~/.local/bin, ngoài PATH), 'cmd-la' (một file claude.cmd bộ cài không đọc ra), 'khong' (máy
// không có Claude Code), hoặc đường dẫn một thư mục có lệnh claude thật. `ts`: 'path' (tailscale.exe trong PATH), 'pf' (chỉ có trong
// Program Files\Tailscale), 'khong'.
function mayThu(ten, { kieu = 'win', nhaTen = 'nha', claude = 'cmd', ts = 'path', envThem = {} } = {}) {
  const g = path.join(goc, ten), nha = path.join(g, nhaTen), gia = path.join(g, 'gia'), bin = path.join(g, 'bin'), binShell = path.join(g, 'bin-shell'), binNode = path.join(g, 'bin-node'), binHe = path.join(g, 'bin-he');
  const npm = path.join(nha, 'AppData', 'Roaming', 'npm'), pf = path.join(g, 'Program Files'), sysRoot = THAT ? process.env.SystemRoot : path.join(g, 'Windows'), sys32 = path.join(sysRoot, 'System32'), win = kieu === 'win';
  for (const d of [nha, gia, bin, binNode, pf]) fs.mkdirSync(d, { recursive: true });
  const node = path.join(binNode, THAT ? 'node.exe' : win ? 'node.exe' : 'node');
  if (THAT) { try { fs.linkSync(NODE_RIENG, node); } catch { fs.copyFileSync(NODE_RIENG, node); } }
  else {
    fs.symlinkSync(process.execPath, path.join(binNode, 'node')); if (win) fs.symlinkSync(process.execPath, node);
    fs.mkdirSync(binHe);
    for (const t of ['sh', 'bash', 'dirname', 'env']) { const f = thatTim(t); if (f) fs.symlinkSync(f, path.join(binHe, t)); }
  }
  if (!win) datLenh(bin, 'tailscale', THAT ? 'tailscale.exe' : 'tailscale');   // máy chính: trên Windows thật, cửa của nó tìm tailscale.exe
  else if (ts === 'path') datLenh(bin, 'tailscale');
  else if (ts === 'pf') datLenh(path.join(pf, 'Tailscale'), 'tailscale');
  const claudeThat = win && !['cmd', 'exe', 'exe-nha', 'cmd-la', 'khong'].includes(claude) ? claude : '', shellGia = win && !claudeThat;   // Claude Code thật được dùng shell của máy: không đặt shell giả trước mặt nó
  if (shellGia) for (const t of ['cmd', 'powershell', 'pwsh']) datLenh(binShell, t);   // các shell: bộ cài và app không bao giờ được chạy chúng
  if (win && !THAT) for (const t of ['icacls', 'whoami', 'netsh']) datLenh(sys32, t);
  if (!win) { /* máy chính không cần Claude Code */ }
  else if (claude === 'cmd') datClaudeNpm(npm);
  else if (claude === 'exe') datLenh(bin, 'claude');
  else if (claude === 'exe-nha') datLenh(path.join(nha, '.local', 'bin'), 'claude');
  else if (claude === 'cmd-la') { fs.mkdirSync(npm, { recursive: true }); fs.writeFileSync(path.join(npm, 'claude.cmd'), '@echo off\r\nmkdir "%USERPROFILE%\\BI-CHEN-CMD"\r\n"C:\\noi-khac\\claude-that.exe" %*\r\n', { mode: 0o755 }); }
  if (win && claude !== 'khong' && !claudeThat) { fs.mkdirSync(path.join(nha, '.claude')); fs.writeFileSync(path.join(nha, '.claude.json'), '{}\n'); }
  const duong = [...(shellGia ? [binShell] : []), bin, ...(win && ['cmd', 'cmd-la'].includes(claude) ? [npm] : []), ...(claudeThat ? [claudeThat] : []), binNode, THAT ? SYS32 : binHe];
  const env = { ...envNen(), PATH: duong.join(path.delimiter), GIA: gia, DOCLAB_IDLE_MIN: '0',
    ...(THAT ? { USERPROFILE: nha, HOME: nha, HOMEDRIVE: nha.slice(0, 2), HOMEPATH: nha.slice(2), APPDATA: path.join(nha, 'AppData', 'Roaming'), LOCALAPPDATA: path.join(nha, 'AppData', 'Local'), ProgramFiles: pf, ProgramW6432: pf, GIA_NODE: process.execPath, NODE_OPTIONS: `--require "${NAP.replace(/\\/g, '/')}"` } : { HOME: nha }),
    ...(win ? { GIA_SPAWN: path.join(gia, 'spawn.jsonl'), GIA_KHONG_MO: '1', NODE_OPTIONS: `--require "${NAP.replace(/\\/g, '/')}"`, ...(THAT ? { COMSPEC: shellGia ? path.join(binShell, 'cmd.exe') : path.join(SYS32, 'cmd.exe') } : { DOCLAB_THU_HE: 'win32', SystemRoot: sysRoot, ProgramFiles: pf }) } : {}), ...envThem };
  const tepNK = path.join(gia, 'nhat-ky.jsonl'), tepSo = path.join(gia, 'spawn.jsonl'), docDong = f => (fs.existsSync(f) ? fs.readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map(d => JSON.parse(d)) : []);
  return { ten, goc: g, nha, gia, bin, binShell, binNode, node, npm, pf, env, duong,
    kichBan: kb => fs.writeFileSync(path.join(gia, 'kich-ban.json'), JSON.stringify(kb)),
    nhatKy: () => docDong(tepNK), soSpawn: () => docDong(tepSo), xoaNK: () => { fs.rmSync(tepNK, { force: true }); fs.rmSync(tepSo, { force: true }); fs.rmSync(path.join(gia, 'chot.jsonl'), { force: true }); },
    daChot: () => docDong(path.join(gia, 'chot.jsonl')) };
}
const mocGio = [], moc = so => mocGio.push([so, Date.now()]);   // giờ bắt đầu của từng phần: cuối bộ, trên Windows, một dòng ghi phần nào mất bao lâu
const tatCaRa = [], cacKhoa = new Set();   // mọi thứ các lệnh được thử in ra, và mọi khoá máy từng có: cuối bộ, không chỗ nào được có khoá
const nho = r => { tatCaRa.push(r.ra + r.loi); return r; };
const soDay = [], nkDay = [], cacMay = [];   // mọi dòng của sổ tiến trình con và của nhật ký lệnh giả, của mọi máy
// Một máy phụ Windows: máy giả, tình trạng của lệnh tailscale giả, một dự án, và cách gọi bộ cài và lệnh doc-lab đã cài.
function mayPhu(ten, ip, o = {}) {
  const m = mayThu(ten, { kieu: 'win', ...o }), kb = { ten: `${ten}.mang-thu.ts.net`, ip, may: [CHINH, { id: 'nKhac99CNTRL', ten: 'may-khac', os: 'windows', ip: '127.0.0.8' }], ...o.kb };
  m.kichBan(kb);
  const duAn = path.join(m.nha, 'dự án của Tèo'), duLieu = o.duLieu || path.join(m.nha, '.doc-lab'), userBin = path.join(m.nha, '.local', 'bin'), lenhMjs = path.join(userBin, 'doc-lab.mjs');
  fs.mkdirSync(duAn, { recursive: true });
  const env = { ...m.env, DOCLAB_PORT: '8179', DOCLAB_MAY_PORT: String(CUA), ...(o.duLieu ? { DOCLAB_DATA: o.duLieu } : {}) }, xoaNK = m.xoaNK;
  const may = { ...m, env, kb, duAn, duLieu, userBin, lenhMjs, lenhCmd: path.join(userBin, 'doc-lab.cmd'), lenhSh: path.join(userBin, 'doc-lab'), tepNoi: path.join(duLieu, 'may-chinh.json'), tepCho: path.join(duLieu, 'cho-gui.json'), ke: path.join(duLieu, 'cai-dat.json'),
    gon: f => (f === m.nha || f.startsWith(m.nha + path.sep) ? '~' + f.slice(m.nha.length) : f),
    xoaNK: () => { soDay.push(...m.soSpawn().map(e => ({ ...e, may: ten }))); nkDay.push(...m.nhatKy().map(e => ({ ...e, may: ten }))); xoaNK(); },
    cai: (ts = [], e = {}) => chay(m.node, [CAI, ...ts], { ...env, ...e }, '', 180000).then(nho),
    dl: (ts = [], e = {}) => chay(m.node, [lenhMjs, ...ts], { ...env, ...e }, '', 120000).then(nho),
    goi: async (cc, thamSo = {}, e = {}) => { const r = await chay(m.node, [lenhMjs, 'goi', cc, JSON.stringify(thamSo)], { ...env, ...e }, '', 60000).then(nho); let kq = null; try { kq = JSON.parse(r.ra); } catch { kq = r.ra.trim() || null; } return { ...r, kq }; },
    khoa: () => { const k = dj(path.join(duLieu, 'may-chinh.json')).khoa; if (k) cacKhoa.add(k); return k; } };
  cacMay.push(may);
  return may;
}
// Ảnh chụp các file của một thư mục: đường dẫn kèm kích thước, giờ sửa và số của file. Hai ảnh giống nhau là không file nào bị ghi.
function chup(thuMuc, bo = /^$/) {
  const o = {};
  const di = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name), t = path.relative(thuMuc, f).split(path.sep).join('/'); if (bo.test(t)) continue; if (e.isDirectory()) di(f); else { const st = fs.lstatSync(f, { bigint: true }); o[t] = `${st.size}:${st.mtimeNs}:${st.ino}`; } } };
  if (fs.existsSync(thuMuc)) di(thuMuc);
  return o;
}
const giongAnh = (a, b) => JSON.stringify(a) === JSON.stringify(b), khacAnh = (a, b) => [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(k => a[k] !== b[k]);
// Một lần gọi tiến trình con có qua shell không, hoặc có chạy một shell hay một file lệnh không.
const LA_SHELL = /(^|[\\/])(cmd|powershell|pwsh|bash|sh|wscript|cscript|mshta)(\.exe)?$/i, LA_TEP_LENH = /\.(cmd|bat|ps1|vbs|sh)$/i;
const quaShell = e => !!e.shell || /^exec(Sync)?$/.test(e.ham) || LA_SHELL.test(e.tep) || LA_TEP_LENH.test(e.tep);

/* ───────── cách gọi lệnh doc-lab đã cài, qua từng shell ───────── */
// Windows thật: Git Bash, cmd.exe, Windows PowerShell, và PowerShell 7 khi máy có. Giả lập: file lệnh sh, là file dành cho Git Bash.
const timBash = () => { const git = thatTim('git.exe'); return [git && path.join(path.dirname(git), '..', 'bin', 'bash.exe'), git && path.join(path.dirname(git), '..', '..', 'bin', 'bash.exe'), 'C:\\Program Files\\Git\\bin\\bash.exe'].filter(Boolean).map(f => path.normalize(f)).find(f => fs.existsSync(f)) || ''; };
const BASH = THAT ? timBash() : '', CMD = THAT ? path.join(SYS32, 'cmd.exe') : '', PS = THAT ? path.join(SYS32, 'WindowsPowerShell', 'v1.0', 'powershell.exe') : '', PWSH = THAT ? thatTim('pwsh.exe') : '';
const KIEU_VO = THAT ? ['mjs', ...(BASH ? ['bash'] : []), 'cmd', ...(fs.existsSync(PS) ? ['ps'] : []), ...(PWSH ? ['pwsh'] : [])] : ['mjs', 'bash'];
function chayTho(lenh, thamSo, env, han = 120000) {   // tham số đi nguyên văn vào dòng lệnh của chương trình, như người gõ trong cmd
  return new Promise(xong => {
    const p = spawn(lenh, thamSo, { env, stdio: ['ignore', 'pipe', 'pipe'], windowsVerbatimArguments: true }), hen = setTimeout(() => p.kill(), han);
    let ra = '', loi = ''; p.stdout.on('data', d => { ra += d; }); p.stderr.on('data', d => { loi += d; });
    p.on('error', e => { clearTimeout(hen); xong(nho({ ma: null, ra, loi: loi + e.message })); }); p.on('close', ma => { clearTimeout(hen); xong(nho({ ma, ra, loi })); });
  });
}
// `ts`: các tham số, mỗi cái một từ không có dấu cách. `tep`: một file tham số đưa sau --tep (đường dẫn có dấu cách, chữ có dấu, "&").
// `trongPath`: thư mục ~/.local/bin nằm trong PATH và lệnh được gọi bằng tên "doc-lab"; không thì gọi bằng đường dẫn đầy đủ.
function goiVo(kieu, m, ts, { trongPath = false, tep = '', envThem = {} } = {}) {
  const env = { ...m.env, ...(THAT ? { COMSPEC: CMD } : {}), PATH: [...(trongPath ? [m.userBin] : []), ...m.duong.filter(d => d !== m.binShell), ...(THAT && kieu === 'bash' ? [path.join(path.dirname(BASH), '..', 'usr', 'bin')] : [])].join(path.delimiter), ...(tep ? { DL_TEP: tep } : {}), ...envThem };
  const them = tep ? ['--tep', tep] : [];
  if (kieu === 'mjs') return chay(m.node, [m.lenhMjs, ...ts, ...them], env, '', 120000).then(nho);
  if (kieu === 'bash') return (THAT ? chay(BASH, ['-c', `${trongPath ? 'doc-lab' : '"$HOME/.local/bin/doc-lab"'} "$@"`, 'doc-lab', ...ts, ...them], env, '', 120000) : chay(trongPath ? 'doc-lab' : m.lenhSh, [...ts, ...them], env, '', 120000)).then(nho);
  if (kieu === 'cmd') return chayTho(CMD, ['/d', '/s', '/c', `"${trongPath ? 'doc-lab' : '"%USERPROFILE%\\.local\\bin\\doc-lab.cmd"'} ${[...ts, ...(tep ? ['--tep', '"%DL_TEP%"'] : [])].join(' ')}"`], env);
  const lenh = `try { [Console]::OutputEncoding = [System.Text.Encoding]::UTF8 } catch {}; & ${trongPath ? 'doc-lab' : '"$env:USERPROFILE\\.local\\bin\\doc-lab.cmd"'} ${[...ts, ...(tep ? ['--tep', '$env:DL_TEP'] : [])].join(' ')}; exit $LASTEXITCODE`;
  return chay(kieu === 'pwsh' ? PWSH : PS, ['-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from(lenh, 'utf16le').toString('base64')], env, '', 120000).then(nho);
}
// Một dòng lệnh do bộ cài in ra, gõ nguyên văn vào từng shell (kèm `duoi`, vài từ không có dấu cách).
function goDong(kieu, m, dongLenh, duoi, envThem = {}) {
  const env = { ...m.env, ...(THAT ? { COMSPEC: CMD } : {}), PATH: [...m.duong.filter(d => d !== m.binShell), ...(THAT && kieu === 'bash' ? [path.join(path.dirname(BASH), '..', 'usr', 'bin')] : [])].join(path.delimiter), ...envThem }, ca = `${dongLenh} ${duoi}`;
  if (kieu === 'bash') return chay(THAT ? BASH : 'sh', ['-c', ca], env, '', 120000).then(nho);
  if (kieu === 'cmd') return chayTho(CMD, ['/d', '/s', '/c', `"${ca}"`], env);
  return chay(kieu === 'pwsh' ? PWSH : PS, ['-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from(`try { [Console]::OutputEncoding = [System.Text.Encoding]::UTF8 } catch {}; ${ca}; exit $LASTEXITCODE`, 'utf16le').toString('base64')], env, '', 120000).then(nho);
}

/* ───────── máy chính: mã thật của app, với lệnh tailscale giả ───────── */
const chinh = mayThu('chinh', { kieu: 'chinh' }), DU_LIEU = path.join(chinh.goc, 'du-lieu');
Object.assign(chinh.env, { DOCLAB_PORT: String(CONG), DOCLAB_MAY_PORT: String(CUA), DOCLAB_DATA: DU_LIEU, DOCLAB_ROOTS: chinh.nha });
const mt = { goc: chinh.goc, duAn: path.join(chinh.nha, 'du-an-chinh'), env: chinh.env, cong: CONG, url: `http://127.0.0.1:${CONG}/` };
fs.mkdirSync(mt.duAn, { recursive: true });
const TEN = { W: 'may-win', K: 'may-kho', Q: 'may-quyen', Q2: 'may-quyen-hai', C: 'may-cmd-la', E: 'may-exe', R: 'may-claude-that' };
const DIA = { W: '127.0.0.3', K: '127.0.0.4', Q: '127.0.0.5', Q2: '127.0.0.6', C: '127.0.0.7', E: '127.0.0.10', R: '127.0.0.11' };
const MAY = Object.fromEntries(Object.entries(TEN).map(([k, ten]) => [k, { id: `n${k}may${k.length}CNTRL`, ten, os: 'windows', taiKhoan: 'chu@thu.example' }]));
chinh.kichBan({ ten: HG, ip: IP, whois: Object.fromEntries(Object.keys(TEN).map(k => [DIA[k], MAY[k]])) });
const quan = async than => { const r = await api(mt, 'api/may', { method: than ? 'POST' : 'GET', ...(than ? { body: JSON.stringify(than) } : {}) }); return { ma: r.status, j: await r.json().catch(() => ({})) }; };
const mucLuc = async () => (await (await api(mt, 'api/muc-luc')).json().catch(() => ({}))).duAn || [];
const vongMC = async (duAn, viec, vong) => { const y = await api(mt, `api/vong?duAn=${enc(duAn)}&viec=${viec}&vong=${vong}`); return { ma: y.status, j: await y.json().catch(() => ({})) }; };
const traLoiMC = async (duAn, viec, vong, traLoi, rev) => { const y = await api(mt, `api/tra-loi?duAn=${enc(duAn)}&viec=${viec}&vong=${vong}`, { method: 'PUT', body: JSON.stringify({ traLoi, rev }) }); return { ma: y.status, j: await y.json().catch(() => ({})) }; };
// Phần của một máy trong thư mục dữ liệu của máy chính, và bản sao một dự án của máy đó (tìm theo tấm thẻ may.json).
const kho = m => path.join(DU_LIEU, 'may', bam(m.id).slice(0, 16));
const banSao = (m, duAn) => { let ds = []; try { ds = fs.readdirSync(kho(m)); } catch { /* máy chưa gửi gì */ } return path.join(kho(m), ds.find(d => dj(path.join(kho(m), d, 'may.json')).duong === duAn) || 'chua-co'); };
// Một yêu cầu thô tới cửa của máy chính, đi từ địa chỉ `tu`, như app/phu.mjs gửi.
const cua = (tu, duong, { method = 'GET', khoa, than } = {}) => new Promise(xong => {
  const b = than === undefined ? null : Buffer.isBuffer(than) ? than : Buffer.from(than);
  const req = http.request({ host: IP, port: CUA, localAddress: tu, path: duong, method, agent: false, headers: { ...(khoa ? { 'X-DocLab-Khoa': khoa } : {}), ...(b ? { 'Content-Length': b.length } : {}) } }, res => { const ds = []; res.on('data', d => ds.push(d)); res.on('end', () => xong({ ma: res.statusCode, than: Buffer.concat(ds).toString('utf8') })); });
  req.on('error', e => xong({ ma: 0, than: '', loi: e.code })); req.end(b || undefined);
});
const dongHo = async viec => { const t0 = Date.now(), k = await viec(); return [k, Date.now() - t0]; };
let mc = null;
const tatCaNK = [];
const tatMC = async () => { if (!mc) return; tatCaNK.push(mc.nhatKy()); await mc.tat(); mc = null; };
const batMC = async () => { mc = await batMayChu(mt); if (dj(path.join(DU_LIEU, 'nhieu-may.json')).on) await cho(async () => (await cua('127.0.0.9', '/')).ma === 200, 20000, 'cửa mở lại'); };
const donDep = [];   // việc dọn phải làm dù bộ thử dừng ở đâu
process.on('uncaughtException', async e => { console.log(`  HỎNG: bộ thử dừng giữa chừng → ${e?.stack || e}\n  (thư mục thử được giữ lại để xem: ${goc})`); for (const f of donDep) await Promise.race([Promise.resolve().then(f).catch(() => {}), nghi(3000)]); await Promise.race([tatMC().catch(() => {}), nghi(3000)]); process.exit(1); });
// Các file của bản cài thật trên máy này (nếu có): chỉ xem kích thước và giờ sửa, không đọc nội dung. Cuối bộ phải y nguyên.
const TEP_THAT = ['.local/bin/doc-lab', '.local/bin/doc-lab.mjs', '.local/bin/doc-lab.cmd', 'DataRam/doc-lab/cai-dat.json', 'DataRam/doc-lab/may-chinh.json', '.doc-lab/cai-dat.json', '.doc-lab/may-chinh.json'];
const dauThat = () => TEP_THAT.map(f => { const st = fs.statSync(path.join(os.homedir(), f), { throwIfNoEntry: false, bigint: true }); return st ? `${st.size}:${st.mtimeNs}:${st.ino}` : '-'; }).join(' ');
const thatTruoc = dauThat();
// Windows thật: ai được phép với một file, đọc bằng lệnh icacls thật (danh sách quyền viết theo SDDL), và mã (SID) của người đang chạy.
const sidThat = THAT ? (spawnSync(path.join(SYS32, 'whoami.exe'), ['/user', '/fo', 'csv', '/nh'], { encoding: 'utf8' }).stdout.match(/"(S-1-[0-9-]+)"/)?.[1] || '') : '';
function quyenThat(f) {
  const tam = path.join(goc, `quyen-${crypto.randomBytes(4).toString('hex')}.txt`), r = spawnSync(path.join(SYS32, 'icacls.exe'), [f, '/save', tam], { encoding: 'utf8' });
  if (r.status !== 0) return { loi: (r.stdout + r.stderr).trim(), ai: ['?'] };
  const b = fs.readFileSync(tam), sddl = (b.includes(0) ? b.toString('utf16le') : b.toString('utf8')).replace(/^\uFEFF/, '').trim().split(/\r?\n/).at(-1) || ''; fs.rmSync(tam, { force: true });
  return { sddl, rieng: /^D:P/.test(sddl), ai: [...sddl.matchAll(/\((?:A|OA|XA)[^()]*;([^;()]+)\)/g)].map(m => m[1]) };
}
const QUEN_THAT = new Set(['SY', 'BA', 'OW', sidThat, ...(/-500$/.test(sidThat) ? ['LA'] : [])]), chiMinh = q => q.ai.length > 0 && q.ai.every(a => QUEN_THAT.has(a));
// Windows thật: các tiến trình còn chạy từ một file chương trình nằm trong thư mục thử (node của một máy giả, một lệnh giả), hỏi
// bằng PowerShell của chính bộ thử. Một lệnh giả do máy chính gọi có thể còn sống vài phần giây sau khi máy chính bị tắt: hỏi lại
// trong năm giây.
const HOI_TIEN_TRINH = 'Get-Process | ForEach-Object { $p = $null; try { $p = $_.Path } catch {}; if ($p -and $p.StartsWith($env:DL_GOC, [System.StringComparison]::OrdinalIgnoreCase)) { "$($_.Id) $($_.ProcessName)" } }';
function dangChay() {
  const k = spawnSync(PS, ['-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from(HOI_TIEN_TRINH, 'utf16le').toString('base64')], { env: { ...process.env, DL_GOC: goc + path.sep }, encoding: 'utf8', timeout: 60000, windowsHide: true });
  return k.status === 0 ? k.stdout.trim().split(/\r?\n/).filter(Boolean) : [`không hỏi được danh sách tiến trình (mã ${k.status}): ${String(k.stderr || k.error?.message || '').trim().slice(0, 200)}`];
}
async function conChay() { let con = dangChay(); for (let i = 0; con.length && i < 5; i++) { await nghi(1000); con = dangChay(); } return con; }
// Windows thật: một chương trình khác mở một file mà không cho ai thay hay xoá nó trong lúc đó, như một trình diệt virus đang quét hay
// một trình soạn đang mở file. Ở đây là PowerShell của bộ thử, mở file với quyền chia sẻ "chỉ cho đọc". `rinh` là false: mở file đang
// có rồi giữ `ms` mili giây. `rinh` là true: chờ file xuất hiện, giữ nó `ms` mili giây, nhả ra và chờ nó bị xoá, rồi lại chờ nó xuất
// hiện, tới khi được bảo thôi (mỗi file khoá chỉ bị giữ một lần: giữ đi giữ lại thì không lần thử lại nào của công cụ lọt qua được).
function giuTep(tep, ms, rinh = false) {
  const dau = path.join(goc, `giu-${crypto.randomBytes(3).toString('hex')}`);
  const lenh = rinh
    ? `$n = 0; [IO.File]::WriteAllText($env:DL_DAU, 'san-sang'); while (-not [IO.File]::Exists($env:DL_DAU + '.thoi')) { $f = $null; try { $f = [IO.File]::Open($env:DL_TEP, 'Open', 'Read', 'Read') } catch { }; if ($f) { $n++; [IO.File]::WriteAllText($env:DL_DAU + '.dem', "$n"); Start-Sleep -Milliseconds ([int]$env:DL_MS); $f.Close(); while ([IO.File]::Exists($env:DL_TEP) -and -not [IO.File]::Exists($env:DL_DAU + '.thoi')) { Start-Sleep -Milliseconds 5 } } }`
    : `$f = [IO.File]::Open($env:DL_TEP, 'Open', 'Read', 'Read'); [IO.File]::WriteAllText($env:DL_DAU, 'san-sang'); Start-Sleep -Milliseconds ([int]$env:DL_MS); $f.Close()`;
  const p = spawn(PS, ['-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from(lenh, 'utf16le').toString('base64')], { env: { ...process.env, DL_TEP: tep, DL_DAU: dau, DL_MS: String(ms) }, stdio: 'ignore', windowsHide: true });
  const xong = new Promise(x => { p.on('close', x); p.on('error', x); }), don = () => { for (const d of ['', '.thoi', '.dem']) fs.rmSync(dau + d, { force: true }); };
  donDep.push(() => { try { fs.writeFileSync(dau + '.thoi', ''); } catch { /* thư mục thử đã bị dọn */ } p.kill(); });
  return { sanSang: () => cho(() => fs.existsSync(dau), 30000, 'chương trình giữ file sẵn sàng'), soLan: () => +doc(dau + '.dem') || 0,
    xong: async () => { await xong; don(); }, thoi: async () => { fs.writeFileSync(dau + '.thoi', ''); await xong; const n = +doc(dau + '.dem') || 0; don(); return n; } };
}
// Dọn thư mục thử khi cả bộ đạt. File nào Windows còn giữ thì nói rõ; đó là điều bộ thử thấy về máy, không phải một phép thử.
const donThuMuc = () => { try { fs.rmSync(goc, { recursive: true, force: true, maxRetries: 4, retryDelay: 100 }); } catch (e) { ghiChu(`thư mục thử chưa xoá được hết (${e.code || e.message}${e.path ? `: ${e.path}` : ''}); nó còn ở ${goc}`); } };

/* ═════ chỉ khi gọi với --claude: Claude Code thật nhận dòng lệnh đã đăng ký, và tự chạy nó ═════ */
// Lệnh claude thật được cài bằng npm trên máy thử, không đăng nhập. Máy giả có thư mục nhà riêng, nên Claude Code thật ghi cấu hình
// của nó vào đó. Bộ cài tìm lệnh claude trong PATH, đọc file claude.cmd ra chương trình nó gọi, rồi đăng ký, hỏi lại và gỡ.
if (CLAUDE_THAT) {
  let x;
  mc = await batMayChu(mt); await quan({ bat: true });
  const R = mayPhu(TEN.R, DIA.R, { claude: path.dirname(CLAUDE_THAT), nhaTen: 'nhà của R' }), hoSo = path.join(R.nha, '.claude'), tepCauHinh = path.join(R.nha, '.claude.json');
  ghiChu(`lệnh claude thật: ${CLAUDE_THAT}${/\.(cmd|bat)$/i.test(CLAUDE_THAT) ? `; dòng cuối của file đó: ${doc(CLAUDE_THAT).trim().split(/\r?\n/).at(-1)}` : ''}`);
  let r = await R.cai(['noi', 'may-chinh']); R.khoa();
  const goiClaude = R.soSpawn().filter(e => e.ts.includes('mcp') && e.ts.includes('doc-lab')), dk = dj(tepCauHinh).mcpServers?.['doc-lab'];
  ghiChu(`bộ cài chạy lệnh claude thật bằng: ${goiClaude[0] ? `${goiClaude[0].tep} ${goiClaude[0].ts.slice(0, goiClaude[0].ts.indexOf('mcp')).join(' ')}` : '(không lần nào)'}`);
  ghiChu(`Claude Code thật ghi lại đăng ký: ${JSON.stringify(dk)}`);
  kiem('Claude Code thật (không đăng nhập) nhận dòng lệnh đăng ký của bộ cài: lệnh claude mcp add chạy được, không qua shell, và file cấu hình của nó ghi đúng chương trình và hai tham số', coDong(r, `xong: máy chủ MCP doc-lab cho Claude Code, hồ sơ ${R.gon(hoSo)}`) && dk?.command === R.node && JSON.stringify(dk.args) === JSON.stringify([R.lenhMjs, 'mcp']) && goiClaude.length >= 1 && !R.soSpawn().some(quaShell), r.ra + r.loi);
  // Hỏi lại bằng đúng chương trình bộ cài đã chạy: câu trả lời của claude mcp get, nguyên văn. Lệnh đó tự bật máy chủ MCP đã đăng ký để thử nối.
  const g = goiClaude[0], hoi = g ? spawnSync(g.tep, [...g.ts.slice(0, g.ts.indexOf('mcp')), 'mcp', 'get', 'doc-lab'], { env: R.env, cwd: R.nha, encoding: 'utf8', timeout: 120000, windowsHide: true }) : { stdout: '', stderr: 'không có lần gọi nào' };
  for (const d of `${hoi.stdout}${hoi.stderr}`.trim().split(/\r?\n/)) ghiChu(`claude mcp get doc-lab │ ${d}`);
  kiem('Claude Code thật tự chạy dòng lệnh đã đăng ký (node.exe, file doc-lab.mjs, mcp) và nối được với máy chủ MCP của DOC.LAB: claude mcp get báo đã nối', hoi.status === 0 && /Connected/i.test(hoi.stdout) && !/Failed/i.test(hoi.stdout), [hoi.status, hoi.stdout, hoi.stderr]);
  R.xoaNK(); r = await R.cai(['kiem']);
  kiem('kiem với Claude Code thật: bộ cài đọc câu trả lời của claude mcp get và nhận ra đúng dòng lệnh mình đã đăng ký', coDong(r, `đã có: máy chủ MCP doc-lab cho Claude Code, hồ sơ ${R.gon(hoSo)}`) && !coDong(r, /^(thiếu|lỗi):/), r.ra + r.loi);
  // Hồ sơ thứ hai (--ho-so): bộ cài gọi Claude Code thật với biến CLAUDE_CONFIG_DIR, và Claude Code giữ cấu hình của hồ sơ đó trong
  // chính thư mục ấy. Tên thư mục có dấu cách và "&", như hồ sơ thứ hai của các phép thử dùng lệnh claude giả.
  const hoSo2 = path.join(R.nha, '.claude việc & chơi'), tepCauHinh2 = path.join(hoSo2, '.claude.json');
  fs.mkdirSync(hoSo2);
  R.xoaNK(); r = await R.cai(['noi', 'may-chinh', '--ho-so', hoSo2]); x = await R.cai(['kiem']);
  const dk2 = dj(tepCauHinh2).mcpServers?.['doc-lab'];
  ghiChu(`Claude Code thật ghi lại đăng ký của hồ sơ thứ hai (${R.gon(tepCauHinh2)}): ${JSON.stringify(dk2)}`);
  kiem('Claude Code thật, hồ sơ thứ hai (--ho-so, tên có dấu cách và "&"): đăng ký nằm trong file cấu hình của riêng hồ sơ đó, skill được chép vào đó, đăng ký của hồ sơ mặc định giữ nguyên, và kiem thấy đủ cả hai hồ sơ', coDong(r, `xong: máy chủ MCP doc-lab cho Claude Code, hồ sơ ${R.gon(hoSo2)}`) && !coDong(r, /^lỗi:/) && dk2?.command === R.node && JSON.stringify(dk2.args) === JSON.stringify([R.lenhMjs, 'mcp']) && co(path.join(hoSo2, 'skills', 'doc-lab', 'SKILL.md'))
    && JSON.stringify(dj(tepCauHinh).mcpServers?.['doc-lab']) === JSON.stringify(dk) && coDong(x, `đã có: máy chủ MCP doc-lab cho Claude Code, hồ sơ ${R.gon(hoSo)}`) && coDong(x, `đã có: máy chủ MCP doc-lab cho Claude Code, hồ sơ ${R.gon(hoSo2)}`) && !coDong(x, /^(thiếu|lỗi):/) && !R.soSpawn().some(quaShell), [r.ra + r.loi, x.ra + x.loi, dk2]);
  r = await R.cai(['go']);
  kiem('go với Claude Code thật: đăng ký của cả hai hồ sơ được gỡ bằng lệnh claude mcp remove, hai file cấu hình của Claude Code không còn máy chủ doc-lab', r.ma === 0 && coDong(r, `xong: gỡ đăng ký máy chủ MCP doc-lab, hồ sơ ${R.gon(hoSo)}`) && coDong(r, `xong: gỡ đăng ký máy chủ MCP doc-lab, hồ sơ ${R.gon(hoSo2)}`) && !dj(tepCauHinh).mcpServers?.['doc-lab'] && !dj(tepCauHinh2).mcpServers?.['doc-lab'] && !R.soSpawn().some(quaShell), r.ra + r.loi);
  R.xoaNK(); await tatMC();
  kiem('không lời nào trong các bước trên có khoá của máy', cacKhoa.size >= 1 && [...cacKhoa].every(k => !tatCaRa.join('\n').includes(k) && !JSON.stringify(soDay).includes(k) && !JSON.stringify(nkDay).includes(k)));
  if (THAT) { x = await conChay(); kiem('sau các bước với Claude Code thật, không tiến trình nào chạy từ thư mục thử còn sống: máy chủ MCP mà Claude Code bật lên để thử nối đã thoát', x.length === 0, x); }
  const maC = ket();
  if (maC === 0) donThuMuc();
  process.exit(maC);
}

/* 0) Máy thử: môi trường kín, máy chính chạy */
moc(0);
const W = mayPhu(TEN.W, DIA.W, { nhaTen: 'nhà thử & co 100% (1)' });   // thư mục nhà có dấu cách, chữ có dấu, "&", "%" và ngoặc
const kin = [chinh, W].every(m => m.nha.startsWith(THU + path.sep) && m.nha !== os.homedir() && m.env.PATH.split(path.delimiter).every(d => d.startsWith(goc + path.sep) || (THAT && d === SYS32)) && !Object.keys(m.env).some(k => /^(CLAUDE_CONFIG_DIR|XDG_|DBUS_)/.test(k)));
if (!kin) { console.log('  DỪNG: môi trường thử không kín; không chạy gì.'); process.exit(1); }
mc = await batMayChu(mt);
let r, x, x2, x3, anh;
if (THAT) {
  ghiChu(`Node ${process.versions.node}, ${os.version()} ${os.release()} ${os.arch()}; lệnh giả là ${kieuLien} node.exe`);
  ghiChu(`Git Bash: ${BASH || 'KHÔNG THẤY'}; Windows PowerShell: ${fs.existsSync(PS) ? 'có' : 'KHÔNG THẤY'}; PowerShell 7: ${PWSH || 'không có'}`);
  ghiChu(`người đang chạy: mã kết thúc bằng -${sidThat.split('-').at(-1)}; quyền của thư mục nhà giả: ${quyenThat(W.nha).sddl}`);
  kiem('máy thử có Git Bash, cmd.exe và Windows PowerShell: ba nơi lệnh doc-lab phải gọi được', !!BASH && fs.existsSync(CMD) && fs.existsSync(PS), [BASH, CMD, PS]);
}

/* 1) Máy Windows chưa cài: các lệnh cần một bản cài dừng trước khi làm gì */
moc(1);
const M0 = mayPhu('may-moi', '127.0.0.12');
anh = chup(M0.nha); x = [];
for (const ts of [['go'], ['tailscale'], ['nhieu-may'], ['go', '--ca-du-lieu']]) x.push(await M0.cai(ts));
kiem('Windows, máy chưa cài: go, tailscale, nhieu-may dừng với mã 5 và một câu nói cài trước bằng lệnh nào; không ghi gì, không chạy lệnh nào', x.every(k => k.ma === 5 && dong(k).length === 1 && /^dừng: (Máy chưa có lệnh doc-lab|Máy chưa cài DOC\.LAB bằng bộ cài|Không thấy bản kê cài đặt)/.test(dong(k)[0])) && giongAnh(chup(M0.nha), anh) && M0.nhatKy().length === 0 && M0.soSpawn().length === 0, x.map(k => `${k.ma} ${k.ra.trim().slice(0, 120)} ${k.loi.trim().slice(0, 200)}`));
x = [await M0.cai(['noi']), await M0.cai(['noi', 'tên sai']), await M0.cai(['noi', 'may&mkdir BI-CHEN-TEN&x']), await M0.cai(['noi', 'may-chinh" & mkdir BI-CHEN-TEN-2 & "'])];
kiem('noi thiếu tên, hoặc tên có ký tự của shell ("&", dấu nháy, dấu cách): mã 2, chưa có gì được ghi và chưa lệnh nào được chạy', x.every(k => k.ma === 2) && /không phải tên một máy trong mạng Tailscale/.test(x[2].ra) && giongAnh(chup(M0.nha), anh) && M0.nhatKy().length === 0 && M0.soSpawn().length === 0, x.map(k => `${k.ma} ${k.ra.trim().slice(0, 100)}`));

/* 2) noi --xem: kể việc sẽ làm, không ghi gì, không gửi gì */
moc(2);
const P2 = path.join(W.nha, '.claude việc & chơi'), NOI = ['noi', 'may-chinh', '--ho-so', P2];   // một hồ sơ Claude Code thứ hai, tên có dấu cách và "&"
fs.mkdirSync(P2);
const SKILL1 = path.join(W.nha, '.claude', 'skills', 'doc-lab'), SKILL2 = path.join(P2, 'skills', 'doc-lab');
anh = chup(W.nha);
const NGOAI_LE = 'AppData/';   // PowerShell và Git Bash của chính bộ thử ghi vài file riêng của chúng vào đó
const truocW = Object.keys(anh).filter(t => !t.startsWith(NGOAI_LE));   // các file có trong thư mục nhà trước khi cài
r = await W.cai([...NOI, '--xem']);
kiem('noi --xem trên máy Windows chưa cài: kể ba file của lệnh doc-lab, skill và đăng ký MCP cho từng hồ sơ, bản kê, file nối, lời xin; không ghi gì, chỉ hỏi hai lệnh ngoài bằng lời hỏi chỉ đọc, không gửi gì tới máy chính',
  r.ma === 0 && [`lệnh doc-lab (${W.gon(W.userBin)}: doc-lab.cmd cho cmd và PowerShell, doc-lab cho Git Bash, doc-lab.mjs) (chưa có)`, `skill doc-lab (${W.gon(SKILL1)}) (chưa có)`, `skill doc-lab (${W.gon(SKILL2)}) (chưa có)`, `máy chủ MCP doc-lab cho Claude Code, hồ sơ ${W.gon(path.join(W.nha, '.claude'))} (chưa đăng ký)`, `máy chủ MCP doc-lab cho Claude Code, hồ sơ ${W.gon(P2)} (chưa đăng ký)`, `bản kê cài đặt (${W.gon(W.ke)}) (chưa có)`, `file nối với máy chính, kèm khoá riêng của máy này (${W.gon(W.tepNoi)}) (chưa có)`, 'xin vào DOC.LAB của máy "may-chinh", rồi chờ chủ dự án nhận ở máy đó'].every(t => dong(r).includes(`sẽ làm: ${t}`))
  && !coDong(r, /^(xong|lỗi|dừng|đã có):/) && dong(r).at(-1) === 'Chỉ xem: chưa có gì trên máy bị đổi.' && giongAnh(chup(W.nha), anh) && W.nhatKy().every(g => (g.ten === 'claude' && g.ts.join(' ') === 'mcp get doc-lab') || (g.ten === 'tailscale' && g.ts.join(' ') === 'status --json')) && (await quan()).j.waiting.length === 0, r.ra + r.loi);

/* 3) noi khi cửa của máy chính chưa mở: phần công cụ được cài xong, rồi dừng ở mã 23 */
moc(3);
W.xoaNK();
r = await W.cai(NOI);
const DAY = r.ra.match(/Gọi lệnh bằng đường dẫn đầy đủ: (.+?) \(shell nào cũng được\)/)?.[1] || 'KHÔNG-THẤY-DÒNG-LƯU-Ý', khoaW = W.khoa(), keW = dj(W.ke), soW = W.soSpawn(), nkW = W.nhatKy();
kiem('noi khi cửa của máy chính chưa mở: mã 23, nói máy đó cần gì; mười một việc của phần công cụ đã xong (hai hook, hai luật trong CLAUDE.md đánh thức phiên trong đó); lệnh để chạy lại và để gỡ được in bằng đường dẫn đầy đủ', r.ma === 23 && dong(r).filter(d => d.startsWith('xong: ')).length === 11 && !coDong(r, /^lỗi:/)
  && coDong(r, new RegExp(`^dừng: Máy "may-chinh" có trong mạng nhưng cửa DOC\\.LAB của nó \\(http://127\\.0\\.0\\.2:${CUA}/\\) không trả lời\\. .*chạy lại: ${rx(DAY)} cai-dat noi may-chinh\\. Nếu nhầm tên máy: gỡ bằng {2}${rx(DAY)} cai-dat go , rồi chạy lại với tên đúng\\.$`)), r.ra + r.loi);
kiem('thư mục của lệnh chưa nằm trong PATH: một dòng lưu ý nói rõ, in lệnh đầy đủ là node kèm đường dẫn file trong dấu nháy kép, và nói bộ cài không tự sửa PATH', coDong(r, new RegExp(`^lưu ý: ${rx(W.gon(W.userBin))} chưa nằm trong PATH, nên gõ "doc-lab" sẽ chưa chạy; bộ cài không tự sửa PATH của người dùng\\. `)) && DAY === `node "${W.lenhMjs.replace(/\\/g, '/')}"`, [DAY, dong(r).find(d => d.startsWith('lưu ý'))]);
{ // Hook Stop đánh thức phiên: lệnh là Node và app/cho-gui.mjs, đường dẫn Windows viết bằng "/" trong dấu nháy kép khi cần (Git Bash và cmd đọc như nhau).
  const qw = f => { const d = String(f).replace(/\\/g, '/'); return /^[\w.:/~@+=,-]+$/.test(d) ? d : `"${d}"`; };
  const lenhHook = `${qw(W.node)} ${qw(path.join(GOC, 'app', 'cho-gui.mjs'))}`;
  const hk = f => { try { return (JSON.parse(fs.readFileSync(f, 'utf8')).hooks?.Stop || []).filter(e => e.hooks?.some(x => x.command === lenhHook && x.asyncRewake === true)); } catch { return []; } };
  const keH = JSON.parse(fs.readFileSync(W.ke, 'utf8')).hook || {};
  kiem('noi đặt hook Stop của DOC.LAB (asyncRewake) đúng một lần vào settings.json của cả hai hồ sơ, lệnh không chứa dấu "\\", và ghi nó vào bản kê', [path.join(W.nha, '.claude'), P2].every(h => hk(path.join(h, 'settings.json')).length === 1) && !lenhHook.includes('\\') && Object.values(keH).length === 2 && Object.values(keH).every(l => l === lenhHook), [lenhHook, doc(path.join(P2, 'settings.json')), keH]);
}
const fCmd = doc(W.lenhCmd), fMjs = doc(W.lenhMjs), fSh = doc(W.lenhSh);
kiem('ba file của lệnh doc-lab: doc-lab.cmd chỉ có chữ ASCII, mọi dòng kết thúc bằng CR LF, tìm node trong PATH, rời file rồi mới gọi doc-lab.mjs nằm cạnh nó, trên cùng một dòng cuối; doc-lab.mjs mang nơi đặt app thành một chuỗi; doc-lab là file lệnh sh với LF',
  [fCmd, fMjs, fSh].every(c => c.includes('doc-lab-cai-dat')) && !/[^\x00-\x7f]/.test(fCmd) && !fCmd.replace(/\r\n/g, '').includes('\n') && !fCmd.replace(/\r\n/g, '').includes('\r') && fCmd.includes('for %%I in (node.exe) do set "DL_NODE=%%~$PATH:I"\r\n') && fCmd.endsWith('(goto) 2>nul & "%DL_NODE%" "%~dp0doc-lab.mjs" %*\r\n')
  && fMjs.includes(`const APP = ${JSON.stringify(GOC)};`) && !fMjs.includes('\r') && fSh.startsWith('#!/bin/sh\n') && !fSh.includes('\r') && fSh.includes('exec node "$d/doc-lab.mjs" "$@"'), [fCmd, fSh]);
kiem('bản kê của máy phụ Windows: kiểu "phu", tên máy chính, ba file của lệnh, hai thư mục skill, hai hồ sơ đã đăng ký, node của PATH; không mục menu, biểu tượng, dịch vụ', keW.kieu === 'phu' && keW.mayChinh === 'may-chinh' && keW.version === BAN && JSON.stringify(keW.tep) === JSON.stringify([W.lenhMjs, W.lenhCmd, W.lenhSh, SKILL1, SKILL2]) && JSON.stringify(keW.mcp) === JSON.stringify([path.join(W.nha, '.claude'), P2]) && keW.thietLap?.node === W.node
  && !('kwin' in keW) && !co(path.join(W.nha, '.local', 'share')) && !co(path.join(W.nha, '.config')) && byte(path.join(SKILL2, 'SKILL.md')).equals(byte(path.join(GOC, 'skill', 'doc-lab', 'SKILL.md'))) && byte(path.join(SKILL1, 'SKILL.md')).length > 0, keW);
const dangKy = f => dj(f).mcpServers?.['doc-lab'], themMCP = nkW.filter(g => g.ten === 'claude' && g.ts[1] === 'add');
kiem('máy chủ MCP được đăng ký là một chương trình và hai tham số (node.exe, file doc-lab.mjs, mcp), không phải file .cmd; lệnh claude nhận từng thứ thành một tham số nguyên vẹn, dù đường dẫn có dấu cách, "&" và "%"; mỗi hồ sơ một lần, hồ sơ thứ hai qua biến CLAUDE_CONFIG_DIR',
  [path.join(W.nha, '.claude.json'), path.join(P2, '.claude.json')].every(f => dangKy(f)?.command === W.node && JSON.stringify(dangKy(f).args) === JSON.stringify([W.lenhMjs, 'mcp'])) && themMCP.length === 2 && themMCP.every(g => JSON.stringify(g.ts) === JSON.stringify(['mcp', 'add', '--scope', 'user', 'doc-lab', '--', W.node, W.lenhMjs, 'mcp'])) && themMCP[0].cfg === null && themMCP[1].cfg === P2, [dangKy(path.join(W.nha, '.claude.json')), themMCP]);
kiem('bộ cài không chạy lệnh nào qua shell: không lần gọi tiến trình con nào có shell, không lần nào chạy cmd.exe, PowerShell hay một file .cmd, .bat; file claude.cmd của npm được đọc ra chương trình nó gọi (node và cli.js của gói) và chương trình đó được chạy thẳng',
  soW.length >= 6 && !soW.some(quaShell) && !nkW.some(g => ['cmd', 'powershell', 'pwsh'].includes(g.ten)) && soW.some(e => e.tep === W.node && e.ts[0] === path.join(W.npm, 'node_modules', '@anthropic-ai', 'claude-code', 'cli.js') && e.ts[1] === 'mcp'), soW.filter(e => quaShell(e) || /claude/.test(e.ts.join(' '))).slice(0, 6));
const noiW = dj(W.tepNoi);
kiem('file nối: tên, mã Tailscale đánh cho máy chính, địa chỉ và cổng của máy chính, địa chỉ của chính máy này, khoá 32 byte', JSON.stringify(Object.keys(noiW)) === '["ten","id","ip","tu","cong","khoa"]' && noiW.ten === 'may-chinh' && noiW.id === CHINH.id && noiW.ip === IP && noiW.tu === DIA.W && noiW.cong === CUA && /^[A-Za-z0-9_-]{43}$/.test(khoaW), Object.keys(noiW));
if (THAT) { x = quyenThat(W.tepNoi); kiem('Windows thật, thư mục dữ liệu trong thư mục nhà: file giữ khoá chỉ cho người dùng này, SYSTEM và nhóm Administrators; bộ cài thấy vậy nên không chốt riêng và không báo gì thêm', chiMinh(x) && !/chốt riêng|Không xem được/.test(r.ra), x); }
else kiem('giả lập: bộ cài hỏi mã của người dùng (whoami) và danh sách quyền của file (icacls /save) trước khi ghi khoá; thư mục chỉ cho người dùng, SYSTEM và Administrators thì không chốt gì thêm và không báo gì thêm', nkW.some(g => g.ten === 'whoami' && g.ts.join(' ') === '/user /fo csv /nh') && nkW.some(g => g.ten === 'icacls' && g.ts[1] === '/save') && W.daChot().length === 0 && !/chốt riêng|Không xem được/.test(r.ra), nkW.filter(g => /icacls|whoami/.test(g.ten)));

/* 4) Xin vào, được nhận, chạy lại, kiểm */
moc(4);
x = await quan({ bat: true });
kiem('máy chính bật cửa: cửa mở ở địa chỉ lệnh tailscale báo', x.ma === 200 && x.j.address === `${IP}:${CUA}`, x);
r = await W.cai(NOI); x = await quan();
kiem('noi khi cửa đã mở: mã 24, đang chờ chủ dự án nhận; nêu câu để nói với AI ở máy chính; máy chính ghi lời xin của một máy Windows; khoá không đổi', r.ma === 24 && coDong(r, new RegExp(`^dừng: Máy này \\(tên trong mạng: may-win\\) đã xin vào DOC\\.LAB của máy "may-chinh" và đang chờ chủ dự án nhận\\. Chủ dự án nói với AI ở máy "may-chinh": "cho máy may-win vào DOC\\.LAB" \\(lệnh ở máy đó: doc-lab may cho may-win\\)\\..*chạy lại: ${rx(DAY)} cai-dat noi may-chinh$`))
  && x.j.waiting?.length === 1 && x.j.waiting[0].name === 'may-win' && x.j.waiting[0].os === 'windows' && W.khoa() === khoaW, r.ra + r.loi);
x = await quan({ cho: 'may-win' });
r = await W.cai(NOI);
kiem('noi sau khi được nhận: mã 0; khoá cũ giữ nguyên; dòng cuối in lệnh kiểm bằng đường dẫn đầy đủ', x.ma === 200 && r.ma === 0 && coDong(r, 'đã có: máy này (tên trong mạng: may-win) đã được nhận vào DOC.LAB của máy "may-chinh"') && coDong(r, new RegExp(`^Đã cài máy phụ DOC\\.LAB ${rx(BAN)}\\. `)) && dong(r).at(-1) === `Công cụ doc-lab và skill có mặt ở các phiên AI mở sau lúc này. Kiểm lại: ${DAY} cai-dat kiem` && W.khoa() === khoaW, r.ra + r.loi);
anh = chup(W.nha); W.xoaNK();
r = await W.cai(['noi', 'may-chinh']);   // không nhắc lại --ho-so: lựa chọn đã được nhớ
kiem('noi chạy lại trên máy đã nối xong (không nhắc lại --ho-so): mã 0, mười hai việc đều "đã có", không file nào trong thư mục nhà bị ghi lại, không lệnh nào làm đổi máy được gọi', r.ma === 0 && !coDong(r, /^(xong|lỗi|dừng|sẽ làm):/) && dong(r).filter(d => d.startsWith('đã có: ')).length === 12 && giongAnh(chup(W.nha), anh) && !W.nhatKy().some(g => g.ten === 'claude' && g.ts[1] !== 'get') && !W.soSpawn().some(quaShell), [r.ra + r.loi, khacAnh(chup(W.nha), anh)]);
r = await W.cai(['kiem']);
kiem('kiem trên máy phụ Windows đã được nhận: mã 0; lệnh doc-lab chạy được, công cụ báo đúng bản, máy chính trả lời và đã nhận máy này; không ghi gì', r.ma === 0 && !coDong(r, /^(thiếu|lỗi|dừng):/) && coDong(r, 'đã có: lệnh doc-lab chạy được') && coDong(r, `đã có: công cụ trả lời, và báo đúng bản ${BAN}`) && coDong(r, `đã có: file nối với máy chính (${W.gon(W.tepNoi)})`) && coDong(r, 'lưu ý: máy chính "may-chinh" trả lời và đã nhận máy này') && dong(r).at(-1) === `Bản cài máy phụ DOC.LAB ${BAN} đủ và chạy được.` && giongAnh(chup(W.nha), anh), [r.ra + r.loi, khacAnh(chup(W.nha), anh)]);
x = [await W.cai([]), await W.cai(['tailscale']), await W.cai(['nhieu-may'])];
kiem('máy phụ Windows: lệnh cài bản đầy đủ, tailscale, nhieu-may dừng với mã 6 (hai kiểu cài không ở chung một máy), và câu báo nêu máy này đang là máy phụ của máy nào; không ghi gì', x.every(k => k.ma === 6 && dong(k).length === 1 && dong(k)[0].startsWith('dừng: Máy này đang là máy phụ của DOC.LAB trên máy "may-chinh"')) && giongAnh(chup(W.nha), anh), x.map(k => `${k.ma} ${k.ra.trim().slice(0, 160)}`));

/* 5) Công cụ, qua lệnh đã cài: trang lên máy chính với tên máy và đường dẫn của dự án trên máy Windows; câu trả lời và ảnh về đúng từng byte */
moc(5);
const DA = chuan(W.duAn), V1 = 'chon-mau-nut', tepW = (viec, ten) => path.join(W.duAn, 'docs', 'trang', viec, ...ten.split('/'));
r = await W.goi('create_round', { project: W.duAn, job_title: 'Chọn màu nút', content: MAU() });
const banW = banSao(MAY.W, DA), tepMC = (viec, ten) => path.join(banW, 'docs', 'trang', viec, ...ten.split('/'));
kiem('create_round qua lệnh đã cài: file trang nằm trong thư mục dự án ở máy Windows, kết quả báo trang đã lên máy chính; file trang và file việc ở hai máy giống nhau từng byte', r.ma === 0 && r.kq.job === V1 && r.kq.round === 1 && JSON.stringify(r.kq.mainMachine) === JSON.stringify({ name: 'may-chinh', synced: true }) && ['vong-1.json', 'viec.json'].every(t => byte(tepW(V1, t)).length > 0 && byte(tepW(V1, t)).equals(byte(tepMC(V1, t)))), r.loi || r.kq);
let ml = await mucLuc(), dA = ml.find(d => d.duong === banW);
x = await vongMC(banW, V1, 1);
kiem('danh mục của máy chính: dự án mang tên máy và đường dẫn của dự án như trên máy Windows; tên dự án là tên thư mục cuối; trang mở ở máy chính kèm đường dẫn file câu trả lời như ở máy đó', dA?.may === 'may-win' && dA.duongMay === DA && dA.ten === path.win32.basename(DA) && dA.viec.map(v => v.id).join() === V1 && ml.filter(d => d.may === 'may-win').length === 1
  && x.ma === 200 && JSON.stringify(x.j.may) === JSON.stringify({ ten: 'may-win', duong: DA, tepTraLoi: path.join(DA, 'docs', 'trang', V1, 'vong-1.tra-loi.json'), cho: false }), [dA, x.j.may]);
r = await W.goi('add_option', { project: W.duAn, job: V1, tab: 'mau-nen', option: { ten: 'Nền theo giờ', la: 'Sáng ban ngày, tối ban đêm.', hq: 'Phải làm hai bộ màu.' } });
kiem('add_option: phương án mới lên máy chính, hai file giống nhau từng byte', r.ma === 0 && r.kq.options === 3 && r.kq.mainMachine?.synced === true && byte(tepW(V1, 'vong-1.json')).equals(byte(tepMC(V1, 'vong-1.json'))) && dj(tepMC(V1, 'vong-1.json')).tab?.[1].pa.length === 3, r.loi || r.kq);
fs.writeFileSync(path.join(W.duAn, 'báo cáo.html'), '<!doctype html><meta charset="utf-8"><title>Báo cáo</title><p>Báo cáo viết ở máy Windows</p>');
r = await W.goi('add_html', { project: W.duAn, job_title: 'Báo cáo tuần', title: 'Báo cáo', file: 'báo cáo.html' });
x = await api(mt, `api/html?duAn=${enc(banW)}&viec=bao-cao-tuan&vong=1`); x2 = Buffer.from(await x.arrayBuffer());
kiem('add_html: trang lưu sẵn lên máy chính đúng từng byte, mở ở đó trong khung bị chốt', r.ma === 0 && r.kq.mainMachine?.synced === true && x.status === 200 && x2.equals(byte(path.join(W.duAn, 'báo cáo.html'))) && /sandbox/.test(x.headers.get('content-security-policy') || ''), r.loi || r.kq);
// Chủ dự án trả lời ở máy chính, qua đúng các đường cửa sổ app vẫn dùng: dán một ảnh, chọn, viết ý thêm, góp ý, gửi.
const anhDan = await (await api(mt, `api/anh?duAn=${enc(banW)}&viec=${V1}`, { method: 'POST', body: PNG })).json().catch(() => ({}));
x = await traLoiMC(banW, V1, 1, { chon: { 'mau-nen': 1 }, loi: { 'mau-nen': 'nhưng giữ menu tối' }, ghi: [{ id: 1, khoi: 'mo-dau/b0', loai: 'gopy', doan: '', chu: 'góp ý viết ở máy chính', anh: [anhDan.tep] }], stt: 1, gui: Date.now() }, 0);
r = await W.goi('get_answers', { project: W.duAn, job: V1 });
kiem('get_answers: lấy câu trả lời từ máy chính rồi mới đọc: đã gửi, đúng lựa chọn, ý thêm và góp ý', x.ma === 200 && r.ma === 0 && r.kq.status === 'cho-ai' && !!r.kq.sentAt && r.kq.choices?.[0].chosen === 'Phương án B: Nền tối ở màn chơi, nền sáng ở menu' && r.kq.choices[0].remark === 'nhưng giữ menu tối' && r.kq.notes?.[0].text === 'góp ý viết ở máy chính' && JSON.stringify(r.kq.mainMachine) === JSON.stringify({ name: 'may-chinh', synced: true }), r.loi || r.kq);
kiem('file câu trả lời và ảnh chủ dự án dán ở máy chính về tới thư mục dự án ở máy Windows đúng từng byte; get_answers chỉ tới ảnh bằng đường dẫn có dấu "/"', byte(tepW(V1, 'vong-1.tra-loi.json')).length > 0 && byte(tepW(V1, 'vong-1.tra-loi.json')).equals(byte(tepMC(V1, 'vong-1.tra-loi.json'))) && /^anh\/\d{8}-\d{6}-[0-9a-f]{6}\.png$/.test(String(anhDan.tep)) && byte(tepW(V1, String(anhDan.tep))).equals(PNG) && r.kq.notes?.[0]?.pictures?.[0] === `docs/trang/${V1}/${anhDan.tep}`, [anhDan, r.kq.notes]);
r = await W.goi('get_round', { project: W.duAn, job: V1 }); x = await W.goi('get_round', { project: W.duAn, job: V1, tab: 'mau-nen' }); x2 = await W.goi('list_jobs', { project: W.duAn });
kiem('get_round và list_jobs: dàn ý trang, một tab đầy đủ, các việc của dự án kèm tình trạng; dự án được gọi bằng một cách viết duy nhất của đường dẫn', r.ma === 0 && r.kq.project === DA && r.kq.status === 'sent by the owner' && r.kq.tabs?.length === MAU().tab.length && x.kq.tab?.pa?.length === 3 && x.kq.tab.pa[2].ten === 'Nền theo giờ'
  && x2.kq.project === DA && x2.kq.jobs?.map(v => `${v.job}:${v.rounds.map(g => g.status).join('+')}`).sort().join() === `bao-cao-tuan:read-only,${V1}:sent by the owner`, [r.loi || r.kq, x2.kq]);
r = await W.goi('status');
kiem('status: ở đây không có máy chủ; máy chính trả lời, đã nhận máy này và gọi nó bằng tên nào; trang chủ dự án đã gửi; không trang nào chưa lên; thư mục dự án được nằm là thư mục nhà', r.ma === 0 && r.kq.version === BAN && r.kq.viewer?.running === false && JSON.stringify(r.kq.viewer.mainMachine) === JSON.stringify({ name: 'may-chinh', reachable: true, admitted: true, thisMachine: 'may-win', remote: { on: false } })
  && JSON.stringify(r.kq.sentByOwner) === JSON.stringify([{ project: DA, job: V1, jobTitle: 'Chọn màu nút', round: 1, title: 'Vòng 1: trang mẫu để thử' }]) && r.kq.notOnMainMachineYet?.length === 0 && JSON.stringify(r.kq.projects) === JSON.stringify([DA]) && JSON.stringify(r.kq.mayUse) === JSON.stringify([W.nha]), r.loi || r.kq);

/* 6) Lệnh doc-lab gọi được từ từng shell, bằng đường dẫn đầy đủ và bằng tên khi thư mục của nó nằm trong PATH */
moc(6);
const tepTS = path.join(W.nha, 'tham số & co.json');
fs.writeFileSync(tepTS, '\uFEFF' + JSON.stringify({ project: W.duAn }));   // có dấu thứ tự byte ở đầu, như trình soạn của Windows ghi
const TEN_VO = { mjs: 'node và file doc-lab.mjs (dòng lệnh đã đăng ký cho MCP)', bash: THAT ? 'Git Bash (file doc-lab)' : 'file lệnh sh (file doc-lab, dành cho Git Bash)', cmd: 'cmd.exe (file doc-lab.cmd)', ps: 'Windows PowerShell (file doc-lab.cmd)', pwsh: 'PowerShell 7 (file doc-lab.cmd)' };
const CAU_STATUS = 'Máy này là máy phụ của DOC.LAB trên máy "may-chinh": đã nhận máy này.';
for (const trongPath of [false, true]) for (const kieu of KIEU_VO) {
  if (kieu === 'mjs' && trongPath) continue;
  const o = { trongPath }, k = [await goiVo(kieu, W, ['--help'], o), await goiVo(kieu, W, ['status'], o), await goiVo(kieu, W, ['xa'], o), await goiVo(kieu, W, ['stop'], o), await goiVo(kieu, W, ['goi', 'list_jobs'], { ...o, tep: tepTS }), await goiVo(kieu, W, ['goi', 'khong-co'], o)];
  kiem(`lệnh doc-lab qua ${TEN_VO[kieu]}, ${trongPath ? 'gọi bằng tên "doc-lab" khi ~/.local/bin nằm trong PATH' : 'gọi bằng đường dẫn đầy đủ'}: --help, status, goi với file tham số đều chạy; lệnh cần máy chủ được trả lời bằng một câu (mã 1), stop mã 0, công cụ lạ mã 1: mã thoát của Node đi qua nguyên vẹn`,
    k[0].ma === 0 && k[0].ra.includes('doc-lab goi <tool>') && k[1].ma === 0 && k[1].ra.trim() === CAU_STATUS && k[2].ma === 1 && k[2].ra.trim().startsWith('Máy này là máy phụ: ở đây không có máy chủ và cửa sổ app.') && k[3].ma === 0 && k[4].ma === 0 && jp(k[4].ra.trim()).project === DA && jp(k[4].ra.trim()).jobs?.length === 2 && k[5].ma === 1 && /unknown tool khong-co/.test(k[5].loi),
    k.map(y => `${y.ma} | ${y.ra.trim().slice(0, 140)} | ${y.loi.trim().slice(0, 300)}`));
}
// Tham số JSON gõ thẳng trên dòng lệnh, cách skill doc-lab dặn AI: trong Git Bash phải đi qua nguyên vẹn, dù đường dẫn viết kiểu nào.
// Cả dòng lệnh nằm trong một file và bash đọc file đó, như khi dòng được gõ trong Git Bash (đưa dòng lệnh qua tham số của bash.exe thì
// chính bash.exe đọc dấu "\" theo luật riêng của nó, điều không xảy ra với dòng gõ trong shell).
const DA_BASH = THAT ? `/${DA[0].toLowerCase()}${DA.slice(2).replace(/\\/g, '/')}` : DA;
const goBash = async (m, dongLenh) => { const f = path.join(m.goc, `go-${crypto.randomBytes(3).toString('hex')}.sh`); fs.writeFileSync(f, dongLenh + '\n'); const k = await chay(THAT ? BASH : 'sh', [f], { ...m.env, ...(THAT ? { COMSPEC: CMD } : {}), PATH: [...m.duong.filter(d => d !== m.binShell), ...(THAT ? [path.join(path.dirname(BASH), '..', 'usr', 'bin')] : [])].join(path.delimiter) }, '', 120000).then(nho); fs.rmSync(f, { force: true }); return k; };
const goJSON = v => goBash(W, `~/.local/bin/doc-lab goi get_round '${typeof v === 'string' ? v : JSON.stringify(v)}'`);   // đúng dạng skill doc-lab dặn
x = [await goJSON({ project: DA, job: V1 }), await goJSON({ project: DA.replace(/\\/g, '/'), job: V1 }), await goJSON({ project: DA_BASH, job: V1 }), await goJSON('{không phải JSON')];
kiem(`tham số JSON gõ thẳng trong ${THAT ? 'Git Bash' : 'file lệnh sh'}: đi qua nguyên vẹn${THAT ? ', với đường dẫn viết kiểu Windows (C:\\\\Users\\\\…, mỗi dấu "\\" viết hai lần như JSON đòi), viết bằng dấu "/" (C:/Users/…) và kiểu Git Bash (/c/Users/…)' : ''}; tham số không phải JSON: mã 2`, x.slice(0, 3).every(y => y.ma === 0 && jp(y.ra.trim()).project === DA && jp(y.ra.trim()).round === 1) && x[3].ma === 2 && /arguments: not JSON/.test(x[3].loi), x.map(y => `${y.ma} | ${y.ra.trim().slice(0, 100)} | ${y.loi.trim().slice(0, 300)}`));
// Lệnh đầy đủ do bộ cài in ra ở dòng lưu ý, gõ nguyên văn vào từng shell.
for (const kieu of KIEU_VO.filter(k => k !== 'mjs')) { x = await goDong(kieu, W, DAY, 'status'); kiem(`lệnh đầy đủ mà bộ cài in ra, gõ nguyên văn trong ${TEN_VO[kieu].split(' (')[0]}: chạy được`, x.ma === 0 && x.ra.trim() === CAU_STATUS, `${x.ma} | ${x.ra.trim().slice(0, 200)} | ${x.loi.trim().slice(0, 300)}`); }
if (THAT) {
  // cmd.exe tìm một chương trình được gọi bằng tên trần ở thư mục đang đứng trước, rồi mới tới PATH. File node.exe lạ ở đây là một bản
  // whoami.exe: được chạy thay cho Node thì lệnh không in ra câu của DOC.LAB.
  const bay = path.join(W.goc, 'thu-muc-co-node-la'), o = { DL_CWD: bay };
  fs.mkdirSync(bay); fs.copyFileSync(path.join(SYS32, 'whoami.exe'), path.join(bay, 'node.exe'));
  x = [await goDong('cmd', W, 'cd /d "%DL_CWD%" && "%USERPROFILE%\\.local\\bin\\doc-lab.cmd"', 'status', o), await goDong('ps', W, 'Set-Location -LiteralPath $env:DL_CWD; & "$env:USERPROFILE\\.local\\bin\\doc-lab.cmd"', 'status', o), await goDong('bash', W, 'cd "$DL_CWD" && "$HOME/.local/bin/doc-lab"', 'status', o)];
  kiem('Windows thật, đứng trong một thư mục có sẵn một file node.exe lạ: lệnh doc-lab gọi từ cmd.exe, PowerShell và Git Bash vẫn chạy Node của PATH; file lạ đó không được chạy thay', x.every(k => k.ma === 0 && k.ra.trim() === CAU_STATUS), x.map(k => `${k.ma} | ${k.ra.trim().slice(0, 120)} | ${k.loi.trim().slice(0, 200)}`));
}
r = await W.cai(['kiem'], { PATH: [W.userBin, W.env.PATH].join(path.delimiter) });
kiem('thư mục của lệnh đã nằm trong PATH: bộ cài gọi lệnh bằng tên "doc-lab" trong lời của nó và không còn dòng lưu ý về PATH', r.ma === 0 && !coDong(r, /chưa nằm trong PATH/) && dong(r).at(-1) === `Bản cài máy phụ DOC.LAB ${BAN} đủ và chạy được.`, r.ra + r.loi);

/* 7) Dòng lệnh đã đăng ký cho MCP: chạy thẳng, không qua shell, trả lời initialize, tools/list và tools/call qua stdio */
moc(7);
function mcp(m, cwd, yeuCau) {
  const dk = dangKy(path.join(m.nha, '.claude.json')) || { command: 'chua-dang-ky', args: [] };
  return new Promise(xong => {
    const p = spawn(dk.command, dk.args, { cwd, env: m.env, stdio: ['pipe', 'pipe', 'pipe'], shell: false, windowsHide: true }), tra = new Map(), hen = setTimeout(() => p.kill(), 90000);
    let ra = '', loi = '', i = 0;
    const gui = () => { if (i < yeuCau.length) p.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: i + 1, ...yeuCau[i] }) + '\n'); else p.stdin.end(); };
    p.stdout.on('data', d => { ra += d; for (let k; (k = ra.indexOf('\n')) >= 0;) { const j = jp(ra.slice(0, k)); ra = ra.slice(k + 1); if (j.id) { tra.set(j.id, j); i++; gui(); } } });
    p.stderr.on('data', d => { loi += d; });
    p.on('error', e => { clearTimeout(hen); xong({ ma: null, tra: [], loi: e.message, dk }); }); p.on('close', ma => { clearTimeout(hen); xong({ ma, tra: yeuCau.map((_, k) => tra.get(k + 1)), loi, dk }); });
    gui();
  });
}
const chuMCP = t => jp(t?.result?.content?.[0]?.text), TEN_CC = 'status,get_guide,list_jobs,create_round,add_option,add_html,get_answers,get_round,open_viewer';
const HOI_MCP = [{ method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'thu', version: '0' } } }, { method: 'tools/list' }, { method: 'tools/call', params: { name: 'status', arguments: {} } }, { method: 'tools/call', params: { name: 'list_jobs', arguments: {} } }];
x = await mcp(W, W.duAn, HOI_MCP);
kiem('dòng lệnh đã đăng ký cho MCP, chạy không qua shell trong thư mục dự án: trả lời initialize (tên doc-lab, đúng bản), tools/list (chín công cụ), tools/call; không nêu project thì lấy thư mục đang đứng; đóng stdin thì thoát với mã 0',
  path.isAbsolute(x.dk.command) && /node(\.exe)?$/i.test(x.dk.command) && x.ma === 0 && JSON.stringify(x.tra[0]?.result?.serverInfo) === JSON.stringify({ name: 'doc-lab', version: BAN }) && x.tra[1]?.result?.tools?.map(t => t.name).join() === TEN_CC && chuMCP(x.tra[2]).viewer?.mainMachine?.admitted === true && chuMCP(x.tra[3]).project === (THAT ? DA : fs.realpathSync(W.duAn)), [x.ma, x.loi, x.dk.command, x.tra[0]?.result?.serverInfo, x.tra[1]?.result?.tools?.map(t => t.name).join(), chuMCP(x.tra[2]).viewer, chuMCP(x.tra[3]).project ?? x.tra[3]]);

/* 8) open_viewer: mở trang ở địa chỉ đọc từ xa của máy chính bằng trình duyệt mặc định, không qua shell */
moc(8);
W.xoaNK(); r = await W.goi('open_viewer', { project: W.duAn, job: V1 });
kiem('open_viewer khi đọc từ xa của máy chính đang tắt: không mở gì, không chạy gì, nói chủ dự án làm được gì', r.kq?.opened === false && /^The remote link of DOC\.LAB on "may-chinh" is off, so there is no address to open from here\./.test(r.kq.note) && W.soSpawn().length === 0 && !(await congBan(8179)), r.loi || r.kq);
x = await (await api(mt, 'api/xa', { method: 'POST', body: JSON.stringify({ host: HG, keep: true }) })).json().catch(() => ({}));
const KX = String(x.url || '').split('?k=')[1] || 'chua-co-khoa', URL_MO = `https://${HG}/?may=may-win&duAn=${enc(DA)}&viec=${V1}&vong=1`;
W.xoaNK(); r = await W.goi('open_viewer', { project: W.duAn, job: V1, round: 1 });
let mo = W.soSpawn();
kiem(`open_viewer khi đọc từ xa đang bật: địa chỉ mang tên máy và đường dẫn dự án (có "&", "%" và chữ có dấu, đã mã hoá), không kèm khoá; ${THAT ? 'chương trình mở địa chỉ là rundll32.exe gọi bằng đường dẫn đầy đủ, nhận địa chỉ thành một tham số nguyên vẹn, không qua shell và không bị ẩn cửa sổ' : 'lệnh mở địa chỉ nhận nó thành một tham số nguyên vẹn, không qua shell'}`,
  r.kq?.opened === true && r.kq.url === URL_MO && URL_MO.includes('%26') && URL_MO.includes('%25') && mo.length === 1 && !quaShell(mo[0]) && mo[0].ham === 'spawn' && (THAT ? mo[0].tep === path.join(SYS32, 'rundll32.exe') && JSON.stringify(mo[0].ts) === JSON.stringify(['url.dll,FileProtocolHandler', URL_MO]) && mo[0].an === false : mo[0].tep === 'xdg-open' && JSON.stringify(mo[0].ts) === JSON.stringify([URL_MO])) && !(r.ra + r.loi).includes(KX), [r.loi || r.kq, mo]);
W.xoaNK(); r = await W.goi('open_viewer', { project: W.duAn }, { DOCLAB_BROWSER: path.join(W.bin, 'trinh-duyet-rieng') }); mo = W.soSpawn(); x = await W.goi('status');
kiem('biến DOCLAB_BROWSER: chương trình nêu ở đó nhận địa chỉ thành một tham số; status chỉ nêu tên miền của link đọc từ xa, không có khoá', r.kq?.opened === true && mo.length === 1 && mo[0].tep === path.join(W.bin, 'trinh-duyet-rieng') && JSON.stringify(mo[0].ts) === JSON.stringify([`https://${HG}/?may=may-win&duAn=${enc(DA)}`]) && !quaShell(mo[0])
  && JSON.stringify(x.kq.viewer?.mainMachine?.remote) === JSON.stringify({ on: true, host: HG }) && !x.ra.includes(KX) && !/[?&]k=/.test(x.ra), [r.loi || r.kq, mo, x.kq.viewer]);
await api(mt, 'api/xa', { method: 'DELETE' });
// Gửi cho AI ở máy phụ (0.6.1): trang viết trong T3 Code thì sau lần gọi công cụ có một tiến trình chờ chạy riêng, bật không qua
// shell và không hiện cửa sổ; lần gọi công cụ chỉ về trang không ai chờ thì không bật gì (lần open_viewer ở trên).
W.xoaNK(); r = await W.goi('create_round', { project: W.duAn, job_title: 'Hỏi qua T3', content: MAU() }, { T3CODE_THREAD_ID: 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee' }); mo = W.soSpawn();
const nhipW = path.join(path.dirname(W.tepNoi), 'cho-ai-nhip.json'), choW = await cho(() => co(nhipW), 5000, 'tiến trình chờ').then(() => true, () => false);
try { process.kill(dj(nhipW).pid, 'SIGKILL'); } catch { /* đã thoát */ }
fs.rmSync(path.join(W.duAn, 'docs', 'trang', String(r.kq?.job || 'x')), { recursive: true, force: true });   // không còn trang nào chờ: lần gọi công cụ sau không bật lại tiến trình chờ
kiem('trang viết trong T3 Code ở máy phụ Windows: đúng một tiến trình chờ được bật, bằng Node kèm app/cho-ai.mjs, không qua shell, ẩn cửa sổ; nó ghi nhịp của nó vào thư mục dữ liệu', r.ma === 0 && mo.length === 1 && !quaShell(mo[0]) && mo[0].ham === 'spawn' && /cho-ai\.mjs$/.test(mo[0].ts.at(-1) || '') && mo[0].an === true && choW, [r.loi || r.kq?.mainMachine, mo]);

/* 9) Máy chính tắt: công cụ vẫn ghi trang tại máy và nói rõ trang chưa lên; doc-lab gui gửi nó sau */
moc(9);
await tatMC();
let ms; [r, ms] = await dongHo(() => W.goi('create_round', { project: W.duAn, job_title: 'Viết lúc máy chính tắt', content: MAU() }));
const V2 = 'viet-luc-may-chinh-tat';
kiem('máy chính tắt mà AI viết trang: file trang vẫn được ghi; kết quả nói rõ trang chưa tới DOC.LAB, sẽ lên ở lần gọi công cụ sau hoặc bằng doc-lab gui; công cụ không treo', r.ma === 0 && r.kq.round === 1 && co(tepW(V2, 'vong-1.json')) && r.kq.mainMachine?.synced === false
  && r.kq.mainMachine.note === 'DOC.LAB on "may-chinh" did not answer: that machine is off, or off the tailnet. The page is saved in the project folder and goes up at the next doc-lab tool call, or with the command: doc-lab gui.' && JSON.stringify(dj(W.tepCho)) === JSON.stringify([[DA, V2]]) && ms < 15000, [r.loi || r.kq, ms, dj(W.tepCho)]);
x = await W.dl(['status']); x2 = await W.dl(['gui']); x3 = await W.cai(['kiem']);
kiem('lúc máy chính tắt: doc-lab status nói máy chính không trả lời (mã 0); doc-lab gui nói chưa gửi được và trang vẫn ở máy này (mã 1); kiem vẫn đạt, kèm một dòng lưu ý', x.ma === 0 && x.ra.trim() === 'Máy này là máy phụ của DOC.LAB trên máy "may-chinh": máy đó không trả lời (đang tắt, hoặc không ở trong mạng Tailscale).'
  && x2.ma === 1 && x2.ra.trim() === 'Chưa gửi được gì lên DOC.LAB của máy "may-chinh": máy đó không trả lời (đang tắt, hoặc không ở trong mạng Tailscale). Trang vẫn nằm trong thư mục dự án ở máy này.' && x3.ma === 0 && coDong(x3, 'lưu ý: máy chính "may-chinh" không trả lời lúc này (máy đó tắt, hoặc không ở trong mạng Tailscale): trang viết ở đây sẽ lên khi nó chạy lại'), [x, x2, x3].map(k => `${k.ma} ${k.ra.trim().slice(-260)} ${k.loi.trim().slice(0, 200)}`));
await batMC();
x = await W.dl(['gui']);
kiem('máy chính chạy lại: doc-lab gui gửi trang đang chờ lên và nói rõ; file ở hai máy giống nhau từng byte; không còn trang nào chờ', x.ma === 0 && dong(x)[0] === 'DOC.LAB của máy "may-chinh": 3 việc đã khớp (trang đã lên, câu trả lời mới đã về), trong đó 1 việc vừa có trang gửi lên.' && ['vong-1.json', 'viec.json'].every(t => byte(tepW(V2, t)).length > 0 && byte(tepW(V2, t)).equals(byte(tepMC(V2, t)))) && JSON.stringify(dj(W.tepCho)) === '[]', x.ra + x.loi);
// Tailscale tắt ở chính máy này: địa chỉ của nó trong mạng không còn trên máy, lời gọi hỏng ngay tại chỗ và không gói nào đi ra mạng khác.
const noiGoc = doc(W.tepNoi);
fs.writeFileSync(W.tepNoi, JSON.stringify({ ...JSON.parse(noiGoc), tu: '192.0.2.77' }, null, 1) + '\n');
r = await W.goi('create_round', { project: W.duAn, job: V2, title: 'Vòng 2: viết lúc Tailscale tắt', content: MAU() }); x = await W.dl(['status']);
fs.writeFileSync(W.tepNoi, noiGoc);
x2 = await W.dl(['gui']);
kiem('địa chỉ Tailscale của máy này không còn trên máy (Tailscale tắt): công cụ không gọi đi đâu và nói đúng lý do, lệnh status cũng vậy; Tailscale chạy lại thì doc-lab gui gửi trang lên', r.ma === 0 && r.kq.round === 2 && r.kq.mainMachine?.synced === false
  && r.kq.mainMachine.note === 'DOC.LAB on "may-chinh" was not called: Tailscale is off on this machine (if it is on, this machine\'s address changed: doc-lab cai-dat noi may-chinh). The page is saved in the project folder and goes up at the next doc-lab tool call, or with the command: doc-lab gui.' && x.ma === 0 && x.ra.trim().startsWith('Máy này là máy phụ của DOC.LAB trên máy "may-chinh": Tailscale trên máy này đang tắt')
  && x2.ma === 0 && byte(tepW(V2, 'vong-2.json')).length > 0 && byte(tepW(V2, 'vong-2.json')).equals(byte(tepMC(V2, 'vong-2.json'))), [r.loi || r.kq, x.ra, x2.ra + x2.loi]);

/* 10) Nhiều lời gọi công cụ cùng lúc: không lời nào hỏng vì file đang bị tiến trình khác giữ, không file nào ghi dở */
moc(10);
x = await Promise.all(Array.from({ length: 8 }, (_, i) => W.goi('create_round', { project: W.duAn, job_title: `Song song ${i + 1}`, content: MAU() })));
x2 = await Promise.all(Array.from({ length: 6 }, (_, i) => W.goi('create_round', { project: W.duAn, job: V2, title: `Cùng lúc ${i + 1}`, content: MAU() })));
const duoc = x2.filter(k => k.ma === 0).map(k => k.kq.round).sort((a, b) => a - b), loiLa = [...x, ...x2].filter(k => /DOC\.LAB error|EPERM|EBUSY|EACCES|ENOENT/.test(k.loi + k.ra));
kiem('tám tiến trình cùng viết tám việc mới của một dự án: cả tám đều xong; sáu tiến trình cùng thêm vòng vào một việc: lời nào xong thì có số vòng riêng, nối tiếp nhau, lời nào không xong thì được bảo gọi lại; không lời nào hỏng vì lỗi của hệ thống file', x.every(k => k.ma === 0 && k.kq.round === 1) && new Set(x.map(k => k.kq.job)).size === 8
  && duoc.length >= 1 && JSON.stringify(duoc) === JSON.stringify(duoc.map((_, i) => 3 + i)) && x2.filter(k => k.ma !== 0).every(k => k.ma === 1 && /is being written by something else; try again/.test(k.loi)) && loiLa.length === 0 && JSON.stringify(dj(tepW(V2, 'viec.json')).vong?.map(v => v.so)) === JSON.stringify([1, 2, ...duoc]), [x.map(k => `${k.ma} ${k.kq?.job || k.loi.trim().slice(0, 200)}`), x2.map(k => `${k.ma} ${k.kq?.round || k.loi.trim().slice(0, 200)}`)]);
x3 = await W.dl(['gui']);
const thuaLai = [W.duLieu, path.join(W.duAn, 'docs')].flatMap(d => fs.readdirSync(d, { recursive: true }).map(String)).filter(t => /\.(lock|tmp)$/.test(t)), ssViec = Array.from({ length: 8 }, (_, i) => `song-song-${i + 1}`);
kiem('sau đó doc-lab gui đưa mọi trang lên: mười một việc đã khớp, file ở hai máy giống nhau từng byte, danh sách dự án đọc được, không còn file khoá hay file tạm nào', x3.ma === 0 && /^DOC\.LAB của máy "may-chinh": 11 việc đã khớp/.test(dong(x3)[0]) && ssViec.every(v => byte(tepW(v, 'vong-1.json')).length > 0 && byte(tepW(v, 'vong-1.json')).equals(byte(tepMC(v, 'vong-1.json')))) && byte(tepW(V2, 'viec.json')).equals(byte(tepMC(V2, 'viec.json')))
  && JSON.stringify(dj(path.join(W.duLieu, 'state.json')).recent) === JSON.stringify([DA]) && thuaLai.length === 0 && JSON.stringify(dj(W.tepCho)) === '[]', [x3.ra + x3.loi, thuaLai, dj(path.join(W.duLieu, 'state.json'))]);

if (THAT) {
  // Ba tình huống của một file đang bị chương trình khác giữ, mỗi tình huống dựng một cách chắc chắn; kho (app/store.mjs) thử lại ở cả ba.
  const VG = 'viet-khi-file-bi-giu', tepViec = tepW(VG, 'viec.json'), tepKhoa = tepViec + '.lock', vongCua = () => dj(tepViec).vong?.map(v => v.so) || [];
  r = await W.goi('create_round', { project: W.duAn, job_title: 'Viết khi file bị giữ', content: MAU() });
  // a) File việc đang được một chương trình khác mở: thay nó bằng bản mới bị Windows từ chối cho tới khi chương trình đó đóng file.
  const g1 = giuTep(tepViec, 1200); await g1.sanSang();
  x = await W.goi('create_round', { project: W.duAn, job: VG, title: 'Lúc file việc đang bị giữ', content: MAU() }); await g1.xong();
  kiem('Windows thật, một chương trình khác đang mở file việc và chưa cho thay nó: công cụ thử lại, và ghi xong vòng mới khi file được nhả', r.ma === 0 && x.ma === 0 && x.kq.round === 2 && JSON.stringify(vongCua()) === '[1,2]', [r.loi || r.kq?.round, x.loi || x.kq?.round, vongCua()]);
  // b) File khoá bị một chương trình khác chộp lấy ngay khi nó xuất hiện: xoá nó (nhả khoá) bị Windows từ chối cho tới khi được nhả.
  // Số vòng được đếm từ lúc này, không từ con số phép thử (a) để lại: phép thử này chỉ hỏng vì việc của chính nó.
  const g2 = giuTep(tepKhoa, 400, true), truocB = vongCua().length; await g2.sanSang();
  x = []; for (let i = 0; i < 8 && !g2.soLan(); i++) x.push(await W.goi('create_round', { project: W.duAn, job: VG, title: `Lúc file khoá bị giữ, lần ${i + 1}`, content: MAU() }));
  x2 = await g2.thoi();
  kiem('Windows thật, một chương trình khác chộp lấy file khoá và chưa cho xoá nó: công cụ thử lại việc nhả khoá, lời gọi vẫn xong và không file khoá nào nằm lại', x2 >= 1 && x.length >= 1 && x.every(k => k.ma === 0) && !co(tepKhoa) && vongCua().length === truocB + x.length, [`giữ được ${x2} lần trong ${x.length} lời gọi`, x.map(k => `${k.ma} ${k.loi.trim().slice(0, 200)}`), vongCua()]);
  // c) File khoá của một lần ghi trước đang trên đường bị xoá: với Node 20, tên của file đã xoá còn đó cho tới khi mọi chương trình đóng
  // file, và tạo một file cùng tên trong lúc ấy bị từ chối ("không được phép" chứ không phải "đã có"). Từ Node 22, tên file mất ngay.
  const thuChoXoa = () => { const f = path.join(goc, `cho-xoa-${crypto.randomBytes(3).toString('hex')}`); fs.writeFileSync(f, ''); const h = fs.openSync(f, 'r'); fs.unlinkSync(f); let k = ''; try { fs.closeSync(fs.openSync(f, 'wx')); } catch (e) { k = e.code; } fs.closeSync(h); fs.rmSync(f, { force: true }); return k; };
  const kieuXoa = thuChoXoa(), truocC = vongCua().length;
  ghiChu(`Node ${process.versions.node} xoá một file mà chương trình khác còn mở: ${kieuXoa ? `tên file còn đó tới khi file được đóng, và tạo file cùng tên trong lúc ấy bị từ chối (${kieuXoa})` : 'tên file mất ngay'}`);
  fs.writeFileSync(tepKhoa, ''); const hC = fs.openSync(tepKhoa, 'r'); fs.unlinkSync(tepKhoa);
  const dangGoi = W.goi('create_round', { project: W.duAn, job: VG, title: 'Lúc file khoá đang trên đường bị xoá', content: MAU() });
  await nghi(1200); fs.closeSync(hC); x = await dangGoi;
  kiem('Windows thật, file khoá của lần ghi trước đang trên đường bị xoá (với Node 20, Windows báo "không được phép" thay cho "đã có"): công cụ chờ như chờ một khoá đang bị giữ, rồi ghi xong', x.ma === 0 && vongCua().length === truocC + 1 && !co(tepKhoa), [kieuXoa, x.ma, x.loi.trim().slice(0, 300) || x.kq?.round, vongCua()]);
}

/* 11) Windows thật: một thư mục dự án, nhiều cách viết đường dẫn, một dự án ở máy chính */
moc(11);
if (THAT) {
  const ngan = (await chayTho(CMD, ['/d', '/c', `for %I in ("${DA}") do @echo %~sI`], { ...W.env, COMSPEC: CMD })).ra.trim();
  const cach = { 'toàn chữ thường': DA.toLowerCase(), 'TOÀN CHỮ HOA': DA.toUpperCase(), 'dấu "/"': DA.replace(/\\/g, '/'), 'dấu "\\" ở cuối': DA + '\\', 'ổ đĩa viết thường': DA[0].toLowerCase() + DA.slice(1), 'kiểu Git Bash (/c/…)': DA_BASH, ...(ngan && ngan !== DA && fs.existsSync(ngan) ? { 'tên ngắn 8.3': ngan } : {}) };
  ghiChu(`tên ngắn 8.3 của thư mục dự án: ${ngan && ngan !== DA ? ngan : 'ổ đĩa này không có'}`);
  x = [];
  for (const [ten, d] of Object.entries(cach)) { const k = await W.goi('list_jobs', { project: d }); x.push(`${ten}: ${k.ma === 0 && k.kq.project === DA ? 'đúng' : `SAI (${k.ma} ${k.kq?.project || k.loi.trim().slice(0, 200)})`}`); }
  r = await W.goi('create_round', { project: DA.toLowerCase(), job_title: 'Viết bằng đường dẫn chữ thường', content: MAU() });
  ml = await mucLuc();
  kiem(`Windows thật, cùng một thư mục dự án viết theo ${Object.keys(cach).length} cách (${Object.keys(cach).join('; ')}): công cụ đều nhận và đều gọi nó bằng một đường dẫn duy nhất, như hệ thống viết; ở máy chính vẫn chỉ là một dự án`, x.every(k => k.endsWith(': đúng')) && r.ma === 0 && r.kq.mainMachine?.synced === true && ml.filter(d => d.may === 'may-win').length === 1 && ml.find(d => d.may === 'may-win')?.duongMay === DA && JSON.stringify(dj(path.join(W.duLieu, 'state.json')).recent) === JSON.stringify([DA]), [x, r.loi || r.kq.mainMachine, ml.filter(d => d.may === 'may-win').map(d => d.duongMay)]);
  fs.writeFileSync(path.join(W.duAn, 'trang từ file.json'), '\uFEFF' + JSON.stringify(MAU()));
  r = await W.goi('create_round', { project: DA_BASH, job_title: 'Trang từ file', content_file: `${DA_BASH}/trang từ file.json` }); x = await W.goi('add_html', { project: DA_BASH, job: 'trang-tu-file', title: 'Kèm báo cáo', file: `${DA_BASH}/báo cáo.html` });
  kiem('Windows thật: content_file và file của add_html viết kiểu Git Bash (/c/…) đều đọc được; file JSON có dấu thứ tự byte ở đầu vẫn là một trang', r.ma === 0 && r.kq.round === 1 && x.ma === 0 && x.kq.round === 2, [r.loi || r.kq, x.loi || x.kq]);
  const dai = path.join(W.nha, 'd'.repeat(80), 'đ'.repeat(60), 'e'.repeat(80), 'dự án dài');
  fs.mkdirSync(dai, { recursive: true });
  r = await W.goi('create_round', { project: dai, job_title: 'Đường dẫn dài', content: MAU() }); x = await W.goi('get_answers', { project: dai, job: 'duong-dan-dai' }); ml = await mucLuc();
  kiem(`Windows thật: dự án ở một đường dẫn dài ${dai.length} ký tự (quá mức 260 của Windows): trang được ghi, lên máy chính dưới đúng đường dẫn đó, và đọc lại được`, dai.length > 260 && r.ma === 0 && r.kq.mainMachine?.synced === true && x.ma === 0 && x.kq.mainMachine?.synced === true && ml.some(d => d.may === 'may-win' && d.duongMay === chuan(dai)), [dai.length, r.loi || r.kq, x.loi || x.kq.mainMachine]);
  const unc = `\\\\localhost\\${DA[0]}$${DA.slice(2)}`, uncNha = `\\\\localhost\\${W.nha[0]}$${W.nha.slice(2)}`;
  if (!fs.existsSync(unc)) ghiChu('máy thử không mở được \\\\localhost\\C$: đường dẫn UNC không thử được');
  else {
    r = await W.goi('list_jobs', { project: unc }); x = await W.goi('list_jobs', { project: unc }, { DOCLAB_ROOTS: [W.nha, uncNha].join(';') });
    kiem('Windows thật: cùng thư mục đó gọi qua đường dẫn UNC là một nơi khác: ngoài các thư mục được phép thì bị từ chối kèm lý do; được thêm vào các thư mục được phép thì dùng được, và giữ dạng UNC', r.ma === 1 && /is outside the folders DOC\.LAB may use/.test(r.loi) && x.ma === 0 && String(x.kq.project).toLowerCase() === unc.toLowerCase() && x.kq.jobs?.length >= 3, [r.loi.trim().slice(0, 200), x.loi || x.kq.project]);
  }
  // Không phải phép thử: một chữ ổ đĩa là tên khác của một thư mục (subst), hoặc của một thư mục chia sẻ qua mạng (net use). Bộ thử
  // ghi lại công cụ gọi dự án ở đó bằng đường dẫn nào, để PHAT-TRIEN.md nói đúng điều đo được.
  const oTrong = [...'ZYXWVUTSRQPONMLK'].filter(c => !fs.existsSync(`${c}:\\`)), he = (t, a) => spawnSync(path.join(SYS32, t), a, { encoding: 'utf8', timeout: 30000, windowsHide: true });
  const noiVe = k => (k.ma === 0 ? `nhận, và gọi dự án là ${k.kq.project === DA ? 'đúng đường dẫn thật của nó' : k.kq.project}` : `từ chối (${k.loi.trim().slice(0, 150)})`);
  if (oTrong.length < 2) ghiChu('máy thử không còn chữ ổ đĩa trống: không xem được ổ đặt bằng subst và ổ mạng');
  else {
    const [o1, o2] = oTrong, duoi = `:\\${path.basename(DA)}`;
    if (he('subst.exe', [`${o1}:`, W.nha]).status !== 0) ghiChu('không đặt được ổ đĩa bằng subst trên máy thử');
    else {
      donDep.push(() => he('subst.exe', [`${o1}:`, '/d']));
      r = await W.goi('list_jobs', { project: o1 + duoi });
      ghiChu(`ổ đĩa đặt bằng subst cho thư mục nhà, dự án gọi qua ổ đó: công cụ ${noiVe(r)}`);
      he('subst.exe', [`${o1}:`, '/d']);
    }
    if (he('net.exe', ['use', `${o2}:`, uncNha, '/persistent:no']).status !== 0) ghiChu('không gán được ổ mạng trên máy thử (net use)');
    else {
      donDep.push(() => he('net.exe', ['use', `${o2}:`, '/delete', '/y']));
      r = await W.goi('list_jobs', { project: o2 + duoi }); x = await W.goi('list_jobs', { project: o2 + duoi }, { DOCLAB_ROOTS: [W.nha, `${o2}:\\`].join(';') });
      ghiChu(`ổ mạng gán cho thư mục nhà qua \\\\localhost, dự án gọi qua ổ đó: công cụ ${noiVe(r)}; khi ổ đó được khai là nơi dự án được nằm: công cụ ${noiVe(x)}`);
      he('net.exe', ['use', `${o2}:`, '/delete', '/y']);
    }
  }
}

/* 12) Máy có tên thư mục khó, lệnh ngoài nằm ngoài PATH, và tên máy lạ do Tailscale báo: không gì trong đó chạy thành lệnh */
moc(12);
const K = mayPhu(TEN.K, DIA.K, { nhaTen: 'nhà & mkdir BI-CHEN & rem %OS% (2)', claude: 'exe-nha', ts: 'pf', kb: { may: [CHINH, { id: 'nXau66CNTRL', ten: 'x"&mkdir BI-CHEN-TS&"', dns: 'may-xau', os: 'windows', ip: '127.0.0.8' }] } });
const TM_K = path.join(K.goc, 'dự án ngoài & co'), HS_K = path.join(K.nha, '.claude & việc'), DA_K = path.join(TM_K, 'game');
fs.mkdirSync(DA_K, { recursive: true }); fs.mkdirSync(HS_K); fs.writeFileSync(path.join(K.userBin, 'cua-nguoi-dung.cmd'), '@echo off\r\n');
const truocK = Object.keys(chup(K.nha, /^AppData\//));
r = await K.cai(['noi', 'may-khong-co', '--thu-muc', TM_K, '--ho-so', HS_K]);
kiem('máy có tailscale.exe chỉ ở Program Files\\Tailscale và claude.exe chỉ ở ~/.local/bin, cả hai ngoài PATH: bộ cài vẫn tìm ra và dùng chúng; tên máy chính không có trong mạng: mã 22, kể các máy đang thấy, và tên máy tự đặt có dấu nháy và "&" chỉ được in phần chữ, số, gạch',
  r.ma === 22 && dong(r).filter(d => d.startsWith('xong: ')).length === 10 && coDong(r, /^dừng: Mạng Tailscale của máy này không có máy nào tên "may-khong-co"\. Các máy đang thấy: may-chinh, may-xau \(tên máy tự đặt: xmkdirBI-CHEN-TS\)\. /) && !r.ra.includes('"&') && dangKy(path.join(K.nha, '.claude.json'))?.command === K.node && JSON.stringify(dangKy(path.join(HS_K, '.claude.json'))?.args) === JSON.stringify([K.lenhMjs, 'mcp']) && !co(K.tepNoi), r.ra + r.loi);
// Máy đã có công cụ nhưng chưa nối với máy chính nào: công cụ ghi trang tại máy, lệnh doc-lab nói rõ tình trạng.
r = await K.goi('create_round', { project: DA_K, job_title: 'Viết trước khi nối', content: MAU() }); x = await K.dl(['status']); x2 = await K.dl(['gui']);
kiem('máy đã có công cụ nhưng chưa nối: công cụ vẫn ghi trang vào thư mục dự án (nằm trong thư mục thêm bằng --thu-muc), không nhắc gì tới máy chính; lệnh doc-lab status và gui nói máy chưa nối và cách nối (mã 1)', r.ma === 0 && r.kq.round === 1 && !('mainMachine' in r.kq) && x.ma === 1 && x.ra.startsWith('Máy này chưa nối với máy chính nào (chưa có ') && x.ra.trim().endsWith('Nối bằng: doc-lab cai-dat noi <tên máy chính>') && x2.ma === 1 && x2.ra === x.ra, [r.loi || r.kq, x.ra, x2.ra]);
if (THAT) {
  K.xoaNK(); r = await K.goi('open_viewer', { project: DA_K });
  kiem('Windows thật, máy cài kiểu máy phụ mà chưa nối: open_viewer không bật máy chủ nào và không mở trình duyệt; nó nói máy là máy phụ và cần nối với máy chính', r.ma === 1 && /^This machine is set up as a secondary DOC\.LAB machine and has not joined the DOC\.LAB of a main machine yet/.test(r.loi) && K.soSpawn().length === 0 && !(await congBan(8179)), [r.ma, r.loi, K.soSpawn()]);
}
r = await K.cai(['noi', 'may-chinh']); x = await quan({ cho: 'may-kho' }); x2 = await K.cai(['noi', 'may-chinh']); K.khoa();
kiem('máy đó nối với máy chính: xin (mã 24), được nhận, chạy lại (mã 0), và trang viết trước khi nối được gửi lên luôn', r.ma === 24 && x.ma === 200 && x2.ma === 0 && coDong(x2, 'xong: gửi lên máy chính các trang đã viết ở máy này (1 việc)') && coDong(x2, new RegExp(`^Đã cài máy phụ DOC\\.LAB ${rx(BAN)}\\. `)), r.ra + x2.ra + x2.loi);
r = await K.cai(['kiem']); x = await K.goi('status'); x2 = await mcp(K, DA_K, HOI_MCP.slice(0, 3)); ml = await mucLuc();
kiem('máy đó dùng được: kiem đạt; trang của dự án ở thư mục ngoài thư mục nhà nằm ở máy chính dưới đúng đường dẫn; dòng lệnh MCP đã đăng ký (đường dẫn có "&" và "%OS%") chạy được không qua shell', r.ma === 0 && dong(r).at(-1) === `Bản cài máy phụ DOC.LAB ${BAN} đủ và chạy được.` && JSON.stringify(x.kq.mayUse) === JSON.stringify([K.nha, TM_K]) && x.kq.viewer?.mainMachine?.admitted === true
  && ml.some(d => d.may === 'may-kho' && d.duongMay === chuan(DA_K)) && x2.ma === 0 && x2.tra[1]?.result?.tools?.length === 9 && chuMCP(x2.tra[2]).viewer?.mainMachine?.thisMachine === 'may-kho', [r.ra + r.loi, x.loi || x.kq, x2.loi]);
if (THAT) {
  x = await goiVo('cmd', K, ['status']); ghiChu(`máy có "%OS%" trong tên thư mục nhà, lệnh doc-lab.cmd gọi từ cmd.exe bằng "%USERPROFILE%\\…": mã ${x.ma}, ${x.ra.trim().slice(0, 90) || x.loi.trim().slice(0, 160)}`);
  x = await goiVo('ps', K, ['status']); ghiChu(`cùng máy đó, lệnh doc-lab.cmd gọi từ Windows PowerShell bằng "$env:USERPROFILE\\…": mã ${x.ma}, ${(x.ra.trim() || x.loi.trim()).split(/\r?\n/)[0].slice(0, 160)}`);
}
r = await goiVo('bash', K, ['cai-dat', 'go']);
const sauK = Object.keys(chup(K.nha, /^(\.doc-lab|AppData)\//)), themK = sauK.filter(t => !truocK.includes(t)), matK = truocK.filter(t => !sauK.includes(t));
kiem(`go trên máy đó, gọi qua lệnh doc-lab đã cài (${THAT ? 'Git Bash' : 'file lệnh sh'}): mã 0; ba file của lệnh, hai thư mục skill, hai đăng ký MCP, file nối và bản kê đều được gỡ; file của người dùng nằm cạnh (claude.exe, một file .cmd khác) và trang trong dự án còn nguyên; ngoài thư mục dữ liệu, thứ duy nhất còn lại là file cấu hình của hồ sơ Claude Code thứ hai`,
  r.ma === 0 && !coDong(r, /^lỗi:/) && dong(r).at(-1).startsWith('Đã gỡ DOC.LAB khỏi máy.') && dong(r).filter(d => d.startsWith('xong: gỡ ')).length === 13 && coDong(r, new RegExp(`^bỏ qua: thư mục dữ liệu ${rx(K.gon(K.duLieu))}: được giữ lại`)) && coDong(r, /^lưu ý: máy chính "may-chinh" vẫn nhớ máy này/)
  && matK.length === 0 && JSON.stringify(themK) === JSON.stringify(['.claude & việc/.claude.json']) && [path.join(K.nha, '.claude.json'), path.join(HS_K, '.claude.json')].every(f => !dangKy(f)) && !co(K.tepNoi) && !co(K.ke) && co(path.join(K.duLieu, 'state.json')) && co(path.join(DA_K, 'docs', 'trang', 'viet-truoc-khi-noi', 'vong-1.json')), [r.ra + r.loi, themK, matK]);
K.xoaNK();

/* 13) File giữ khoá của máy: ai trên máy đọc được nó. Windows không có quyền 600: thứ quyết định là danh sách quyền của file */
moc(13);
const dongNoi = k => dong(k).find(d => /^(xong|lỗi|đã có): file nối/.test(d)) || '(không có dòng nào về file nối)';
const CAU_CHOT = 'Thư mục chứa nó cho người dùng khác của máy đọc, nên file này được chốt riêng: chỉ người dùng này, SYSTEM và nhóm Administrators đọc được', CAU_KHONG_XEM = 'Không xem được danh sách quyền của file (lệnh whoami hoặc icacls của Windows không trả lời)';
if (THAT) {
  // Một thư mục dữ liệu đặt ngoài thư mục nhà, cho nhóm Users của máy đọc mọi file trong nó.
  const moRong = path.join(goc, TEN.Q, 'dữ liệu mở'); fs.mkdirSync(moRong, { recursive: true });
  x = spawnSync(path.join(SYS32, 'icacls.exe'), [moRong, '/grant', '*S-1-5-32-545:(OI)(CI)R'], { encoding: 'utf8' });
  const Q = mayPhu(TEN.Q, DIA.Q, { duLieu: moRong });
  r = await Q.cai(['noi', 'may-chinh']); Q.khoa();
  const qTep = quyenThat(Q.tepNoi), qKe = quyenThat(Q.ke), dauQ = fs.statSync(Q.tepNoi, { bigint: true });
  ghiChu(`thư mục dữ liệu mở: ${quyenThat(moRong).sddl} · file giữ khoá sau khi cài: ${qTep.sddl}`);
  kiem('Windows thật, thư mục dữ liệu cho nhóm Users đọc: bộ cài thấy điều đó, chốt riêng file giữ khoá (danh sách quyền riêng, chỉ người dùng này, SYSTEM và Administrators) và nói rõ; file khác trong thư mục thì vẫn theo thư mục; khoá ghi đủ và đọc lại được', x.status === 0 && r.ma === 24 && dongNoi(r) === `xong: file nối với máy chính, kèm khoá riêng của máy này (${Q.tepNoi}). ${CAU_CHOT}` && qTep.rieng && chiMinh(qTep) && qKe.ai.includes('BU') && /^[A-Za-z0-9_-]{43}$/.test(dj(Q.tepNoi).khoa || ''), [r.ra + r.loi, qTep, qKe]);
  r = await Q.cai(['noi', 'may-chinh']); x = fs.statSync(Q.tepNoi, { bigint: true });
  kiem('Windows thật: chạy lại thì file giữ khoá "đã có": danh sách quyền đã chốt được nhận ra, file không bị ghi lại', dongNoi(r) === `đã có: file nối với máy chính, kèm khoá riêng của máy này (${Q.tepNoi})` && x.ino === dauQ.ino && x.mtimeNs === dauQ.mtimeNs && !fs.readdirSync(moRong).some(t => /\.tmp$/.test(t)), [dongNoi(r), fs.readdirSync(moRong)]);
} else {
  // Giả lập: lệnh icacls giả trả danh sách quyền do phép thử đặt, và ghi lại từng lần nó được bảo chốt một file.
  const Q = mayPhu(TEN.Q, DIA.Q), SID = 'S-1-5-21-1004336348-1177238915-682003330-1001', CHUAN = `(A;ID;FA;;;SY)(A;ID;FA;;;BA)(A;ID;FA;;;${SID})`;
  const lan = async kb => { fs.rmSync(Q.tepNoi, { force: true }); fs.rmSync(path.join(Q.gia, 'quyen.json'), { force: true }); Q.xoaNK(); Q.kichBan({ ...Q.kb, ...kb }); const k = await Q.cai(['noi', 'may-chinh']); Q.khoa(); return { k, chot: Q.daChot(), noi: dj(Q.tepNoi) }; };
  x = await lan({ quyenThuMuc: `D:AI${CHUAN}(A;ID;0x1200a9;;;BU)` });
  const dauQ = fs.statSync(Q.tepNoi, { bigint: true, throwIfNoEntry: false }); r = await Q.cai(['noi', 'may-chinh']); x2 = fs.statSync(Q.tepNoi, { bigint: true, throwIfNoEntry: false });
  kiem('giả lập, thư mục dữ liệu cho nhóm Users đọc: file được chốt riêng cho đúng ba bên (người dùng này, SYSTEM, Administrators) lúc nó còn rỗng, rồi khoá mới được ghi vào; bộ cài nói rõ; chạy lại thì "đã có", file không bị ghi lại', dongNoi(x.k) === `xong: file nối với máy chính, kèm khoá riêng của máy này (${Q.gon(Q.tepNoi)}). ${CAU_CHOT}` && x.chot.length === 1 && x.chot[0].byte === 0 && JSON.stringify(x.chot[0].ts) === JSON.stringify(['/inheritance:r', '/grant:r', `*${SID}:F`, '*S-1-5-18:F', '*S-1-5-32-544:F']) && /^[A-Za-z0-9_-]{43}$/.test(x.noi.khoa || '')
    && dongNoi(r) === `đã có: file nối với máy chính, kèm khoá riêng của máy này (${Q.gon(Q.tepNoi)})` && !!dauQ && x2?.ino === dauQ.ino && x2.mtimeNs === dauQ.mtimeNs && Q.daChot().length === 1, [dongNoi(x.k), x.chot, dongNoi(r)]);
  const bang = [];
  for (const [ten, kb, chot] of [['mục cho mọi người kèm điều kiện', { quyenThuMuc: `D:AI(XA;ID;FA;;;WD;(@User.Title=="x"))${CHUAN}` }, 1], ['không có danh sách quyền nào (ai cũng vào được)', { quyenThuMuc: 'D:NO_ACCESS_CONTROL' }, 1], ['mục của người khác chỉ là mục cấm', { quyenThuMuc: `D:PAI(D;;FA;;;WD)${CHUAN}` }, 0],
    ['người dùng là tài khoản Administrator có sẵn, viết thành LA', { sid: 'S-1-5-21-1004336348-1177238915-682003330-500', quyenThuMuc: 'D:AI(A;ID;FA;;;SY)(A;ID;FA;;;BA)(A;ID;FA;;;LA)' }, 0], ['chỉ người dùng, SYSTEM, Administrators và chủ file', { quyenThuMuc: `D:AI${CHUAN}(A;ID;FA;;;OW)` }, 0]]) {
    const y = await lan(kb), dung = y.chot.length === chot && dongNoi(y.k) === `xong: file nối với máy chính, kèm khoá riêng của máy này (${Q.gon(Q.tepNoi)})${chot ? `. ${CAU_CHOT}` : ''}` && /^[A-Za-z0-9_-]{43}$/.test(y.noi.khoa || '');
    bang.push(`${ten}: ${dung ? 'đúng' : `SAI (${y.chot.length} lần chốt; ${dongNoi(y.k)})`}`);
  }
  kiem('giả lập, đọc danh sách quyền: mục cho mọi người (kể cả mục có điều kiện) và file không có danh sách quyền thì chốt; mục cấm, tài khoản Administrator có sẵn (LA) và chủ file thì không coi là người khác', bang.every(b => b.endsWith(': đúng')), bang);
  x = await lan({ quyenThuMuc: `D:AI${CHUAN}(A;ID;FR;;;BU)`, icacls: 'khong-chot' });
  kiem('giả lập, thư mục cho người khác đọc mà lệnh chốt không đổi được gì: một dòng lỗi nêu thư mục, ai đọc được và cách sửa; mã 1; khoá không được ghi ra đĩa, không file tạm nào còn lại', x.k.ma === 1 && new RegExp(`^lỗi: file nối với máy chính, kèm khoá riêng của máy này \\(${rx(Q.gon(Q.tepNoi))}\\): thư mục ${rx(Q.duLieu)} cho người dùng khác của máy đọc file trong nó \\(BU\\), và bộ cài không chốt riêng được file này bằng icacls\\. Khoá chưa được ghi ra đĩa\\. `).test(dongNoi(x.k)) && !co(Q.tepNoi) && !fs.readdirSync(Q.duLieu).some(t => /tmp$/.test(t)) && !x.k.ra.includes('"khoa"'), [x.k.ma, dongNoi(x.k), fs.readdirSync(Q.duLieu)]);
  const khongXem = [];
  for (const [ten, kb] of [['lệnh icacls hỏng', { icacls: 'hong' }], ['lệnh whoami hỏng', { whoami: 'hong' }], ['danh sách quyền không đọc ra', { quyenThuMuc: 'khong phai SDDL' }], ['danh sách quyền bị cắt giữa chừng', { quyenThuMuc: 'D:AI(A;ID;FA;;;SY)(A;ID;FA;;;BU' }]]) {
    const y = await lan(kb); khongXem.push(`${ten}: ${y.chot.length === 0 && dongNoi(y.k).startsWith(`xong: file nối với máy chính, kèm khoá riêng của máy này (${Q.gon(Q.tepNoi)}). ${CAU_KHONG_XEM}`) && /^[A-Za-z0-9_-]{43}$/.test(y.noi.khoa || '') ? 'đúng' : `SAI (${dongNoi(y.k)})`}`);
  }
  kiem('giả lập, không xem được danh sách quyền (lệnh hỏng, hoặc danh sách không đọc ra trọn vẹn): không coi là "không ai khác đọc được"; file vẫn được ghi và dòng kết quả nói rõ là không xem được', khongXem.every(b => b.endsWith(': đúng')), khongXem);
  Q.xoaNK();
}

/* 14) Các dạng của lệnh claude trên Windows */
moc(14);
const E = mayPhu(TEN.E, DIA.E, { claude: 'exe' });
r = await E.cai(['noi', 'may-chinh']); E.khoa(); x = E.nhatKy().filter(g => g.ten === 'claude' && g.ts[1] === 'add');
kiem('lệnh claude là claude.exe trong PATH: được chạy thẳng, đăng ký đúng dòng lệnh', r.ma === 24 && coDong(r, `xong: máy chủ MCP doc-lab cho Claude Code, hồ sơ ${E.gon(path.join(E.nha, '.claude'))}`) && x.length === 1 && JSON.stringify(x[0].ts.slice(6)) === JSON.stringify([E.node, E.lenhMjs, 'mcp']) && E.soSpawn().some(e => e.tep === path.join(E.bin, 'claude.exe')) && !E.soSpawn().some(quaShell), [r.ra + r.loi, x]);
// Thêm một thư mục dự án cho máy phụ đã cài: cách skill dặn khi công cụ báo dự án nằm ngoài các thư mục được phép.
const TM_E = path.join(E.goc, 'thư mục thêm sau'); fs.mkdirSync(TM_E);
r = await E.cai(['noi', 'may-chinh', '--thu-muc', TM_E]); x = await E.goi('status');
kiem('máy phụ đã cài, chạy lại noi kèm --thu-muc: chỉ lệnh doc-lab và bản kê được ghi lại, và công cụ nhận thêm thư mục đó làm nơi dự án được nằm', r.ma === 24 && dong(r).filter(d => d.startsWith('xong: ')).map(d => d.slice(6, 20)).join('|') === 'lệnh doc-lab (|bản kê cài đặt' && JSON.stringify(x.kq?.mayUse) === JSON.stringify([E.nha, TM_E]) && JSON.stringify(dj(E.ke).thietLap?.thuMuc) === JSON.stringify([TM_E]), [r.ra + r.loi, x.loi || x.kq?.mayUse]);
if (THAT) {
  // Bộ cài cũng thử lại khi một chương trình khác đang mở file nó cần thay hay cần xoá (giuTep, như ở mục 10). File bị giữ là file
  // đầu tiên bộ cài đụng tới, để lúc nó tới file đó thì file còn đang bị giữ.
  const TM_E2 = path.join(E.goc, 'thư mục thêm sau nữa'); fs.mkdirSync(TM_E2);
  const g3 = giuTep(E.lenhMjs, 1200); await g3.sanSang();
  r = await E.cai(['noi', 'may-chinh', '--thu-muc', TM_E2]); await g3.xong(); x = await E.goi('status');
  kiem('Windows thật, một chương trình khác đang mở file doc-lab.mjs lúc bộ cài cần thay nó: bộ cài thử lại và ghi xong, không dòng lỗi nào, không file tạm nào nằm lại', r.ma === 24 && !coDong(r, /^lỗi:/) && coDong(r, /^xong: lệnh doc-lab \(/) && JSON.stringify(x.kq?.mayUse) === JSON.stringify([E.nha, TM_E, TM_E2]) && !fs.readdirSync(E.userBin).some(t => /\.tmp$/.test(t)), [r.ra + r.loi, x.loi || x.kq?.mayUse, fs.readdirSync(E.userBin)]);
  // File bị giữ lâu hơn bộ cài chịu chờ (chừng hai giây): việc đó hỏng với một dòng lỗi. File cũ phải còn nguyên, không file tạm
  // nào được nằm lại cạnh nó, và lần chạy sau, khi file đã được nhả, phải xong. Lần chạy sau đó cũng đưa bản cài về trạng thái đủ
  // cho phép thử kế tiếp, dù các phép thử trên ra sao.
  const TM_E3 = path.join(E.goc, 'thư mục thứ ba'); fs.mkdirSync(TM_E3);
  const mjsTruoc = doc(E.lenhMjs), dungTruoc = (await E.goi('status')).kq?.mayUse;
  const g5 = giuTep(E.lenhMjs, 8000); await g5.sanSang();
  r = await E.cai(['noi', 'may-chinh', '--thu-muc', TM_E3]);
  const tamCon = fs.readdirSync(E.userBin).filter(t => /\.tmp$/.test(t)), mjsSau = doc(E.lenhMjs), keHong = dj(E.ke).tep || [];
  ghiChu(`sau lần chạy mà việc "lệnh doc-lab" hỏng, bản kê ${[E.lenhMjs, E.lenhCmd, E.lenhSh].some(f => keHong.includes(f)) ? 'vẫn ghi' : 'không còn ghi'} ba file của lệnh (nó ghi ${keHong.length} thứ đang ở đúng chỗ); lần chạy sau ghi lại đủ`);
  await g5.xong(); x = await E.goi('status'); x2 = await E.cai(['noi', 'may-chinh', '--thu-muc', TM_E3]); x3 = await E.goi('status');
  kiem('Windows thật, file doc-lab.mjs bị một chương trình khác giữ lâu hơn bộ cài chịu chờ: việc đó hỏng với một dòng lỗi và mã 1, file cũ còn nguyên và lệnh vẫn chạy, không file tạm nào nằm lại; file được nhả rồi thì chạy lại là xong, và bản kê ghi đủ ba file của lệnh',
    r.ma === 1 && coDong(r, /^lỗi: lệnh doc-lab \(/) && tamCon.length === 0 && mjsTruoc.length > 100 && mjsSau === mjsTruoc && Array.isArray(dungTruoc) && JSON.stringify(x.kq?.mayUse) === JSON.stringify(dungTruoc)
    && x2.ma === 24 && coDong(x2, /^xong: lệnh doc-lab \(/) && !coDong(x2, /^lỗi:/) && JSON.stringify(x3.kq?.mayUse) === JSON.stringify([E.nha, TM_E, TM_E2, TM_E3]) && [E.lenhMjs, E.lenhCmd, E.lenhSh].every(f => dj(E.ke).tep?.includes(f)),
    [r.ra + r.loi, tamCon, mjsSau === mjsTruoc, x.loi || x.kq?.mayUse, x2.ra + x2.loi, x3.loi || x3.kq?.mayUse, dj(E.ke).tep]);
  const g4 = giuTep(E.lenhMjs, 3000); await g4.sanSang();
  r = await E.cai(['go']); await g4.xong();
  kiem('Windows thật, một chương trình khác đang mở file doc-lab.mjs lúc lệnh go cần xoá nó: bộ cài thử lại và gỡ xong, không dòng lỗi nào', r.ma === 0 && !coDong(r, /^lỗi:/) && [E.lenhMjs, E.lenhCmd, E.lenhSh, E.tepNoi, E.ke].every(f => !co(f)) && dong(r).at(-1).startsWith('Đã gỡ DOC.LAB khỏi máy.'), r.ra + r.loi);
}
E.xoaNK();
const C = mayPhu(TEN.C, DIA.C, { claude: 'cmd-la', nhaTen: 'nhà của C' });
r = await C.cai(['noi', 'may-chinh']); C.khoa();
kiem('lệnh claude là một file .cmd mà bộ cài không đọc ra chương trình nó gọi: file đó không được chạy (thư mục nó sẽ tạo không xuất hiện); việc đăng ký được bỏ qua với một dòng nêu lý do và lệnh để tự đăng ký, đường dẫn trong dấu nháy kép; các việc khác vẫn xong',
  r.ma === 24 && coDong(r, `bỏ qua: đăng ký máy chủ MCP doc-lab với Claude Code: lệnh claude của máy là file ${path.join(C.npm, 'claude.cmd')}, và bộ cài không đọc ra được chương trình nó gọi; bộ cài không chạy file .cmd hay .bat (việc đó phải qua cmd.exe). Tự đăng ký bằng: claude mcp add --scope user doc-lab -- ${C.node.replace(/\\/g, '/')} "${C.lenhMjs.replace(/\\/g, '/')}" mcp  (gõ trong Git Bash hoặc PowerShell)`)
  && !co(path.join(C.nha, 'BI-CHEN-CMD')) && !C.soSpawn().some(quaShell) && !C.nhatKy().some(g => g.ten === 'claude') && JSON.stringify(dj(C.ke).mcp) === '[]' && co(C.lenhMjs), r.ra + r.loi);
// Không thay được một file (ở đây: chỗ của bản kê bị một thư mục chiếm, cách dựng được trên cả Linux lẫn Windows): việc đó báo lỗi,
// và file tạm bộ cài vừa ghi không được nằm lại cạnh nó.
const keC = doc(C.ke); fs.rmSync(C.ke); fs.mkdirSync(C.ke); fs.writeFileSync(path.join(C.ke, 'giữ chỗ'), '');
x = await C.cai(['noi', 'may-chinh']); x2 = fs.readdirSync(C.duLieu);
fs.rmSync(C.ke, { recursive: true }); fs.writeFileSync(C.ke, keC);
kiem('bộ cài không thay được một file (chỗ của bản kê bị một thư mục chiếm): việc đó báo lỗi, mã 1, và không file tạm nào nằm lại cạnh nó', keC.length > 20 && x.ma === 1 && coDong(x, /^lỗi: bản kê cài đặt \(/) && !x2.some(t => /\.tmp$/.test(t)), [x.ra + x.loi, x2]);
x = await C.cai(['go']);
kiem('go trên máy đó: không có đăng ký nào để gỡ, không lời nào về lệnh claude; mã 0', x.ma === 0 && !coDong(x, /máy chủ MCP|lệnh claude/) && dong(x).at(-1).startsWith('Đã gỡ DOC.LAB khỏi máy.') && !C.soSpawn().some(quaShell), x.ra + x.loi);
C.xoaNK();
const N = mayPhu('may-khong-claude', '127.0.0.13', { claude: 'khong' });
r = await N.cai(['noi', 'may-chinh', '--xem']);
kiem('máy không có Claude Code: một dòng bỏ qua, kèm dòng lệnh MCP để đăng ký với công cụ AI khác (node, file doc-lab.mjs, mcp) và cách gọi công cụ bằng lệnh đầy đủ', coDong(r, `bỏ qua: Claude Code: không thấy lệnh claude và không thấy thư mục ~/.claude. Có Claude Code rồi thì chạy lại bộ cài. Công cụ AI khác: đăng ký một máy chủ MCP có dòng lệnh  ${N.node.replace(/\\/g, '/')} ${N.lenhMjs.replace(/\\/g, '/')} mcp , hoặc gọi công cụ bằng  node ${N.lenhMjs.replace(/\\/g, '/')} goi`) && !co(path.join(N.nha, '.claude')), r.ra + r.loi);
N.xoaNK();

/* 15) Máy chính nhận một đường dẫn dự án kiểu Windows (C:\…): tên dự án và đường dẫn file câu trả lời viết theo kiểu của máy đó */
moc(15);
const DA_WIN = 'C:\\Users\\Tèo & Tí\\dự án win';
x = []; for (const t of ['vong-1.json', 'viec.json']) x.push(await cua(DIA.W, `/may/tep?duAn=${enc(DA_WIN)}&viec=${V1}&ten=${t}`, { method: 'PUT', khoa: W.khoa(), than: byte(tepW(V1, t)) }));
ml = await mucLuc(); dA = ml.find(d => d.may === 'may-win' && d.duongMay === DA_WIN); x2 = dA ? await vongMC(dA.duong, V1, 1) : { j: {} };
kiem('máy chính nhận trang của một dự án ở đường dẫn kiểu Windows: danh mục gọi dự án bằng tên thư mục cuối, và đường dẫn file câu trả lời ở máy đó được viết bằng dấu "\\"', x.every(k => k.ma === 200) && dA?.ten === 'dự án win' && x2.j.may?.tepTraLoi === `${DA_WIN}\\docs\\trang\\${V1}\\vong-1.tra-loi.json`, [x, dA, x2.j.may]);

/* 16) go: gỡ đúng những gì bộ cài đã ghi */
moc(16);
anh = chup(W.nha); r = await W.cai(['go', '--xem']);
kiem('go --xem: kể mười bốn thứ sẽ gỡ, không đổi gì trên máy', r.ma === 0 && dong(r).filter(d => d.startsWith('sẽ làm: gỡ ')).length === 14 && dong(r).at(-1) === 'Chỉ xem: chưa có gì trên máy bị đổi.' && giongAnh(chup(W.nha), anh), r.ra + r.loi);
W.xoaNK(); r = await goiVo(THAT ? 'cmd' : 'mjs', W, ['cai-dat', 'go']);
const sauW = Object.keys(chup(W.nha, /^(\.doc-lab|dự án của Tèo|d{80}|AppData)\//)), themW = sauW.filter(t => !truocW.includes(t)), matW = truocW.filter(t => !sauW.includes(t));
kiem(`go, gọi qua lệnh doc-lab đã cài (${THAT ? 'file doc-lab.cmd trong cmd.exe: file đó tự bị xoá trong lúc đang chạy mà lệnh vẫn kết thúc gọn' : 'node và file doc-lab.mjs'}): mã 0, mười bốn dòng "xong: gỡ", không lời lỗi nào; ba file của lệnh, hai thư mục skill, hai đăng ký MCP, hai hook đánh thức phiên, file nối, danh sách chờ gửi và bản kê không còn; thư mục dữ liệu và trang trong dự án được giữ`,
  r.ma === 0 && r.loi.trim() === '' && !coDong(r, /^lỗi:/) && dong(r).filter(d => d.startsWith('xong: gỡ ')).length === 14 && dong(r).at(-1).startsWith('Đã gỡ DOC.LAB khỏi máy.') && [W.lenhMjs, W.lenhCmd, W.lenhSh, SKILL1, SKILL2, W.tepNoi, W.tepCho, W.ke, path.join(W.nha, '.claude', 'settings.json'), path.join(P2, 'settings.json')].every(f => !co(f)) && [path.join(W.nha, '.claude.json'), path.join(P2, '.claude.json')].every(f => !dangKy(f))
  && co(path.join(W.duLieu, 'state.json')) && co(tepW(V1, 'vong-1.tra-loi.json')) && matW.length === 0 && JSON.stringify(themW.sort()) === JSON.stringify(['.claude việc & chơi/.claude.json', 'tham số & co.json']) && !W.soSpawn().some(quaShell), [r.ma, r.ra + r.loi, themW, matW]);
r = await W.cai(['kiem']); x = await W.cai(['go']);
kiem('máy đã gỡ trở lại là một máy Windows chưa cài: kiem báo thiếu (mã 1), go dừng với mã 5', r.ma === 1 && coDong(r, /^thiếu: lệnh doc-lab/) && x.ma === 5 && !r.ra.includes('đang là máy phụ'), [r.ra, x.ra]);

/* 17) Mở một địa chỉ bằng trình duyệt mặc định: chương trình và tham số, không shell nào đọc địa chỉ */
moc(17);
process.env.DOCLAB_DATA = path.join(goc, 'du-lieu-bo-thu'); process.env.DOCLAB_ROOTS = goc;   // app/tools.mjs được nạp vào chính bộ thử: không để nó nhìn vào thư mục dữ liệu thật
const { lenhMoUrl } = await import(pathToFileURL(path.join(GOC, 'app', 'tools.mjs')).href), U = 'https://may-chinh.mang-thu.ts.net/?may=may-win&duAn=C%3A%5CUsers%5CT%C3%A8o%20%26%20T%C3%AD&viec=x&vong=2';
kiem('lệnh mở địa chỉ trên Windows: rundll32.exe trong thư mục System32 của Windows, gọi bằng đường dẫn đầy đủ, với đúng hai tham số (url.dll,FileProtocolHandler và địa chỉ nguyên vẹn, còn đủ "&" và "%xx"); không bao giờ là cmd /c start',
  JSON.stringify(lenhMoUrl(U, 'win32', { SystemRoot: 'D:\\Win' })) === JSON.stringify(['D:\\Win\\System32\\rundll32.exe', ['url.dll,FileProtocolHandler', U]]) && lenhMoUrl(U, 'win32', {})[0] === 'C:\\Windows\\System32\\rundll32.exe' && lenhMoUrl('http://127.0.0.1:8161/', 'win32', {})[1][1] === 'http://127.0.0.1:8161/', lenhMoUrl(U, 'win32', {}));
kiem('lệnh mở địa chỉ trên Windows chỉ nhận địa chỉ http và https không có dấu cách hay dấu nháy: một đường dẫn file, một chương trình, một địa chỉ kiểu khác thì không mở gì; hệ khác và biến DOCLAB_BROWSER giữ như trước', ['file:///C:/Windows/System32/calc.exe', 'C:\\Windows\\System32\\calc.exe', 'calc.exe', 'https://a.example/ x', 'https://a.example/"&calc', 'javascript:alert(1)', 'https://a.example/\nx', ' https://a.example/', 'ms-settings:', ''].every(u => lenhMoUrl(u, 'win32', {}) === null)
  && JSON.stringify(lenhMoUrl(U, 'linux', {})) === JSON.stringify(['xdg-open', [U]]) && JSON.stringify(lenhMoUrl(U, 'darwin', {})) === JSON.stringify(['open', [U]]) && JSON.stringify(lenhMoUrl('bất cứ gì', 'win32', { DOCLAB_BROWSER: 'trinh-duyet' })) === JSON.stringify(['trinh-duyet', ['bất cứ gì']]));
if (THAT) {
  // rundll32 thật, với đúng chương trình và tham số app dùng, đưa địa chỉ tới chương trình đã đăng ký cho một kiểu địa chỉ riêng của phép thử.
  const SO_DO = `doclab-thu-${crypto.randomBytes(3).toString('hex')}`, KHOA_REG = `HKCU\\Software\\Classes\\${SO_DO}`, tepNhan = path.join(goc, 'dia-chi-nhan.json'), tepGhi = path.join(goc, 'ghi-dia-chi.cjs');
  const reg = (...a) => spawnSync(path.join(SYS32, 'reg.exe'), a, { encoding: 'utf8' });
  fs.writeFileSync(tepGhi, `require('node:fs').writeFileSync(${JSON.stringify(tepNhan)}, JSON.stringify(process.argv.slice(2)));\n`);
  x = [reg('add', KHOA_REG, '/ve', '/d', `URL:${SO_DO}`, '/f'), reg('add', KHOA_REG, '/v', 'URL Protocol', '/d', '', '/f'), reg('add', `${KHOA_REG}\\shell\\open\\command`, '/ve', '/d', `"${process.execPath}" "${tepGhi}" "%1"`, '/f')];
  donDep.push(() => reg('delete', KHOA_REG, '/f'));
  const [tep, ts] = lenhMoUrl(URL_MO, 'win32', process.env), diaChi = ts[1].replace(/^https/, SO_DO);
  spawn(tep, [ts[0], diaChi], { detached: true, stdio: 'ignore', windowsHide: false }).on('error', () => {}).unref();
  const nhan = await cho(() => fs.existsSync(tepNhan) && jp(doc(tepNhan)), 30000, 'chương trình đã đăng ký nhận địa chỉ').catch(() => null);
  kiem('Windows thật: rundll32 thật, chạy với đúng chương trình và hai tham số đó, đưa địa chỉ tới chương trình mở nó nguyên vẹn từng ký tự ("&", "%26", "%25", chữ có dấu đã mã hoá)', x.every(k => k.status === 0) && JSON.stringify(nhan) === JSON.stringify([diaChi]), [x.map(k => k.status), nhan, diaChi]);
  // Không phải một phép thử: trình duyệt mặc định của máy thử có mở địa chỉ http qua đường đó không.
  const daGoi = [], sv = http.createServer((req, res) => { daGoi.push(req.url); res.end('DOC.LAB: trang thu'); });
  await new Promise(xong => sv.listen(0, '127.0.0.1', xong)); donDep.push(() => { sv.close(); sv.closeAllConnections(); });
  const duongThu = `/?may=may-win&duAn=${enc(DA)}&viec=${V1}&vong=1`;
  spawn(tep, [ts[0], `http://127.0.0.1:${sv.address().port}${duongThu}`], { detached: true, stdio: 'ignore', windowsHide: false }).on('error', () => {}).unref();
  await cho(() => daGoi.length, 25000, 'trình duyệt gọi').catch(() => {});
  ghiChu(`trình duyệt mặc định của máy thử, mở qua rundll32: ${daGoi.length ? (daGoi[0] === duongThu ? 'đã gọi đúng địa chỉ, nguyên vẹn' : `đã gọi, nhưng địa chỉ nhận được là ${daGoi[0]}`) : 'không gọi tới trong 25 giây (máy thử không có màn hình để trình duyệt mở)'}`);
}

/* 18) Máy chính chạy Windows: bộ cài bản đầy đủ, lệnh doc-lab (cửa sổ app, máy chủ, mở từ xa, giữ máy chủ chạy), cửa cho máy khác, gỡ */
// Máy chủ của máy này ở cổng 8179, cửa của nó ở 127.0.0.14:8175 (cùng cổng với cửa của máy chính kia, ở một địa chỉ khác). Trình duyệt
// là một chrome.exe giả trong Program Files của máy: lời gọi tới nó được ghi vào sổ mà không chạy (cong-cu/gia-win.cjs).
moc(18);
const { docLnk, cungViec } = await import(pathToFileURL(path.join(GOC, 'app', 'loi-tat.mjs')).href);
const IP_C = '127.0.0.14', DIA_P = '127.0.0.15', URL_C = 'http://127.0.0.1:8179/', HG_C = 'may-chinh-win.mang-thu.ts.net', ICO = path.join(GOC, 'bin', 'doc-lab.ico');
const MAY_P = { id: 'nPhuWin15CNTRL', ten: 'may-phu-cua-win', os: 'windows', taiKhoan: 'chu@thu.example' };
const CW = mayPhu('may-chinh-win', IP_C, { kb: { may: [{ id: 'nKhac99CNTRL', ten: 'may-khac', os: 'windows', ip: '127.0.0.8' }], whois: { [DIA_P]: MAY_P }, netsh: 'khong' } });
if (!THAT) datLenh(CW.bin, 'tailscale', 'tailscale');   // giả lập: máy chủ chạy bằng Node của Linux, và cửa của nó tìm một lệnh tên đúng là "tailscale"
const ttC = () => fetch(`${URL_C}api/status`, { headers: { 'X-DocLab': '1' }, signal: AbortSignal.timeout(1500) }).then(k => k.json(), () => null);
const giuC = () => { const p = dj(path.join(CW.duLieu, 'may-chu.json')).pid; try { return p && process.kill(p, 0) ? p : 0; } catch { return 0; } };
const START_C = path.join(CW.nha, 'AppData', 'Roaming', 'Microsoft', 'Windows', 'Start Menu', 'Programs'), MUC_C = path.join(START_C, 'DOC.LAB.lnk'), DV_C = path.join(START_C, 'Startup', 'DOC.LAB may chu.lnk');
// Một lệnh giả là tên thứ hai của file chương trình mà mọi Node của máy giả đang chạy: Node 20 không xoá được nó (EPERM). Nên chrome.exe
// giả được đặt một lần và để đó; phép thử "không có trình duyệt" chỉ Program Files sang một thư mục trống.
const CHROME_C = path.join(CW.pf, 'Google', 'Chrome', 'Application'), datChrome = () => { if (!co(path.join(CHROME_C, 'chrome.exe'))) datLenh(CHROME_C, 'chrome'); };
const PF_TRONG = path.join(CW.goc, 'pf-trong'); fs.mkdirSync(PF_TRONG, { recursive: true });
const cuaC = () => new Promise(xong => { const q = http.get({ host: IP_C, port: CUA, path: '/', agent: false, timeout: 3000 }, k => { let b = ''; k.on('data', d => { b += d; }); k.on('end', () => xong(b.trim())); }); q.on('error', () => xong('')); q.on('timeout', () => { q.destroy(); xong(''); }); });
const voiTrinhDuyet = (m, ten) => m.soSpawn().filter(e => new RegExp(`[\\\\/]${ten}\\.exe$`, 'i').test(e.tep));
donDep.push(async () => { for (const p of [giuC(), (await ttC())?.pid]) if (p) { try { process.kill(p, THAT ? undefined : 'SIGKILL'); } catch { /* đã thoát */ } } });
// Windows thật: đọc một lối tắt bằng chính Windows (đối tượng WScript.Shell, qua PowerShell của bộ thử), không bằng hàm đọc của app.
const lnkPS = f => { if (!THAT) return null; const k = spawnSync(PS, ['-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from('$s = (New-Object -ComObject WScript.Shell).CreateShortcut($env:DL_LNK); $d = $null; try { $d = (New-Object -ComObject Shell.Application).Namespace([IO.Path]::GetDirectoryName($env:DL_LNK)).ParseName([IO.Path]::GetFileName($env:DL_LNK)).GetLink.Description } catch { $d = "loi: $_" }; [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes((@{ t = $s.TargetPath; a = $s.Arguments; i = $s.IconLocation; w = $s.WorkingDirectory; s = $s.WindowStyle; d = $s.Description; d2 = $d } | ConvertTo-Json -Compress)))', 'utf16le').toString('base64')], { env: { ...process.env, DL_LNK: f }, encoding: 'utf8', timeout: 60000, windowsHide: true }); return jp(Buffer.from((k.stdout || '').trim(), 'base64').toString('utf8')) || { loi: k.stderr }; };   // chữ đi qua base64: đầu ra của PowerShell 5.1 đổi chữ có dấu thành "?" 
const ANH_C = /^AppData\/(?!Roaming\/Microsoft\/Windows\/Start Menu\/)/;   // PowerShell và Git Bash của bộ thử ghi file riêng của chúng dưới AppData

anh = chup(CW.nha, ANH_C);
r = await CW.cai(['--xem']);
kiem('Windows, cài máy chính --xem: mã 0; kể ba file của lệnh doc-lab, mục DOC.LAB trong menu Start, skill, đăng ký MCP, bản kê; không có biểu tượng .svg hay luật KWin; không ghi gì',
  r.ma === 0 && [`lệnh doc-lab (${CW.gon(CW.userBin)}: doc-lab.cmd cho cmd và PowerShell, doc-lab cho Git Bash, doc-lab.mjs) (chưa có)`, `mục DOC.LAB trong menu Start (${CW.gon(MUC_C)}) (chưa có)`, 'skill doc-lab', 'máy chủ MCP doc-lab cho Claude Code', 'bản kê cài đặt'].every(t => coDong(r, new RegExp(`^sẽ làm: ${rx(t)}`))) && !coDong(r, /KWin|biểu tượng|^(xong|lỗi|dừng):/) && dong(r).at(-1) === 'Chỉ xem: chưa có gì trên máy bị đổi.' && giongAnh(chup(CW.nha, ANH_C), anh), r.ra + r.loi);
r = await CW.cai([]); x = docLnk(byte(MUC_C)); x2 = dj(CW.ke); const lnkMenuGoc = byte(MUC_C);
kiem('Windows, cài máy chính: mã 0; lệnh doc-lab, mục DOC.LAB trong menu Start, skill, đăng ký MCP và bản kê đều xong; bản kê không mang kiểu máy phụ; lối tắt trỏ tới Node kèm file doc-lab.mjs, mở thu nhỏ, biểu tượng là bin/doc-lab.ico của app',
  r.ma === 0 && !coDong(r, /^(lỗi|dừng):/) && coDong(r, `xong: mục DOC.LAB trong menu Start (${CW.gon(MUC_C)})`) && coDong(r, /^xong: máy chủ MCP doc-lab cho Claude Code, hồ sơ ~/) && coDong(r, new RegExp(`^Đã cài DOC\\.LAB ${rx(BAN)}\\. `)) && !coDong(r, /KWin|biểu tượng/)
  && [CW.lenhMjs, CW.lenhCmd, CW.lenhSh, MUC_C].every(co) && !x2.kieu && (x2.tep || []).includes(MUC_C) && dangKy(path.join(CW.nha, '.claude.json'))?.command === CW.node
  && x?.dich === CW.node && x.thamSo === `"${CW.lenhMjs}"` && x.thuMuc === CW.nha && x.bieuTuong === ICO && x.thuNho === true && fs.statSync(ICO).size > 1000, [r.ra + r.loi, x, x2]);
if (THAT) { x = lnkPS(MUC_C); kiem('Windows thật: chính Windows (WScript.Shell) đọc lối tắt menu Start ra đúng chương trình, tham số, thư mục, biểu tượng, kiểu cửa sổ thu nhỏ và lời mô tả có dấu', x?.t?.toLowerCase() === CW.node.toLowerCase() && x.a === `"${CW.lenhMjs}"` && x.w === CW.nha && x.i === `${ICO},0` && x.s === 7 && x.d2 === 'DOC.LAB: trang làm việc. AI viết trang, bạn đọc, chọn phương án, hỏi và góp ý', x); }   // d2: Shell.Application (Unicode); WScript.Shell đổi chữ ngoài bảng mã ANSI thành "?" 
// Windows ghi lại một lối tắt sau lần đầu nó được mở (cỡ của chương trình, giờ...): bộ cài vẫn coi đó là lối tắt của nó. Ở đây giả
// việc đó bằng cách ghi một cỡ file vào phần đầu của lối tắt.
{ const b = byte(MUC_C); b.writeUInt32LE(123456, 52); fs.writeFileSync(MUC_C, b); }
anh = chup(CW.nha, ANH_C); CW.xoaNK(); r = await CW.cai([]); x = await CW.cai(['kiem']);
kiem('cài lại trên máy chính đã cài (lối tắt menu Start đã được Windows ghi lại): không việc nào phải làm, không file nào bị ghi lại; kiem: mã 0, đủ và chạy được', r.ma === 0 && !coDong(r, /^(xong|lỗi|dừng|sẽ làm):/) && giongAnh(chup(CW.nha, ANH_C), anh) && x.ma === 0 && dong(x).at(-1) === `Bản cài DOC.LAB ${BAN} đủ và chạy được.`, [r.ra + r.loi, x.ra + x.loi, khacAnh(chup(CW.nha, ANH_C), anh)]);

// Lệnh doc-lab: máy chủ, cửa sổ app
let k; [k, ms] = await dongHo(() => CW.dl(['--no-open'])); x = await ttC();
ghiChu(`doc-lab --no-open gọi với đầu ra đọc qua ống (như một phiên AI gọi lệnh): xong sau ${ms} ms`);
kiem('doc-lab --no-open: bật máy chủ tách khỏi lệnh (lệnh thoát, máy chủ vẫn chạy), in địa chỉ; lệnh không bị giữ lại bởi máy chủ nó vừa bật', k.ma === 0 && k.ra.trim() === `DOC.LAB đang chạy ở ${URL_C}` && x?.app === 'DOC.LAB' && x.pid > 0 && ms < 20000, [k.ma, k.ra + k.loi, x, ms]);
if (THAT) {
  // Không phải một phép thử: trình duyệt thật của máy thử (Program Files thật), mở bằng lệnh doc-lab, có nối được cửa sổ app tới máy
  // chủ không (máy chủ đếm cửa sổ đang nghe luồng sự kiện). Máy thử của GitHub có thể không cho trình duyệt hiện cửa sổ.
  const tdThat = { GIA_KHONG_MO: '', ProgramFiles: process.env.ProgramFiles || '', 'ProgramFiles(x86)': process.env['ProgramFiles(x86)'] || '', ProgramW6432: process.env.ProgramW6432 || '' };
  k = await CW.dl([], tdThat); const tdDung = voiTrinhDuyet(CW, '(chrome|msedge|brave)').at(-1)?.tep || 'không thấy';
  x = await cho(async () => { const t = await ttC(); return t?.windows >= 1 ? t : null; }, 45000, 'cửa sổ app nối tới').catch(() => null);
  ghiChu(`trình duyệt thật (${tdDung}), mở bằng doc-lab ở chế độ app: ${x ? `cửa sổ app đã nối tới máy chủ (${x.windows} cửa sổ)` : 'không cửa sổ nào nối tới trong 45 giây'}; lệnh trả mã ${k.ma}`);
  spawnSync(PS, ['-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from("Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -like ('*' + $env:DL_HS + '*') } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }", 'utf16le').toString('base64')], { env: { ...process.env, DL_HS: path.join(CW.duLieu, 'trinh-duyet') }, timeout: 60000, windowsHide: true });
}
datChrome(); CW.xoaNK(); k = await CW.dl([]); x = voiTrinhDuyet(CW, 'chrome');
kiem('doc-lab: mở cửa sổ app bằng Chrome ở chế độ app, ở địa chỉ kết thúc bằng DOC.LAB, với hồ sơ riêng trong thư mục dữ liệu; cửa sổ không bị ẩn; không qua shell',
  k.ma === 0 && x.length === 1 && x[0].ham === 'spawn' && x[0].ts[0] === `--app=${URL_C}DOC.LAB` && x[0].ts.includes(`--user-data-dir=${path.join(CW.duLieu, 'trinh-duyet')}`) && x[0].ts.includes('--no-first-run') && x[0].an === false && !CW.soSpawn().some(quaShell), [k.ra + k.loi, CW.soSpawn()]);
r = await CW.goi('create_round', { project: CW.duAn, job_title: 'Trang của máy chính Windows', content: MAU() }); CW.xoaNK(); k = await CW.dl([CW.duAn]); x = voiTrinhDuyet(CW, 'chrome');
kiem('doc-lab <thư mục dự án>: công cụ ghi trang tại máy (không có máy chính nào khác), lệnh báo dự án cho máy chủ rồi mở cửa sổ ở đúng dự án đó (đường dẫn có dấu cách, chữ có dấu, đã mã hoá)', r.ma === 0 && r.kq.round === 1 && !('mainMachine' in r.kq) && k.ma === 0 && x.length === 1 && x[0].ts[0] === `--app=${URL_C}DOC.LAB?duAn=${enc(chuan(CW.duAn))}` && dj(path.join(CW.duLieu, 'state.json')).recent?.[0] === chuan(CW.duAn), [r.loi || r.kq, k.ra + k.loi, x]);
CW.xoaNK(); k = await CW.dl([], { ProgramFiles: PF_TRONG, ProgramW6432: PF_TRONG }); x = CW.soSpawn().filter(e => /[\\/]rundll32\.exe$/i.test(e.tep));
kiem('máy không có trình duyệt họ Chromium: doc-lab mở địa chỉ của app bằng trình duyệt mặc định (rundll32 với hai tham số), không qua shell', k.ma === 0 && x.length === 1 && JSON.stringify(x[0].ts) === JSON.stringify(['url.dll,FileProtocolHandler', URL_C]) && x[0].an === false && !CW.soSpawn().some(quaShell), [k.ra + k.loi, CW.soSpawn()]);
datChrome(); CW.xoaNK(); [r, ms] = await dongHo(() => CW.goi('open_viewer', { project: CW.duAn, job: 'trang-cua-may-chinh-windows' })); x = voiTrinhDuyet(CW, 'chrome');
kiem('open_viewer trên máy chính Windows: chạy lệnh doc-lab (Node kèm doc-lab.mjs), lệnh đó mở cửa sổ app bằng Chrome; không qua shell; khi không cửa sổ nào nối tới, công cụ nói chủ dự án mở bằng lệnh nào', r.ma === 0 && x.length >= 1 && x[0].ts[0].startsWith(`--app=${URL_C}DOC.LAB`) && (!THAT || CW.soSpawn().some(e => e.tep === CW.node && e.ts[0] === CW.lenhMjs)) && /no window connected yet/.test(r.kq?.note || '') && !CW.soSpawn().some(quaShell), [r.loi || r.kq, CW.soSpawn().map(e => `${e.tep} ${e.ts.join(' ')}`), ms]);
if (THAT) {
  // Mở lối tắt menu Start như khi người dùng bấm vào nó (ShellExecute), với môi trường của máy giả: lệnh doc-lab chạy và mở cửa sổ app.
  CW.xoaNK(); const truocMo = byte(MUC_C);
  x = spawnSync(PS, ['-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from('Start-Process -FilePath $env:DL_LNK', 'utf16le').toString('base64')], { env: { ...CW.env, PATH: [...CW.duong.filter(d => d !== CW.binShell), SYS32].join(path.delimiter), COMSPEC: CMD, DL_LNK: MUC_C }, encoding: 'utf8', timeout: 60000, windowsHide: true });
  x2 = await cho(() => voiTrinhDuyet(CW, 'chrome').length > 0, 30000, 'cửa sổ app mở từ lối tắt menu Start').catch(() => false);
  kiem('Windows thật: mở lối tắt DOC.LAB trong menu Start (ShellExecute, như khi người dùng bấm) thì lệnh doc-lab chạy và mở cửa sổ app bằng Chrome ở chế độ app', x.status === 0 && x2 === true && voiTrinhDuyet(CW, 'chrome')[0]?.ts[0] === `--app=${URL_C}DOC.LAB`, [x.status, x.stderr, CW.soSpawn().map(e => `${e.tep} ${e.ts.join(' ')}`)]);
  await nghi(1000); const sauMo = byte(MUC_C), lnkMoi = docLnk(sauMo);
  ghiChu(`sau lần mở đầu tiên, Windows ${sauMo.equals(truocMo) ? 'không ghi lại file lối tắt' : `ghi lại file lối tắt (${truocMo.length} thành ${sauMo.length} byte)`}; đọc lại: ${JSON.stringify(lnkMoi)}`);
  kiem('Windows thật: file lối tắt sau khi Windows ghi lại vẫn đọc ra đúng việc nó làm (chương trình, tham số, thư mục, biểu tượng, mô tả, kiểu cửa sổ)', cungViec(lnkMoi, docLnk(lnkMenuGoc), d => { try { return fs.realpathSync.native(d).toLowerCase(); } catch { return d.toLowerCase(); } }), [lnkMoi, docLnk(lnkMenuGoc)]);
}
k = await CW.dl(['status']);
kiem('doc-lab status: trạng thái của máy chủ (JSON một dòng) rồi một dòng về mở từ xa', k.ma === 0 && jp(dong(k)[0]).app === 'DOC.LAB' && jp(dong(k)[0]).url === URL_C && dong(k)[1] === 'Mở từ xa: tắt.', k.ra + k.loi);
// Mở từ xa ở địa chỉ cố định (không có đường hầm thật: thứ giữ đường hầm là việc của Tailscale)
x = [await CW.dl(['xa', 'co-dinh', HG_C]), await CW.dl(['xa']), await CW.dl(['xa', 'khoa-moi']), await CW.dl(['xa', 'tat']), await CW.dl(['status'])];
const linkC = x.slice(0, 3).map(y => dong(y)[0]);
kiem('doc-lab xa co-dinh, xa, xa khoa-moi, xa tat: link có khoá ở đúng tên; xa in lại đúng link đó; khoa-moi đổi khoá; xa tat tắt mà vẫn nhớ địa chỉ', x.every(y => y.ma === 0) && linkC.every(l => new RegExp(`^https://${rx(HG_C)}/\\?k=[A-Za-z0-9_-]{20,}$`).test(l)) && linkC[0] === linkC[1] && linkC[2] !== linkC[0] && dong(x[0])[1].startsWith('Địa chỉ cố định: link giữ nguyên') && x[3].ra.trim() === 'Đã tắt mở từ xa: link hết dùng được. Địa chỉ cố định vẫn được nhớ: doc-lab xa bật lại đúng link cũ.' && dong(x[4])[1] === 'Mở từ xa: tắt.', x.map(y => `${y.ma} ${y.ra.replace(/k=[\w-]+/g, 'k=…').trim()} ${y.loi.trim()}`));
// Lệnh tắt máy chủ chỉ nhận từ chính máy: một yêu cầu đi qua link đọc từ xa, kèm đúng khoá, nhận 403 thân trống.
x = await CW.dl(['xa']); const khoaC = String(dong(x)[0]).split('?k=')[1] || 'chua-co';
const tuXaC = await new Promise(xong => { const q = http.request({ host: '127.0.0.1', port: 8179, path: '/api/dung', method: 'POST', agent: false, headers: { Host: HG_C, 'X-DocLab': '1', Cookie: `dl_k=${khoaC}`, 'Sec-Fetch-Site': 'same-origin', Origin: `https://${HG_C}`, 'Content-Length': 0 } }, y => { let b = ''; y.on('data', d => { b += d; }); y.on('end', () => xong({ ma: y.statusCode, than: b })); }); q.on('error', e => xong({ ma: 0, loi: e.code })); q.end(); });
await nghi(600); x2 = await CW.dl(['xa', 'tat']);
kiem('POST /api/dung đi qua link đọc từ xa, kèm đúng khoá: 403 thân trống, máy chủ vẫn chạy', x.ma === 0 && tuXaC.ma === 403 && tuXaC.than === '' && !!(await ttC()) && x2.ma === 0, [tuXaC, x2.ra]);
x = await ttC(); k = await CW.dl(['stop']); await nghi(300);
kiem('doc-lab stop: máy chủ tự tắt khi được bảo (đường dọn dẹp của nó chạy, không bị giết), tiến trình thoát hẳn, cổng trống', k.ma === 0 && k.ra.trim() === 'Đã tắt máy chủ DOC.LAB.' && !(await ttC()) && !(await congBan(8179)) && /asked to \(POST \/api\/dung\): exiting/.test(doc(path.join(CW.duLieu, 'server.log'))) && (() => { try { process.kill(x.pid, 0); return false; } catch { return true; } })(), [k.ra + k.loi, doc(path.join(CW.duLieu, 'server.log')).split('\n').slice(-4)]);

// Nhiều máy: máy này làm máy chính. Máy chủ được giữ chạy bằng lối tắt trong thư mục Startup và lệnh doc-lab may-chu.
CW.xoaNK(); r = await CW.cai(['nhieu-may']); x = docLnk(byte(DV_C)); const gC = giuC(), ttC1 = await ttC();
kiem('cai-dat nhieu-may trên máy chính Windows: mã 0; lối tắt trong thư mục Startup chạy "doc-lab may-chu --nen"; máy chủ chạy dưới lệnh giữ chạy; cửa mở ở địa chỉ Tailscale của máy; dòng cuối nói máy này là máy chính; bản kê ghi lối tắt và nhiều máy; không qua shell',
  r.ma === 0 && !coDong(r, /^(lỗi|dừng):/) && coDong(r, `xong: lối tắt giữ máy chủ chạy từ lúc đăng nhập (${CW.gon(DV_C)})`) && coDong(r, 'xong: máy chủ được giữ chạy (doc-lab may-chu): chết thì tự bật lại') && coDong(r, /^bỏ qua: chạy từ lúc máy khởi động, chưa cần ai đăng nhập: trên Windows máy chủ được bật khi người dùng này đăng nhập/) && coDong(r, 'xong: cửa cho máy khác trong mạng Tailscale')
  && coDong(r, /^Máy này \(may-chinh-win\) là máy chính/) && x?.thamSo === `"${CW.lenhMjs}" may-chu --nen` && x.dich === CW.node && x.thuNho === true && gC > 0 && ttC1?.machines?.address === `${IP_C}:${CUA}` && (await cuaC()) === 'DOC.LAB' && dj(CW.ke).nhieuMay === true && (dj(CW.ke).tep || []).includes(DV_C) && !CW.soSpawn().some(quaShell), [r.ra + r.loi, x, gC, ttC1?.machines]);
kiem('tường lửa của Windows chưa có luật cho cửa: một dòng lưu ý với đúng một lệnh netsh, chỉ mở cổng của cửa cho địa chỉ của mạng Tailscale, chạy trong terminal quản trị; không có chữ sudo', coDong(r, /^lưu ý: tường lửa của Windows chưa có luật cho cửa \(cổng 8175\)/) && r.ra.includes(`  netsh advfirewall firewall add rule name="DOC.LAB cua may" dir=in action=allow protocol=TCP localport=${CUA} remoteip=100.64.0.0/10   (trong một terminal mở bằng "Run as administrator"`) && !r.ra.includes('sudo'), r.ra);
if (THAT) { x = lnkPS(DV_C); kiem('Windows thật: chính Windows đọc lối tắt trong thư mục Startup ra đúng chương trình và tham số "may-chu --nen"', x?.t?.toLowerCase() === CW.node.toLowerCase() && x.a === `"${CW.lenhMjs}" may-chu --nen` && x.s === 7, x); }
anh = chup(CW.nha, ANH_C); r = await CW.cai(['nhieu-may']); x = await CW.cai(['kiem']);
kiem('chạy lại nhieu-may: không đổi gì (máy chủ và lệnh giữ chạy y nguyên, không file nào bị ghi lại); kiem: lối tắt, lệnh giữ chạy và cửa đều "đã có"', r.ma === 0 && !coDong(r, /^(xong|lỗi|dừng):/) && giuC() === gC && (await ttC())?.pid === ttC1?.pid && giongAnh(chup(CW.nha, ANH_C), anh)
  && x.ma === 0 && coDong(x, `đã có: lối tắt giữ máy chủ chạy từ lúc đăng nhập (${CW.gon(DV_C)})`) && coDong(x, 'đã có: máy chủ đang được giữ chạy (doc-lab may-chu)') && coDong(x, 'đã có: cửa cho máy khác đang mở'), [r.ra, x.ra + x.loi, khacAnh(chup(CW.nha, ANH_C), anh)]);
// Máy chủ chết (bị giết): lệnh giữ chạy bật lại nó sau chừng 10 giây, và cửa mở lại.
try { process.kill(ttC1?.pid, THAT ? undefined : 'SIGKILL'); } catch { /* đã thoát */ }
x = await cho(async () => { const t = await ttC(); return t && t.pid !== ttC1?.pid ? t : null; }, 40000, 'máy chủ được bật lại').catch(() => null);
x2 = x ? await cho(async () => (await cuaC()) === 'DOC.LAB', 25000, 'cửa mở lại').catch(() => false) : false;
kiem('máy chủ bị giết: lệnh doc-lab may-chu bật lại nó (tiến trình mới), cửa mở lại, lệnh giữ chạy vẫn là tiến trình cũ, nhật ký ghi lần bật lại', !!x && x2 === true && giuC() === gC && /may-chu: máy chủ thoát với .*; bật lại sau 10 giây/.test(doc(path.join(CW.duLieu, 'server.log'))), [x?.pid, ttC1?.pid, gC, giuC(), doc(path.join(CW.duLieu, 'server.log')).split('\n').slice(-5)]);
// Một máy phụ Windows xin vào DOC.LAB của máy chính Windows, được nhận, gửi trang lên.
const PW = mayPhu('may-phu-cua-win', DIA_P, { kb: { may: [{ id: 'nWinChinhCNTRL', ten: 'may-chinh-win', os: 'windows', ip: IP_C }] } });
r = await PW.cai(['noi', 'may-chinh-win']); x = await CW.dl(['may']); x2 = await CW.dl(['may', 'cho', 'may-phu-cua-win']); const rP = await PW.cai(['noi', 'may-chinh-win']); PW.khoa();
const rP2 = await PW.goi('create_round', { project: PW.duAn, job_title: 'Trang gửi lên máy chính Windows', content: MAU() });
const mlC = (await api({ url: URL_C }, 'api/muc-luc').then(y => y.json()).catch(() => ({}))).duAn || [];
kiem('máy phụ xin vào DOC.LAB của máy chính Windows (mã 24), doc-lab may ở máy chính kê nó, doc-lab may cho nhận nó, noi chạy lại xong (mã 0), và trang máy phụ viết hiện ở máy chính dưới tên máy đó',
  r.ma === 24 && x.ma === 0 && x.ra.includes('Máy đang chờ bạn nhận: 1') && x.ra.includes('  may-phu-cua-win, windows') && x2.ma === 0 && x2.ra.startsWith('Đã nhận máy "may-phu-cua-win"') && rP.ma === 0 && rP2.ma === 0 && rP2.kq.mainMachine?.synced === true && mlC.some(d => d.may === 'may-phu-cua-win' && d.duongMay === chuan(PW.duAn)), [r.ra, x.ra, x2.ra, rP.ra + rP.loi, rP2.loi || rP2.kq, mlC.map(d => `${d.may} ${d.duongMay}`)]);
// stop tắt cả lệnh giữ chạy (máy chủ thoát với mã 0); lối tắt Startup bật lại cả hai, như lúc đăng nhập.
k = await CW.dl(['stop']); x = await cho(async () => !giuC() && !(await ttC()), 10000, 'lệnh giữ chạy thoát').catch(() => false);
kiem('doc-lab stop trên máy chính đang được giữ chạy: máy chủ tắt, và lệnh giữ chạy cũng thôi (không bật lại máy chủ vừa được bảo tắt)', k.ma === 0 && x === true && !co(path.join(CW.duLieu, 'may-chu.json')), [k.ra + k.loi, giuC()]);
if (THAT) {
  // Chạy lối tắt Startup như Explorer chạy nó lúc đăng nhập (ShellExecute), với môi trường của máy giả.
  x = spawnSync(PS, ['-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from('Start-Process -FilePath $env:DL_LNK', 'utf16le').toString('base64')], { env: { ...CW.env, PATH: [...CW.duong.filter(d => d !== CW.binShell), SYS32].join(path.delimiter), COMSPEC: CMD, DL_LNK: DV_C }, encoding: 'utf8', timeout: 60000, windowsHide: true });
  x2 = await cho(async () => giuC() && (await ttC()), 30000, 'máy chủ bật từ lối tắt Startup').catch(() => null);
  kiem('Windows thật: mở lối tắt trong thư mục Startup (ShellExecute, như lúc đăng nhập) thì máy chủ chạy dưới lệnh giữ chạy, và cửa mở', x.status === 0 && !!x2 && (await cho(async () => (await cuaC()) === 'DOC.LAB', 25000, 'cửa').catch(() => false)) === true, [x.status, x.stderr, x2]);
} else { k = await CW.dl(['may-chu', '--nen']); kiem('doc-lab may-chu --nen: trả lời ngay, máy chủ chạy ngầm dưới lệnh giữ chạy', k.ma === 0 && /được giữ chạy ngầm/.test(k.ra) && giuC() > 0 && !!(await ttC()), k.ra + k.loi); }
// Đọc từ xa qua Tailscale trên máy chính Windows (Funnel giả; DNS công khai giả không biết tên máy, nên chưa kiểm được từ ngoài)
const dns = http.createServer((q, s) => { s.setHeader('Content-Type', 'application/dns-json'); s.end(JSON.stringify({ Status: 0, Answer: [] })); });
await new Promise(xong => dns.listen(0, '127.0.0.1', xong)); donDep.push(() => { dns.close(); dns.closeAllConnections(); });
const DOH = { DOCLAB_THU_DOH: `http://127.0.0.1:${dns.address().port}/dns` };
CW.kichBan({ ...CW.kb, funnel: 'can-quyen' }); r = await CW.cai(['tailscale'], DOH);
kiem('cai-dat tailscale trên Windows, Funnel cần quyền quản trị: mã 14, in đúng một lệnh tailscale để chạy trong terminal "Run as administrator", không có chữ sudo', r.ma === 14 && r.ra.includes('\n  tailscale funnel --bg 8179   (trong một terminal mở bằng "Run as administrator"') && !r.ra.includes('sudo'), r.ra + r.loi);
CW.kichBan(CW.kb); r = await CW.cai(['tailscale'], DOH); x = dong(r);
kiem('cai-dat tailscale trên máy chính Windows: mã 0; Funnel nối tới cổng của app, lệnh giữ máy chủ chạy "đã có", địa chỉ cố định được đặt; chưa kiểm được từ ngoài (DNS giả); hai dòng cuối là link có khoá và lời dặn; bản kê ghi đọc từ xa',
  r.ma === 0 && coDong(r, `xong: Funnel nối https://${HG_C} tới cổng 8179 của app`) && coDong(r, 'đã có: máy chủ được giữ chạy (doc-lab may-chu): chết thì tự bật lại') && coDong(r, `xong: địa chỉ cố định ${HG_C}`) && coDong(r, /^lưu ý: chưa kiểm được từ ngoài: DNS công khai chưa có địa chỉ/) && new RegExp(`^https://${rx(HG_C)}/\\?k=[\\w-]{20,}$`).test(x.at(-2)) && x.at(-1).startsWith('Địa chỉ cố định') && dj(CW.ke).xa === true, r.ra.replace(/k=[\w-]+/g, 'k=…') + r.loi);
// Gỡ máy chính Windows
CW.xoaNK(); r = await goiVo(THAT ? 'cmd' : 'mjs', CW, ['cai-dat', 'go']); await nghi(500);
kiem(`go trên máy chính Windows, gọi qua lệnh doc-lab đã cài (${THAT ? 'doc-lab.cmd trong cmd.exe' : 'node và doc-lab.mjs'}): mã 0; lối tắt Startup, máy chủ cùng lệnh giữ chạy, đăng ký MCP, ba file của lệnh, lối tắt menu Start, skill và bản kê đều được gỡ; nhắc gỡ Funnel bằng lệnh cho terminal quản trị`,
  r.ma === 0 && !coDong(r, /^lỗi:/) && coDong(r, `xong: gỡ lối tắt giữ máy chủ chạy từ lúc đăng nhập (${CW.gon(DV_C)})`) && coDong(r, 'xong: gỡ máy chủ DOC.LAB đang chạy (tắt nó)') && coDong(r, `xong: gỡ ${CW.gon(MUC_C)}`) && coDong(r, new RegExp(`^lưu ý: Tailscale vẫn nối https://${rx(HG_C)} tới cổng 8179 của máy này\\. Gỡ nó cần quyền quản trị; chạy: tailscale funnel --https=443 off   \\(trong một terminal`))
  && [DV_C, MUC_C, CW.lenhMjs, CW.lenhCmd, CW.lenhSh, CW.ke].every(f => !co(f)) && !dangKy(path.join(CW.nha, '.claude.json')) && !giuC() && !(await ttC()) && !(await congBan(8179)) && !CW.soSpawn().some(quaShell), [r.ma, r.ra + r.loi]);
r = await PW.cai(['go']); kiem('gỡ máy phụ của máy chính Windows: mã 0', r.ma === 0, r.ra + r.loi);

/* ═════ kết: tắt máy chính, rồi những điều phải đúng với cả bộ ═════ */
moc('kết');
for (const m of cacMay) m.xoaNK();
await tatMC();
for (const f of donDep) await f();
const moiChu = tatCaRa.join('\n') + tatCaNK.join('\n') + JSON.stringify(soDay) + JSON.stringify(nkDay);
kiem('không lời nào của bộ cài, của lệnh doc-lab, của công cụ, không tham số của lệnh nào, và không dòng nhật ký nào của máy chính có khoá của một máy', cacKhoa.size >= 1 && [...cacKhoa].every(k => !moiChu.includes(k)), cacKhoa.size);
kiem('trong cả bộ, không tiến trình nào của bộ cài hay của app chạy một shell, và không có gì do một cái tên hay một đường dẫn chạy thành lệnh: không thư mục BI-CHEN nào được tạo ra', soDay.length > 50 && !soDay.some(quaShell) && !nkDay.some(g => ['cmd', 'powershell', 'pwsh'].includes(g.ten)) && !fs.readdirSync(goc, { recursive: true }).some(t => path.basename(String(t)).startsWith('BI-CHEN')) && !fs.readdirSync(GOC).some(t => t.startsWith('BI-CHEN')), soDay.filter(quaShell).slice(0, 5));
kiem('máy chính chạy suốt bộ thử mà không báo lỗi nào của chính nó', tatCaNK.length >= 1 && !/machines: error|TypeError|ReferenceError|UnhandledPromiseRejection/.test(tatCaNK.join('\n')), tatCaNK.join('\n').split('\n').filter(d => /error|Error/.test(d)).slice(0, 5));
kiem('bản cài thật trên máy này không bị đụng tới', dauThat() === thatTruoc, [thatTruoc, dauThat()]);
if (THAT) { x = await conChay(); kiem('Windows thật, cuối bộ: không tiến trình nào chạy từ thư mục thử còn sống; bộ cài, lệnh doc-lab, công cụ và máy chủ MCP đều đã thoát, không để lại gì chạy ngầm', x.length === 0, x); }
if (THAT) { moc('hết'); ghiChu(`số giây của từng phần: ${mocGio.slice(0, -1).map(([so, luc], i) => `${so}: ${Math.round((mocGio[i + 1][1] - luc) / 1000)}`).join(' · ')}`); }
const ma = ket();
if (ma === 0) donThuMuc(); else console.log(`  (thư mục thử được giữ lại để xem: ${goc})`);
process.exit(ma);
