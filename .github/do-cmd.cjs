// Đo trên máy thử: một file .cmd kết thúc theo từng cách thì mã thoát của Node có đi qua không, và cmd.exe có lời lỗi nào không khi
// file tự bị xoá trong lúc đang chạy (như lúc doc-lab cai-dat go xoá doc-lab.cmd). Kết quả ghi vào kq/do-cmd.log. Chỉ để đo.
const { spawnSync } = require('node:child_process'), fs = require('node:fs'), path = require('node:path');
const KQ = path.join(process.env.RUNNER_TEMP, 'kq'), D = path.join(process.env.RUNNER_TEMP, 'do cmd & co');
fs.mkdirSync(KQ, { recursive: true }); fs.mkdirSync(D, { recursive: true });
const SYS = path.join(process.env.SystemRoot, 'System32'), CMD = path.join(SYS, 'cmd.exe'), PS = path.join(SYS, 'WindowsPowerShell', 'v1.0', 'powershell.exe');
fs.writeFileSync(path.join(D, 't.mjs'), "import fs from 'node:fs';\nif (process.argv[2] === 'xoa') fs.rmSync(process.argv[3]);\nconsole.log('node: ' + process.argv.slice(2).length + ' tham so');\nprocess.exit(7);\n");
const DAU = ['@echo off', 'setlocal', `set "N=${process.execPath}"`];
const KIEU = { A: ['(goto) 2>nul & "%N%" "%~dp0t.mjs" %*'], B: ['"%N%" "%~dp0t.mjs" %* & exit /b'], C: ['"%N%" "%~dp0t.mjs" %*', 'exit /b %ERRORLEVEL%'], D: ['"%N%" "%~dp0t.mjs" %*'], E: ['"%N%" "%~dp0t.mjs" %* & call exit /b %%ERRORLEVEL%%'] };
const ra = [];
for (const [k, cuoi] of Object.entries(KIEU)) for (const viec of ['thuong', 'xoa']) {
  const f = path.join(D, `kieu-${k}.cmd`), g = path.join(D, `goi-${k}.cmd`), dat = () => fs.writeFileSync(f, [...DAU, ...cuoi, ''].join('\r\n')), ts = viec === 'xoa' ? `xoa "${f}"` : 'thuong "a b"';
  const ghi = (ai, r) => ra.push(`${k} (${cuoi.join(' ⏎ ')}) · ${ai} · ${viec}: mã ${r.status}, ra ${JSON.stringify((r.stdout || '').trim())}, lỗi ${JSON.stringify((r.stderr || '').trim().slice(0, 200))}, file còn: ${fs.existsSync(f)}`);
  dat(); ghi('cmd /c', spawnSync(CMD, ['/d', '/s', '/c', `""${f}" ${ts}"`], { encoding: 'utf8', windowsVerbatimArguments: true, timeout: 60000 }));
  dat(); ghi('PowerShell', spawnSync(PS, ['-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from(`& "${f}" ${ts.replace(/"/g, "'")}; exit $LASTEXITCODE`, 'utf16le').toString('base64')], { encoding: 'utf8', timeout: 60000 }));
  dat(); fs.writeFileSync(g, ['@echo off', `call "${f}" ${ts}`, 'echo sau call: %ERRORLEVEL%', 'exit /b %ERRORLEVEL%', ''].join('\r\n'));
  ghi('call từ file .cmd khác', spawnSync(CMD, ['/d', '/s', '/c', `""${g}""`], { encoding: 'utf8', windowsVerbatimArguments: true, timeout: 60000 }));
}
fs.writeFileSync(path.join(KQ, 'do-cmd.log'), ra.join('\n') + '\n');
console.log(ra.join('\n'));
