// Đột biến trên máy thử: sửa một chỗ của mã, chạy bộ máy phụ Windows, ghi phép thử nào hỏng, rồi trả file về như cũ. Mỗi đột biến
// là một điều bản này thêm cho Windows; đột biến nào không làm hỏng phép thử nào thì phép thử chưa giữ được điều đó.
// Kết quả ghi vào kq/dot-bien.log. File này chỉ nằm trên các nhánh thu-windows/...
//   node .github/dot-bien.cjs [nhãn] [mẫu lọc tên đột biến]   có nhãn khác node22 thì kết quả ghi vào kq/dot-bien.<nhãn>.log
const { spawnSync } = require('node:child_process'), fs = require('node:fs'), path = require('node:path');
const [NHAN = 'node22', LOC = ''] = process.argv.slice(2);
const KQ = path.join(process.env.RUNNER_TEMP, 'kq'), LOG = path.join(KQ, NHAN === 'node22' ? 'dot-bien.log' : `dot-bien.${NHAN}.log`);
fs.mkdirSync(KQ, { recursive: true });
const CU_DOI_TEN = ["try { await kienTri(() => fsp.rename(tmp, file)); }", "try { await fsp.rename(tmp, file); }"], CU_KHOA = ["if (e.code !== 'EEXIST' && !lai(e)) throw e;", "if (e.code !== 'EEXIST') throw e;"], CU_NHA = ["try { return await fn(); } finally { await kienTri(() => fsp.rm(lock, { force: true })); }", "try { return await fn(); } finally { await fsp.rm(lock, { force: true }); }"];
const TAT_CA = [
  ['app: đường dẫn dự án không được đưa về một cách viết', [['app/store.mjs', "  if (WIN) { try { p = fs.realpathSync.native(p); } catch { p = p.replace(/^[a-z]:/, o => o.toUpperCase()); } }", "  if (false) { p = String(p); }"]]],
  ['app: không hiểu đường dẫn kiểu Git Bash (/c/…)', [['app/store.mjs', "  const m = WIN && typeof p === 'string' ? /^\\/([A-Za-z])(\\/.*)?$/.exec(p) : null;", "  const m = null;"]]],
  ['kho: bỏ cả ba chỗ thử lại khi Windows báo bận, như bản 0.4.2', [['app/store.mjs', ...CU_DOI_TEN], ['app/store.mjs', ...CU_KHOA], ['app/store.mjs', ...CU_NHA]]],
  ['kho: chỉ bỏ thử lại lúc đổi tên file', [['app/store.mjs', ...CU_DOI_TEN]]],
  // Chỉ với Node 20: từ Node 22, tên của một file đã xoá mất ngay, nên tình huống này không dựng được và không phép thử nào hỏng.
  ['kho: chỉ bỏ việc coi "không được phép" là khoá đang bị giữ', [['app/store.mjs', ...CU_KHOA]], 'node20'],
  ['kho: chỉ bỏ thử lại lúc nhả khoá', [['app/store.mjs', ...CU_NHA]]],
  ['app: mở địa chỉ bằng cmd /c start như bản 0.4.2', [['app/tools.mjs', "  return [path.win32.join(env.SystemRoot || env.windir || 'C:\\\\Windows', 'System32', 'rundll32.exe'), ['url.dll,FileProtocolHandler', url]];", "  return ['cmd', ['/c', 'start', '', url]];"]]],
  ['bộ cài: file doc-lab.cmd thoát ở một dòng riêng', [['cai-dat.mjs', "'(goto) 2>nul & \"%DL_NODE%\" \"%~dp0doc-lab.mjs\" %*', '']", "'\"%DL_NODE%\" \"%~dp0doc-lab.mjs\" %*', 'exit /b %ERRORLEVEL%', '']"]]],
  ['bộ cài: file doc-lab.cmd gọi Node rồi exit /b trên cùng dòng', [['cai-dat.mjs', "'(goto) 2>nul & \"%DL_NODE%\" \"%~dp0doc-lab.mjs\" %*', '']", "'\"%DL_NODE%\" \"%~dp0doc-lab.mjs\" %* & exit /b', '']"]]],
  ['bộ cài: file doc-lab.cmd gọi node bằng tên trần, không tìm trong PATH', [['cai-dat.mjs', "'for %%I in (node.exe) do set \"DL_NODE=%%~$PATH:I\"'", "'set \"DL_NODE=node\"'"]]],
  ['bộ cài: không thử lại khi thay một file đang bị chương trình khác mở', [['cai-dat.mjs', "if (process.platform !== 'win32' || !['EPERM', 'EACCES', 'EBUSY'].includes(e.code) || i >= 25) throw e;", "if (true) throw e;"]]],
  ['bộ cài: go không thử lại khi xoá một file đang bị chương trình khác mở', [['cai-dat.mjs', "...(WIN ? { maxRetries: 10, retryDelay: 100 } : {})", "...{}"]]],
  ['bộ cài: để file tạm nằm lại khi không thay được file', [['cai-dat.mjs', "try { fs.rmSync(tam, { force: true }); } catch { /* lỗi của việc đổi tên mới là lỗi cần báo */ } throw e; }", "throw e; }"]]],
  ['bộ cài: ghi file giữ khoá như trên Linux, không xem danh sách quyền', [['cai-dat.mjs', "() => (WIN ? ghiKin(P.TEP, JSON.stringify(c, null, 1) + '\\n') : ghi(P.TEP, JSON.stringify(c, null, 1) + '\\n', 0o600)));", "() => ghi(P.TEP, JSON.stringify(c, null, 1) + '\\n', 0o600));"]]],
  ['bộ cài: không nhận ra tài khoản Administrator có sẵn (LA)', [['cai-dat.mjs', "...(/-500$/.test(sid) ? ['LA'] : [])", "...[]"]]],
  ['bộ cài: chạy thẳng file claude.cmd', [['cai-dat.mjs', "if (!f || !WIN || !/\\.(cmd|bat)$/i.test(f)) return f ? [f] : null;", "if (f) return [f]; if (!f) return null;"]]],
  ['bộ cài: đăng ký MCP bằng file doc-lab.cmd', [['cai-dat.mjs', "const MCP_DONG = WIN ? [TL.node, LENH_MJS, 'mcp'] : [LENH, 'mcp']", "const MCP_DONG = WIN ? [LENH_CMD, 'mcp'] : [LENH, 'mcp']"]]],
  ['bộ cài: đường dẫn in ra nằm trong dấu nháy đơn', [['cai-dat.mjs', "/[$`\"]/.test(d) ? q(d) : `\"${d}\"`; };", "q(d); };"]]],
  ['app: open_viewer trên máy Windows cài kiểu máy phụ mà chưa nối vẫn bật máy chủ', [['app/tools.mjs', "    if (process.platform === 'win32' && !process.env.DOCLAB_LAUNCH && kieuPhu() && !(await viewer())) throw", "    if (false) throw"]]],
  // Máy chính chạy Windows (mục 18 của bộ thử).
  ['may-chinh: cửa tìm lệnh tên "tailscale" như trên Linux', [['app/may.mjs', "WIN ? 'tailscale.exe' : 'tailscale'", "'tailscale'"]]],
  ['may-chinh: open_viewer trên Windows không chạy lệnh doc-lab', [['app/tools.mjs', "if (process.platform === 'win32') { const f = [", "if (process.platform === 'win32') { return null; const f = ["]]],
  ['may-chinh: open_viewer từ chối mọi máy Windows không có máy chủ đang chạy', [['app/tools.mjs', "kieuPhu() && !(await viewer())) throw", "!(await viewer())) throw"]]],
  ['may-chinh: lối tắt không có danh sách ID của Shell', [['app/loi-tat.mjs', "  const ds = dsID(dich);", "  const ds = null;"]]],
  ['may-chinh: cửa sổ trình duyệt bị ẩn', [['app/khoi-dong.mjs', "'--disable-popup-blocking'], APP_LOG, false);", "'--disable-popup-blocking'], APP_LOG, true);"]]],
  ['may-chinh: stop giết máy chủ thay vì bảo nó tự tắt', [['app/khoi-dong.mjs', 'const r = await fetch(`${URL_}api/dung`', 'const r = 0 && await fetch(`${URL_}api/dung`']]],
  ['may-chinh: may-chu không bật lại máy chủ khi nó chết', [['app/khoi-dong.mjs', 'if (ma === 0) { bo(); return 0; }', 'if (true) { bo(); return 0; }']]],
  ['may-chinh: lối tắt mở cửa sổ thường', [['cai-dat.mjs', 'moTa, thuNho: true });', 'moTa, thuNho: false });']]],
  ['lệnh doc-lab gui để lại một tiến trình chạy ngầm sau khi xong việc', [['bin/doc-lab.mjs', "const TEP_NAY = fileURLToPath(import.meta.url), DIR = path.resolve(path.dirname(TEP_NAY), '..'), lenh = process.argv[2];", "const TEP_NAY = fileURLToPath(import.meta.url), DIR = path.resolve(path.dirname(TEP_NAY), '..'), lenh = process.argv[2];\nif (lenh === 'gui') (await import('node:child_process')).spawn(process.execPath, ['-e', 'setTimeout(() => {}, 150000)'], { detached: true, stdio: 'ignore', windowsHide: true, env: { ...process.env, NODE_OPTIONS: '' } }).unref();"]]],
];
// Giữa hai lượt: tắt thứ còn nghe ở ba cổng của bộ thử, và mọi tiến trình còn chạy từ thư mục thử (một đột biến có thể để lại chúng).
const GOC_THU = path.join(require('node:os').homedir(), 'DataRam', 'doc-lab-thu') + path.sep;
const don = () => spawnSync('powershell', ['-NoProfile', '-NonInteractive', '-Command', 'Get-NetTCPConnection -LocalPort 8169,8175,8179 -State Listen -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }; Get-Process | Where-Object { $_.Path -and $_.Path.StartsWith($env:DL_GOC, [System.StringComparison]::OrdinalIgnoreCase) } | Stop-Process -Force -ErrorAction SilentlyContinue'], { timeout: 60000, env: { ...process.env, DL_GOC: GOC_THU } });
const DB = TAT_CA.filter(d => (!LOC || new RegExp(LOC).test(d[0])) && (!d[2] || d[2] === NHAN));
const ra = []; let khongBat = 0;
for (const [ten, doi] of DB) {
  const goc = new Map(); let ap = true;
  for (const [tep, tu, den] of doi) { if (!goc.has(tep)) goc.set(tep, fs.readFileSync(tep, 'utf8')); const c = fs.readFileSync(tep, 'utf8'); if (c.split(tu).length !== 2) { ap = false; break; } fs.writeFileSync(tep, c.replace(tu, den)); }
  let dong;
  if (!ap) { dong = `${ten}: KHÔNG ÁP ĐƯỢC`; khongBat++; }
  else {
    don();
    const t = Date.now(), r = spawnSync(process.execPath, ['cong-cu/thu-windows.mjs'], { encoding: 'utf8', timeout: 300000, maxBuffer: 64 << 20, killSignal: 'SIGKILL' });
    // Tên của từng phép thử hỏng; với ba phép thử hỏng đầu tiên, thêm đoạn đầu của phần chi tiết (dữ liệu giả của bộ thử).
    const hong = (r.stdout || '').split('\n').filter(d => d.startsWith('  HỎNG: ')).map((d, i) => { const [ten1, ...ct] = d.slice(8).split(' → '); return ten1.slice(0, 150) + (i < 3 && ct.length ? `\n          ↳ ${ct.join(' → ').slice(0, 320)}` : ''); }), cuoi = (r.stdout || '').trim().split('\n').filter(d => /^(ĐẠT|HỎNG \d)/.test(d)).pop() || '(không có dòng tổng kết)';
    if (r.status === 0) khongBat++;
    dong = `${ten}: ${r.status === 0 ? 'KHÔNG PHÉP THỬ NÀO HỎNG' : `mã ${r.status ?? 'không có (quá 5 phút)'}`}, ${Math.round((Date.now() - t) / 1000)} giây · ${cuoi}\n${hong.map(h => `      · ${h}`).join('\n')}`;
  }
  for (const [tep, c] of goc) fs.writeFileSync(tep, c);
  ra.push(dong); console.log(dong); fs.writeFileSync(LOG, ra.join('\n') + '\n');
}
don();
fs.appendFileSync(path.join(KQ, 'tom-tat.txt'), `đột biến (${NHAN}, node ${process.version}) · ${DB.length} đột biến, ${khongBat} cái không bị bắt (xem ${path.basename(LOG)})\n`);
