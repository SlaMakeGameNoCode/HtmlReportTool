// Thử cửa sổ app (ui/index.html) bằng Chrome không màn hình: danh mục, hai cách xem, tìm, mở trang, chia đôi, tách ra cửa sổ riêng,
// trang lưu chạy trong khung bị chốt, open_viewer, và việc mọi cửa sổ dùng chung một đường nối tới máy chủ.
//   node cong-cu/thu-cua-so.mjs
import fs from 'node:fs';
import path from 'node:path';
import { MAU, api, batMayChu, cho, docJSON, goi, moChrome, moiTruong, nghi, soThu } from './chung.mjs';

const { kiem, ket } = soThu('cửa sổ app');
const mt = moiTruong('cua-so', 8165), hai = path.join(mt.goc, 'du-an-hai');
fs.mkdirSync(hai);
const mc = await batMayChu(mt), cr = await moChrome(mt);
const tt = async () => (await api(mt, 'api/status')).json();
const khoa = (duAn, viec, so) => JSON.stringify([duAn, viec, so]);
const FR = i => `.o-trang[data-o="${i}"] iframe`;
const co = (t, dk, ms) => t.co(dk, null, ms).then(() => true, () => false);
let ok = 0;
try {
  /* 1) App mở khi chưa có trang nào; AI tạo trang thì danh mục tự có */
  // Cửa sổ này mở ở địa chỉ mà lệnh doc-lab mở cửa sổ app (kết thúc bằng tên app); các cửa sổ mở thêm về sau trong bộ này dùng địa chỉ gốc.
  const t = await cr.moTrang(mt.url + 'DOC.LAB', 1680, 1000);
  kiem('cửa sổ app mở ở địa chỉ kết thúc bằng DOC.LAB: trang của app nạp đủ kiểu chữ và mã từ đó, tiêu đề là DOC.LAB', await co(t, "location.pathname === '/DOC.LAB' && document.title === 'DOC.LAB' && [...document.styleSheets].some(s => s.href && s.href.endsWith('/style.css') && s.cssRules.length > 10)") && await t.js("[document.querySelector('link[rel=icon]').href, document.querySelector('script[src]').src].join()") === [mt.url + 'icon.svg', mt.url + 'app.js'].join());
  kiem('chưa có gì: danh mục nói rõ là chưa có trang', await co(t, "document.getElementById('muc-luc').textContent.includes('Chưa có trang nào')"));
  await goi(mt, 'create_round', { project: mt.duAn, job_title: 'Chọn màu nền', content: MAU() });
  await goi(mt, 'create_round', { project: mt.duAn, job: 'chon-mau-nen', title: 'Vòng 2: còn một câu', content: MAU() });
  // Trang lưu này thử gọi máy chủ của app rồi báo kết quả cho trang chứa nó; được bảo "chay-di" thì nó thử đưa cả cửa sổ, rồi chính nó, sang một địa chỉ khác.
  fs.writeFileSync(path.join(mt.goc, 'bao-cao.html'), `<!doctype html><title>Báo cáo</title><p>Báo cáo cũ</p><script>const bao = kq => { document.title = kq; setInterval(() => parent.postMessage({ baoCao: kq }, "*"), 100); };
fetch("/api/status").then(() => bao("GỌI ĐƯỢC"), () => bao("BỊ CHẶN"));
addEventListener("message", e => { if (e.data !== "chay-di") return; try { top.location.href = "http://localhost:${mt.cong}/"; } catch (x) { /* bị chặn */ } location.href = "http://localhost:${mt.cong}/"; });</script>`);
  await goi(mt, 'add_html', { project: mt.duAn, job_title: 'Báo cáo tuần', title: 'Báo cáo', file: path.join(mt.goc, 'bao-cao.html') });
  await nghi(30);
  await goi(mt, 'create_round', { project: hai, job_title: 'Đặt tên game', content: MAU() });
  kiem('AI tạo trang trong lúc app đang mở: danh mục tự hiện 3 việc, 4 trang', await co(t, "document.getElementById('so-trang').textContent === '3 việc, 4 trang'", 8000), await t.js("document.getElementById('so-trang').textContent"));
  const A2 = khoa(mt.duAn, 'chon-mau-nen', 2), A1 = khoa(mt.duAn, 'chon-mau-nen', 1), BC = khoa(mt.duAn, 'bao-cao-tuan', 1), C1 = khoa(hai, 'dat-ten-game', 1);
  const nut = k => `[...document.querySelectorAll('.nhom:not(.ghim) .vong, #muc-luc > .ds-vong .vong')].find(b => b.dataset.mo === ${JSON.stringify(k)})`;
  const bamVong = async k => { await t.js(`(${nut(k)}).id = 'dang-bam'`); await t.bam('#dang-bam'); };
  const the = k => t.js(`(${nut(k)}).querySelector('.the').textContent`);
  const phu = k => t.js(`(${nut(k)}).querySelector('.v-phu').textContent`);
  const src = i => t.js(`document.querySelector(${JSON.stringify(FR(i))})?.dataset.src || ''`);
  kiem('nhóm "Đang chờ bạn" ghim hai vòng đang chờ; hai dự án, mỗi dự án một nhóm', await t.js("document.querySelectorAll('.nhom.ghim .vong').length === 2 && document.querySelectorAll('.nhom.du-an').length === 2 && document.querySelector('.nhom.ghim summary').textContent.startsWith('Đang chờ bạn')"));
  kiem('nhãn tình trạng: chờ bạn, đã đóng, trang lưu', await the(A2) === 'Chờ bạn' && await the(A1) === 'Đã đóng' && await the(BC) === 'Trang lưu');

  /* 2) Mở trang ở ô, làm việc trong ô, danh mục cập nhật theo */
  await bamVong(A2);
  kiem('bấm một vòng thì trang mở ở ô bên phải và dòng đó được đánh dấu', (await src(0)).includes('viec=chon-mau-nen&vong=2') && await t.js(`(${nut(A2)}).classList.contains('dang-mo')`));
  await t.co("document.querySelectorAll('.to').length === 4", FR(0));
  await t.bam('[data-tab="1"]', FR(0)); await t.bam('[data-to="mau-nen"] [data-pa="0"] [data-chon]', FR(0));
  kiem('chọn phương án trong ô: danh mục đếm lại 1/3 câu', await co(t, `(${nut(A2)}).querySelector('.v-phu').textContent.includes('1/3 câu đã chọn')`, 6000), await phu(A2));
  // Gõ dài trong ô, trong lúc trang tự lưu và danh mục vẽ lại nhiều lần; rồi đổi trang ngay khi vừa gõ xong.
  await t.bam('[data-tab="0"]', FR(0)); await t.bam('[data-to="mo-dau"] [data-chung="gopy"]', FR(0));
  const cau = 'gõ một câu dài có dấu cách để thử ' + 'abc def '.repeat(12), tlA2 = path.join(mt.duAn, 'docs/trang/chon-mau-nen/vong-2.tra-loi.json');
  const cuon0 = await t.js('window.scrollY', FR(0));
  await t.phim(cau);
  kiem('gõ 130 phím trong ô khi trang tự lưu và danh mục vẽ lại: đủ chữ, con trỏ ở nguyên, trang không tụt', await t.js("document.getElementById('o-nhap').value", FR(0)) === cau && await t.js('document.activeElement && document.activeElement.id', FR(0)) === 'o-nhap' && Math.abs(await t.js('window.scrollY', FR(0)) - cuon0) < 5, { gt: await t.js("document.getElementById('o-nhap').value", FR(0)), cuon0, sau: await t.js('window.scrollY', FR(0)) });
  await t.phim(' cuối'); await bamVong(C1);
  kiem('đổi sang trang khác ngay sau khi gõ: chữ vừa gõ vẫn được lưu', await cho(() => docJSON(tlA2).nhap?.chu === cau + ' cuối', 3000, 'chữ gõ dở trong file').then(() => true, () => false), docJSON(tlA2).nhap);
  // Trang C1 đang mở trong ô (một khung của cửa sổ app): AI thêm một phương án vào nó. Tin báo tới trang qua kênh chung của cửa sổ app.
  const PA_MOI = ten => ({ ten, la: `${ten}: là gì.`, hq: `${ten}: hệ quả, viết đủ dài để thẻ của phương án này cao như một thẻ thật trên trang.` });
  await t.co("document.querySelectorAll('.to').length === 4", FR(0));
  await t.bam('[data-tab="1"]', FR(0)); await t.bam('#loi-mau-nen', FR(0)); await t.go('ý đang gõ trong ô');
  await t.js('window.__chuaNapLai = true', FR(0));
  const DO_O = `(() => { const o = document.getElementById('loi-mau-nen'), a = document.activeElement; return { top: Math.round(o.getBoundingClientRect().top), gt: o.value, giu: a && a.id, song: window.__chuaNapLai === true, the: [...document.querySelectorAll('[data-to="mau-nen"] .pa')].map(x => x.querySelector('.muc-ten').textContent + (x.querySelector('.moi-them') ? ' [Mới thêm]' : '')).join() }; })()`;
  const oTruoc = await t.js(DO_O, FR(0));
  let rPA = await goi(mt, 'add_option', { project: hai, job: 'dat-ten-game', tab: 'mau-nen', option: PA_MOI('Nền theo giờ trong ngày') });
  const toiO = await t.co("document.querySelectorAll('[data-to=\"mau-nen\"] .pa').length === 3", FR(0), 6000).then(() => true, () => false), oSau = await t.js(DO_O, FR(0));
  kiem('AI thêm phương án vào trang đang mở trong một ô của app: thẻ mới hiện ra với nhãn "Mới thêm", trang không nạp lại', rPA.ma === 0 && toiO && oSau.song && oTruoc.the === 'Phương án A,Phương án B' && oSau.the === 'Phương án A,Phương án B,Phương án C [Mới thêm]', { rPA: rPA.loi || rPA.kq, oTruoc, oSau });
  kiem('ô đang gõ trong trang đó giữ nguyên chữ, con trỏ và chỗ đứng trên màn hình', oSau.gt === 'ý đang gõ trong ô' && oSau.giu === 'loi-mau-nen' && Math.abs(oSau.top - oTruoc.top) <= 1, { oTruoc, oSau });
  kiem('trang trong ô nhận tin qua cửa sổ app, không mở đường nối riêng tới máy chủ', (await tt()).windows === 1 && (await tt()).pages === 0, await tt());
  await t.bam('[data-to="mau-nen"] [data-pr="them"]', FR(0)); await t.go('Phương án của tôi'); await t.bam('[data-to="mau-nen"] [data-pr="luu"]', FR(0));
  kiem('thêm phương án của mình trong ô: danh mục tính câu đó là đã chọn', await co(t, `(${nut(C1)}).querySelector('.v-phu').textContent.includes('1/3 câu đã chọn')`, 6000), await phu(C1));
  await bamVong(A2); await t.co("document.querySelectorAll('.to').length === 4", FR(0));
  kiem('mở lại trang: ô gõ dở còn nguyên chữ', await t.js("document.getElementById('o-nhap')?.value", FR(0)) === cau + ' cuối');
  await t.bam('#o-nhap', FR(0)); await t.phimTat('Enter', 'Enter', 2);
  await t.bam('#gui', FR(0));
  kiem('bấm Gửi cho AI trong ô: nhãn đổi thành Chờ AI và rời nhóm Đang chờ bạn', await co(t, `(${nut(A2)}).querySelector('.the').textContent === 'Chờ AI' && document.querySelectorAll('.nhom.ghim .vong').length === 1`, 6000), await the(A2));

  /* 3) Chia đôi */
  await t.bam('#chia');
  kiem('chia đôi: hai ô, ô mới bên phải là ô đang dùng', await t.js("document.getElementById('cac-o').classList.contains('hai') && !document.querySelector('.o-trang[data-o=\"1\"]').hidden && document.querySelector('.o-trang[data-o=\"1\"]').classList.contains('hoat')"));
  await bamVong(A1);
  kiem('trang bấm tiếp mở ở ô mới; ô cũ giữ nguyên trang', (await src(1)).includes('vong=1') && (await src(0)).includes('vong=2'));
  kiem('vòng cũ mở ra là trang chỉ để đọc', await t.co("document.documentElement.classList.contains('chi-xem')", FR(1)).then(() => true, () => false));
  const khung = await t.js(`(() => { const a = document.querySelector(${JSON.stringify(FR(0))}).getBoundingClientRect(), b = document.querySelector(${JSON.stringify(FR(1))}).getBoundingClientRect(); return { a: Math.round(a.width), b: Math.round(b.width), ke: a.right <= b.left + 1 }; })()`);
  kiem('hai ô rộng bằng nhau và không đè nhau', Math.abs(khung.a - khung.b) <= 2 && khung.ke && khung.a > 500, khung);
  kiem('trong ô hẹp, trang không có thanh kéo ngang', !(await t.js('document.documentElement.scrollWidth > document.documentElement.clientWidth', FR(0))) && !(await t.js('document.documentElement.scrollWidth > document.documentElement.clientWidth', FR(1))));
  await bamVong(A2);
  kiem('bấm trang đã mở ở ô kia: không mở bản thứ hai, chỉ chuyển ô đang dùng', (await src(1)).includes('vong=1') && await t.js("document.querySelector('.o-trang[data-o=\"0\"]').classList.contains('hoat')"));
  await t.bam('.o-trang[data-o="1"] .o-ten'); await bamVong(BC);
  kiem('trang lưu mở trong khung bị chốt, tiêu đề ô ghi rõ chỉ để đọc', await t.js(`document.querySelector(${JSON.stringify(FR(1))}).getAttribute('sandbox') === 'allow-scripts'`) && (await src(1)).startsWith('/api/html?') && (await t.js("document.querySelector('.o-trang[data-o=\"1\"] .o-ten').textContent")).includes('chỉ để đọc'));
  // Mở thẳng địa chỉ của file trang lưu, như một cửa sổ riêng: file đó không bao giờ là trang của chính cửa sổ.
  const bc = await cr.moTrang(`${mt.url}api/html?duAn=${encodeURIComponent(mt.duAn)}&viec=bao-cao-tuan&vong=1`);
  const KL = "document.querySelector('iframe.khung-luu')";
  kiem('mở thẳng địa chỉ của một trang lưu: trình duyệt được đưa sang trang của app, và trang lưu nằm trong một khung bị chốt', await co(bc, `location.pathname === '/trang.html' && ${KL} && ${KL}.getAttribute('sandbox') === 'allow-scripts' && ${KL}.getAttribute('src').startsWith('/api/html?')`, 5000), await bc.js('location.href'));
  await bc.js("window.__bao = null; window.__vp = []; window.addEventListener('message', e => { if (e.data && e.data.baoCao) window.__bao = e.data.baoCao; }); document.addEventListener('securitypolicyviolation', e => window.__vp.push(e.violatedDirective))");
  kiem('mã trong trang lưu không gọi được máy chủ của app', await co(bc, "window.__bao === 'BỊ CHẶN'", 5000), await bc.js('window.__bao'));
  await bc.js(`${KL}.contentWindow.postMessage('chay-di', '*')`); await nghi(1200);
  kiem('mã trong trang lưu tự chuyển hướng: cửa sổ vẫn ở trang của app, khung không nạp được địa chỉ khác', await bc.js("location.pathname === '/trang.html' && window.__vp.some(d => String(d).startsWith('frame-src'))"), await bc.js('[location.href, window.__vp]'));
  await bc.dongLai();
  let s = await tt();
  kiem('app và hai ô chỉ dùng một đường nối sự kiện tới máy chủ', s.windows === 1 && s.pages === 0, s);

  /* 4) Tách ra cửa sổ riêng */
  await t.bam('[data-rieng="0"]');
  const timRieng = () => cho(async () => (await cr.cacTrang()).find(x => x.url.includes('/trang.html?') && x.url.includes('vong=2')), 5000, 'cửa sổ riêng');
  let rieng = await cr.gan((await timRieng()).targetId, 1180, 940);
  kiem('nút Cửa sổ riêng: trang mở ở cửa sổ mới, ô cũ trống, danh mục ghi "Cửa sổ riêng"', await co(rieng, "document.querySelectorAll('.to').length === 4") && !(await src(0)) && await the(A2) === 'Cửa sổ riêng');
  await bamVong(A2);
  kiem('bấm lại dòng đó: không mở bản thứ hai, có lời báo', !(await src(0)) && (await t.js("document.getElementById('bao').textContent")).includes('cửa sổ riêng'));
  await rieng.bam('[data-tab="2"]'); await rieng.bam('[data-to="do-kho"] [data-pa="1"] [data-chon]');
  kiem('làm việc ở cửa sổ riêng: danh mục của app đếm lại 2/3 câu', await co(t, `(${nut(A2)}).querySelector('.v-phu').textContent.includes('2/3 câu đã chọn')`, 6000), await phu(A2));
  s = await tt();
  kiem('cửa sổ riêng dùng chung đường nối của app', s.windows === 1 && s.pages === 0, s);
  // AI thêm phương án vào trang đang mở ở cửa sổ riêng: cửa sổ app còn mở, nên tin báo tới trang đó qua kênh chung.
  await rieng.js('window.__chuaNapLai = true');
  rPA = await goi(mt, 'add_option', { project: mt.duAn, job: 'chon-mau-nen', tab: 'do-kho', option: PA_MOI('Hai màn và cửa hàng') });
  kiem('AI thêm phương án vào trang đang mở ở cửa sổ riêng: thẻ mới hiện ra với nhãn "Mới thêm", trang không nạp lại, vẫn không mở đường nối riêng', rPA.ma === 0 && await co(rieng, `document.querySelectorAll('[data-to="do-kho"] .pa').length === 4 && document.querySelector('[data-to="do-kho"] [data-pa="3"] .moi-them').textContent === 'Mới thêm' && window.__chuaNapLai === true`, 6000) && (await tt()).pages === 0 && await rieng.js(`document.querySelector('[data-to="do-kho"] [data-pa="1"]').classList.contains('chon')`), rPA.loi || rPA.kq);
  await t.den(mt.url); await t.co("document.getElementById('so-trang').textContent === '3 việc, 4 trang'");
  kiem('nạp lại app khi cửa sổ riêng còn mở: danh mục vẫn ghi "Cửa sổ riêng"', await co(t, `(${nut(A2)}).querySelector('.the').textContent === 'Cửa sổ riêng'`, 5000), await the(A2));
  kiem('app nhớ cách bày sau khi nạp lại: còn chia đôi, ô phải còn trang lưu', await t.js("document.getElementById('cac-o').classList.contains('hai')") && (await src(1)).startsWith('/api/html?'));
  await t.dongLai();
  kiem('đóng app, chỉ còn cửa sổ riêng: trang đó tự nối với máy chủ để máy chủ không tắt', await cho(async () => { const x = await tt(); return x.windows === 0 && x.pages === 1; }, 22000, 'pages = 1').then(() => true, () => false), await tt());

  /* 5) open_viewer: không có cửa sổ thì gọi lệnh mở app đúng một lần; có cửa sổ thì chỉ chuyển trang */
  const dau = path.join(mt.goc, 'da-goi-lenh-mo'), gia = path.join(mt.goc, 'lenh-mo-gia.sh');
  fs.writeFileSync(gia, `#!/bin/sh\necho x >> "${dau}"\n`, { mode: 0o755 });
  const dangGoi = goi(mt, 'open_viewer', { project: hai, job: 'dat-ten-game' }, { DOCLAB_LAUNCH: gia });
  await cho(() => fs.existsSync(dau), 5000, 'lệnh mở app được gọi');
  const t2 = await cr.moTrang(mt.url, 1680, 1000);   // đóng vai cửa sổ mà lệnh mở app sẽ bật lên
  let r = await dangGoi;
  kiem('open_viewer khi chưa có cửa sổ: gọi lệnh mở app một lần, rồi báo trang đã hiện', r.ma === 0 && fs.readFileSync(dau, 'utf8') === 'x\n' && /shows this page now/.test(r.kq.note), r.loi || r.kq);
  const src2 = i => t2.js(`document.querySelector(${JSON.stringify(FR(i))})?.dataset.src || ''`);
  kiem('cửa sổ app chuyển sang trang được gọi', await co(t2, `[...document.querySelectorAll('.o-trang iframe')].some(f => f.dataset.src.includes('viec=dat-ten-game'))`, 5000), [await src2(0), await src2(1)]);
  kiem('có app trở lại thì cửa sổ riêng thôi tự nối', await cho(async () => { const x = await tt(); return x.windows === 1 && x.pages === 0; }, 5000, 'pages = 0').then(() => true, () => false), await tt());
  r = await goi(mt, 'open_viewer', { project: mt.duAn, job: 'chon-mau-nen', round: 1 }, { DOCLAB_LAUNCH: gia });
  kiem('open_viewer khi đã có cửa sổ: không gọi lệnh mở app nữa, chỉ chuyển trang', r.ma === 0 && fs.readFileSync(dau, 'utf8') === 'x\n' && await co(t2, `[...document.querySelectorAll('.o-trang iframe')].some(f => f.dataset.src.includes('viec=chon-mau-nen&vong=1'))`, 5000), r.kq);
  await rieng.dongLai();
  const nut2 = k => `[...document.querySelectorAll('.nhom:not(.ghim) .vong, #muc-luc > .ds-vong .vong')].find(b => b.dataset.mo === ${JSON.stringify(k)})`;
  kiem('đóng cửa sổ riêng: dòng đó trở lại nhãn bình thường trong danh mục', await co(t2, `(${nut2(A2)}).querySelector('.the').textContent === 'Chờ bạn'`, 8000), await t2.js(`(${nut2(A2)}).querySelector('.the').textContent`));

  /* 6) Cách xem "Mới nhất", lọc theo dự án, tìm */
  await t2.bam('[data-xem="moi"]');
  kiem('"Mới nhất": trang đang chờ ghim trên cùng, phần còn lại xếp theo lúc đổi, không dòng nào lặp, có ô lọc dự án', await t2.js("(() => { const ds = [...document.querySelectorAll('#muc-luc .vong')]; return ds.length === 4 && new Set(ds.map(b => b.dataset.mo)).size === 4 && document.querySelectorAll('.nhom.ghim .vong').length === 2 && document.querySelector('.nhom.ghim .v-ten').textContent === 'Chọn màu nền' && document.querySelectorAll('#muc-luc > .ds-vong .vong').length === 2 && !document.getElementById('loc').hidden; })()"), await t2.js("[...document.querySelectorAll('#muc-luc .vong')].map(x => x.textContent)"));
  await t2.js(`(() => { const l = document.getElementById('loc'); l.value = ${JSON.stringify(hai)}; l.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  kiem('lọc theo dự án thứ hai: còn một trang', await t2.js("document.querySelectorAll('#muc-luc .vong').length") === 1);
  await t2.js("(() => { const l = document.getElementById('loc'); l.value = ''; l.dispatchEvent(new Event('change', { bubbles: true })); })()");
  await t2.bam('#tim'); await t2.go('bao cao');
  kiem('tìm không cần gõ dấu: "bao cao" ra việc "Báo cáo tuần"', await t2.js("document.querySelectorAll('#muc-luc .vong').length === 1 && document.querySelector('#muc-luc .v-ten').textContent === 'Báo cáo tuần'"));
  await t2.js("(() => { const o = document.getElementById('tim'); o.value = ''; o.dispatchEvent(new Event('input', { bubbles: true })); })()");
  await t2.bam('[data-xem="du-an"]');

  /* 7) Bỏ chia đôi giữ trang của ô đang dùng; ẩn danh mục; không có thanh kéo ngang */
  const dangDung = await t2.js("document.querySelector('.o-trang.hoat iframe')?.dataset.src || ''");
  if (!(await t2.js("document.getElementById('cac-o').classList.contains('hai')"))) await t2.bam('#chia');
  await t2.bam('.o-trang[data-o="1"] .o-ten');
  const oPhai = await src2(1);
  await t2.bam('#chia');
  kiem('bỏ chia đôi: còn một ô, giữ trang của ô đang dùng', await t2.js("!document.getElementById('cac-o').classList.contains('hai') && document.querySelector('.o-trang[data-o=\"1\"]').hidden") && (oPhai ? await src2(0) === oPhai : true), { dangDung, oPhai, con: await src2(0) });
  await t2.bam('#an-cot');
  kiem('ẩn danh mục: trang rộng hết cửa sổ', await t2.js("getComputedStyle(document.getElementById('cot')).display === 'none' && document.querySelector('.o-trang[data-o=\"0\"]').getBoundingClientRect().width > 1600"));
  await t2.bam('#an-cot');
  const tran = [];
  for (const w of [1680, 1100, 800]) { await t2.rong(w); await nghi(60); if (await t2.js("document.documentElement.scrollWidth > document.documentElement.clientWidth || document.getElementById('muc-luc').scrollWidth > document.getElementById('muc-luc').clientWidth")) tran.push(w); }
  kiem('cửa sổ app không có thanh kéo ngang ở bề rộng 1680, 1100, 800', tran.length === 0, tran);
  kiem('không trang nào ném lỗi JavaScript', cr.loiTrang.length === 0, cr.loiTrang);
  ok = 1;
} catch (e) { console.log('  DỪNG GIỮA CHỪNG: ' + (e.stack || e)); }
await cr.dong(); await mc.tat();
process.exit(ket() || (ok ? 0 : 1));
