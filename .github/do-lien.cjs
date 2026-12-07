// Đo trên máy thử: Node đang chạy có xoá được một tên thứ hai (hard link) của chính file node.exe của nó không; của một bản sao
// node.exe thì sao, kể cả khi một tiến trình còn chạy từ bản sao đó. Kết quả nối vào kq/do-lien.log. Chỉ để đo.
// File này chỉ nằm trên các nhánh thu-windows/...
const { spawn } = require('node:child_process'), fs = require('node:fs'), path = require('node:path');
// Thư mục đo nằm cùng ổ đĩa với node.exe (thư mục nhà): một tên thứ hai không đặt được sang ổ đĩa khác, mà RUNNER_TEMP nằm ở ổ khác.
const nhan = process.argv[2], KQ = path.join(process.env.RUNNER_TEMP, 'kq'), D = path.join(require('node:os').homedir(), 'DataRam', `do-lien-${nhan}`);
fs.mkdirSync(KQ, { recursive: true }); fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true });
const thu = viec => { try { viec(); return 'được'; } catch (e) { return `không (${e.code})`; } };
const ra = [], ket = () => { const chu = ra.map(d => `${nhan} (node ${process.version}) · ${d}`).join('\n') + '\n'; fs.appendFileSync(path.join(KQ, 'do-lien.log'), chu); console.log(chu); };
process.on('uncaughtException', e => { ra.push(`HỎNG giữa chừng: ${e.code || ''} ${e.message}`); ket(); process.exit(0); });
const a = path.join(D, 'ten-hai-cua-node-dang-chay.exe'); fs.linkSync(process.execPath, a);
ra.push(`xoá một tên thứ hai của chính node.exe đang chạy: ${thu(() => fs.unlinkSync(a))}`);
const b = path.join(D, 'ban-sao.exe'), c1 = path.join(D, 'ten-hai-1.exe'), c2 = path.join(D, 'ten-hai-2.exe'), c3 = path.join(D, 'ten-hai-3.exe');
fs.copyFileSync(process.execPath, b); for (const c of [c1, c2, c3]) fs.linkSync(b, c);
ra.push(`xoá một tên thứ hai của một bản sao node.exe khi không tiến trình nào chạy từ bản sao: ${thu(() => fs.unlinkSync(c1))}`);
const p = spawn(c2, ['-e', 'setTimeout(() => {}, 30000)'], { stdio: 'ignore' });
p.on('error', e => { ra.push(`không chạy được tên thứ hai số 2: ${e.message}`); ket(); process.exit(0); });
setTimeout(() => {
  ra.push(`một tiến trình đang chạy từ tên số 2 của bản sao; xoá tên số 3: ${thu(() => fs.unlinkSync(c3))}`);
  ra.push(`xoá chính tên số 2, tên mà tiến trình đó chạy từ: ${thu(() => fs.unlinkSync(c2))}`);
  ra.push(`xoá bản sao, tên cuối cùng còn lại nếu các tên kia đã xoá được: ${thu(() => fs.unlinkSync(b))}`);
  ra.push(`fs.rmSync cả thư mục trong lúc tiến trình đó còn chạy: ${thu(() => fs.rmSync(D, { recursive: true, force: true, maxRetries: 2, retryDelay: 100 }))}; thư mục còn: ${fs.existsSync(D)}`);
  p.on('close', () => { ra.push(`sau khi tiến trình đó thoát, fs.rmSync cả thư mục: ${thu(() => fs.rmSync(D, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }))}; thư mục còn: ${fs.existsSync(D)}`); ket(); });
  p.kill();
}, 3000);
