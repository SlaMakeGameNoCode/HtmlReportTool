// Thử màn hẹp (điện thoại, 390 px) trên đúng đường mà một điện thoại ở xa sẽ đi. Trình duyệt (giả lập điện thoại: màn cảm ứng,
// chạm bằng ngón tay) mở https://<tên miền của đường hầm>/?k=<khoá>; yêu cầu đi qua một đường hầm giả tại máy rồi tới máy chủ thử.
// Đường hầm giả làm ba việc mà đường hầm miễn phí của Cloudflare làm (đã đo trên đường hầm thật): nói HTTPS với trình duyệt, thêm
// các tiêu đề cf-ray, cf-connecting-ip, x-forwarded-for, và giữ lại cả luồng sự kiện (/api/events nối được nhưng không đưa gì tới).
// Chrome được dặn coi tên miền đó là địa chỉ của đường hầm giả; không yêu cầu nào ra khỏi máy.
//   node cong-cu/thu-man-hep.mjs      cần lệnh openssl để dựng chứng chỉ thử
import fs from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { MAU, api, batMayChu, cho, docJSON, goi, moChrome, moiTruong, nghi, soThu } from './chung.mjs';

const { kiem, ket } = soThu('màn hẹp và đường từ xa');
const mt = moiTruong('man-hep', 8168), viec = 'chon-mau-nen', thuMuc = path.join(mt.duAn, 'docs/trang', viec);
const HX = 'thu.trycloudflare.com', XA = `https://${HX}`;
await goi(mt, 'create_round', { project: mt.duAn, job_title: 'Chọn màu nền', content: MAU() });
fs.writeFileSync(path.join(mt.goc, 'bao-cao.html'), '<!doctype html><meta charset="utf-8"><title>Báo cáo</title><p>Báo cáo cũ</p>');
await goi(mt, 'add_html', { project: mt.duAn, job_title: 'Báo cáo tuần', title: 'Báo cáo', file: path.join(mt.goc, 'bao-cao.html') });

/* Đường hầm giả */
const cc = spawnSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '2', '-subj', `/CN=${HX}`, '-addext', `subjectAltName=DNS:${HX}`, '-keyout', path.join(mt.goc, 'khoa.pem'), '-out', path.join(mt.goc, 'chung-chi.pem')], { encoding: 'utf8' });
if (cc.status !== 0) { console.log(`  DỪNG: không dựng được chứng chỉ thử bằng openssl (${cc.error?.message || cc.stderr.trim().split('\n').pop()}). Bộ này cần lệnh openssl.`); process.exit(1); }
const qua = [];   // các yêu cầu đã đi qua đường hầm giả
const ham = https.createServer({ key: fs.readFileSync(path.join(mt.goc, 'khoa.pem')), cert: fs.readFileSync(path.join(mt.goc, 'chung-chi.pem')) }, (req, res) => {
  const luong = req.url.startsWith('/api/events');
  const len = http.request({ host: '127.0.0.1', port: mt.cong, path: req.url, method: req.method, headers: { ...req.headers, 'cf-ray': 'thu-man-hep', 'cf-connecting-ip': '203.0.113.9', 'x-forwarded-for': '203.0.113.9' } }, tra => {
    qua.push({ duong: req.url, ma: tra.statusCode, site: req.headers['sec-fetch-site'] || '', host: req.headers.host });
    res.writeHead(tra.statusCode, tra.headers);
    if (luong) tra.resume(); else tra.pipe(res);   // luồng sự kiện: tiêu đề đi, thân bị giữ lại
  });
  len.on('error', () => res.destroy()); res.on('close', () => len.destroy());
  req.pipe(len);
});
await new Promise(r => ham.listen(0, '127.0.0.1', r));

const mc = await batMayChu(mt);
const KHOA = String((await (await api(mt, 'api/xa', { method: 'POST', body: JSON.stringify({ host: HX }) })).json()).url).split('?k=')[1];
const cr = await moChrome(mt, [`--host-resolver-rules=MAP ${HX} 127.0.0.1:${ham.address().port}`, '--ignore-certificate-errors']);
const tl = (so = 1) => docJSON(path.join(thuMuc, `vong-${so}.tra-loi.json`));
const choFile = (dk, ten, so = 1) => cho(() => { try { return dk(tl(so)); } catch { return false; } }, 5000, ten).then(() => true, () => false);
const FR = '.o-trang.hoat iframe';
const co = (t, dk, khung, ms) => t.co(dk, khung, ms).then(() => true, () => false);
const KHONG_TRAN = 'document.documentElement.scrollWidth <= window.innerWidth';
const hien = sel => `(() => { const e = document.querySelector(${JSON.stringify(sel)}); return !!e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0; })()`;
const cao = sel => `Math.round(document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect().height)`;
// Chạm một dòng của danh mục, tìm bằng một biểu thức. Tìm dòng và lấy toạ độ trong cùng một lượt: danh mục được vẽ lại mỗi khi
// mục lục đổi, nên một dấu gắn lên dòng ở lượt trước có thể đã mất.
const chamDong = async (t, bieuThuc) => {
  const p = await t.js(`(() => { const e = ${bieuThuc}; if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  if (!p) throw new Error('không thấy dòng: ' + bieuThuc);
  await t.cham(p.x, p.y);
};
let ok = 0;
try {
  /* 1) Không có khoá thì không vào được; bấm link có khoá từ một trang của site khác thì vào */
  const la = await cr.moTrang(XA + '/', 390, 800, true, true);   // hồ sơ trình duyệt riêng: chưa từng mở link
  kiem('trình duyệt chưa có khoá mở địa chỉ của đường hầm: trang trắng, không có gì của app', await co(la, "document.readyState === 'complete'") && await la.js("document.body.innerText === '' && !document.getElementById('app')") && qua.some(y => y.duong === '/' && y.ma === 403), qua);
  await la.dongLai();
  const t = await cr.moTrang(mt.url, 390, 800, true);   // một trang ở site khác (ở đây là địa chỉ tại máy), đóng vai khung chat có link
  await t.co("document.getElementById('muc-luc').textContent.length > 0");
  await t.js(`document.body.insertAdjacentHTML('afterbegin', '<a id="link-xa" style="position:fixed;top:0;left:0;z-index:99;padding:24px;background:#fff" href="${XA}/?k=${KHOA}">mở từ xa</a>'); true`);
  await t.bam('#link-xa');
  kiem('bấm link có khoá từ site khác: vào được app, danh mục có việc và trang', await co(t, `location.origin === ${JSON.stringify(XA)} && document.getElementById('so-trang').textContent === '2 việc, 2 trang'`), [await t.js('location.href'), qua.slice(-6)]);
  kiem('bước mở link là điều hướng từ site khác; bước sau đó đã là cùng site', qua.some(y => y.duong.startsWith('/?k=') && y.site === 'cross-site' && y.ma === 200) && qua.some(y => y.duong === '/' && y.site === 'same-origin' && y.ma === 200), qua.filter(y => y.duong === '/' || y.duong.startsWith('/?k=')));
  kiem('sau khi vào: địa chỉ không còn khoá, mã của trang không đọc được cookie khoá, tiêu đề kết thúc bằng DOC.LAB', await t.js("location.pathname === '/' && location.search === '' && !document.cookie.includes('dl_k') && document.title.endsWith('DOC.LAB')"));
  kiem('máy chủ thấy đúng tên miền của đường hầm ở mọi yêu cầu', qua.length > 3 && qua.every(y => y.host === HX));

  /* 2) Cửa sổ app ở 390 px: danh mục là một màn riêng */
  kiem('mở ra ở màn danh mục: danh mục rộng hết màn, chưa có vùng trang, không tự mở trang nào', await t.js(`${hien('#cot')} && !${hien('#vung')} && Math.round(document.getElementById('cot').getBoundingClientRect().width) === window.innerWidth && !document.querySelector('.o-trang iframe')`));
  kiem('màn danh mục không có thanh kéo ngang', await t.js(`${KHONG_TRAN} && document.getElementById('muc-luc').scrollWidth <= document.getElementById('muc-luc').clientWidth`));
  kiem('dòng của danh mục và ô tìm đủ cao cho ngón tay; dòng không kéo được', await t.js(`${cao('.nhom.ghim .vong')} >= 44 && ${cao('#tim')} >= 44 && ${cao('.doi-xem button')} >= 44 && [...document.querySelectorAll('.vong')].every(b => b.draggable === false)`), await t.js(cao('.nhom.ghim .vong')));
  await t.bam('.nhom.ghim .vong');
  kiem('chạm một dòng: sang màn trang, trang rộng hết màn, danh mục cất đi', await co(t, "document.querySelectorAll('.to').length === 4", FR) && await t.js(`document.getElementById('app').classList.contains('hep-trang') && !${hien('#cot')} && Math.round(document.querySelector(${JSON.stringify(FR)}).getBoundingClientRect().width) === window.innerWidth`));
  kiem('màn trang: có nút về danh mục; không có Chia đôi, Cửa sổ riêng, Đóng, Ẩn danh mục; tiêu đề ô không kéo được', await t.js(`${hien('.o-trang.hoat .ve-ml')} && ${cao('.o-trang.hoat .ve-ml')} >= 44 && !${hien('#chia')} && !${hien('#an-cot')} && !${hien('[data-rieng="0"]')} && !${hien('[data-dong="0"]')} && document.querySelectorAll('.o-trang').length === 2 && [...document.querySelectorAll('.o-trang')].filter(o => getComputedStyle(o).display !== 'none').length === 1 && document.querySelector('.o-trang.hoat .o-dau').draggable === false && ${KHONG_TRAN}`));

  /* 3) Trang làm việc ở 390 px */
  kiem('trang nhận ra màn hẹp: đầu trang không dính, tờ giấy một cột', await t.js("document.documentElement.classList.contains('man-hep') && getComputedStyle(document.querySelector('.dau')).position === 'static' && !document.querySelector('.to:not([hidden])').classList.contains('co-le')", FR));
  kiem('nút đủ cao cho ngón tay: tab, Gửi cho AI, hỏi và góp ý chung', await t.js(`${cao('[data-tab="1"]')} >= 44 && ${cao('#gui')} >= 44 && ${cao('[data-to="mo-dau"] [data-chung="hoi"]')} >= 44 && ${cao('[data-to="mo-dau"] [data-chung="gopy"]')} >= 44`, FR));
  // Bôi đen một đoạn (điện thoại: nhấn giữ rồi kéo hai mốc; ở đây đặt vùng chọn bằng lệnh, trình duyệt tự báo vùng chọn đổi)
  const DOAN = 'con mèo nằm trên bậu cửa sổ';
  await t.js(`(() => { const kh = document.querySelector('[data-k="mo-dau/b0"]'); kh.scrollIntoView({ block: 'center' }); const w = document.createTreeWalker(kh, 4); let n;
    while ((n = w.nextNode())) { const i = n.data.indexOf(${JSON.stringify(DOAN)}); if (i >= 0) { window.getSelection().setBaseAndExtent(n, i, n, i + ${DOAN.length}); return true; } } return false; })()`, FR);
  kiem('bôi đen một đoạn: thanh Hỏi / Góp ý hiện sát đáy màn hình, rộng gần hết màn, nút đủ cao', await co(t, "getComputedStyle(document.getElementById('noi')).display === 'flex'", FR, 3000) && await t.js(`(() => { const n = document.getElementById('noi'), r = n.getBoundingClientRect(); return getComputedStyle(n).position === 'fixed' && window.innerHeight - r.bottom <= 12 && window.innerHeight - r.bottom >= 0 && r.width >= window.innerWidth - 40 && ${cao('#noi .b-hoi')} >= 44; })()`, FR), await t.js("JSON.stringify(document.getElementById('noi').getBoundingClientRect())", FR));
  await t.bam('#noi .b-hoi', FR);
  kiem('chạm "Hỏi về đoạn này": ô gõ mở ngay dưới đoạn đó, đang giữ con trỏ', await co(t, "document.activeElement && document.activeElement.id === 'o-nhap'", FR, 3000) && await t.js("(() => { const p = document.querySelector('[data-k=\"mo-dau/b0\"]').getBoundingClientRect(), g = document.querySelector('[data-cho=\"mo-dau/b0\"] .nhap').getBoundingClientRect(); return g.top >= p.bottom - 1 && Math.abs(g.left - p.left) < 40 && g.right <= window.innerWidth; })()", FR));
  await t.go('mèo hay chó?'); await t.bam('[data-luu]', FR);
  kiem('câu hỏi cho đoạn bôi đen nằm trong file, kèm đoạn và mã khối', await choFile(d => d.ghi.length === 1 && d.ghi[0].loai === 'hoi' && d.ghi[0].doan === DOAN && d.ghi[0].khoi === 'mo-dau/b0' && d.ghi[0].chu === 'mèo hay chó?', 'câu hỏi trong file'));
  kiem('ghi chú đã lưu nằm ngay dưới đoạn nó nói tới, không ở cột bên phải', await t.js("(() => { const p = document.querySelector('[data-k=\"mo-dau/b0\"]').getBoundingClientRect(), g = document.querySelector('[data-cho=\"mo-dau/b0\"] .ghi').getBoundingClientRect(); return g.top >= p.bottom - 1 && Math.abs(g.left - p.left) < 40 && g.right <= window.innerWidth; })()", FR));
  // Chọn phương án, ghi một ghi chú chung, gửi
  await t.bam('[data-tab="1"]', FR);
  kiem('nút chọn phương án rộng hết thẻ và đủ cao cho ngón tay', await t.js(`(() => { const b = document.querySelector('[data-to="mau-nen"] [data-pa="0"] [data-chon]').getBoundingClientRect(), p = document.querySelector('[data-to="mau-nen"] [data-pa="0"]').getBoundingClientRect(); return b.height >= 44 && b.width >= p.width - 40; })()`, FR));
  await t.bam('[data-to="mau-nen"] [data-pa="1"] [data-chon]', FR);
  kiem('chạm chọn phương án: thẻ được đánh dấu, lựa chọn nằm trong file', await t.js("document.querySelector('[data-to=\"mau-nen\"] [data-pa=\"1\"]').classList.contains('chon')", FR) && await choFile(d => d.chon['mau-nen'] === 1, 'lựa chọn trong file'));
  await t.bam('[data-to="mau-nen"] [data-chung="gopy"]', FR);
  kiem('chạm "Góp ý chung": ô gõ mở và giữ con trỏ, chữ 16 px trở lên (điện thoại không tự phóng to trang)', await co(t, "document.activeElement && document.activeElement.id === 'o-nhap'", FR, 3000) && await t.js("parseFloat(getComputedStyle(document.getElementById('o-nhap')).fontSize) >= 16 && parseFloat(getComputedStyle(document.getElementById('loi-mau-nen')).fontSize) >= 16", FR));
  await t.go('ghi chung từ điện thoại'); await t.bam('[data-luu]', FR);
  kiem('ghi chú chung nằm trong file', await choFile(d => d.ghi.length === 2 && d.ghi.some(g => g.khoi === 'mau-nen/chung' && g.loai === 'gopy' && g.chu === 'ghi chung từ điện thoại' && g.doan === ''), 'ghi chú chung trong file'));
  await t.bam('#loi-mau-nen', FR); await t.go('nhưng giữ menu tối');
  kiem('ý thêm cho câu hỏi nằm trong file', await choFile(d => d.loi['mau-nen'] === 'nhưng giữ menu tối', 'ý thêm trong file'));
  const tran = [];
  for (const w of [360, 390, 430]) {
    await cr.lenh('Emulation.setDeviceMetricsOverride', { width: w, height: 800, deviceScaleFactor: 1, mobile: true }, t.s); await nghi(80);
    for (let i = 0; i < 4; i++) { await t.js(`document.querySelector('[data-tab="${i}"]').click()`, FR); await nghi(40); if (!(await t.js(KHONG_TRAN, FR)) || !(await t.js(KHONG_TRAN))) tran.push(`${w}px tab ${i}`); }
  }
  kiem('12 lần đo (360, 390, 430 px × 4 tab): trang và cửa sổ app không lần nào có thanh kéo ngang', tran.length === 0, tran);
  await cr.lenh('Emulation.setDeviceMetricsOverride', { width: 390, height: 800, deviceScaleFactor: 1, mobile: true }, t.s);
  await t.bam('[data-to="ten-game"] [data-di="-1"]', FR);
  kiem('nút "Phần trước" ở cuối phần: sang phần trước, cuộn tới đầu phần đó', await t.js("(() => { const to = document.querySelector('.to:not([hidden])'); return to.dataset.to === 'do-kho' && Math.abs(to.getBoundingClientRect().top - 8) <= 2; })()", FR), await t.js("document.querySelector('.to:not([hidden])').getBoundingClientRect().top", FR));
  await t.bam('[data-tab="3"]', FR); await t.bam('[data-to="ten-game"] [data-gui]', FR);
  kiem('chạm "Gửi cho AI" ở cuối trang: giờ gửi nằm trong file, trang hiện chỗ để chép lời nhắn', await choFile(d => typeof d.gui === 'number', 'giờ gửi') && await t.js("!document.getElementById('sau-gui').hidden && document.getElementById('gui').textContent === 'Đã gửi cho AI'", FR) && await t.js(KHONG_TRAN, FR));
  const dia = tl();
  kiem('file câu trả lời trên đĩa đúng: một lựa chọn, một ý thêm, một câu hỏi có đoạn, một góp ý chung, đã gửi', JSON.stringify(dia.chon) === '{"mau-nen":1}' && dia.loi['mau-nen'] === 'nhưng giữ menu tối' && dia.ghi.length === 2 && dia.ghi.map(g => g.loai).sort().join() === 'gopy,hoi' && dia.nhap === null && typeof dia.gui === 'number' && dia.rev >= 4, dia);
  const r1 = await goi(mt, 'get_answers', { project: mt.duAn, job: viec });
  kiem('AI đọc được câu trả lời gửi từ xa bằng get_answers', r1.kq.status === 'cho-ai' && r1.kq.choices[0].chosen === 'Phương án B: Nền tối ở màn chơi, nền sáng ở menu' && r1.kq.notes.length === 2, r1.kq);

  /* 4) Về danh mục; nút lùi của trình duyệt */
  await t.bam('.o-trang.hoat .ve-ml');
  kiem('chạm "Danh mục": về màn danh mục, dòng của trang vừa gửi mang nhãn Chờ AI', await co(t, `!document.getElementById('app').classList.contains('hep-trang') && ${hien('#cot')} && [...document.querySelectorAll('.nhom.du-an .vong .the')].some(x => x.textContent === 'Chờ AI')`, null, 5000));
  await t.bam('.nhom.du-an .vong.dang-mo');
  await co(t, "document.getElementById('app').classList.contains('hep-trang')");
  await t.js('history.back()');
  kiem('nút lùi của trình duyệt ở màn trang: về danh mục, không rời app', await co(t, `!document.getElementById('app').classList.contains('hep-trang') && ${hien('#cot')}`, null, 3000) && await t.js(`location.origin === ${JSON.stringify(XA)}`));

  // Trang đang mở ở một tab riêng của cùng trình duyệt: app không mở nó lần thứ hai, và lời báo phải thấy được ở màn danh mục.
  const rieng = await cr.moTrang(`${XA}/trang.html?duAn=${encodeURIComponent(mt.duAn)}&viec=${viec}&vong=1`, 390, 800, true);
  await rieng.co("document.querySelectorAll('.to').length === 4");
  await co(t, "document.querySelector('.nhom.du-an .vong.dang-mo .the').textContent === 'Cửa sổ riêng'", null, 6000);
  await t.bam('.nhom.du-an .vong.dang-mo');
  kiem('trang đang mở ở tab riêng: chạm dòng của nó thì ở lại màn danh mục và có lời báo nhìn thấy được', await t.js(`!document.getElementById('app').classList.contains('hep-trang') && ${hien('#bao-cot')} && document.getElementById('bao-cot').textContent.includes('cửa sổ riêng')`), await t.js("document.getElementById('bao-cot').textContent"));
  await rieng.dongLai();
  await co(t, "document.querySelector('.nhom.du-an .vong.dang-mo .the').textContent !== 'Cửa sổ riêng'", null, 8000);

  /* 5) Luồng sự kiện không đưa gì tới (đường hầm giữ lại): app tự hỏi lại mục lục, trang vòng cũ tự đóng */
  kiem('luồng sự kiện đã nối qua đường hầm nhưng bị giữ lại', qua.some(y => y.duong.startsWith('/api/events') && y.ma === 200));
  await t.bam('.nhom.du-an .vong.dang-mo'); await t.co("document.querySelectorAll('.to').length === 4", FR);
  const luc = Date.now();
  await goi(mt, 'create_round', { project: mt.duAn, job: viec, title: 'Vòng 2: còn một câu', content: MAU() });
  kiem('AI viết vòng 2 khi không có sự kiện nào tới: trong khoảng 10 giây trang vòng 1 đang mở tự đóng lại thành chỉ để đọc', await co(t, "document.documentElement.classList.contains('chi-xem') && document.getElementById('chu-doc').textContent.includes('đã đóng')", FR, 16000), `${Date.now() - luc} ms`);
  kiem('danh mục cũng đã có vòng mới', await t.js("document.getElementById('so-trang').textContent") === '2 việc, 3 trang' && Date.now() - luc < 16500, `${Date.now() - luc} ms`);

  /* 6) Màn rộng không đổi: cùng trang đó ở 1200 px */
  await cr.lenh('Emulation.setDeviceMetricsOverride', { width: 1200, height: 800, deviceScaleFactor: 1, mobile: false }, t.s); await nghi(150);
  kiem('nới ra 1200 px: danh mục 330 px bên trái, vùng trang bên phải, có lại Chia đôi và Ẩn danh mục, không có nút về danh mục', await t.js(`Math.round(document.getElementById('cot').getBoundingClientRect().width) === 330 && ${hien('#vung')} && ${hien('#chia')} && ${hien('#an-cot')} && ${hien('[data-rieng="0"]')} && !${hien('.ve-ml')} && !${hien('#bao-cot')} && [...document.querySelectorAll('.vong')].every(b => b.draggable === true)`));
  kiem('nới ra 1200 px: trang trở lại kiểu màn rộng, đầu trang dính', await t.js("!document.documentElement.classList.contains('man-hep') && getComputedStyle(document.querySelector('.dau')).position === 'sticky'", FR));
  await cr.lenh('Emulation.setDeviceMetricsOverride', { width: 390, height: 800, deviceScaleFactor: 1, mobile: true }, t.s); await nghi(150);

  /* 7) Trang lưu sẵn qua đường từ xa; rồi tắt mở từ xa trong lúc điện thoại còn mở app */
  await t.bam('.o-trang.hoat .ve-ml'); await co(t, hien('#cot'));
  await chamDong(t, "[...document.querySelectorAll('.nhom.du-an .vong')].find(b => b.textContent.includes('Trang lưu'))");
  kiem('trang lưu sẵn mở được qua đường từ xa, trong khung bị chốt', await co(t, `(() => { const f = document.querySelector(${JSON.stringify(FR)}); return f && f.getAttribute('sandbox') === 'allow-scripts' && f.dataset.src.startsWith('/api/html?'); })()`) && await cho(() => qua.some(y => y.duong.startsWith('/api/html?') && y.ma === 200), 4000, 'trang lưu đi qua đường hầm').then(() => true, () => false));
  await t.bam('.o-trang.hoat .ve-ml'); await co(t, hien('#cot'));
  await chamDong(t, "[...document.querySelectorAll('.nhom.ghim .vong')].find(b => b.dataset.mo.endsWith(',2]'))");
  await t.co("document.querySelectorAll('.to').length === 4 && !document.documentElement.classList.contains('chi-xem')", FR);
  await t.bam('[data-tab="2"]', FR); await t.bam('[data-to="do-kho"] [data-pa="0"] [data-chon]', FR);
  kiem('vòng 2 mở từ xa nhận câu trả lời', await choFile(d => d.chon['do-kho'] === 0, 'lựa chọn ở vòng 2', 2));
  await api(mt, 'api/xa', { method: 'DELETE' });
  await t.bam('[data-to="do-kho"] [data-pa="2"] [data-chon]', FR);
  kiem('tắt mở từ xa: lần lưu sau đó bị từ chối, trang nói rõ là link đã tắt và giữ lựa chọn để thử lại; file không đổi', await co(t, "document.getElementById('tt').textContent.includes('link mở từ xa đã tắt hoặc hết hạn')", FR, 6000) && tl(2).chon['do-kho'] === 0, await t.js("document.getElementById('tt').textContent", FR));
  kiem('cửa sổ app cũng báo mất nối trong khoảng 10 giây, ở cả màn danh mục', await co(t, "document.getElementById('bao').textContent.includes('Link mở từ xa có thể đã tắt')", null, 14000) && await t.js("document.getElementById('bao-cot').textContent.includes('Link mở từ xa có thể đã tắt') && !document.getElementById('bao-cot').hidden"));
  kiem('không trang nào ném lỗi JavaScript', cr.loiTrang.length === 0, cr.loiTrang);
  ok = 1;
} catch (e) { console.log('  DỪNG GIỮA CHỪNG: ' + (e.stack || e)); }
await cr.dong(); await mc.tat(); ham.closeAllConnections(); ham.close();
process.exit(ket() || (ok ? 0 : 1));
