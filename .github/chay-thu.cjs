// Chạy một bộ thử trên máy thử của GitHub và ghi nhật ký của nó vào thư mục kq:  node .github/chay-thu.cjs <nhãn> <bộ> [tham số của bộ…]
// File này chỉ nằm trên các nhánh thu-windows/...
const { spawnSync } = require('node:child_process'), fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const [nhan, bo, ...thamSo] = process.argv.slice(2), KQ = path.join(process.env.RUNNER_TEMP, 'kq');
fs.mkdirSync(KQ, { recursive: true });
const lenh = (c, a) => { const r = spawnSync(c, a, { encoding: 'utf8', timeout: 20000 }); return ((r.stdout || '') + (r.stderr || '')).trim().split('\n')[0] || (r.error ? r.error.message : ''); };
const tepMay = path.join(KQ, 'may.txt');
if (!fs.existsSync(tepMay)) fs.writeFileSync(tepMay, [`commit ${process.env.GITHUB_SHA}`, `nhánh ${process.env.GITHUB_REF_NAME}`, `hệ ${os.type()} ${os.release()} ${os.arch()}`, `git ${lenh('git', ['--version'])}`].join('\n') + '\n');
if (!fs.readFileSync(tepMay, 'utf8').includes(`${nhan}: node`)) fs.appendFileSync(tepMay, `${nhan}: node ${process.version}\n`);
const t = Date.now(), r = spawnSync(process.execPath, [`cong-cu/${bo}.mjs`, ...thamSo], { encoding: 'utf8', timeout: 900000, maxBuffer: 64 << 20, killSignal: 'SIGKILL' });
const ra = (r.stdout || '') + (r.stderr ? '\n--- stderr ---\n' + r.stderr : '') + (r.error ? `\n--- ${r.error.message} ---\n` : '');
fs.writeFileSync(path.join(KQ, `${bo}.${nhan}.log`), ra);
const cuoi = (r.stdout || '').trim().split('\n').filter(d => /^(ĐẠT|HỎNG \d)/.test(d)).pop() || '(không có dòng tổng kết)';
const dong = `${nhan} · ${bo}: mã thoát ${r.status ?? 'không có (bị dừng sau 15 phút)'}, ${Math.round((Date.now() - t) / 1000)} giây · ${cuoi}`;
fs.appendFileSync(path.join(KQ, 'tom-tat.txt'), dong + '\n');
console.log(dong);
