#!/usr/bin/env node
// DOC.LAB: lệnh doc-lab viết bằng Node, cho máy không chạy được file lệnh bin/doc-lab: máy Windows. Ở đó DOC.LAB mới chạy kiểu
// máy phụ: máy chỉ có công cụ cho AI, trang AI viết đi lên DOC.LAB của máy chính (README.md, mục "Nhiều máy, một DOC.LAB").
//   doc-lab status          máy chính có trả lời không, và đã nhận máy này chưa
//   doc-lab gui             gửi lên máy chính các trang chưa lên, lấy câu trả lời mới về
//   doc-lab mcp             chạy máy chủ MCP qua stdio (dòng lệnh để đăng ký với Claude Code, Codex...)
//   doc-lab goi <tool> ...  gọi một công cụ từ dòng lệnh, cho AI không dùng MCP (doc-lab goi: xem danh sách). Trong PowerShell và
//                           cmd, đưa tham số bằng một file: doc-lab goi <tool> --tep <file.json>
//   doc-lab cai-dat ...     chạy bộ cài của app này (cai-dat.mjs): noi <tên máy chính> là cài hoặc cập nhật máy phụ, kiem là kiểm
//                           bản đã cài, go là gỡ; thêm --xem để chỉ xem việc sẽ làm. Mọi tham số: doc-lab cai-dat --help
// Các lệnh khác của doc-lab (mở cửa sổ app, xa, may, stop...) cần máy chủ của app, thứ chưa chạy trên Windows: chúng được trả lời
// bằng một câu nói rõ điều đó.
// File này không mang thiết lập riêng của máy nào: thiết lập đến qua biến môi trường, do lệnh bộ cài sinh ra đặt (cai-dat.mjs).
// DOCLAB_ROOTS là các thư mục dự án được nằm, cách nhau như PATH. Không đặt thì dự án nằm trong thư mục nhà.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const TEP_NAY = fileURLToPath(import.meta.url), DIR = path.resolve(path.dirname(TEP_NAY), '..'), lenh = process.argv[2];
// Mỗi phần của app tự đọc tham số của nó từ process.argv: bỏ `bo` tham số đầu (tên lệnh) rồi nạp phần đó ngay trong tiến trình này.
const nap = (tep, bo = 0) => { process.argv.splice(2, bo); return import(pathToFileURL(path.join(DIR, tep)).href); };

if (lenh === '-h' || lenh === '--help') {   // lời đầu file này, từ dòng 2 tới hết khối chú thích
  const d = fs.readFileSync(TEP_NAY, 'utf8').split(/\r?\n/).slice(1);
  console.log(d.slice(0, d.findIndex(x => !x.startsWith('//'))).map(x => x.replace(/^\/\/ ?/, '')).join('\n'));
} else if (lenh === 'mcp') await nap('app/mcp.mjs', 1);
else if (lenh === 'goi') await nap('app/cli.mjs', 1);
else if (lenh === 'cai-dat') await nap('cai-dat.mjs', 1);
else {
  // Mọi lệnh còn lại hỏi tới máy chính. Máy chưa nối với máy chính nào (bộ cài chưa chạy xong lệnh noi) thì nói điều đó.
  const { DATA } = await import(pathToFileURL(path.join(DIR, 'app', 'store.mjs')).href), tepNoi = path.join(DATA, 'may-chinh.json');
  if (!fs.existsSync(tepNoi)) {
    console.log(`Máy này chưa nối với máy chính nào (chưa có ${tepNoi}). Lệnh doc-lab ở đây chỉ có phần của máy phụ: máy chỉ có công cụ cho AI, trang đi lên DOC.LAB của máy chính. Nối bằng: doc-lab cai-dat noi <tên máy chính>`);
    process.exit(lenh === 'stop' ? 0 : 1);
  }
  if (lenh !== 'gui') process.argv.splice(2, 0, 'phu');   // app/nhieu-may.mjs trả lời: status thì hỏi máy chính, lệnh khác thì nói ở đây không có máy chủ
  await nap('app/nhieu-may.mjs');
}
