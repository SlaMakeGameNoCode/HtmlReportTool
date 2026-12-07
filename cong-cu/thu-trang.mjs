// Thử trang làm việc (ui/trang.html) bằng Chrome không màn hình, thao tác như người dùng: bấm chuột, kéo chuột bôi đen, gõ phím, dán ảnh.
// Sau mỗi thao tác, phép thử đọc file trong thư mục dự án giả để xem thứ vừa làm đã được lưu đúng chưa.
//   node cong-cu/thu-trang.mjs
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { MAU, api, batMayChu, cho, docJSON, goi, moChrome, moiTruong, nghi, soThu } from './chung.mjs';

const { kiem, ket } = soThu('trang làm việc');
const mt = moiTruong('trang', 8164), viec = 'chon-mau-nen', thuMuc = path.join(mt.duAn, 'docs/trang', viec);
await goi(mt, 'create_round', { project: mt.duAn, job_title: 'Chọn màu nền', content: MAU() });
// Lệnh t3 giả của T3 Code: ghi các tham số nó nhận vào một file, để thử "Gửi cho AI" tự gửi lời nhắn vào thread mà không đụng T3 Code thật.
const T3_GIA = path.join(mt.goc, 't3-gia'), T3_GHI = path.join(mt.goc, 't3-gia.json');
fs.writeFileSync(T3_GIA, `#!${process.execPath}\nrequire('fs').appendFileSync(${JSON.stringify(T3_GHI)}, JSON.stringify(process.argv.slice(2)) + '\\n');\n`, { mode: 0o755 });
const mc = await batMayChu(mt, { T3CODE_CLI_PATH: T3_GIA }), cr = await moChrome(mt);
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
  kiem('trang mở ở cửa sổ riêng mang biểu tượng của app, và máy chủ đưa được file biểu tượng', await t.js("document.querySelector('link[rel=icon]')?.href") === mt.url + 'icon.svg' && (await fetch(mt.url + 'icon.svg')).headers.get('content-type') === 'image/svg+xml');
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

  /* 3b) Bấm vào ảnh: ảnh mở thành lớp phủ riêng; cuộn chuột để phóng, kéo để dời, Esc hay bấm ra ngoài để đóng */
  const XEM = "document.getElementById('xem-anh')", TF = `${XEM}.querySelector('img').style.transform`;
  const chuot = (type, x, y, them = {}) => cr.lenh('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1, ...them }, t.s);
  const cuonTruoc = await t.js('window.scrollY');
  await t.bam('.ghi.hoi .anh img');
  kiem('bấm vào ảnh: lớp phủ hiện, ảnh vừa màn ở cỡ thật (ảnh nhỏ không bị phóng mờ)', await t.co(`!${XEM}.hidden && ${XEM}.querySelector('.xa-ti').textContent === '100 %'`).then(() => true, () => false));
  await chuot('mouseWheel', 750, 450, { deltaX: 0, deltaY: -400 }); await nghi(80);
  const ti = await t.js(`${XEM}.querySelector('.xa-ti').textContent`);
  kiem('cuộn chuột lên là phóng to, trang bên dưới không cuộn', parseInt(ti) > 150 && await t.js('window.scrollY') === cuonTruoc, { ti });
  const tf1 = await t.js(TF);
  await chuot('mousePressed', 750, 450); for (let i = 1; i <= 4; i++) await chuot('mouseMoved', 750 + 20 * i, 450 + 10 * i, { buttons: 1 }); await chuot('mouseReleased', 830, 490); await nghi(60);
  kiem('kéo để dời ảnh, nhả ra sau khi kéo thì lớp phủ vẫn mở', await t.js(TF) !== tf1 && !(await t.js(`${XEM}.hidden`)), { tf1, tf2: await t.js(TF) });
  await t.bam('#xem-anh [data-xa="vua"]');
  kiem('nút Vừa màn đưa ảnh về cỡ vừa màn', await t.js(`${XEM}.querySelector('.xa-ti').textContent`) === '100 %');
  await t.phimTat('Escape', 'Escape');
  kiem('Esc đóng lớp phủ', await t.js(`${XEM}.hidden && !document.documentElement.classList.contains('dang-xem-anh')`));
  await t.bam('.ghi.hoi .anh img'); await chuot('mousePressed', 20, 20); await chuot('mouseReleased', 20, 20); await nghi(60);
  kiem('bấm ra ngoài ảnh thì đóng, và không có ghi chú nào bị đụng tới', await t.js(`${XEM}.hidden && document.querySelectorAll('.ghi').length === 2`));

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
  // File đã có trên đĩa một nhịp trước khi trang nhận được câu trả lời của máy chủ, và tới lúc đó dòng tình trạng còn ghi "Đang lưu…": chờ dòng chữ, đừng đọc nó ngay.
  kiem('sửa sau khi gửi thì dấu đã gửi bị gỡ và trang nhắc gửi lại', await choFile(d => d.gui === null && d.chon['mau-nen'] === 1, 'gỡ dấu gửi') && await t.co("document.getElementById('tt').textContent.includes('Bạn vừa sửa sau khi gửi')", undefined, 3000).then(() => true, () => false) && await t.js("document.getElementById('sau-gui').hidden"), await t.js("document.getElementById('tt').textContent"));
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
  kiem('bản lưu là một file đứng riêng: không mang đường dẫn tới file biểu tượng của app', await b.js("document.querySelector('link[rel=icon]')") === null && !fs.readFileSync(path.join(thuMuc, 'vong-1.html'), 'utf8').includes('icon.svg'));
  await b.bam('[data-tab="1"]');
  kiem('bản lưu: chuyển tab được, không có nút chọn', await b.js(`${TO}.dataset.to === 'mau-nen' && getComputedStyle(document.querySelector('[data-to="mau-nen"] [data-chon]')).display === 'none'`));
  await b.rong(400);
  kiem('bản lưu: không có thanh kéo ngang ở bề rộng 400', !(await b.js('document.documentElement.scrollWidth > document.documentElement.clientWidth')));
  await b.dongLai();

  /* 11) Phương án của chủ dự án: thêm, chọn, sửa, xoá, nạp lại, gửi. Một việc khác, một trang mới, để các phần trên không đổi số */
  const viec2 = 'chon-cach-mo-tu-xa', thuMuc2 = path.join(mt.duAn, 'docs/trang', viec2), U2 = `${mt.url}trang.html?duAn=${encodeURIComponent(mt.duAn)}&viec=${viec2}&vong=1`;
  const tl2 = () => docJSON(path.join(thuMuc2, 'vong-1.tra-loi.json'));
  const choFile2 = (dk, ten) => cho(() => { try { return dk(tl2()); } catch { return false; } }, 5000, ten).then(() => true, () => false);
  const co = (tr, dk, ms = 6000) => tr.co(dk, null, ms).then(() => true, () => false);
  const tt2 = tr => tr.js("document.getElementById('tt').textContent");
  const MN = '[data-to="mau-nen"]', DK = '[data-to="do-kho"]';
  await goi(mt, 'create_round', { project: mt.duAn, job_title: 'Chọn cách mở từ xa', content: MAU() });
  const p = await cr.moTrang(U2); await p.co("document.querySelectorAll('.to').length === 4");
  kiem('dưới các phương án của mỗi câu hỏi có nút "Thêm phương án của tôi"; tab văn không có', await p.js(`[...document.querySelectorAll('[data-pr="them"]')].map(x => x.closest('.to').dataset.to + ':' + x.textContent).join() === 'mau-nen:Thêm phương án của tôi,do-kho:Thêm phương án của tôi,ten-game:Thêm phương án của tôi' && [...document.querySelectorAll('.ds-pa')].every(d => d.lastElementChild.matches('[data-pa-rieng]'))`));
  await p.bam('[data-tab="1"]'); await p.bam(`${MN} [data-pr="them"]`);
  kiem('bấm nút: khung viết mở tại chỗ, có ô tên một dòng và ô mô tả nhiều dòng, nút "Lưu phương án" và "Bỏ"; con trỏ ở ô tên', await p.js(`(() => { const k = document.querySelector('[data-pa-rieng="mau-nen"] .pr-khung'), a = document.activeElement; return !!k && a.id === 'pr-ten-mau-nen' && a.tagName === 'INPUT' && document.getElementById('pr-la-mau-nen').tagName === 'TEXTAREA' && [...k.querySelectorAll('button')].map(x => x.textContent).join() === 'Lưu phương án,Bỏ' && !document.querySelector('${MN} [data-pr="them"]'); })()`));
  await p.bam(`${MN} [data-pr="luu"]`);
  kiem('lưu khi chưa có tên: không lưu gì, ô tên nhắc là phải có tên', await p.js(`document.getElementById('pr-ten-mau-nen').placeholder.includes('cần có tên') && document.activeElement.id === 'pr-ten-mau-nen' && !document.querySelector('.pa-rieng')`) && !fs.existsSync(path.join(thuMuc2, 'vong-1.tra-loi.json')));
  await p.go('Dùng Tailscale'); await p.bam('#pr-la-mau-nen'); await p.go('Một địa chỉ cố định.\nLink dùng mãi.');
  await p.bam(`${MN} [data-pr="luu"]`);
  kiem('lưu: thành một thẻ nằm sau các phương án của AI, mang nhãn "Phương án của bạn", được chọn luôn; nút thêm không còn, thẻ có Sửa và Xoá', await p.js(`(() => { const ds = [...document.querySelectorAll('${MN} .pa')], r = ds.at(-1); return ds.length === 3 && r.matches('.pa-rieng.chon') && r.querySelector('.muc-ten').textContent === 'Phương án của bạn' && r.querySelector('h4').textContent === 'Dùng Tailscale' && r.querySelector('.pr-la').textContent === 'Một địa chỉ cố định.\\nLink dùng mãi.' && getComputedStyle(r.querySelector('.dau-chon')).display !== 'none' && [...r.querySelectorAll('button')].map(x => x.textContent).join() === 'Bỏ chọn phương án này,Sửa,Xoá' && !document.querySelector('${MN} [data-pr="them"]') && document.querySelectorAll('${MN} .pa.chon').length === 1 && !r.querySelector('[data-k]'); })()`));
  kiem('phương án của chủ dự án nằm trong file câu trả lời: rieng có tên và mô tả, chon là "rieng"', await choFile2(d => d.chon['mau-nen'] === 'rieng' && d.rieng['mau-nen'].ten === 'Dùng Tailscale' && d.rieng['mau-nen'].la === 'Một địa chỉ cố định.\nLink dùng mãi.', 'phương án tự thêm trong file'));
  kiem('câu chọn phương án tự thêm được tính là đã chọn: dòng tình trạng và dấu trên nút tab', (await tt2(p)).startsWith('Đã chọn 1 trên 3 câu') && await p.js("document.querySelector('[data-tab=\"1\"]').classList.contains('xong')"), await tt2(p));
  await p.bam(`${MN} [data-pa="0"] [data-chon]`);
  kiem('chọn một phương án của AI sau đó: thẻ của chủ dự án còn đó, không còn được chọn', await p.js(`document.querySelector('${MN} [data-pa="0"]').classList.contains('chon') && !document.querySelector('${MN} .pa-rieng').classList.contains('chon') && document.querySelector('${MN} .pa-rieng [data-chon]').textContent === 'Chọn phương án này'`) && await choFile2(d => d.chon['mau-nen'] === 0 && d.rieng['mau-nen'].ten === 'Dùng Tailscale', 'chọn phương án A'));
  await p.bam(`${MN} .pa-rieng [data-chon]`);
  kiem('chọn lại phương án của mình bằng nút trên thẻ: phương án kia bỏ chọn', await p.js(`document.querySelectorAll('${MN} .pa.chon').length === 1 && document.querySelector('${MN} .pa-rieng').classList.contains('chon')`) && await choFile2(d => d.chon['mau-nen'] === 'rieng', 'chọn lại phương án tự thêm'));
  await p.bam(`${MN} [data-pr="sua"]`);
  kiem('Sửa: khung mở lại với tên và mô tả đang có', await p.js(`document.activeElement.id === 'pr-ten-mau-nen' && document.activeElement.value === 'Dùng Tailscale' && document.getElementById('pr-la-mau-nen').value === 'Một địa chỉ cố định.\\nLink dùng mãi.' && !document.querySelector('${MN} .pa-rieng')`));
  await p.go(' Funnel'); await p.bam(`${MN} [data-pr="bo"]`);
  kiem('Bỏ khi đang sửa: thẻ trở lại như cũ, file không đổi', await p.js(`document.querySelector('${MN} .pa-rieng.chon h4').textContent === 'Dùng Tailscale'`) && tl2().rieng['mau-nen'].ten === 'Dùng Tailscale');
  await p.bam(`${MN} [data-pr="sua"]`); await p.go(' Funnel'); await p.phimTat('Enter', 'Enter');
  kiem('sửa tên rồi nhấn Enter ở ô tên: lưu, lựa chọn của câu giữ nguyên', await choFile2(d => d.rieng['mau-nen'].ten === 'Dùng Tailscale Funnel' && d.chon['mau-nen'] === 'rieng', 'tên đã sửa') && await p.js(`document.querySelector('${MN} .pa-rieng.chon h4').textContent === 'Dùng Tailscale Funnel'`));
  await p.den(U2); await p.co("document.querySelectorAll('.to').length === 4");
  kiem('nạp lại trang: thẻ của chủ dự án còn nguyên và đang được chọn; hai câu kia vẫn có nút thêm', await p.js(`document.querySelector('.to:not([hidden])').dataset.to === 'mau-nen' && document.querySelector('${MN} .pa-rieng.chon h4').textContent === 'Dùng Tailscale Funnel' && document.querySelector('${MN} .pr-la').textContent.endsWith('Link dùng mãi.') && [...document.querySelectorAll('[data-pr="them"]')].map(x => x.closest('.to').dataset.to).join() === 'do-kho,ten-game'`));
  await p.bam('#gui');
  kiem('gửi: câu chọn phương án tự thêm không bị nhắc là chưa chọn', await choFile2(d => typeof d.gui === 'number', 'giờ gửi') && await p.js("(() => { const c = document.getElementById('bao-chep').textContent; return c.includes('Còn câu chưa chọn: 2. Độ khó, 3. Tên.') && !c.includes('Màu nền'); })()"), await p.js("document.getElementById('bao-chep').textContent"));
  r = await goi(mt, 'get_answers', { project: mt.duAn, job: viec2 });
  kiem('get_answers: câu đó ghi "Phương án của chủ dự án: <tên>", kèm tên và mô tả của phương án', r.kq.status === 'cho-ai' && r.kq.choices[0].chosen === 'Phương án của chủ dự án: Dùng Tailscale Funnel' && r.kq.choices[0].ownOption.name === 'Dùng Tailscale Funnel' && r.kq.choices[0].ownOption.description === 'Một địa chỉ cố định.\nLink dùng mãi.' && r.kq.choices[1].chosen === null && !('ownOption' in r.kq.choices[1]), r.kq);
  await p.bam(`${MN} [data-pr="sua"]`);
  await p.js("(() => { const o = document.getElementById('pr-la-mau-nen'); o.focus(); o.setSelectionRange(o.value.length, o.value.length); return true; })()");
  await p.go(' Thêm một dòng.'); await p.phimTat('Enter', 'Enter', 2);
  kiem('sửa phương án của mình sau khi gửi (Ctrl+Enter ở ô mô tả): dấu đã gửi bị gỡ và trang nhắc gửi lại, như mọi thay đổi khác', await choFile2(d => d.gui === null && d.rieng['mau-nen'].la.endsWith('Link dùng mãi. Thêm một dòng.'), 'gỡ dấu gửi') && (await tt2(p)).includes('Bạn vừa sửa sau khi gửi') && await p.js("document.getElementById('sau-gui').hidden"), await tt2(p));
  await p.bam(`${MN} [data-pr="xoa"]`);
  kiem('bấm Xoá lần đầu chỉ hỏi lại', await p.js(`document.querySelector('${MN} [data-pr="xoa"]').textContent`) === 'Bấm lần nữa để xoá' && !!tl2().rieng['mau-nen']);
  await p.bam(`${MN} [data-pr="xoa"]`);
  kiem('bấm lần nữa: thẻ mất, câu trở lại chưa chọn, nút thêm hiện lại', await choFile2(d => !d.rieng['mau-nen'] && d.chon['mau-nen'] === undefined, 'đã xoá') && await p.js(`!document.querySelector('${MN} .pa-rieng') && !!document.querySelector('${MN} [data-pr="them"]') && document.querySelectorAll('${MN} .pa.chon').length === 0 && !document.querySelector('[data-tab="1"]').classList.contains('xong')`) && (await tt2(p)).startsWith('Đã chọn 0 trên 3 câu'), await tt2(p));
  await p.bam(`${MN} [data-pr="them"]`); await p.go('Gõ xong quên bấm lưu');
  await p.bam('[data-tab="3"]'); await p.bam('[data-to="ten-game"] [data-pr="them"]'); await p.bam('#pr-la-ten-game'); await p.go('chỉ có mô tả');
  await p.bam('#gui');
  kiem('bấm Gửi cho AI khi còn khung đang mở: khung đã có tên được lưu và chọn luôn, không mất chữ đã gõ', await choFile2(d => d.rieng['mau-nen']?.ten === 'Gõ xong quên bấm lưu' && d.chon['mau-nen'] === 'rieng' && typeof d.gui === 'number', 'lưu khung khi gửi') && await p.js(`document.querySelector('${MN} .pa-rieng.chon h4').textContent === 'Gõ xong quên bấm lưu'`), tl2());
  kiem('khung chưa có tên thì chưa được lưu, và lời báo sau khi gửi nói rõ điều đó; chữ trong khung còn nguyên', await p.js(`document.getElementById('bao-chep').textContent.includes('Phương án bạn đang viết ở 3. Tên chưa có tên nên chưa được lưu.') && document.getElementById('pr-la-ten-game').value === 'chỉ có mô tả'`) && !tl2().rieng['ten-game'], await p.js("document.getElementById('bao-chep').textContent"));
  await p.bam('[data-to="ten-game"] [data-pr="bo"]');

  /* 12) AI thêm phương án vào trang đang mở (trang đứng một mình, tự nối luồng sự kiện): không nạp lại, không mất gì đang làm dở */
  const PA2 = (ten, them = {}) => ({ ten, la: `${ten}: là gì.`, hq: `${ten}: hệ quả, viết đủ dài để thẻ của phương án này cao như một thẻ thật trên trang.`, ...them });
  const them = (tab, option) => goi(mt, 'add_option', { project: mt.duAn, job: viec2, tab, option });
  // Một lựa chọn và một ghi chú bám vào phương án thứ hai; rồi ba thứ đang làm dở: một ô ghi chú đang gõ ở tab đầu, một ý đang gõ, và khung viết phương án đang mở.
  await p.bam('[data-tab="2"]'); await p.bam(`${DK} [data-pa="1"] [data-chon]`);
  await p.boiDen('do-kho/pa1/hq', 'vòng chơi đầy đủ'); await p.bam('#noi .b-hoi'); await p.go('đầy đủ là gồm những gì?'); await p.phimTat('Enter', 'Enter', 2);
  await p.bam('[data-tab="0"]'); await p.bam('[data-to="mo-dau"] [data-chung="gopy"]'); await p.go('góp ý đang gõ dở');
  await p.bam('[data-tab="2"]'); await p.bam('#loi-do-kho'); await p.go('một ý đang gõ dở');
  await p.bam(`${DK} [data-pr="them"]`); await p.go('Phương án đang viết');
  await choFile2(d => d.gui === null && d.chon['do-kho'] === 1 && d.ghi.length === 1 && d.loi['do-kho'] === 'một ý đang gõ dở' && d.nhap?.chu === 'góp ý đang gõ dở', 'các thứ vừa làm đã lưu');
  await p.js('window.__chuaNapLai = true');
  const DO = `(() => { const o = document.getElementById('pr-ten-do-kho'), r = o.getBoundingClientRect(), a = document.activeElement; return { top: Math.round(r.top), cuon: Math.round(scrollY), giu: a && a.id, gt: o.value, vt: o.selectionStart, y: document.getElementById('loi-do-kho').value, nhap: document.getElementById('o-nhap')?.value, soThe: document.querySelectorAll('${DK} .pa').length, song: window.__chuaNapLai === true }; })()`;
  const doTruoc = await p.js(DO);
  r = await them('do-kho', PA2('Một màn và cửa hàng'));
  kiem('add_option trên trang đang mở: công cụ nhận', r.ma === 0 && r.kq.option === 'Phương án thêm: Một màn và cửa hàng', r.loi || r.kq);
  kiem('phương án mới hiện trên trang đang mở sau vài giây', await co(p, `document.querySelectorAll('${DK} .pa').length === 4`));
  const doSau = await p.js(DO);
  kiem('trang không nạp lại; chữ đang gõ, con trỏ, khung đang mở, ý đang gõ và ô ghi chú đang gõ ở tab khác đều còn nguyên', doSau.song && doSau.giu === 'pr-ten-do-kho' && doSau.gt === 'Phương án đang viết' && doSau.vt === doTruoc.vt && doSau.y === 'một ý đang gõ dở' && doSau.nhap === 'góp ý đang gõ dở' && doTruoc.soThe === 3, { doTruoc, doSau });
  kiem('thẻ mới chen vào phía trên ô đang gõ mà ô đó đứng yên trên màn hình (trang tự cuộn bù)', Math.abs(doSau.top - doTruoc.top) <= 1 && doSau.cuon - doTruoc.cuon > 100, { doTruoc, doSau });
  kiem('thẻ mới nằm sau các phương án cũ và trước chỗ của chủ dự án, mang nhãn "Mới thêm"; các mức cũ giữ tên, dòng đề đổi theo', await p.js(`(() => { const ds = [...document.querySelectorAll('${DK} .pa')]; return ds.map(x => x.querySelector('.muc-ten').textContent).join() === 'Mức Thấp,Mức Vừa,Mức Cao,Phương án thêm' && ds.map(x => x.querySelectorAll('.moi-them').length).join() === '0,0,0,1' && ds[3].querySelector('.moi-them').textContent === 'Mới thêm' && ds[3].querySelector('h4').textContent === 'Một màn và cửa hàng' && ds[3].nextElementSibling.matches('[data-pa-rieng]') && ds[3].querySelector('[data-k="do-kho/pa3/hq"]').textContent.startsWith('Một màn và cửa hàng: hệ quả') && document.querySelector('${DK} [data-so-pa]').textContent === 'Bốn phương án: ba mức từ thấp đến cao và một phương án thêm' && document.querySelectorAll('${DK} .bac').length === 3; })()`), await p.js(`document.querySelector('${DK} [data-so-pa]').textContent`));
  kiem('lựa chọn và ghi chú có từ trước vẫn bám đúng phương án của chúng', await p.js(`document.querySelectorAll('${DK} .pa.chon').length === 1 && document.querySelector('${DK} [data-pa="1"]').classList.contains('chon') && document.querySelector('[data-cho="do-kho/pa1/hq"] .ghi .ghi-chu').textContent === 'đầy đủ là gồm những gì?' && document.querySelector('[data-k="do-kho/pa1/hq"] mark.m1').textContent === 'vòng chơi đầy đủ'`) && tl2().chon['do-kho'] === 1);
  await p.go(', gõ tiếp'); await p.bam(`${DK} [data-pr="luu"]`);
  kiem('gõ tiếp vào khung rồi lưu: chữ vào đúng ô, phương án của chủ dự án được lưu', await choFile2(d => d.rieng['do-kho']?.ten === 'Phương án đang viết, gõ tiếp' && d.chon['do-kho'] === 'rieng', 'khung lưu sau khi có phương án mới'), tl2());
  await p.bam(`${DK} [data-pa="3"] [data-chon]`);
  kiem('phương án mới chọn được như các phương án khác; AI đọc ra đúng tên', await choFile2(d => d.chon['do-kho'] === 3, 'chọn phương án mới') && await p.js(`document.querySelector('${DK} [data-pa="3"]').classList.contains('chon') && !document.querySelector('${DK} .pa-rieng').classList.contains('chon')`) && (await goi(mt, 'get_answers', { project: mt.duAn, job: viec2 })).kq.choices[1].chosen === 'Phương án thêm: Một màn và cửa hàng');
  // Phương án thêm vào câu ở một tab khác: nút tab của câu đó mang dấu "mới" cho tới khi thẻ mới hiện ra trên màn hình
  await p.js(`document.querySelector('${DK} [data-pa="3"]').scrollIntoView({ block: 'center' })`);
  kiem('thẻ mới đã hiện trên màn hình thì nút tab không mang dấu "mới"', await co(p, "!document.querySelector('.tab-moi')", 3000));
  r = await them('mau-nen', PA2('Nền theo giờ trong ngày', { kt: 'Hai bảng màu.' }));
  kiem('AI thêm phương án vào câu ở tab khác: nút tab của câu đó mang dấu "mới", tab đang mở thì không', await co(p, `!!document.querySelector('[data-tab="1"] .tab-moi') && document.querySelectorAll('.tab-moi').length === 1`) && await p.js(`document.querySelector('[data-tab="1"] .tab-moi').textContent.startsWith('mới') && document.querySelectorAll('${MN} .pa').length === 4 && window.__chuaNapLai === true`), await p.js("document.getElementById('tabs').textContent"));
  await p.bam('#gui');
  kiem('bấm Gửi cho AI khi còn phương án mới chưa xem: lời báo sau khi gửi nhắc câu đó', await choFile2(d => typeof d.gui === 'number', 'giờ gửi lần ba') && await p.js("document.getElementById('bao-chep').textContent.includes('AI mới thêm phương án mà bạn chưa xem ở 1. Màu nền.')"), await p.js("document.getElementById('bao-chep').textContent"));
  r = await them('mau-nen', PA2('Thêm sau khi đã gửi'));
  kiem('đã gửi rồi thì AI không thêm được vào trang này nữa', r.ma === 1 && /already sent their answers/.test(r.loi), r.loi || r.kq);
  await p.bam(`${DK} [data-pa="3"] [data-chon]`); await p.bam(`${DK} [data-pa="3"] [data-chon]`);   // một thay đổi rồi trả lại như cũ: dấu đã gửi tự gỡ
  await choFile2(d => d.gui === null && d.chon['do-kho'] === 3, 'gỡ dấu gửi lần ba');
  await p.js('window.scrollTo(0, 0)'); await p.bam('[data-tab="1"]'); await nghi(400);   // về đầu trang trước khi mở tab: thẻ mới của câu đó nằm dưới màn hình
  kiem('mở tab đó khi thẻ mới còn nằm dưới màn hình: dấu "mới" vẫn còn', await p.js(`!!document.querySelector('[data-tab="1"] .tab-moi') && document.querySelector('${MN} [data-pa="2"]').getBoundingClientRect().top > innerHeight * 0.8`), await p.js(`document.querySelector('${MN} [data-pa="2"]').getBoundingClientRect().top`));
  await p.js(`document.querySelector('${MN} [data-pa="2"]').scrollIntoView({ block: 'center' })`);
  kiem('thẻ mới hiện ra giữa màn hình: dấu "mới" được gỡ, và trình duyệt nhớ là đã thấy', await co(p, "!document.querySelector('.tab-moi')", 4000) && await p.js("JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k => k.startsWith('doclab:pa-xem:')))).join() === 'do-kho/pa3,mau-nen/pa2'"), await p.js("JSON.stringify(Object.entries(localStorage))"));
  // Đang bôi đen một đoạn (thanh Hỏi / Góp ý đang nổi), và trang còn mở ở một cửa sổ thứ hai
  const p2 = await cr.moTrang(U2); await p2.co("document.querySelectorAll('.to').length === 4");
  kiem('mở trang ở cửa sổ thứ hai: phương án thêm vào sau mang nhãn "Mới thêm"; phương án đã thấy rồi thì nút tab không báo lại', await p2.js(`document.querySelectorAll('.moi-them').length === 2`) && await co(p2, "!document.querySelector('.tab-moi')", 3000));
  // Từ đây trang này chạy như một trình duyệt không tự giữ chỗ cuộn khi có thứ chen vào phía trên (Safari không có "scroll anchoring"):
  // tắt cách tự bù của Chrome cho cả trang, để lần chèn kế tiếp chỉ còn dựa vào phần tự cuộn bù của trang (giuChoNhin).
  await p.js(`document.head.insertAdjacentHTML('beforeend', '<style>html{overflow-anchor:none!important}</style>'); true`);
  await p.boiDen('mau-nen/vi', 'khớp với yêu cầu');
  const DOAN = `(() => { const s = getSelection(), r = s.rangeCount ? s.getRangeAt(0).getBoundingClientRect() : null, n = document.getElementById('noi'), rn = n.getBoundingClientRect(); return { chu: s.toString(), top: r && Math.round(r.top), noi: getComputedStyle(n).display, cach: r && Math.round(rn.top - r.top), cuon: Math.round(scrollY) }; })()`;
  const dTruoc = await p.js(DOAN);
  r = await them('mau-nen', PA2('Để người chơi tự chọn nền'));
  kiem('phương án thứ tư của câu tới cả hai cửa sổ đang mở trang', r.ma === 0 && await co(p, `document.querySelectorAll('${MN} .pa').length === 5`) && await co(p2, `document.querySelectorAll('${MN} .pa').length === 5`), r.loi || r.kq);
  const dSau = await p.js(DOAN);
  kiem('đoạn đang bôi đen còn nguyên và đứng yên trên màn hình, cả khi trình duyệt không tự giữ chỗ cuộn; thanh Hỏi / Góp ý vẫn nổi cạnh nó', dTruoc.chu === 'khớp với yêu cầu' && dSau.chu === dTruoc.chu && dTruoc.noi === 'flex' && dSau.noi === 'flex' && Math.abs(dSau.top - dTruoc.top) <= 1 && Math.abs(dSau.cach - dTruoc.cach) <= 2 && dSau.cuon - dTruoc.cuon > 100, { dTruoc, dSau });
  await p.bam('#noi .b-gop'); await p.go('góp ý sau khi có phương án mới'); await p.phimTat('Enter', 'Enter', 2);
  kiem('bấm Góp ý trên thanh đó: ghi chú bám đúng đoạn đã bôi đen', await choFile2(d => d.ghi.some(g => g.khoi === 'mau-nen/vi' && g.doan === 'khớp với yêu cầu' && g.chu === 'góp ý sau khi có phương án mới'), 'góp ý sau khi thêm'), tl2().ghi);
  kiem('không cửa sổ nào nạp lại hay ngừng lưu vì phương án mới; cửa sổ đang trả lời vẫn lưu được', await p.js("window.__chuaNapLai === true && document.getElementById('canh-lech').hidden") && await p2.js("document.getElementById('canh-lech').hidden") && !(await tt2(p)).includes('ngừng lưu'));
  await p2.dongLai();
  r = await them('mau-nen', PA2('Phương án thứ năm'));
  kiem('câu đã đủ bốn phương án: công cụ từ chối, trang không đổi', r.ma === 1 && /already has 4 options/.test(r.loi) && await p.js(`document.querySelectorAll('${MN} .pa').length === 5 && document.querySelector('${MN} [data-so-pa]').textContent === 'Bốn phương án'`), r.loi);
  // File của vòng bị đổi kiểu khác (không phải nối phương án vào cuối): trang không tự đổi gì, chỉ mời nạp lại
  const tepND2 = path.join(thuMuc2, 'vong-1.json'), nd2 = docJSON(tepND2);
  nd2.tab[0].khoi[1].c = 'Tiêu đề bị sửa tay'; fs.writeFileSync(tepND2, JSON.stringify(nd2, null, 1) + '\n');
  kiem('file của vòng bị sửa kiểu khác: trang không nạp lại, không tự đổi chữ, chỉ hiện lời mời nạp lại', await co(p, "!document.getElementById('canh-lech').hidden && document.getElementById('canh-lech').textContent.includes('AI vừa sửa nội dung của trang này')") && await p.js(`window.__chuaNapLai === true && document.querySelector('[data-k="mo-dau/b1"]').textContent === 'Một tiêu đề nhỏ'`));

  /* 13) Vòng đóng lại và bản lưu .html: thẻ của chủ dự án không còn nút, nhãn "Mới thêm" vẫn còn */
  await goi(mt, 'create_round', { project: mt.duAn, job: viec2, title: 'Vòng 2', content: MAU() });
  kiem('việc có vòng mới: trang đóng lại thành chỉ để đọc; thẻ của chủ dự án còn đó, không còn nút nào; câu chưa có thì không mời thêm', await co(p, "document.documentElement.classList.contains('chi-xem') && document.querySelectorAll('.to').length === 4") && await p.js(`(() => { const r = [...document.querySelectorAll('.pa-rieng')]; return r.length === 2 && r.every(x => [...x.querySelectorAll('button')].every(n => n.getClientRects().length === 0)) && document.querySelector('${MN} .pa-rieng h4').textContent === 'Gõ xong quên bấm lưu' && !document.querySelector('[data-pr="them"]') && getComputedStyle(document.querySelector('[data-pa-rieng="ten-game"]')).display === 'none'; })()`));
  kiem('trang chỉ để đọc: phương án thêm vào sau vẫn mang nhãn "Mới thêm", lựa chọn còn nguyên, không nút tab nào mang dấu "mới"', await p.js(`[...document.querySelectorAll('.pa')].filter(x => x.querySelector('.moi-them')).map(x => x.closest('.to').dataset.to + '/' + x.dataset.pa).join() === 'mau-nen/2,mau-nen/3,do-kho/3' && document.querySelector('${DK} [data-pa="3"]').classList.contains('chon') && document.querySelector('${MN} .pa-rieng').classList.contains('chon') && !document.querySelector('.tab-moi')`));
  await cho(() => { const h = fs.readFileSync(path.join(thuMuc2, 'vong-1.html'), 'utf8'); return h.includes('góp ý sau khi có phương án mới') && h.includes('Để người chơi tự chọn nền'); }, 6000, 'bản lưu mới của việc thứ hai').catch(() => {});
  const b2 = await cr.moTrang('file://' + path.join(thuMuc2, 'vong-1.html')); await b2.co("document.querySelectorAll('.to').length === 4");
  await b2.bam('[data-tab="1"]');
  kiem('bản lưu .html: có thẻ của chủ dự án (đang được chọn, không nút) và nhãn "Mới thêm" trên phương án thêm vào sau', await b2.js(`(() => { const r = document.querySelector('${MN} .pa-rieng'); return document.documentElement.classList.contains('chi-xem') && r.classList.contains('chon') && r.querySelector('.muc-ten').textContent === 'Phương án của bạn' && r.querySelector('h4').textContent === 'Gõ xong quên bấm lưu' && [...r.querySelectorAll('button')].every(n => n.getClientRects().length === 0) && [...document.querySelectorAll('${MN} .pa')].map(x => x.querySelectorAll('.moi-them').length).join() === '0,0,1,1,0' && document.querySelectorAll('.moi-them').length === 3 && !document.querySelector('.tab-moi'); })()`));
  const tran2 = [];
  for (const w of [1500, 700, 400]) { await b2.rong(w); for (let i = 1; i < 4; i++) { await b2.js(`document.querySelector('[data-tab="${i}"]').click()`); await nghi(40); if (await b2.js('document.documentElement.scrollWidth > document.documentElement.clientWidth')) tran2.push(`${w}px tab ${i}`); } }
  kiem('bản lưu có phương án thêm và phương án của chủ dự án: không có thanh kéo ngang ở 1500, 700, 400', tran2.length === 0, tran2);

  /* 14) Ảnh AI đưa vào trang (ảnh chụp lỗi, ảnh so sánh): bấm vào là mở lớp xem ảnh to, cả trên trang lẫn trong bản lưu .html */
  const hinh = path.join(mt.duAn, 'hinh-loi.png');
  fs.writeFileSync(hinh, Buffer.from((await cr.lenh('Page.captureScreenshot', { format: 'png' }, b2.s)).data, 'base64'));
  await goi(mt, 'create_round', { project: mt.duAn, job_title: 'Báo cáo có ảnh', content: { tab: [{ id: 'bc', nhan: 'Báo cáo', ten: 'Ảnh chụp lỗi', khoi: [{ k: 'p', c: 'Ảnh chụp lúc lỗi:' }, { k: 'anh', tep: 'hinh-loi.png', chu: 'Màn hình lúc lỗi' }] }] } });
  const pa = await cr.moTrang(`${mt.url}trang.html?duAn=${encodeURIComponent(mt.duAn)}&viec=bao-cao-co-anh&vong=1`);
  await pa.co("document.querySelector('.hinh-anh img')?.complete");
  await pa.bam('.hinh-anh img');
  kiem('ảnh trong nội dung của AI: bấm vào thì lớp xem ảnh to mở, ảnh thu vừa màn (dưới 100 %)', await pa.co("!document.getElementById('xem-anh').hidden && parseInt(document.querySelector('#xem-anh .xa-ti').textContent) < 100").then(() => true, () => false));
  await cr.lenh('Input.dispatchMouseEvent', { type: 'mouseWheel', x: 700, y: 400, deltaX: 0, deltaY: -500 }, pa.s); await nghi(80);
  kiem('cuộn chuột trên ảnh của AI là phóng to', parseInt(await pa.js("document.querySelector('#xem-anh .xa-ti').textContent")) >= 100);
  await pa.phimTat('Escape', 'Escape');
  const tepBC = path.join(mt.duAn, 'docs/trang/bao-cao-co-anh/vong-1.html');
  await cho(() => fs.existsSync(tepBC), 6000, 'bản lưu của báo cáo có ảnh');
  const b3 = await cr.moTrang('file://' + tepBC); await b3.co("document.querySelector('.hinh-anh img')?.complete");
  await b3.bam('.hinh-anh img');
  kiem('bản lưu .html: bấm vào ảnh cũng mở lớp xem ảnh to', await b3.co("!document.getElementById('xem-anh').hidden && document.querySelector('#xem-anh img').naturalWidth > 0").then(() => true, () => false));

  /* 15) Video trong trang: trình phát hiện, đọc được độ dài, tua được (máy chủ trả từng đoạn); bản lưu .html chỉ có dòng báo */
  const vdTep = path.join(mt.duAn, 'thu.webm');
  const ff = spawnSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'testsrc2=s=320x180:d=3:r=15', '-c:v', 'libvpx-vp9', '-b:v', '200k', '-y', vdTep]);
  if (ff.status !== 0) console.log('  (bỏ qua phần video: máy không có ffmpeg)');
  else {
    await goi(mt, 'create_round', { project: mt.duAn, job_title: 'Báo cáo có video', content: { tab: [{ id: 'bc', nhan: 'Báo cáo', ten: 'Video lỗi', khoi: [{ k: 'p', c: 'Video lúc lỗi:' }, { k: 'video', tep: 'thu.webm', chu: 'Quay lại lỗi' }] }] } });
    const pv = await cr.moTrang(`${mt.url}trang.html?duAn=${encodeURIComponent(mt.duAn)}&viec=bao-cao-co-video&vong=1`);
    kiem('trang có video: trình phát hiện và đọc được độ dài video (3 giây)', await pv.co("(() => { const v = document.querySelector('.hinh-anh video'); return v && v.readyState >= 1 && Math.round(v.duration) === 3; })()").then(() => true, () => false));
    const vdSrc = await pv.js("document.querySelector('.hinh-anh video').getAttribute('src')");
    const rr = await fetch(mt.url + vdSrc.replace(/^\//, ''), { headers: { Range: 'bytes=10-19' } });
    kiem('máy chủ trả đúng một đoạn của video khi được hỏi từng đoạn (để tua được)', rr.status === 206 && (await rr.arrayBuffer()).byteLength === 10 && rr.headers.get('content-type') === 'video/webm', rr.status);
    const tepBV = path.join(mt.duAn, 'docs/trang/bao-cao-co-video/vong-1.html');
    await cho(() => fs.existsSync(tepBV), 6000, 'bản lưu của báo cáo có video');
    const b4 = await cr.moTrang('file://' + tepBV); await b4.co("document.querySelectorAll('.to').length === 1");
    kiem('bản lưu .html không mang video, chỉ có dòng báo mở trong DOC.LAB', await b4.js("!document.querySelector('video') && !!document.querySelector('.video-thieu')"));
  }

  /* 16) Ô Cài đặt của cửa sổ app: tiếng Anh và giao diện tối, đổi ngay ở cửa sổ app và ở trang đang mở trong ô, không nạp lại */
  const app = await cr.moTrang(`${mt.url}?duAn=${encodeURIComponent(mt.duAn)}&viec=${viec}&vong=1`);
  const KH = '.o-trang[data-o="0"] iframe';
  await app.co(`document.querySelector('${KH}') && document.querySelector('${KH}').contentDocument?.querySelectorAll('.to').length > 0`);
  const chon = (id, gt) => app.js(`(() => { const s = document.getElementById('${id}'); s.value = '${gt}'; s.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
  kiem('mặc định: trình duyệt báo tiếng Việt thì giao diện tiếng Việt, nền sáng', await app.js("document.querySelector('[data-xem=\"du-an\"]').textContent") === 'Theo dự án' && await app.js("document.documentElement.dataset.giaoDien") === 'sang');
  await app.js(`(document.querySelector('${KH}').contentWindow.__chuaNapLai = true, 1)`);
  await chon('chon-nn', 'en');
  kiem('chọn English: chữ của cửa sổ app đổi ngay', await app.co("document.querySelector('[data-xem=\"du-an\"]').textContent === 'By project' && document.getElementById('chia').textContent === 'Split' && document.documentElement.lang === 'en'").then(() => true, () => false));
  kiem('chọn English: trang trong ô đổi theo mà không nạp lại; nhãn phương án và mục cũng tiếng Anh, nội dung AI viết giữ nguyên', await app.co("document.getElementById('gui').textContent.startsWith('Sen') && window.__chuaNapLai === true", KH).then(() => true, () => false) &&
    await app.js("(() => { const pa = document.querySelector('[data-to=\"mau-nen\"] [data-pa=\"0\"]'); return pa.querySelector('.muc-ten').textContent === 'Option A' && [...pa.querySelectorAll('.nhan')].some(n => n.textContent === 'Consequences') && document.getElementById('tt').textContent.includes('of 3 questions chosen') && document.getElementById('tt').textContent.includes(', 1 question, 1 comment.'); })()", KH), await app.js("document.getElementById('tt').textContent", KH));
  await chon('chon-gd', 'toi');
  kiem('chọn Tối: cửa sổ app và trang trong ô cùng sang nền tối', await app.co("document.documentElement.dataset.giaoDien === 'toi'").then(() => true, () => false) && await app.co("document.documentElement.dataset.giaoDien === 'toi' && getComputedStyle(document.body).backgroundColor === 'rgb(16, 20, 27)'", KH).then(() => true, () => false));
  await chon('chon-nn', 'tu-dong'); await chon('chon-gd', 'sang');
  kiem('trở về Tự động và Sáng: tiếng Việt, nền sáng, ở cả hai nơi', await app.co("document.querySelector('[data-xem=\"du-an\"]').textContent === 'Theo dự án' && document.documentElement.dataset.giaoDien === 'sang'").then(() => true, () => false) && await app.co("document.documentElement.dataset.giaoDien === 'sang' && document.getElementById('gui').textContent.includes('AI') && !document.getElementById('gui').textContent.startsWith('Sen')", KH).then(() => true, () => false));

  /* 17) Nút Đã xong ở đầu ô của cửa sổ app: dấu nằm trong một file cạnh vòng, danh mục ghi "Đã xong", bỏ dấu thì trở lại như cũ */
  const tepXong = path.join(thuMuc, 'vong-1.xong.json');
  await app.bam('.o-trang[data-o="0"] [data-xong]');
  kiem('bấm "Đánh dấu đã xong": có file dấu, danh mục ghi Đã xong, nút đổi thành đã bấm', await cho(() => fs.existsSync(tepXong), 4000, 'file dấu xong').then(() => true, () => false) &&
    await app.co("document.querySelector('.vong.dang-mo .the')?.textContent === 'Đã xong' && document.querySelector('.o-trang[data-o=\"0\"] [data-xong]').getAttribute('aria-pressed') === 'true'").then(() => true, () => false));
  kiem('vòng đã xong không còn trong nhóm "Đang chờ bạn"; công cụ status của AI không còn kể nó là đang chờ', !(await app.js(`[...document.querySelectorAll('.nhom.ghim .vong')].some(b => b.dataset.mo.includes('"${viec}"') && b.dataset.mo.endsWith(',1]'))`)) &&
    !(await goi(mt, 'status', { project: mt.duAn })).kq.waitingForOwner?.some?.(w => w.job === viec && w.round === 1));
  await app.bam('.o-trang[data-o="0"] [data-xong]');
  kiem('bấm lần nữa: bỏ dấu, file dấu không còn, danh mục trở lại như cũ', await cho(() => !fs.existsSync(tepXong), 4000, 'bỏ dấu xong').then(() => true, () => false) &&
    await app.co("document.querySelector('.vong.dang-mo .the')?.textContent !== 'Đã xong'").then(() => true, () => false));

  /* 18) Trang AI viết trong một thread của T3 Code: "Gửi cho AI" tự gửi lời nhắn vào đúng thread đó qua lệnh t3 */
  const THREAD = '0f3c2a10-1234-4abc-9def-0123456789ab';
  await goi(mt, 'create_round', { project: mt.duAn, job_title: 'Trang có thread', content: MAU() }, { T3CODE_THREAD_ID: THREAD });
  kiem('tạo trang trong một thread của T3 Code: vòng ghi lại mã thread', docJSON(path.join(mt.duAn, 'docs/trang/trang-co-thread/viec.json')).vong[0].t3 === THREAD);
  const pt = await cr.moTrang(`${mt.url}trang.html?duAn=${encodeURIComponent(mt.duAn)}&viec=trang-co-thread&vong=1`);
  await pt.co("document.querySelectorAll('.to').length === 4");
  await pt.bam('#gui');
  kiem('bấm Gửi cho AI: lời báo nói đã gửi vào thread chat', await pt.co("document.getElementById('bao-chep').textContent.startsWith('Đã gửi lời nhắn vào thread chat của AI')").then(() => true, () => false), await pt.js("document.getElementById('bao-chep').textContent"));
  const daGui = fs.existsSync(T3_GHI) ? fs.readFileSync(T3_GHI, 'utf8').trim().split('\n').map(l => JSON.parse(l)) : [];
  kiem('lệnh t3 nhận đúng: thread send, đúng mã thread, lời nhắn có tên việc và đường dẫn file câu trả lời', daGui.length === 1 && daGui[0][0] === 'thread' && daGui[0][1] === 'send' && daGui[0][2] === THREAD && daGui[0][3].includes('“Trang có thread”, vòng 1') && daGui[0][3].endsWith('docs/trang/trang-co-thread/vong-1.tra-loi.json'), daGui);
  kiem('lúc lệnh t3 chạy thì câu trả lời đã lưu, có giờ gửi', typeof docJSON(path.join(mt.duAn, 'docs/trang/trang-co-thread/vong-1.tra-loi.json')).gui === 'number');
  await pt.bam('#gui'); await nghi(400);
  kiem('bấm gửi hai lần liền: chỉ một lời nhắn vào thread', fs.readFileSync(T3_GHI, 'utf8').trim().split('\n').length === 1);
  kiem('trang không có thread (viết ngoài T3 Code): không gọi lệnh t3, vẫn mời chép lời nhắn', (await goi(mt, 'create_round', { project: mt.duAn, job_title: 'Trang không thread', content: MAU() }, { T3CODE_THREAD_ID: '' })).ma === 0 && !docJSON(path.join(mt.duAn, 'docs/trang/trang-khong-thread/viec.json')).vong[0].t3);
  kiem('không trang nào ném lỗi JavaScript', cr.loiTrang.length === 0, cr.loiTrang);
  ok = 1;
} catch (e) { console.log('  DỪNG GIỮA CHỪNG: ' + (e.stack || e)); }
await cr.dong(); await mc.tat();
process.exit(ket() || (ok ? 0 : 1));
