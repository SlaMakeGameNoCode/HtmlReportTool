// Đo: lệnh hook mà bộ cài ghi vào settings.json trên Windows (Node và app/cho-gui.mjs, đường dẫn viết bằng "/") có chạy được qua
// Git Bash và qua cmd.exe không, hai shell mà Claude Code có thể dùng cho hook. File này chỉ nằm trên các nhánh thu-windows/...
const { spawnSync } = require('node:child_process'), fs = require('node:fs'), path = require('node:path');
const KQ = path.join(process.env.RUNNER_TEMP, 'kq'); fs.mkdirSync(KQ, { recursive: true });
const q = s => `'${String(s).replace(/'/g, `'\\''`)}'`;
const qw = f => { const d = String(f).replace(/\\/g, '/'); return /^[\w.:/~@+=,-]+$/.test(d) ? d : /[$`"]/.test(d) ? q(d) : `"${d}"`; };
const lenh = `${qw(process.execPath)} ${qw(path.join(process.cwd(), 'app', 'cho-gui.mjs'))}`;
const vao = JSON.stringify({ session_id: '11111111-2222-4333-8444-555555555555', hook_event_name: 'Stop' }) + '\n';
const ra = [`lệnh hook: ${lenh}`];
for (const [ten, c, a] of [['Git Bash', 'bash', ['-c', lenh]], ['cmd.exe', 'cmd.exe', ['/d', '/s', '/c', `"${lenh}"`]]]) {
  const r = spawnSync(c, a, { input: vao, encoding: 'utf8', timeout: 30000, windowsVerbatimArguments: c === 'cmd.exe' });
  ra.push(`${ten}: mã thoát ${r.status}${r.error ? ' lỗi ' + r.error.message : ''}; stderr: ${(r.stderr || '').trim().slice(0, 300) || '(trống)'}`);
}
// Cùng lệnh, chương trình không tồn tại: để thấy shell báo lỗi thế nào (đối chứng: mã 0 ở trên là do cho-gui chạy thật).
const sai = lenh.replace('cho-gui.mjs', 'khong-co.mjs');
const r = spawnSync('bash', ['-c', sai], { input: vao, encoding: 'utf8', timeout: 30000 });
ra.push(`đối chứng (file không có), Git Bash: mã thoát ${r.status}`);
fs.writeFileSync(path.join(KQ, 'do-hook.txt'), ra.join('\n') + '\n');
fs.appendFileSync(path.join(KQ, 'tom-tat.txt'), 'do-hook · ' + ra.slice(1).join(' · ').replace(/\n/g, ' ') + '\n');
console.log(ra.join('\n'));
