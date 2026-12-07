#!/usr/bin/env node
// DOC.LAB: lệnh doc-lab viết bằng Node, cho máy không chạy được file lệnh bin/doc-lab: máy Windows. Máy đó là máy chính (có máy chủ
// và cửa sổ app, như một máy Linux), hoặc máy phụ (chỉ có công cụ cho AI; trang đi lên DOC.LAB của máy chính: README.vi.md, mục
// "Nhiều máy, một DOC.LAB").
//   doc-lab                 bật máy chủ nếu chưa chạy và mở cửa sổ app (Chrome, Edge hoặc Brave ở chế độ app, với hồ sơ riêng)
//   doc-lab <thư mục>       như trên, và mở luôn trang mới nhất của dự án ở thư mục đó
//   doc-lab --no-open       chỉ bật máy chủ
//   doc-lab status          xem trạng thái, kể cả đang mở từ xa hay không. Máy phụ: máy chính có trả lời không, đã nhận máy này chưa
//   doc-lab stop            tắt máy chủ (đang mở từ xa thì đường hầm tắt theo)
//   doc-lab xa              mở từ xa: in ra link có khoá (địa chỉ cố định khi máy đã đặt, không thì đường hầm Cloudflare tạm, cần
//                           cloudflared). doc-lab xa tat: tắt. doc-lab xa co-dinh <tên>: đặt địa chỉ cố định. doc-lab xa khoa-moi: đổi khoá
//   doc-lab may-chu         chạy máy chủ ngay trong lệnh này, và bật lại nó khi nó chết. Thêm --nen: chạy ngầm việc đó rồi trả lời
//                           ngay (lối tắt trong thư mục Startup chạy dòng này lúc đăng nhập; xem PHAT-TRIEN.md)
//   doc-lab may             nhiều máy, ở máy chính: cửa cho máy khác, các máy đã nhận, các máy đang chờ (may cho <tên>, may bo <tên>
//                           [--xoa], may tat)
//   doc-lab gui             nhiều máy, ở máy phụ: gửi lên máy chính các trang chưa lên, lấy câu trả lời mới về
//   doc-lab mcp             chạy máy chủ MCP qua stdio (dòng lệnh để đăng ký với Claude Code, Codex...)
//   doc-lab goi <tool> ...  gọi một công cụ từ dòng lệnh, cho AI không dùng MCP (doc-lab goi: xem danh sách). Trong PowerShell và
//                           cmd, đưa tham số bằng một file: doc-lab goi <tool> --tep <file.json>
//   doc-lab cai-dat ...     chạy bộ cài của app này (cai-dat.mjs): không tham số là cài hoặc cập nhật máy chính, noi <tên máy chính>
//                           là cài hoặc cập nhật máy phụ, kiem là kiểm bản đã cài, tailscale là đặt đường đọc từ xa, nhieu-may là cho
//                           máy khác gửi trang lên, go là gỡ; thêm --xem để chỉ xem việc sẽ làm. Mọi tham số: doc-lab cai-dat --help
// Ở máy phụ, các lệnh cần máy chủ (mở cửa sổ, xa, stop, may...) được trả lời bằng một câu nói rõ là ở đó không có máy chủ.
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
  // Máy phụ: có file nối với máy chính, hoặc bộ cài đã cài máy này kiểu máy phụ (lệnh noi chưa chạy xong). Mọi lệnh còn lại hỏi tới
  // máy chính; máy chưa nối với máy chính nào thì nói điều đó.
  const { DATA } = await import(pathToFileURL(path.join(DIR, 'app', 'store.mjs')).href), tepNoi = path.join(DATA, 'may-chinh.json');
  const kieuPhu = (() => { try { return JSON.parse(fs.readFileSync(path.join(DATA, 'cai-dat.json'), 'utf8')).kieu === 'phu'; } catch { return false; } })();
  if (fs.existsSync(tepNoi)) {
    if (lenh !== 'gui') process.argv.splice(2, 0, 'phu');   // app/nhieu-may.mjs trả lời: status thì hỏi máy chính, lệnh khác thì nói ở đây không có máy chủ
    await nap('app/nhieu-may.mjs');
  } else if (kieuPhu) {
    console.log(`Máy này chưa nối với máy chính nào (chưa có ${tepNoi}). Máy được cài kiểu máy phụ: máy chỉ có công cụ cho AI, trang đi lên DOC.LAB của máy chính. Nối bằng: doc-lab cai-dat noi <tên máy chính>`);
    process.exit(lenh === 'stop' ? 0 : 1);
  } else if (lenh === 'may' || lenh === 'gui') await nap('app/nhieu-may.mjs');
  else await nap('app/khoi-dong.mjs');   // máy chính: máy chủ và cửa sổ app
}
