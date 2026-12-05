// Chụp ảnh cửa sổ app và trang làm việc trên một dự án giả, để người làm app nhìn lại giao diện sau khi sửa: màn rộng, màn điện
// thoại 390 px (ảnh 8 đến 10), rồi phương án AI thêm vào sau và phương án của chủ dự án ở cả hai màn (ảnh 11 đến 14, chụp cả trang).
//   node cong-cu/chup.mjs [thư mục ghi ảnh]     không nói thư mục thì ảnh nằm ở ~/DataRam/doc-lab-thu/chup/anh/
import fs from 'node:fs';
import path from 'node:path';
import { MAU, PNG, api, batMayChu, goi, moChrome, moiTruong, nghi } from './chung.mjs';

const mt = moiTruong('chup', 8166), hai = path.join(mt.goc, 'game-thu-hai'), anh = process.argv[2] ? path.resolve(process.argv[2]) : path.join(mt.goc, 'anh');
fs.mkdirSync(hai); fs.mkdirSync(anh, { recursive: true });
await goi(mt, 'create_round', { project: mt.duAn, job_title: 'Chọn màu nền cho màn chính', content: MAU() });
await goi(mt, 'create_round', { project: mt.duAn, job: 'chon-mau-nen-cho-man-chinh', title: 'Vòng 2: trả lời ghi chú, còn một câu mở', content: MAU() });
fs.writeFileSync(path.join(mt.goc, 'bao-cao.html'), '<!doctype html><meta charset="utf-8"><title>Báo cáo</title><body style="font-family:sans-serif;padding:24px"><h1>Báo cáo tuần 49</h1><p>Một trang HTML có sẵn, đưa vào để đọc lại.</p>');
await goi(mt, 'add_html', { project: mt.duAn, job_title: 'Báo cáo tuần', title: 'Tuần 49', file: path.join(mt.goc, 'bao-cao.html') });
await goi(mt, 'create_round', { project: hai, job_title: 'Đặt tên game', content: MAU() });
// Một cách làm nảy ra trong chat sau khi trang đã viết: AI thêm nó vào câu "1. Màu nền" của vòng 2. Trên trang nó mang nhãn "Mới thêm".
await goi(mt, 'add_option', { project: mt.duAn, job: 'chon-mau-nen-cho-man-chinh', tab: 'mau-nen', option: { ten: 'Nền đổi theo giờ trong ngày', la: 'Ban ngày nền sáng, ban đêm nền tối, tự đổi theo đồng hồ của máy.', hq: 'Người chơi ban đêm không bị chói. Phải vẽ và kiểm hai bộ màu, và thêm một mục cài đặt để tắt việc tự đổi.', kt: 'Hai bảng màu, đổi theo giờ hệ thống.' } });
const mc = await batMayChu(mt), cr = await moChrome(mt);
const q = `duAn=${encodeURIComponent(mt.duAn)}&viec=chon-mau-nen-cho-man-chinh&vong=2`;
const a = await (await api(mt, `api/anh?duAn=${encodeURIComponent(mt.duAn)}&viec=chon-mau-nen-cho-man-chinh`, { method: 'POST', body: PNG })).json();
await api(mt, 'api/tra-loi?' + q, { method: 'PUT', body: JSON.stringify({ rev: 0, traLoi: { chon: { 'mau-nen': 'rieng' }, loi: { 'mau-nen': 'Chọn phương án này nhưng menu cài đặt vẫn để nền tối.' }, stt: 3,
  rieng: { 'mau-nen': { ten: 'Để người chơi tự chọn nền trong cài đặt', la: 'Mặc định là nền sáng.\nTrong cài đặt có một nút đổi sang nền tối.' } }, ghi: [
  { id: 1, khoi: 'mo-dau/b0', loai: 'gopy', doan: 'con mèo nằm trên bậu cửa sổ', chu: 'Đoạn này nên đổi ví dụ khác, dễ hiểu hơn.', anh: [] },
  { id: 2, khoi: 'mo-dau/b4/1', loai: 'hoi', doan: 'chữ đậm', chu: 'Chữ đậm dùng khi nào?', anh: [a.tep] },
  { id: 3, khoi: 'mau-nen/pa1/hq', loai: 'hoi', doan: 'hai bộ màu', chu: 'Hai bộ màu thì tốn thêm bao lâu?', anh: [] }] } }) });
// `caTrang`: chụp cả trang từ đầu tới cuối, không chỉ phần đang hiện trong cửa sổ.
const chup = async (t, ten, caTrang = false) => { await nghi(500); const r = await cr.lenh('Page.captureScreenshot', { format: 'png', captureBeyondViewport: caTrang }, t.s); fs.writeFileSync(path.join(anh, ten + '.png'), Buffer.from(r.data, 'base64')); console.log(path.join(anh, ten + '.png')); };
try {
  const t = await cr.moTrang(mt.url, 1680, 1000);
  await t.co("document.querySelectorAll('.vong').length >= 4"); await t.co("document.querySelector('.o-trang iframe')");
  const nut = so => `[...document.querySelectorAll('.nhom.du-an .vong')].find(b => b.dataset.mo.includes('chon-mau-nen') && b.dataset.mo.endsWith(',${so}]'))`;
  await t.js(`(${nut(2)}).click()`); await t.co("document.querySelectorAll('.to').length === 4", '.o-trang[data-o="0"] iframe');
  await chup(t, '1-app-mot-o');
  await t.js("document.querySelector('.o-trang[data-o=\"0\"] iframe').contentDocument.querySelector('[data-tab=\"1\"]').click()");
  await chup(t, '2-app-cau-hoi');
  await t.bam('#chia'); await t.js(`(${nut(1)}).click()`); await t.co("document.querySelectorAll('.to').length === 4", '.o-trang[data-o="1"] iframe');
  await chup(t, '3-app-chia-doi');
  await t.bam('[data-xem="moi"]'); await chup(t, '4-app-moi-nhat');
  // Lúc đang kéo một dòng: tấm phủ có hai nửa để thả.
  await t.js("(() => { const s = document.querySelector('.vong'); window.__dt = new DataTransfer(); window.__s = s; s.dispatchEvent(new DragEvent('dragstart', { bubbles: true, cancelable: true, dataTransfer: window.__dt })); return new Promise(r => setTimeout(r, 40, true)); })()");
  await t.js("document.querySelector('#tha .nua[data-nua=\"1\"]').dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: window.__dt }))");
  await chup(t, '7-dang-keo');
  await t.js("window.__s.dispatchEvent(new DragEvent('dragend', { bubbles: true, dataTransfer: window.__dt }))");
  const p = await cr.moTrang(`${mt.url}trang.html?${q}`, 1500, 1100); await p.co("document.querySelectorAll('.to').length === 4");
  await chup(p, '5-trang-rieng');
  await p.rong(620, 1100); await chup(p, '6-trang-hep');
  // Điện thoại 390 px: màn danh mục, một trang có câu hỏi, và một ghi chú nằm ngay dưới đoạn của nó.
  await p.dongLai(); await t.dongLai();   // trang còn mở ở cửa sổ riêng thì app không mở nó lần thứ hai
  const dt = await cr.moTrang(mt.url, 390, 844, true), FR = '.o-trang.hoat iframe';
  await dt.co("document.querySelectorAll('.vong').length >= 4");
  await dt.bam('[data-xem="du-an"]');   // cửa sổ rộng ở trên đã để lại cách xem "Mới nhất"
  await chup(dt, '8-dien-thoai-danh-muc');
  await dt.co(`(${nut(2)}).querySelector('.the').textContent !== 'Cửa sổ riêng'`);
  await dt.js(`(${nut(2)}).id = 'dong-vong-2'`); await dt.bam('#dong-vong-2'); await dt.co("document.getElementById('app').classList.contains('hep-trang')"); await dt.co("document.querySelectorAll('.to').length === 4", FR);
  await dt.bam('[data-tab="1"]', FR); await chup(dt, '9-dien-thoai-cau-hoi');
  await dt.js("document.querySelector('[data-cho=\"mau-nen/pa1/hq\"] .ghi').scrollIntoView({ block: 'center' })", FR); await chup(dt, '10-dien-thoai-ghi-chu');
  // Phương án AI thêm vào sau ("Mới thêm") và phương án của chủ dự án ("Phương án của bạn"), chụp cả trang; rồi khung viết phương án.
  await dt.dongLai();
  const pa = await cr.moTrang(`${mt.url}trang.html?${q}`, 1500, 1000); await pa.co("document.querySelectorAll('.to').length === 4");
  await pa.bam('[data-tab="1"]'); await pa.js('window.scrollTo(0, 0)'); await chup(pa, '11-phuong-an-them-man-rong', true);
  await pa.bam('[data-tab="2"]'); await pa.bam('[data-to="do-kho"] [data-pr="them"]'); await pa.go('Hai màn và một cửa hàng nhỏ');
  await pa.js("document.querySelector('[data-to=\"do-kho\"] [data-pa=\"2\"]').scrollIntoView({ block: 'start' }); window.scrollBy(0, -130)"); await chup(pa, '12-khung-viet-phuong-an-man-rong');
  await pa.bam('[data-to="do-kho"] [data-pr="bo"]'); await pa.dongLai();
  const pd = await cr.moTrang(`${mt.url}trang.html?${q}`, 390, 844, true); await pd.co("document.querySelectorAll('.to').length === 4");
  await pd.bam('[data-tab="1"]'); await pd.js('window.scrollTo(0, 0)'); await chup(pd, '13-phuong-an-them-dien-thoai', true);
  await pd.bam('[data-tab="2"]'); await pd.bam('[data-to="do-kho"] [data-pr="them"]'); await pd.go('Hai màn và một cửa hàng nhỏ');
  await pd.js("document.querySelector('[data-to=\"do-kho\"] [data-pa=\"2\"] [data-chon]').scrollIntoView({ block: 'start' })"); await chup(pd, '14-khung-viet-phuong-an-dien-thoai');
} finally { await cr.dong(); await mc.tat(); }
