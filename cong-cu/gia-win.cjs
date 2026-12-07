// Nạp trước vào mọi tiến trình Node của một máy Windows giả (cong-cu/chung.mjs, mayWin), qua biến NODE_OPTIONS. Làm hai việc.
//
// 1) Lệnh giả trên Windows. Ở đó không có file lệnh #!/bin/sh, và bộ cài không chạy file .cmd, nên một lệnh giả là một bản node.exe
//    mang tên lệnh đó (tailscale.exe, cmd.exe…). File này thấy mình đang chạy dưới một cái tên không phải node thì không để Node làm
//    gì nữa: nó chạy cong-cu/lenh-gia.mjs với tên lệnh và các tham số, rồi thoát với mã của lệnh giả. Node đọc tham số đầu như đường dẫn
//    của một file cần chạy và đổi nó thành đường dẫn tuyệt đối, nên tham số đầu chỉ còn giữ được phần tên (status, ip, whois, mcp): lệnh
//    nào cần nguyên tham số đầu thì không giả được theo cách này.
// 2) Sổ các tiến trình con. Khi biến GIA_SPAWN có tên một file, mọi lần một tiến trình Node của máy giả chạy một tiến trình con được
//    ghi vào đó một dòng { ham, tep, ts, shell }: phép thử xem lại rằng không lần nào qua shell, và không lần nào chạy cmd.exe,
//    PowerShell hay một file .cmd, .bat. Khi có thêm GIA_KHONG_MO, lệnh mở trình duyệt của Windows (rundll32.exe) và các trình duyệt
//    họ Chromium (chrome.exe, msedge.exe, brave.exe: cửa sổ app của máy chính) được ghi vào sổ mà không chạy thật: phép thử đọc đúng
//    tham số chúng sẽ nhận, và không trình duyệt nào mở ra trên máy thử.
const path = require('node:path'), fs = require('node:fs'), cp = require('node:child_process');
const ten = path.basename(process.execPath).replace(/\.exe$/i, '').toLowerCase();
if (ten !== 'node' && process.env.GIA_NODE) {
  const [dau, ...con] = process.argv.slice(1);
  const r = cp.spawnSync(process.env.GIA_NODE, [path.join(__dirname, 'lenh-gia.mjs'), ten, ...(dau === undefined ? [] : [path.basename(dau)]), ...con], { stdio: 'inherit', env: { ...process.env, NODE_OPTIONS: '' }, windowsHide: true });
  process.exit(r.status ?? 1);
}
const SO = process.env.GIA_SPAWN;
if (SO) {
  for (const ham of ['spawn', 'spawnSync', 'execFile', 'execFileSync', 'exec', 'execSync', 'fork']) {
    const goc = cp[ham];
    cp[ham] = function (...a) {
      const tuy = a.slice(1).find(o => o && typeof o === 'object' && !Array.isArray(o)) || {};
      try { fs.appendFileSync(SO, JSON.stringify({ ham, tep: String(a[0]), ts: Array.isArray(a[1]) ? a[1].map(String) : [], shell: tuy.shell ? String(tuy.shell) : undefined, an: tuy.windowsHide === true }) + '\n'); } catch { /* sổ không ghi được: phép thử sẽ thấy sổ thiếu */ }
      if (ham === 'spawn' && process.env.GIA_KHONG_MO && /[\\/](rundll32|chrome|msedge|brave)\.exe$/i.test(String(a[0]))) { const gia = new (require('node:events'))(); gia.unref = () => {}; gia.pid = 0; return gia; }
      return goc.apply(this, a);
    };
  }
  require('node:module').syncBuiltinESMExports();
}
