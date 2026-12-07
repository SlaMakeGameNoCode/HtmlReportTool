// DOC.LAB: đánh thức phiên Claude Code khi chủ dự án bấm "Gửi cho AI". Dành cho AI chạy ngoài T3 Code (Claude Code trong terminal,
// app Desktop, IDE): ở đó không có lệnh nào để một chương trình khác gửi tin vào phiên đang mở.
//
// Cách chạy: bộ cài đặt một hook Stop của Claude Code với "asyncRewake": true, gọi file này. Mỗi lần AI xong một lượt, Claude Code
// chạy nó ở nền và đưa vào stdin một dòng JSON có session_id. Nó tìm các trang do chính phiên đó viết (vòng mang mã phiên `cc`,
// ghi lúc tạo trang, app/trang.mjs) mà chủ dự án chưa gửi, hoặc đã gửi mà AI chưa được báo. Không có trang nào như vậy: thoát
// ngay, mã 0, không làm gì. Có: chờ, xem file câu trả lời 2 giây một lần; chủ dự án bấm gửi thì in lời nhắn ra stderr và thoát mã 2.
// Mã 2 đánh thức Claude kể cả khi phiên đang nghỉ, và lời nhắn tới AI như một lời nhắc của hệ thống.
//
// Mỗi phiên chỉ có một tiến trình chờ: tiến trình mới thay tiến trình cũ. Phiên đóng (tiến trình cha mất) thì nó thoát. Chờ lâu nhất
// 24 giờ. Trang AI viết trong T3 Code (mang mã thread `t3`) do máy chủ gửi thẳng vào thread (app/server.mjs): ở đây bỏ qua, để
// không báo hai lần. Một lần báo được nhớ trong thư mục dữ liệu (cho-gui/<phiên>.json); get_answers cũng ghi vào đó, nên AI đã đọc
// câu trả lời rồi thì không bị đánh thức vì chính lần gửi ấy nữa.
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as S from './trang.mjs';

const PHIEN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const THU_MUC = path.join(S.DATA, 'cho-gui');
const tepDaBao = phien => path.join(THU_MUC, `${phien.toLowerCase()}.json`);
const tepPid = phien => path.join(THU_MUC, `${phien.toLowerCase()}.pid`);
const docJ = async f => { try { return JSON.parse(await fsp.readFile(f, 'utf8')); } catch { return null; } };

/** Ghi lại rằng AI của phiên này đã biết lần gửi `gui` của một vòng (gọi từ get_answers, và từ đây sau khi báo). */
export async function ghiDaBao(phien, duAn, viec, so, gui) {
  if (!PHIEN.test(phien || '') || !gui) return;
  await fsp.mkdir(THU_MUC, { recursive: true });
  const d = (await docJ(tepDaBao(phien))) || {};
  d[`${duAn}|${viec}|${so}`] = gui;
  await fsp.writeFile(tepDaBao(phien), JSON.stringify(d));
}

// Các vòng mới nhất do phiên này viết, ở mọi dự án app đang biết: [{ duAn, viec, ten, so, tepTraLoi }].
async function vongCuaPhien(phien) {
  const ds = [];
  for (const duAn of await S.duAnHien().catch(() => [])) {
    let ten; try { ten = await fsp.readdir(S.trangDir(duAn)); } catch { continue; }
    for (const id of ten) {
      const meta = await docJ(path.join(S.viecDir(duAn, id), 'viec.json'));
      const v = meta?.vong?.at?.(-1);
      if (!v || v.loai !== 'trang' || v.cc !== phien || v.t3) continue;
      ds.push({ duAn, viec: meta.id, ten: meta.ten, so: v.so, tepTraLoi: path.join(S.viecDir(duAn, meta.id), `vong-${v.so}.tra-loi.json`) });
    }
  }
  return ds;
}

async function chay() {
  let vao = ''; for await (const c of process.stdin) vao += c;
  let phien = ''; try { phien = String(JSON.parse(vao).session_id || ''); } catch { /* không có gì để làm */ }
  if (!PHIEN.test(phien)) return 0;
  phien = phien.toLowerCase();
  const ds = await vongCuaPhien(phien);
  const daBao = (await docJ(tepDaBao(phien))) || {};
  // Còn trang nào đáng chờ: chưa gửi, hoặc đã gửi mà chưa báo.
  const conCho = async () => {
    for (const v of ds) {
      const gui = (await docJ(v.tepTraLoi))?.gui || null;
      if (gui && daBao[`${v.duAn}|${v.viec}|${v.so}`] !== gui) return { v, gui, xong: true };
    }
    return { xong: false, coTrang: ds.length > 0 };
  };
  let k = await conCho();
  if (!k.xong && !k.coTrang) return 0;
  // Một tiến trình chờ cho một phiên: bỏ tiến trình trước (nếu nó còn là một tiến trình chờ của DOC.LAB).
  await fsp.mkdir(THU_MUC, { recursive: true });
  try {
    const cu = +(await fsp.readFile(tepPid(phien), 'utf8'));
    if (cu && cu !== process.pid && fs.readFileSync(`/proc/${cu}/cmdline`, 'utf8').includes('cho-gui')) process.kill(cu);
  } catch { /* không có tiến trình cũ, hoặc máy không có /proc */ }
  await fsp.writeFile(tepPid(phien), String(process.pid));
  const cha = process.ppid, het = Date.now() + 24 * 3600e3;
  while (!k.xong) {
    if (Date.now() > het || process.ppid !== cha) return 0;   // quá giờ, hoặc phiên đã đóng
    await new Promise(r => setTimeout(r, 2000));
    if (+(await fsp.readFile(tepPid(phien), 'utf8').catch(() => 0)) !== process.pid) return 0;   // một tiến trình mới đã thay
    k = await conCho();
  }
  await ghiDaBao(phien, k.v.duAn, k.v.viec, k.v.so, k.gui);
  process.stderr.write(`DOC.LAB: chủ dự án vừa bấm "Gửi cho AI" trên trang bạn viết: việc “${k.v.ten}” (job "${k.v.viec}"), vòng ${k.v.so}, dự án ${k.v.duAn}. ` +
    `Đọc câu trả lời bằng get_answers rồi làm tiếp. File câu trả lời: ${k.v.tepTraLoi}\n`);
  return 2;
}
// Chạy khi được gọi thẳng (hook), không chạy khi get_answers nạp file này. fileURLToPath: trên Windows địa chỉ file:///C:/... không phải một đường dẫn.
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) chay().then(ma => process.exit(ma), () => process.exit(0));
