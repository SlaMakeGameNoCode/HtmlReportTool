// Thử trang làm việc (ui/trang.html) bằng Chrome không màn hình, thao tác như người dùng: bấm chuột, kéo chuột bôi đen, gõ phím, dán ảnh.
// Sau mỗi thao tác, phép thử đọc file trong thư mục dự án giả để xem thứ vừa làm đã được lưu đúng chưa.
//   node cong-cu/thu-trang.mjs
import fs from 'node:fs';
import path from 'node:path';
import { MAU, api, batMayChu, cho, docJSON, goi, moChrome, moiTruong, nghi, soThu } from './chung.mjs';

const { kiem, ket } = soThu('trang làm việc');
const mt = moiTruong('trang', 8164), viec = 'chon-mau-nen', thuMuc = path.join(mt.duAn, 'docs/trang', viec);
await goi(mt, 'create_round', { project: mt.duAn, job_title: 'Chọn màu nền', content: MAU() });
const mc = await batMayChu(mt), cr = await moChrome(mt);
const U = `${mt.url}trang.html?duAn=${encodeURIComponent(mt.duAn)}&viec=${viec}&vong=1`;
const tl = () => docJSON(path.join(thuMuc, 'vong-1.tra-loi.json'));
const choFile = (dk, ten) => cho(() => { try { return dk(tl()); } catch { return false; } }, 5000, ten).then(() => true, () => false);
const khung = (t, sel) => t.js(`(() => { const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return { l: Math.round(r.left), w: Math.round(r.width) }; })()`);
const TO = "document.querySelector('.to:not([hidden])')";
let ok = 0;
try {
  const t = await cr.moTrang(U);
  await t.co("document.querySelectorAll('.to').length === 4");

  /* 1) Trang dựng đúng; cột ghi chú chưa hiện */
  kiem('tên việc và tên vòng ở đầu trang', await t.js("document.getElementById('ten-trang').textContent") === 'Chọn màu nền · Vòng 1: trang mẫu để thử');
  kiem('dòng tình trạng đếm 0 trên 3 câu', (await t.js("document.getElementById('tt').textContent")).startsWith('Đã chọn 0 trên 3 câu'));
  kiem('tab chưa có ghi chú thì tờ giấy hẹp, không có cột bên phải', (await khung(t, '.to:not([hidden])')).w <= 900 && !(await t.js(`${TO}.classList.contains('co-le')`)));

  /* 2) Bôi đen một đoạn rồi góp ý: ô gõ mở ở cột bên phải, chữ bên trái đứng yên */
  const truoc = await khung(t, '[data-k="mo-dau/b0"]');
  await t.boiDen('mo-dau/b0', 'con mèo nằm trên bậu cửa sổ');
  kiem('bôi đen thì thanh Hỏi / Góp ý hiện ra', await t.js("getComputedStyle(document.getElementById('noi')).display") === 'flex');
  await t.bam('#noi .b-gop');
  const sau = await khung(t, '[data-k="mo-dau/b0"]');
  kiem('ô gõ mở và đang giữ con trỏ', await t.js("document.activeElement && document.activeElement.id") === 'o-nhap');
  kiem('có ghi chú thì tờ giấy nới sang phải cho cột ghi chú', (await khung(t, '.to:not([hidden])')).w > 1200, await khung(t, '.to:not([hidden])'));
  kiem('đoạn chữ bên trái không dịch và không bị xếp lại', truoc.l === sau.l && truoc.w === sau.w, { truoc, sau });
  await t.go('đổi thành con chó'); await t.phimTat('Enter', 'Enter', 2);
  kiem('Ctrl+Enter lưu góp ý vào cột bên phải', await t.js("document.querySelector('.ghi.gopy .ghi-chu')?.textContent") === 'đổi thành con chó');
  kiem('đoạn đã góp ý được tô vàng', await t.js("document.querySelector('[data-k=\"mo-dau/b0\"] mark.m2')?.textContent") === 'con mèo nằm trên bậu cửa sổ');
  kiem('góp ý nằm trong file của dự án, kèm đoạn và mã khối', await choFile(d => d.ghi.length === 1 && d.ghi[0].doan === 'con mèo nằm trên bậu cửa sổ' && d.ghi[0].chu === 'đổi thành con chó' && d.ghi[0].khoi === 'mo-dau/b0' && d.ghi[0].loai === 'gopy', 'góp ý trong file'));

  /* 3) Hỏi chung cho cả tab, dán một ảnh */
  await t.bam('[data-to="mo-dau"] [data-chung="hoi"]');
  await t.js(`(async () => { const c = document.createElement('canvas'); c.width = 40; c.height = 30; c.getContext('2d').fillRect(0, 0, 40, 30);
    const blob = await new Promise(r => c.toBlob(r, 'image/png')), dt = new DataTransfer(); dt.items.add(new File([blob], 'a.png', { type: 'image/png' }));
    document.getElementById('o-nhap').dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })); return true; })()`);
  kiem('ảnh dán vào hiện trong ô gõ', await t.co("(() => { const i = document.querySelector('#anh-nhap img'); return i && i.naturalWidth === 40; })()").then(() => true, () => false));
  await t.go('xem ảnh này'); await t.bam('[data-luu]');
  kiem('câu hỏi kèm ảnh nằm trong file; ảnh là một file trong thư mục anh của việc', await choFile(d => d.ghi.length === 2 && d.ghi[1].loai === 'hoi' && d.ghi[1].khoi === 'mo-dau/chung' && d.ghi[1].anh.length === 1 && fs.existsSync(path.join(thuMuc, d.ghi[1].anh[0])), 'câu hỏi kèm ảnh'));
  kiem('ảnh hiện trong ghi chú đã lưu', await t.co("(() => { const i = document.querySelector('.ghi.hoi .anh img'); return i && i.naturalWidth === 40; })()").then(() => true, () => false));

  /* 4) Chọn phương án; mất con trỏ rồi gõ tiếp; ý thêm cho câu hỏi */
  await t.bam('[data-tab="1"]');
  await t.bam('[data-to="mau-nen"] [data-pa="0"] [data-chon]');
  kiem('chọn phương án: thẻ đổi màu, nút đổi chữ, tab có dấu đã chọn', await t.js("document.querySelectorAll('[data-to=\"mau-nen\"] .pa.chon').length === 1 && document.querySelector('[data-to=\"mau-nen\"] [data-pa=\"0\"] [data-chon]').textContent === 'Bỏ chọn phương án này' && document.querySelector('[data-tab=\"1\"]').classList.contains('xong')"));
  kiem('lựa chọn nằm trong file', await choFile(d => d.chon['mau-nen'] === 0, 'lựa chọn trong file'));
  await t.bam('[data-to="mau-nen"] [data-chung="gopy"]'); await t.go('abc');
  const cuon = await t.js('(document.activeElement.blur(), window.scrollY)');
  await t.phim(' xyz');
  kiem('con trỏ rơi khỏi ô gõ rồi gõ tiếp: chữ vẫn vào ô, trang không tụt', await t.js("document.getElementById('o-nhap').value") === 'abc xyz' && await t.js('window.scrollY') === cuon, { gt: await t.js("document.getElementById('o-nhap').value"), cuon, sau: await t.js('window.scrollY') });
  await t.phimTat('Enter', 'Enter', 2);
  await t.bam('#loi-mau-nen'); await t.go('nhưng giữ menu tối');
  kiem('ý thêm cho câu hỏi nằm trong file', await choFile(d => d.loi['mau-nen'] === 'nhưng giữ menu tối' && d.ghi.length === 3, 'ý thêm trong file'));
  kiem('dòng tình trạng đếm đúng', (await t.js("document.getElementById('tt').textContent")).startsWith('Đã chọn 1 trên 3 câu, 1 câu hỏi, 2 góp ý'), await t.js("document.getElementById('tt').textContent"));

  /* 5) Gửi cho AI, chép lời nhắn, AI đọc bằng công cụ */
  await t.bam('#gui');
  const tep = `${mt.duAn}/docs/trang/${viec}/vong-1.tra-loi.json`;
  kiem('sau khi gửi: hiện đường dẫn file câu trả lời trong thư mục dự án', await t.js("!document.getElementById('sau-gui').hidden && document.getElementById('tep-tra-loi').textContent") === tep);
  kiem('nhắc các câu chưa chọn', (await t.js("document.getElementById('bao-chep').textContent")).includes('2. Độ khó, 3. Tên'));
  kiem('giờ gửi nằm trong file', await choFile(d => typeof d.gui === 'number', 'giờ gửi'));
  await t.bam('#chep-nhan');
  kiem('nút chép đưa lời nhắn có đường dẫn file vào bộ nhớ tạm', await t.js('navigator.clipboard.readText()') === `Tôi trả lời xong trên DOC.LAB: việc “Chọn màu nền”, vòng 1. File câu trả lời: ${tep}`, await t.js('navigator.clipboard.readText()'));
  let r = await goi(mt, 'get_answers', { project: mt.duAn, job: viec });
  kiem('get_answers: đã gửi, đúng lựa chọn và ý thêm', r.kq.status === 'cho-ai' && r.kq.sentAt && r.kq.choices[0].chosen === 'Phương án A: Nền sáng ở mọi màn' && r.kq.choices[0].remark === 'nhưng giữ menu tối' && r.kq.choices[1].chosen === null && !r.kq.note, r.kq);
  kiem('get_answers: ghi chú theo thứ tự trang, có đoạn và đường dẫn ảnh', r.kq.notes.length === 3 && r.kq.notes[0].so === 'Hỏi 1' && r.kq.notes[0].about === 'ghi chung cho cả tab' && fs.existsSync(path.join(mt.duAn, r.kq.notes[0].pictures[0])) && r.kq.notes[1].about === 'đoạn “con mèo nằm trên bậu cửa sổ”' && r.kq.notes[2].text === 'abc xyz', r.kq.notes);

  /* 6) Sửa sau khi gửi; nạp lại trang; sửa và xoá ghi chú */
  await t.bam('[data-to="mau-nen"] [data-pa="1"] [data-chon]');
  kiem('sửa sau khi gửi thì dấu đã gửi bị gỡ và trang nhắc gửi lại', await choFile(d => d.gui === null && d.chon['mau-nen'] === 1, 'gỡ dấu gửi') && (await t.js("document.getElementById('tt').textContent")).includes('Bạn vừa sửa sau khi gửi') && await t.js("document.getElementById('sau-gui').hidden"));
  await t.den(U); await t.co("document.querySelectorAll('.to').length === 4");
  kiem('nạp lại trang: còn đủ lựa chọn và ghi chú, mở đúng tab đang đọc', await t.js(`${TO}.dataset.to === 'mau-nen' && document.querySelector('[data-to="mau-nen"] [data-pa="1"]').classList.contains('chon') && document.querySelectorAll('.ghi').length === 3 && document.getElementById('loi-mau-nen').value === 'nhưng giữ menu tối'`));
  await t.bam('[data-to="mau-nen"] [data-sua]'); await t.go(' thêm'); await t.phimTat('Enter', 'Enter', 2);
  kiem('sửa một ghi chú', await choFile(d => d.ghi.some(g => g.chu === 'abc xyz thêm') && d.ghi.length === 3, 'ghi chú đã sửa'));
  await t.bam('[data-to="mau-nen"] [data-xoa]');
  kiem('bấm Xoá lần đầu chỉ hỏi lại', await t.js("document.querySelector('[data-to=\"mau-nen\"] [data-xoa]').textContent") === 'Bấm lần nữa để xoá' && tl().ghi.length === 3);
  await t.bam('[data-to="mau-nen"] [data-xoa]');
  kiem('bấm lần nữa mới xoá', await choFile(d => d.ghi.length === 2, 'ghi chú đã xoá'));

  /* 7) Không có thanh kéo ngang ở mọi tab, mọi bề rộng */
  const tran = [];
  for (const w of [1500, 1000, 700, 400]) { await t.rong(w); for (let i = 0; i < 4; i++) { await t.js(`document.querySelector('[data-tab="${i}"]').click()`); await nghi(40); if (await t.js('document.documentElement.scrollWidth > document.documentElement.clientWidth')) tran.push(`${w}px tab ${i}`); } }
  kiem('16 lần đo (4 bề rộng × 4 tab): không lần nào có thanh kéo ngang', tran.length === 0, tran);
  await t.js("document.querySelector('[data-tab=\"0\"]').click()");
  kiem('tờ hẹp: ghi chú nằm ngay dưới đoạn của nó', await t.js("(() => { const p = document.querySelector('[data-k=\"mo-dau/b0\"]').getBoundingClientRect(), g = document.querySelector('[data-cho=\"mo-dau/b0\"] .ghi').getBoundingClientRect(); return g.top >= p.bottom - 1 && Math.abs(g.left - p.left) < 40; })()"));
  await t.rong(1500);

  /* 8) Hai cửa sổ cùng một trang: cửa sổ ghi sau bị chặn, không ghi đè */
  const t2 = await cr.moTrang(U); await t2.co("document.querySelectorAll('.to').length === 4");
  await t.bam('[data-tab="2"]'); await t.bam('[data-to="do-kho"] [data-pa="1"] [data-chon]');
  await choFile(d => d.chon['do-kho'] === 1, 'lựa chọn ở cửa sổ một');
  await t2.bam('[data-tab="3"]'); await t2.bam('[data-to="ten-game"] [data-pa="2"] [data-chon]');
  kiem('cửa sổ thứ hai báo đã ngừng lưu', await t2.co("!document.getElementById('canh-lech').hidden").then(() => true, () => false) && (await t2.js("document.getElementById('tt').textContent")).includes('đã ngừng lưu'));
  await nghi(500);
  kiem('file giữ bản của cửa sổ một, không bị ghi đè', tl().chon['do-kho'] === 1 && tl().chon['ten-game'] === undefined, tl().chon);
  await t2.bam('#nap-lai'); await t2.co("document.querySelectorAll('.to').length === 4 && document.getElementById('canh-lech').hidden");
  kiem('nạp lại cửa sổ thứ hai thì thấy bản mới nhất', await t2.js("document.querySelector('[data-to=\"do-kho\"] [data-pa=\"1\"]').classList.contains('chon')"));
  await t2.dongLai();

  /* 9) AI tạo vòng mới: trang vòng cũ tự đóng lại thành chỉ để đọc (trang đứng một mình tự nối với máy chủ) */
  kiem('trang đứng một mình tự nối luồng sự kiện', await cho(async () => (await (await api(mt, 'api/status')).json()).pages >= 1, 4000, 'pages >= 1').then(() => true, () => false));
  r = await goi(mt, 'create_round', { project: mt.duAn, job: viec, title: 'Vòng 2', content: MAU() });
  kiem('có vòng 2 thì trang vòng 1 đóng lại: báo rõ, ẩn nút chọn và nút gửi', await t.co("document.documentElement.classList.contains('chi-xem') && document.getElementById('chu-doc').textContent.includes('đã đóng')", null, 6000).then(() => true, () => false) && await t.js("getComputedStyle(document.getElementById('gui')).display === 'none' && getComputedStyle(document.querySelector('[data-chon]')).display === 'none' && document.querySelectorAll('.ghi').length === 2"));

  /* 10) Bản lưu .html mở thẳng từ file, không cần app */
  await cho(() => fs.readFileSync(path.join(thuMuc, 'vong-1.html'), 'utf8').includes('abc xyz thêm') === false && fs.readFileSync(path.join(thuMuc, 'vong-1.html'), 'utf8').includes('đổi thành con chó'), 4000, 'bản lưu mới').catch(() => {});
  const b = await cr.moTrang('file://' + path.join(thuMuc, 'vong-1.html')); await b.co("document.querySelectorAll('.to').length === 4");
  kiem('bản lưu: báo là bản để đọc, có ghi chú và lựa chọn, ảnh nằm sẵn trong file', await b.js("document.documentElement.classList.contains('chi-xem') && document.getElementById('chu-doc').textContent.includes('bản lưu') && document.querySelectorAll('.ghi').length === 2 && document.querySelectorAll('.pa.chon').length === 2 && document.querySelector('.ghi .anh img').src.startsWith('data:image/jpeg') && document.querySelector('.ghi .anh img').naturalWidth === 40"));
  await b.bam('[data-tab="1"]');
  kiem('bản lưu: chuyển tab được, không có nút chọn', await b.js(`${TO}.dataset.to === 'mau-nen' && getComputedStyle(document.querySelector('[data-to="mau-nen"] [data-chon]')).display === 'none'`));
  await b.rong(400);
  kiem('bản lưu: không có thanh kéo ngang ở bề rộng 400', !(await b.js('document.documentElement.scrollWidth > document.documentElement.clientWidth')));
  kiem('không trang nào ném lỗi JavaScript', cr.loiTrang.length === 0, cr.loiTrang);
  ok = 1;
} catch (e) { console.log('  DỪNG GIỮA CHỪNG: ' + (e.stack || e)); }
await cr.dong(); await mc.tat();
process.exit(ket() || (ok ? 0 : 1));
