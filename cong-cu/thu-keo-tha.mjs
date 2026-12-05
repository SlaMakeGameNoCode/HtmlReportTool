// Thử kéo thả trong cửa sổ app. Kéo vào nửa trái, nửa phải: kéo thật bằng chuột (Chrome không màn hình chặn lần kéo lại rồi phát
// tiếp các bước vào, lướt qua, thả). Kéo ra ngoài cửa sổ: Chrome không màn hình không có "ngoài cửa sổ", nên phép thử phát đúng
// chuỗi sự kiện mà trình duyệt thật phát (bắt đầu kéo, rời cửa sổ, kết thúc kéo) và xem app xử lý thế nào. Cử chỉ thật của
// phần kéo ra ngoài phải thử bằng tay trên máy có màn hình.
//   node cong-cu/thu-keo-tha.mjs
import fs from 'node:fs';
import path from 'node:path';
import { MAU, batMayChu, cho, goi, moChrome, moiTruong, nghi, soThu } from './chung.mjs';

const { kiem, ket } = soThu('kéo thả');
const mt = moiTruong('keo-tha', 8167);
await goi(mt, 'create_round', { project: mt.duAn, job_title: 'Chọn màu nền', content: MAU() });
await goi(mt, 'create_round', { project: mt.duAn, job: 'chon-mau-nen', title: 'Vòng 2: còn một câu', content: MAU() });
await nghi(30);
await goi(mt, 'create_round', { project: mt.duAn, job_title: 'Đặt tên game', content: MAU() });
const mc = await batMayChu(mt), cr = await moChrome(mt);
const khoa = (viec, so) => JSON.stringify([mt.duAn, viec, so]);
const A1 = khoa('chon-mau-nen', 1), A2 = khoa('chon-mau-nen', 2), B1 = khoa('dat-ten-game', 1);
const nut = k => `[...document.querySelectorAll('.nhom:not(.ghim) .vong')].find(b => b.dataset.mo === ${JSON.stringify(k)})`;
const FR = i => `.o-trang[data-o="${i}"] iframe`;
let ok = 0;
try {
  const t = await cr.moTrang(mt.url, 1680, 1000);
  await t.co("document.querySelectorAll('.nhom:not(.ghim) .vong').length === 3"); await t.co(`document.querySelector(${JSON.stringify(FR(0))})`);
  const src = i => t.js(`document.querySelector(${JSON.stringify(FR(i))})?.dataset.src || ''`);
  const the = k => t.js(`(${nut(k)}).querySelector('.the').textContent`);
  const nua = async n => { const r = await t.js("(() => { const r = document.getElementById('cac-o').getBoundingClientRect(); return { l: r.left, t: r.top, w: r.width, h: r.height }; })()"); return { x: r.l + r.w * (n ? 0.75 : 0.25), y: r.t + r.h * 0.5 }; };
  const keoDong = async (k, dich) => { await t.js(`(${nut(k)}).id = 'keo-nguon'`); await t.keoChuot('#keo-nguon', dich); };
  const phu = () => t.js("document.getElementById('tha').hidden");
  const soRieng = async () => (await cr.cacTrang()).filter(x => x.url.includes('/trang.html?')).length;   // số cửa sổ riêng đang mở
  const trang0 = await src(0);
  kiem('lúc mở app: ô trái có trang đang chờ mới nhất, chưa chia đôi', trang0.includes('viec=dat-ten-game') && !(await t.js("document.getElementById('cac-o').classList.contains('hai')")), trang0);

  /* 1) Kéo thật bằng chuột vào hai nửa của vùng trang */
  await keoDong(A2, await nua(1));
  kiem('kéo một dòng thả vào nửa phải khi chưa chia: app tự chia đôi, trang mở ở ô phải, ô trái giữ nguyên', await t.js("document.getElementById('cac-o').classList.contains('hai') && document.querySelector('.o-trang[data-o=\"1\"]').classList.contains('hoat')") && (await src(1)).includes('viec=chon-mau-nen&vong=2') && await src(0) === trang0, [await src(0), await src(1)]);
  kiem('thả xong thì tấm phủ biến mất', await phu());
  await t.keoChuot('.o-trang[data-o="1"] .o-dau', await nua(0));
  kiem('kéo tiêu đề ô phải thả vào nửa trái: hai ô đổi trang cho nhau', (await src(0)).includes('viec=chon-mau-nen&vong=2') && await src(1) === trang0, [await src(0), await src(1)]);
  await keoDong(A1, await nua(0));
  kiem('kéo một dòng thả vào nửa trái: trang mở ở ô trái, ô phải giữ nguyên', (await src(0)).includes('vong=1') && await src(1) === trang0 && await phu(), [await src(0), await src(1)]);
  await keoDong(B1, await nua(0));
  kiem('kéo trang đang ở ô phải thả vào ô trái: không mở hai bản, hai ô đổi trang cho nhau', await src(0) === trang0 && (await src(1)).includes('vong=1'), [await src(0), await src(1)]);
  await t.co("document.querySelectorAll('.to').length === 4", FR(0));
  kiem('trang trong ô vẫn chạy bình thường sau khi kéo thả', await t.js("document.getElementById('tt').textContent.startsWith('Đã chọn 0 trên 3 câu')", FR(0)));

  /* 2) Chuỗi sự kiện của một lần kéo, phát tay để dừng lại xem giữa chừng */
  const batDau = k => t.js(`(() => { const s = ${nut(k)}; window.__dt = new DataTransfer(); window.__nguon = s; s.dispatchEvent(new DragEvent('dragstart', { bubbles: true, cancelable: true, dataTransfer: window.__dt })); return new Promise(r => setTimeout(r, 30, true)); })()`);
  const phat = (ten, them = '') => t.js(`(() => { const d = { bubbles: true, cancelable: true, dataTransfer: window.__dt${them} }; (${ten === 'dragend' ? 'window.__nguon' : 'document.documentElement'}).dispatchEvent(new DragEvent('${ten}', d)); return true; })()`);
  await batDau(A2);
  kiem('đang kéo: tấm phủ hiện hai nửa có chữ chỉ dẫn và lời nhắc kéo ra ngoài', !(await phu()) && await t.js("(() => { const c = [...document.querySelectorAll('#tha .nua span')].map(x => x.textContent); return c[0].includes('ô trái') && c[1].includes('ô phải') && document.querySelector('.tha-ngoai').textContent.includes('cửa sổ riêng'); })()"));
  await goi(mt, 'create_round', { project: mt.duAn, job_title: 'Việc đến giữa lúc kéo', content: MAU() });
  await nghi(1500);
  kiem('có tin đổi đến giữa lúc kéo: danh mục chưa vẽ lại, dòng đang kéo còn nguyên', await t.js("window.__nguon.isConnected && document.querySelectorAll('.nhom:not(.ghim) .vong').length === 3"));
  await phat('dragover'); await phat('dragend');
  kiem('nhả trong cửa sổ mà không vào nửa nào: không mở gì thêm, tấm phủ cất đi, danh mục vẽ lại', await phu() && await soRieng() === 0 && await t.co("document.querySelectorAll('.nhom:not(.ghim) .vong').length === 4").then(() => true, () => false));

  /* 3) Kéo ra ngoài cửa sổ: rời cửa sổ rồi kết thúc kéo */
  await t.bam('#tim');   // một lần bấm thật, để trình duyệt cho mở cửa sổ ngay sau đó
  await batDau(A2); await phat('dragleave', ', relatedTarget: null'); await phat('dragend');
  const rieng = await cho(async () => (await cr.cacTrang()).find(x => x.url.includes('/trang.html?') && x.url.includes('vong=2')), 5000, 'cửa sổ riêng').catch(() => null);
  kiem('kéo một dòng ra ngoài cửa sổ rồi nhả: trang mở ở cửa sổ riêng, danh mục ghi "Cửa sổ riêng"', !!rieng && await the(A2) === 'Cửa sổ riêng' && await phu(), await the(A2));
  await batDau(A1); await phat('dragleave', ', relatedTarget: null'); await phat('dragover'); await phat('dragend');
  kiem('kéo ra ngoài rồi quay lại trong cửa sổ mới nhả: không tách', await soRieng() === 1 && (await src(1)).includes('vong=1'));
  await t.js('window.__moThat = window.open; window.open = () => null; true');   // đóng vai trình duyệt chặn cửa sổ vì lần kéo lâu quá
  await batDau(A1); await phat('dragleave', ', relatedTarget: null'); await phat('dragend');
  kiem('trình duyệt chặn cửa sổ mới: trang ở nguyên trong ô, app đưa ra một nút để bấm', (await src(1)).includes('vong=1') && await t.js("document.getElementById('bao-nut')?.textContent") === 'Bấm vào đây để mở' && await the(A1) === 'Đã đóng');
  await t.js('window.open = window.__moThat; true'); await t.bam('#bao-nut');
  const rieng2 = await cho(async () => (await cr.cacTrang()).find(x => x.url.includes('/trang.html?') && x.url.includes('vong=1')), 5000, 'cửa sổ riêng thứ hai').catch(() => null);
  kiem('bấm nút đó: trang mở ở cửa sổ riêng, ô của nó trống lại', !!rieng2 && !(await src(1)) && await the(A1) === 'Cửa sổ riêng' && await t.js("document.getElementById('bao').textContent") === '');
  await keoDong(A2, await nua(0));
  kiem('kéo dòng của trang đang ở cửa sổ riêng vào ô: không mở bản thứ hai', await src(0) === trang0 && (await t.js("document.getElementById('bao').textContent")).includes('cửa sổ riêng'));
  kiem('không trang nào ném lỗi JavaScript', cr.loiTrang.length === 0, cr.loiTrang);
  ok = 1;
} catch (e) { console.log('  DỪNG GIỮA CHỪNG: ' + (e.stack || e)); }
await cr.dong(); await mc.tat();
process.exit(ket() || (ok ? 0 : 1));
