// Thử chương trình chờ của hook Claude Code (app/cho-gui.mjs): nó được gọi như Claude Code gọi một hook Stop có "asyncRewake",
// với một dòng JSON có session_id ở stdin. Không cần Claude Code thật: phép thử đóng vai Claude Code và vai chủ dự án bấm gửi.
// Đánh thức một phiên Claude Code thật đã được thử tay trên Linux (PHAT-TRIEN.md, mục "Đánh thức phiên Claude Code").
//   node cong-cu/thu-cho-gui.mjs
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { MAU, GOC, docJSON, goi, moiTruong, nghi, soThu } from './chung.mjs';

const { kiem, ket } = soThu('đánh thức phiên Claude Code');
const mt = moiTruong('cho-gui', 0);
const P1 = '11111111-2222-4333-8444-555555555555', P2 = '99999999-8888-4777-8666-555555555555', THREAD = '0f3c2a10-1234-4abc-9def-0123456789ab';
const CHO = path.join(GOC, 'app', 'cho-gui.mjs');
// Chạy chương trình chờ như một hook: trả về { ma, loi, xongSau } khi nó thoát, hoặc { conChay: true, giet } nếu sau `ms` nó vẫn chờ.
function hook(phien, ms = 3000) {
  return new Promise(xong => {
    const p = spawn(process.execPath, [CHO], { env: mt.env });
    let loi = ''; const bd = Date.now();
    p.stderr.on('data', d => { loi += d; });
    p.on('exit', ma => { clearTimeout(t); xong({ ma, loi, xongSau: Date.now() - bd }); });
    const t = setTimeout(() => xong({ conChay: true, cho: new Promise(x => p.on('exit', (ma) => x({ ma, loi }))), giet: () => p.kill() }), ms);
    p.stdin.end(JSON.stringify({ session_id: phien, hook_event_name: 'Stop', cwd: mt.duAn }) + '\n');
  });
}
const taoTrang = async (ten, env) => (await goi(mt, 'create_round', { project: mt.duAn, job_title: ten, content: MAU() }, env)).kq.job;
const bamGui = viec => {
  const f = path.join(mt.duAn, 'docs/trang', viec, 'vong-1.tra-loi.json');
  const d = fs.existsSync(f) ? docJSON(f) : { version: 1, rev: 0, chon: {}, rieng: {}, loi: {}, ghi: [], nhap: null, stt: 0 };
  d.gui = Date.now(); d.sua = d.gui; d.rev++;
  fs.writeFileSync(f, JSON.stringify(d));
};
let ok = 0;
try {
  let r = await hook(P1);
  kiem('phiên chưa viết trang nào: thoát ngay, mã 0, không nói gì', r.ma === 0 && !r.loi && r.xongSau < 3000, r);

  const v1 = await taoTrang('Trang của phiên một', { CLAUDE_CODE_SESSION_ID: P1 });
  kiem('trang tạo trong một phiên Claude Code ghi mã phiên đó', docJSON(path.join(mt.duAn, 'docs/trang', v1, 'viec.json')).vong[0].cc === P1);
  r = await hook(P2);
  kiem('phiên khác không chờ trang của phiên một', r.ma === 0 && !r.conChay, r);

  r = await hook(P1);
  kiem('phiên một có trang chưa gửi: chương trình chờ ở lại chạy', r.conChay === true);
  bamGui(v1);
  const xong = await Promise.race([r.cho, nghi(6000).then(() => null)]);
  kiem('chủ dự án bấm gửi: thoát mã 2 trong vài giây, lời nhắn nêu việc, vòng và get_answers', xong && xong.ma === 2 && xong.loi.includes(`“Trang của phiên một” (job "${v1}"), vòng 1`) && xong.loi.includes('get_answers'), xong);

  r = await hook(P1);
  kiem('lần gửi đó đã báo: lượt sau không đánh thức lại vì cùng lần gửi, chỉ chờ lần gửi mới', r.conChay === true);
  bamGui(v1);
  const lai = await Promise.race([r.cho, nghi(6000).then(() => null)]);
  kiem('chủ dự án sửa rồi gửi lại: đánh thức lần nữa', lai && lai.ma === 2, lai);

  bamGui(v1);
  await goi(mt, 'get_answers', { project: mt.duAn, job: v1 }, { CLAUDE_CODE_SESSION_ID: P1 });
  r = await hook(P1);
  kiem('AI đã đọc câu trả lời bằng get_answers: không bị đánh thức vì lần gửi đó', r.conChay === true);
  r.giet();

  // Một phiên chỉ có một chương trình chờ: chương trình mới thay chương trình cũ.
  const a = await hook(P1), b = await hook(P1);
  const aXong = await Promise.race([a.cho, nghi(5000).then(() => null)]);
  kiem('lượt mới của cùng phiên: chương trình chờ cũ tự thoát, chỉ còn một', a.conChay && b.conChay && aXong && aXong.ma !== 2, aXong);
  b.giet();

  const v3 = await taoTrang('Trang trong T3 Code', { CLAUDE_CODE_SESSION_ID: P2, T3CODE_THREAD_ID: THREAD });
  r = await hook(P2);
  kiem('trang viết trong T3 Code (máy chủ gửi thẳng vào thread): hook không chờ, để không báo hai lần', r.ma === 0 && !r.conChay && !!docJSON(path.join(mt.duAn, 'docs/trang', v3, 'viec.json')).vong[0].t3, r);

  r = await hook('khong-phai-ma-phien');
  kiem('mã phiên lạ: thoát ngay, mã 0', r.ma === 0, r);
  ok = 1;
} catch (e) { console.log('  DỪNG GIỮA CHỪNG: ' + (e.stack || e)); }
process.exit(ket() || (ok ? 0 : 1));
