// DOC.LAB, trang làm việc: hiện một vòng của một việc, cho chủ dự án chọn phương án, bôi đen để hỏi và góp ý, dán ảnh.
// Mọi thay đổi tự lưu vào thư mục dự án qua máy chủ của app (PUT /api/tra-loi). Trang chạy trong một khung của cửa sổ app,
// hoặc một mình trong cửa sổ riêng. File này cũng được nhúng vào bản lưu .html của từng vòng (app/tinh.mjs): khi đó dữ liệu
// nằm sẵn trong trang (thẻ #du-lieu) và trang chỉ để đọc.
import { NHAN, lapKhoi, soGoc, tenPA, tron } from './khoi.mjs';
import { NN, T, apGiaoDien, dichTinh, ngheDoi } from './chu.mjs';

const $ = id => document.getElementById(id);
const TINH = $('du-lieu') ? JSON.parse($('du-lieu').textContent) : null;
const Q = new URLSearchParams(location.search);
const NOI = { duAn: Q.get('duAn'), viec: Q.get('viec'), vong: Q.get('vong') };
const TEN_LOAI = { hoi: () => T('Bạn hỏi'), gopy: () => T('Bạn góp ý') };
let R = null, DL = [], KHOI = {};
// Mọi thứ chủ dự án làm trên trang. chon[<câu>] là số thứ tự của phương án được chọn, hoặc 'rieng' khi đó là phương án họ tự thêm
// (rieng[<câu>] = { ten, la }; mỗi câu một cái).
let S = { chon: {}, rieng: {}, loi: {}, ghi: [], nhap: null, stt: 0, sua: 0, gui: null };
let rev = 0, tab = 0, khoa = false, lech = false, chonTam = null;
let coRieng = true;   // máy chủ đang chạy biết lưu phương án tự thêm; máy chủ bản trước 0.2.0 thì bỏ nó đi không báo, nên khi đó không mời thêm
let hen = null, dangLuu = false, canLuu = false, luuLuc = 0, loiLuu = '', suaSauGui = false;
// Màn hẹp (điện thoại): tính theo bề rộng của cả màn (cửa sổ ngoài cùng), không theo bề rộng của ô chứa trang, nên một ô hẹp trên
// màn rộng vẫn giữ kiểu màn rộng. Phần bày biện nằm dưới html.man-hep trong trang.css.
const MAN = (() => { try { return window.top.matchMedia('(max-width: 719.98px)'); } catch { return window.matchMedia('(max-width: 719.98px)'); } })();
const hep = () => MAN.matches;
const datManHep = () => document.documentElement.classList.toggle('man-hep', hep());
datManHep(); window.addEventListener('resize', datManHep);
const XA = !TINH && !/^(127\.0\.0\.1|localhost)$/.test(location.hostname);   // trang đang được mở từ xa, qua đường hầm

/* ───────── máy chủ ───────── */
const thamSo = () => `duAn=${encodeURIComponent(NOI.duAn)}&viec=${encodeURIComponent(NOI.viec)}&vong=${encodeURIComponent(NOI.vong)}`;
async function api(duong, opt = {}) {
  const r = await fetch(duong, { ...opt, headers: { 'X-DocLab': '1', ...(typeof opt.body === 'string' ? { 'Content-Type': 'application/json' } : {}) } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(j.error || (XA && r.status === 403 ? T('link mở từ xa đã tắt hoặc hết hạn, cần mở link mới') : T('máy chủ trả mã {0}', r.status))); e.code = j.code; throw e; }
  return j;
}
// Lưu: gom các thay đổi sát nhau thành một lần ghi; mỗi lúc chỉ một lần ghi đang chạy. giuGui = true khi chính nút "Gửi cho AI" gọi.
function luu(giuGui) {
  if (khoa || lech) return;
  if (S.gui && !giuGui) { S.gui = null; suaSauGui = true; }
  S.sua = Date.now(); canLuu = true;
  clearTimeout(hen); hen = setTimeout(day, giuGui ? 0 : 350);
  veTrangThai();
}
async function day(giuSong) {
  if (dangLuu || !canLuu || khoa || lech) return;
  dangLuu = true; canLuu = false;
  try {
    // `tao`: trang mà cửa sổ này đang hiện, gọi bằng lúc vòng đó được tạo. Việc bị xoá rồi làm lại dưới cùng tên thì vòng cùng số là
    // một trang khác: máy chủ từ chối, và câu trả lời cho trang cũ không bao giờ thành câu trả lời cho trang mới.
    const r = await api('/api/tra-loi?' + thamSo(), { method: 'PUT', body: JSON.stringify({ rev, traLoi: S, tao: R.vong.tao }), keepalive: !!giuSong });
    rev = r.rev; luuLuc = Date.now(); loiLuu = '';
  } catch (e) {
    if (e.code === 'CONFLICT') { lech = true; $('canh-lech').hidden = false; }
    else { loiLuu = e.message; canLuu = true; clearTimeout(hen); hen = setTimeout(day, 3000); }
  }
  dangLuu = false; veTrangThai(); baoCuaSoMe();
  if (canLuu && !lech && !loiLuu) day();
}
const anhSrc = ten => (TINH ? TINH.anh[ten] || '' : `/api/file?duAn=${encodeURIComponent(NOI.duAn)}&path=${encodeURIComponent(`docs/trang/${NOI.viec}/${ten}`)}`);
// Cửa sổ app (nếu trang nằm trong khung của nó) được báo khi tình trạng đổi, để mục lục cập nhật ngay.
function baoCuaSoMe() { if (!TINH && window.parent !== window) window.parent.postMessage({ doclab: 'trang', ...NOI, gui: S.gui, soGhi: S.ghi.length }, location.origin); }

/* ───────── chữ ───────── */
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const tach = src => String(src).split('**').map((t, i) => ({ t, b: i % 2 === 1 }));   // **đậm** thành các khúc đậm và thường
const timTab = id => DL.find(t => t.id === id);
const ghiCua = khoi => S.ghi.filter(g => g.khoi === khoi);
const ghiCuaTab = id => S.ghi.filter(g => g.tab === id);
const soCau = () => DL.filter(t => t.pa).length, soXong = () => DL.filter(t => t.pa && S.chon[t.id] != null).length;
const dem = loai => S.ghi.filter(g => g.loai === loai).length;
const gio = ms => { const d = new Date(ms), z = n => String(n).padStart(2, '0'); return `${z(d.getHours())}:${z(d.getMinutes())}`; };
const rutGon = (s, n) => (s.length > n ? s.slice(0, n).replace(/\s+\S*$/, '') + ' …' : s);
const thuong = s => s.charAt(0).toLowerCase() + s.slice(1);

// HTML của một khối, có tô các đoạn chủ dự án đã bôi đen: lớp m1 = hỏi, m2 = góp ý, m3 = cả hai.
function htmlKhoi(ma) {
  const src = KHOI[ma].src, tr = tron(src), lop = new Array(tr.length).fill(0);
  const to = g => { const vt = g.doan ? tr.indexOf(g.doan) : -1; if (vt >= 0) for (let j = vt; j < vt + g.doan.length; j++) lop[j] |= g.loai === 'hoi' ? 1 : 2; };
  ghiCua(ma).forEach(to);
  if (S.nhap && S.nhap.khoi === ma) to(S.nhap);
  let kq = '', vtri = 0;
  for (const d of tach(src)) {
    let s = '', a = 0;
    while (a < d.t.length) {
      const c = lop[vtri + a]; let b = a;
      while (b < d.t.length && lop[vtri + b] === c) b++;
      const m = esc(d.t.slice(a, b));
      s += c ? `<mark class="m${c}">${m}</mark>` : m;
      a = b;
    }
    vtri += d.t.length;
    kq += d.b ? `<b>${s}</b>` : s;
  }
  return kq;
}

/* ───────── vẽ trang. Mỗi hàng (.dong): bên trái (.nd) là chữ của AI, bên phải (.cho) là chữ của chủ dự án ───────── */
const o = (ma, the, lop) => `<${the}${lop ? ` class="${lop}"` : ''} data-k="${ma}">${htmlKhoi(ma)}</${the}>`;
const dong = (nd, ma, lop) => `<div class="dong${lop ? ' ' + lop : ''}"><div class="nd">${nd}</div>${ma ? `<div class="cho" data-cho="${ma}"></div>` : '<div></div>'}</div>`;

function veVan(t) {
  return t.khoi.map((b, i) => {
    const k = `${t.id}/b${i}`;
    if (b.k === 'h') return dong(o(k, 'h3'), k);
    if (b.k === 'p') return dong(o(k, 'p'), k);
    if (b.k === 'q') return dong(`<p class="loi"><span class="dan">${esc(b.t || T('Bạn viết'))}</span>${o(k, 'span', 'trich')}</p>`, k);
    // Video: trình phát của trình duyệt, chưa tải gì ngoài phần đầu cho tới khi bấm phát. Bản lưu .html không mang video (nặng quá
    // để nhúng vào một file), nên ở đó chỉ còn dòng báo mở trong DOC.LAB.
    if (b.k === 'video') return dong(`<figure class="hinh-anh">${TINH ? `<p class="video-thieu">${T('Video không nằm trong bản lưu này. Mở việc này trong DOC.LAB để xem.')}</p>` : `<video controls preload="metadata" playsinline src="${esc(anhSrc(b.tep))}" aria-label="${esc(b.chu || 'Video')}"></video>`}${b.chu ? `<figcaption>${o(k, 'span')}</figcaption>` : ''}</figure>`, k);
    if (b.k === 'anh') return dong(`<figure class="hinh-anh"><img alt="${esc(b.chu || T('Hình minh họa'))}" src="${esc(anhSrc(b.tep))}">${b.chu ? `<figcaption>${o(k, 'span')}</figcaption>` : ''}</figure>`, k);
    return `<${b.k} class="ds">${b.c.map((_, j) => `<li>${dong(o(`${k}/${j}`, 'span'), `${k}/${j}`)}</li>`).join('')}</${b.k}>`;
  }).join('');
}
// Thẻ của một phương án AI viết. Phương án AI thêm vào sau khi trang đã viết (p.moi) mang nhãn "Mới thêm" ở mọi nơi nó hiện.
function vePA(t, k) {
  const p = t.pa[k], g = `${t.id}/pa${k}`;
  const bac = t.thang === true && soGoc(t) === 3 && k < 3 ? `<span class="bac m${k}" aria-hidden="true"><i></i><i></i><i></i></span>` : '';
  const dau = `<div class="pa-dau">${bac}<span class="muc-ten">${tenPA(t, k, NN())}</span>${p.moi ? `<span class="moi-them">${T('Mới thêm')}</span>` : ''}${t.nghieng === k ? `<span class="nghieng">${T('AI nghiêng về phương án này')}</span>` : ''}<span class="dau-chon">${T('Đã chọn')}</span><h4>${o(g + '/ten', 'span')}</h4></div>`;
  const truong = NHAN.filter(n => p[n[0]]).map(n => dong(`<div class="truong"><div class="nhan">${n[NN() === 'en' ? 2 : 1]}</div><div>${o(`${g}/${n[0]}`, 'span')}</div></div>`, `${g}/${n[0]}`)).join('');
  return `<article class="pa" data-pa="${k}">${dong(dau, g + '/ten')}${truong}${dong(`<button class="nut an-khi-xem" data-chon="${k}">${T('Chọn phương án này')}</button>`)}</article>`;
}
// Dòng đề trên các phương án của một câu. Một thang có phương án thêm vào sau thì chỉ các mức gốc mới xếp từ thấp đến cao.
function tenSoPA(t) {
  if (NN() === 'en') {
    const SO = ['', 'one', 'two', 'three', 'four'], goc = soGoc(t), them = t.pa.length - goc, n = t.pa.length;
    return `${SO[n].charAt(0).toUpperCase() + SO[n].slice(1)} option${n === 1 ? '' : 's'}${t.thang !== true ? '' : them ? `: ${SO[goc]} levels from low to high and ${SO[them]} extra` : ', from low to high'}`;
  }
  const SO = ['', 'một', 'hai', 'ba', 'bốn'], goc = soGoc(t), them = t.pa.length - goc, hoa = s => s.charAt(0).toUpperCase() + s.slice(1);
  return `${hoa(SO[t.pa.length])} phương án${t.thang !== true ? '' : them ? `: ${SO[goc]} mức từ thấp đến cao và ${SO[them]} phương án thêm` : ', từ thấp đến cao'}`;
}
function veCau(t) {
  const id = t.id;
  let h = '';
  if (t.loi) h += dong(`<p class="loi"><span class="dan">${T('Bạn viết')}</span>${o(id + '/loi', 'span', 'trich')}</p>`, id + '/loi');
  h += dong(`<p class="lo${t.nhanLo ? ' thuong' : ''}"><b class="dan-do">${esc(t.nhanLo || T('Điều tôi lo.'))}</b> ${o(id + '/lo', 'span')}</p>`, id + '/lo');
  // Sau các phương án của AI là chỗ của phương án chủ dự án tự thêm (veRieng). Phương án AI thêm vào sau được chèn ngay trước chỗ đó.
  h += `<h3 data-so-pa>${tenSoPA(t)}</h3><div class="ds-pa">${t.pa.map((_, k) => vePA(t, k)).join('')}<div class="cho-rieng" data-pa-rieng="${id}"></div></div>`;
  if (t.vi) h += dong(`<p class="vi"><b>${T('Vì sao tôi nghiêng về {0}:', thuong(tenPA(t, t.nghieng, NN())))}</b> ${o(id + '/vi', 'span')}</p>`, id + '/vi');
  return h + dong(`<div class="an-khi-xem"><label class="o" for="loi-${id}">${T('Ý của bạn cho câu này')}</label><textarea id="loi-${id}" data-loi="${id}" placeholder="${T('Không bắt buộc. Ví dụ: chọn phương án này nhưng bỏ ý ...')}"></textarea></div>`);
}
// Phương án của chủ dự án cho một câu, mỗi câu một cái: nút "Thêm phương án của tôi", khung viết (khung = true: thêm mới hoặc sửa),
// hoặc thẻ đã lưu. Nó nằm trong file câu trả lời (S.rieng), không nằm trong trang của AI: không có mã khối, không có phần hệ quả.
function veRieng(id, khung) {
  const el = document.querySelector(`[data-pa-rieng="${id}"]`), r = S.rieng[id];
  if (!el) return;
  if (khung) el.innerHTML = dong(`<div class="pr-khung"><b>${T('Phương án của bạn')}</b>` +
    `<label for="pr-ten-${id}">${T('Tên phương án')}</label><input type="text" id="pr-ten-${id}" maxlength="300" autocomplete="off" value="${esc(r ? r.ten : '')}" placeholder="${T('Tên ngắn gọn của phương án')}">` +
    `<label for="pr-la-${id}">${T('Mô tả')}</label><textarea id="pr-la-${id}" placeholder="${T('Không bắt buộc. Vài dòng nói phương án này là gì.')}">${esc(r ? r.la || '' : '')}</textarea>` +
    `<div class="hang"><button class="nut chinh" data-pr="luu">${T('Lưu phương án')}</button><button class="nut nhe" data-pr="bo">${T('Bỏ')}</button></div></div>`);
  else if (r) el.innerHTML = '<article class="pa pa-rieng" data-pa="rieng">' +
    dong(`<div class="pa-dau"><span class="muc-ten">${T('Phương án của bạn')}</span><span class="dau-chon">${T('Đã chọn')}</span><h4>${esc(r.ten)}</h4></div>`) + (r.la ? dong(`<div class="truong"><div class="nhan">${T('Mô tả')}</div><div class="pr-la">${esc(r.la)}</div></div>`) : '') +
    dong(`<div class="hang an-khi-xem"><button class="nut" data-chon="rieng">${T('Chọn phương án này')}</button><button class="nut-chu nho" data-pr="sua">${T('Sửa')}</button><button class="nut-chu nho" data-pr="xoa">${T('Xoá')}</button></div>`) + '</article>';
  else el.innerHTML = coRieng && !khoa ? dong(`<button class="nut nhe" data-pr="them">${T('Thêm phương án của tôi')}</button>`) : '';
  toChon(timTab(id));
}
function veTo(t, i) {
  return `<section class="hop to" role="tabpanel" aria-label="${esc(t.nhan)}" data-to="${t.id}" hidden>` +
    `<div class="dong"><div class="nd"><h2>${o(t.id + '/ten', 'span')}</h2></div><div class="le-dau an-khi-xem"><b>${T('Câu hỏi và góp ý của bạn')}</b></div></div>${dong('', t.id + '/ten')}` +
    (t.pa ? veCau(t) : veVan(t)) +
    dong(`<p class="nho mo an-khi-xem goi-y chi-rong">${T('Muốn hỏi hoặc góp ý vào một đoạn cụ thể: bôi đen đoạn đó, rồi bấm Hỏi hoặc Góp ý. Hai nút dưới đây để ghi chung cho cả phần.')}</p>` +
      `<p class="nho mo an-khi-xem goi-y chi-hep">${T('Muốn hỏi hoặc góp ý vào một đoạn cụ thể: nhấn giữ vào chữ để bôi đen đoạn đó, rồi bấm Hỏi hoặc Góp ý ở cuối màn hình. Hai nút dưới đây để ghi chung cho cả phần.')}</p>` +
      `<div class="hang an-khi-xem chung"><button class="nut nhe" data-chung="hoi">${T('Hỏi chung về phần này')}</button><button class="nut nhe" data-chung="gopy">${T('Góp ý chung cho phần này')}</button></div>`, t.id + '/chung') +
    `<div class="hang cuoi-to">${i > 0 ? `<button class="nut nhe" data-di="-1">${T('Phần trước')}</button>` : '<span></span>'}` +
    `${i < DL.length - 1 ? `<button class="nut" data-di="1">${T('Sang phần sau')}</button>` : `<button class="nut chinh an-khi-xem" data-gui="1">${T('Gửi cho AI')}</button>`}</div></section>`;
}
const veAnh = (ds, ten) => (ds.length ? `<div class="anh">${ds.map((a, i) => `<img alt="${T('{0}, số {1}', ten, i + 1)}" title="${T('Bấm vào ảnh để xem to')}" src="${esc(anhSrc(a))}">`).join('')}</div>` : '');
const veAnhNhap = () => S.nhap.anh.map((a, i) => `<span><img alt="${T('Ảnh vừa dán, số {0}', i + 1)}" src="${esc(anhSrc(a))}"><button class="nut-chu nho" data-bo-anh="${i}">${T('Bỏ ảnh')}</button></span>`).join('');
function veNhap() {
  const n = S.nhap, ten = n.loai === 'hoi' ? T('Câu hỏi của bạn') : T('Góp ý của bạn');
  return `<div class="nhap ${n.loai}"><b>${ten}</b>${n.doan ? `<div class="ghi-doan">${T('Về đoạn: “{0}”', esc(rutGon(n.doan, 140)))}</div>` : ''}` +
    `<textarea id="o-nhap" aria-label="${ten}" placeholder="${hep() ? T('Gõ vào đây.') : T('Gõ vào đây. Dán ảnh bằng Ctrl+V.')}">${esc(n.chu)}</textarea><div class="anh" id="anh-nhap">${veAnhNhap()}</div>` +
    `<div class="hang"><button class="nut chinh" data-luu="1">${n.loai === 'hoi' ? T('Lưu câu hỏi') : T('Lưu góp ý')}</button><button class="nut nhe" data-bo="1">${T('Bỏ')}</button><span class="nho mo">${T('Ctrl+Enter để lưu')}</span></div></div>`;
}
const veGhi = g => `<div class="ghi ${g.loai}"><div class="ghi-ten">${TEN_LOAI[g.loai]()}</div>${g.doan ? `<div class="ghi-doan">${T('Về đoạn: “{0}”', esc(rutGon(g.doan, 140)))}</div>` : ''}` +
  `${g.chu ? `<div class="ghi-chu">${esc(g.chu)}</div>` : ''}${veAnh(g.anh, T('Ảnh bạn dán'))}` +
  `<div class="hang an-khi-xem"><button class="nut-chu nho" data-sua="${g.id}">${T('Sửa')}</button><button class="nut-chu nho" data-xoa="${g.id}">${T('Xoá')}</button></div></div>`;
// Vẽ lại ô ghi chú của một khối: các ghi chú đã lưu, rồi ô đang gõ nếu nó thuộc khối này. Cột bên phải của tab chỉ hiện khi tab có ghi chú.
function veCho(ma) {
  const el = document.querySelector(`[data-cho="${ma}"]`);
  if (!el) return;
  el.innerHTML = ghiCua(ma).map(veGhi).join('') + (S.nhap && S.nhap.khoi === ma ? veNhap() : '');
  const id = KHOI[ma].tab, to = document.querySelector(`[data-to="${id}"]`);
  if (to) to.classList.toggle('co-le', ghiCuaTab(id).length > 0 || !!(S.nhap && S.nhap.tab === id));
}
const toLai = ma => { const el = document.querySelector(`[data-k="${ma}"]`); if (el) el.innerHTML = htmlKhoi(ma); };
// Phương án AI thêm vào sau mà chủ dự án chưa nhìn thấy: nút tab của câu đó mang dấu "mới" cho tới khi thẻ của phương án hiện ra
// giữa màn hình. Thẻ nào đã thấy thì nhớ trong trình duyệt (localStorage), để lần mở sau không báo lại. chuaXem giữ mã "<câu>/pa<k>".
const chuaXem = new Set(), KHOA_XEM = () => `doclab:pa-xem:${NOI.duAn}|${NOI.viec}|${NOI.vong}`;
const DAU_MOI = () => `<span class="tab-moi" title="${T('AI vừa thêm một phương án vào câu này')}">${T('mới')}<span class="sr">${T(': có phương án vừa thêm')}</span></span>`;
const coMoi = t => !!t.pa && t.pa.some((_, k) => chuaXem.has(`${t.id}/pa${k}`));
const docXem = () => { try { const d = JSON.parse(localStorage.getItem(KHOA_XEM()) || '[]'); return Array.isArray(d) ? d : []; } catch { return []; } };
// Đặt hoặc gỡ dấu "mới" trên đúng một nút tab. Không vẽ lại cả hàng tab: việc này xảy ra lúc AI thêm phương án hoặc lúc trang cuộn,
// không phải lúc người đọc bấm, và vẽ lại cả hàng đúng lúc họ đang bấm một tab thì lần bấm đó hụt. Nút tab rộng ra có thể làm hàng
// tab xuống dòng và đầu trang cao thêm, đẩy cả trang đi một dòng: giữ chỗ đang đọc đứng yên (giuChoNhin).
function dauTab(id) {
  const i = DL.findIndex(t => t.id === id), nut = i < 0 ? null : document.querySelector(`[data-tab="${i}"]`);
  if (!nut) return;
  const co = coMoi(DL[i]), dau = nut.querySelector('.tab-moi');
  if (co !== !!dau) giuChoNhin(() => { if (co) nut.insertAdjacentHTML('beforeend', DAU_MOI()); else dau.remove(); });
}
function daXem(ma) {
  if (!chuaXem.delete(ma) && docXem().includes(ma)) return;
  try { localStorage.setItem(KHOA_XEM(), JSON.stringify([...new Set([...docXem(), ma])])); } catch { /* không nhớ được thì lần mở sau báo lại */ }
  dauTab(ma.split('/pa')[0]);
}
const nhin = typeof IntersectionObserver !== 'function' ? null : new IntersectionObserver(ds => {
  for (const e of ds) {
    const ma = `${e.target.closest('.to').dataset.to}/pa${e.target.dataset.pa}`;
    if (e.isIntersecting) { nhin.unobserve(e.target); daXem(ma); }
    else if (!chuaXem.has(ma)) { chuaXem.add(ma); dauTab(ma.split('/pa')[0]); }
  }
}, { rootMargin: '-20% 0px -20% 0px' });
// Theo dõi thẻ của một phương án thêm vào sau. Trình duyệt báo ngay lần đầu thẻ đang hiện hay không: đang hiện thì coi như đã thấy,
// không thì nút tab mang dấu "mới". Trình duyệt không có cách theo dõi đó: tab đang mở coi như đã thấy, tab khác thì chờ tới khi mở.
function theoDoiMoi(t, k) {
  const ma = `${t.id}/pa${k}`, el = document.querySelector(`[data-to="${t.id}"] [data-pa="${k}"]`);
  if (TINH || khoa || !el) return;
  if (nhin) nhin.observe(el);
  else if (DL[tab] === t) daXem(ma);
  else { chuaXem.add(ma); dauTab(t.id); }
}
function veMucLuc() {
  $('tabs').innerHTML = DL.map((t, i) => {
    const n = ghiCuaTab(t.id).length, xong = t.pa && S.chon[t.id] != null;
    return `<button class="tab${xong ? ' xong' : ''}${t.pa ? '' : ' van'}" role="tab" data-tab="${i}" aria-selected="${i === tab}"><span class="o-dau" aria-hidden="true"></span>${esc(t.nhan)}` +
      `${xong ? `<span class="sr">${T(', đã chọn')}</span>` : ''}${n ? `<span class="so-ghi" title="${T('Số câu hỏi và góp ý của bạn ở phần này')}">${n}<span class="sr">${T(' ghi chú')}</span></span>` : ''}${coMoi(t) ? DAU_MOI() : ''}</button>`;
  }).join('');
}
function veTrangThai() {
  const tt = $('tt');
  const dau = `<b>${T('Đã chọn {0} trên {1} câu', soXong(), soCau())}</b>, ${T('{0} câu hỏi, {1} góp ý.', dem('hoi'), dem('gopy'))} `;
  let l = '';
  if (TINH) l = T('Bản lưu để đọc.');
  else if (khoa) l = T('Vòng đã đóng, chỉ để đọc.');
  else if (lech) l = T('Cửa sổ này đã ngừng lưu.');
  else if (loiLuu) l = T('Chưa lưu được: {0}. Đang thử lại.', loiLuu);
  else if (canLuu || dangLuu) l = T('Đang lưu…');
  else if (S.gui) l = T('Đã gửi cho AI lúc {0}.', gio(S.gui));
  else if (suaSauGui) l = T('Bạn vừa sửa sau khi gửi: bấm Gửi cho AI lần nữa.');
  // Dự án nằm ở máy khác: câu trả lời được lưu ở DOC.LAB này, và tới thư mục dự án ở máy đó khi AI ở đó đọc.
  else if (luuLuc) l = R.may ? T('Đã lưu lúc {0}; AI ở máy {1} đọc là thấy.', gio(luuLuc), R.may.ten) : T('Đã lưu vào thư mục dự án lúc {0}.', gio(luuLuc));
  else l = R.may ? T('Mọi thay đổi tự lưu; AI ở máy {0} đọc là thấy.', R.may.ten) : T('Mọi thay đổi tự lưu vào thư mục dự án.');
  tt.innerHTML = dau + esc(l); tt.classList.toggle('loi', !!loiLuu);
  if (!TINH) { $('sau-gui').hidden = !S.gui || khoa; $('gui').textContent = S.gui ? T('Đã gửi cho AI') : T('Gửi cho AI'); }
}
// Đánh dấu thẻ đang được chọn của một câu. Thẻ mang data-pa là số thứ tự của phương án, hoặc 'rieng' với phương án của chủ dự án.
function toChon(t) {
  document.querySelectorAll(`[data-to="${t.id}"] .pa`).forEach(el => {
    const c = String(S.chon[t.id]) === el.dataset.pa;
    el.classList.toggle('chon', c);
    el.querySelector('[data-chon]').textContent = c ? T('Bỏ chọn phương án này') : T('Chọn phương án này');
  });
}
const KHOA_TAB = () => `doclab:tab:${NOI.duAn}|${NOI.viec}|${NOI.vong}`;
function moTab(i, cuon) {
  tab = Math.max(0, Math.min(DL.length - 1, i));
  document.querySelectorAll('.to').forEach((k, j) => { k.hidden = j !== tab; });
  if (!nhin) for (const ma of [...chuaXem]) if (ma.startsWith(DL[tab].id + '/pa')) daXem(ma);   // không theo dõi được thẻ: mở tab là coi như đã thấy
  veMucLuc();
  if (!TINH) try { localStorage.setItem(KHOA_TAB(), String(tab)); } catch { /* không nhớ được tab thì thôi */ }
  // Màn hẹp: đầu trang không dính, nên sang phần khác thì cuộn tới đầu phần đó, không cuộn về các tab.
  if (cuon) window.scrollTo(0, hep() ? Math.max(0, document.querySelector('.to:not([hidden])').offsetTop - 8) : 0);
}
function ve() {
  $('than').innerHTML = DL.map(veTo).join('');
  Object.keys(KHOI).forEach(veCho);
  for (const t of DL) if (t.pa) { veRieng(t.id); document.querySelector(`[data-loi="${t.id}"]`).value = S.loi[t.id] || ''; }
  moTab(tab); veTrangThai();
  // Phương án AI đã thêm từ trước lần mở này mà chủ dự án chưa nhìn thấy: nút tab của câu đó mang dấu "mới".
  if (TINH || khoa) return;
  const xem = docXem();
  for (const t of DL) if (t.pa) t.pa.forEach((p, k) => { if (p.moi && !xem.includes(`${t.id}/pa${k}`)) theoDoiMoi(t, k); });
}

/* ───────── phương án của chủ dự án ───────── */
// Mở khung viết: thêm mới, hoặc sửa phương án đã có (thẻ nhường chỗ cho khung tới khi bấm Lưu phương án hoặc Bỏ).
function moRieng(id) {
  veRieng(id, true);
  const oTen = $('pr-ten-' + id);
  oTen.focus({ preventScroll: true });
  oTen.setSelectionRange(oTen.value.length, oTen.value.length);
  const r = oTen.closest('.pr-khung').getBoundingClientRect();
  if (r.top < 130 || r.bottom > window.innerHeight - 16) oTen.closest('.pr-khung').scrollIntoView({ block: r.height > window.innerHeight - 150 ? 'start' : 'center' });
}
// Lưu khung đang mở của một câu. Phương án vừa thêm thì được chọn luôn; sửa một phương án đã có thì lựa chọn của câu giữ nguyên.
function luuRieng(id) {
  const oTen = $('pr-ten-' + id), oLa = $('pr-la-' + id);
  if (!oTen) return false;
  const ten = oTen.value.trim();
  if (!ten) { oTen.value = ''; oTen.placeholder = T('Phương án cần có tên. Gõ tên vào đây rồi bấm lưu.'); oTen.focus({ preventScroll: true }); return false; }
  if (!S.rieng[id]) S.chon[id] = 'rieng';
  S.rieng[id] = { ten, la: oLa.value.trim() };
  luu(); veRieng(id); veMucLuc();
  return true;
}
function xoaRieng(id, nut) {
  if (!nut.dataset.chac) {   // bấm lần đầu chỉ hỏi lại, như xoá một ghi chú
    nut.dataset.chac = '1'; nut.textContent = T('Bấm lần nữa để xoá');
    setTimeout(() => { if (nut.isConnected) { delete nut.dataset.chac; nut.textContent = T('Xoá'); } }, 4000);
    return;
  }
  delete S.rieng[id];
  if (S.chon[id] === 'rieng') delete S.chon[id];   // nó đang là phương án được chọn thì câu trở lại chưa chọn
  luu(); veRieng(id); veMucLuc();
}
// Lúc gửi mà còn khung đang mở: khung đã có tên thì lưu luôn, như ô ghi chú đang gõ (không bỏ chữ đã gõ). Trả về nhãn của các câu
// có khung chưa có tên: phần đó chưa được lưu, lời báo sau khi gửi nhắc lại.
function chotRieng() {
  const con = [];
  for (const el of document.querySelectorAll('[data-pa-rieng]')) {
    const id = el.dataset.paRieng, oTen = $('pr-ten-' + id);
    if (oTen && !(oTen.value.trim() && luuRieng(id)) && (oTen.value.trim() || $('pr-la-' + id).value.trim())) con.push(timTab(id).nhan);
  }
  return con;
}

/* ───────── hỏi và góp ý ───────── */
// Chốt ô đang gõ thành một ghi chú. Ô trống thì chỉ đóng lại. Không bao giờ bỏ chữ đã gõ.
function chotNhap() {
  const n = S.nhap;
  if (!n) return false;
  const oNhap = $('o-nhap');
  if (oNhap) n.chu = oNhap.value;
  S.nhap = null;
  const co = !!(n.chu.trim() || n.anh.length);
  if (co) S.ghi.push({ id: ++S.stt, khoi: n.khoi, tab: n.tab, loai: n.loai, doan: n.doan, chu: n.chu.trim(), anh: n.anh });
  luu(); veCho(n.khoi); toLai(n.khoi); veMucLuc();
  return co;
}
function moNhap(ma, loai, doan, chu, anh) {
  chotNhap();
  S.nhap = { khoi: ma, tab: KHOI[ma].tab, loai, doan: doan || '', chu: chu || '', anh: anh || [] };
  luu(); toLai(ma); veCho(ma);
  const oNhap = $('o-nhap');
  if (!oNhap) return;
  // Ô gõ mở ngay cạnh đoạn vừa bôi đen nên thường đã nằm trong màn hình: nhận con trỏ mà không cuộn trang.
  oNhap.focus({ preventScroll: true });
  oNhap.setSelectionRange(oNhap.value.length, oNhap.value.length);
  const r = oNhap.getBoundingClientRect();
  if (r.top < 130 || r.bottom > window.innerHeight - 16) oNhap.scrollIntoView({ block: 'center' });
}
function boNhap() { const n = S.nhap; if (!n) return; S.nhap = null; luu(); veCho(n.khoi); toLai(n.khoi); }
function suaGhi(id) {
  const g = S.ghi.find(x => x.id === id);
  if (!g) return;
  chotNhap();
  S.ghi = S.ghi.filter(x => x.id !== id);
  moNhap(g.khoi, g.loai, g.doan, g.chu, g.anh); veMucLuc();
}
function xoaGhi(id, nut) {
  if (!nut.dataset.chac) {   // bấm lần đầu chỉ hỏi lại, tránh xoá nhầm
    nut.dataset.chac = '1'; nut.textContent = T('Bấm lần nữa để xoá');
    setTimeout(() => { if (nut.isConnected) { delete nut.dataset.chac; nut.textContent = T('Xoá'); } }, 4000);
    return;
  }
  const g = S.ghi.find(x => x.id === id);
  S.ghi = S.ghi.filter(x => x.id !== id);
  luu();
  if (g) { veCho(g.khoi); toLai(g.khoi); }
  veMucLuc();
}
// Ảnh dán vào được thu nhỏ còn tối đa 1600 điểm ảnh cạnh dài, rồi lưu thành file trong thư mục anh/ của việc.
function thuNho(file) {
  return new Promise((xong, hong) => {
    const doc = new FileReader();
    doc.onerror = () => hong(new Error(T('không đọc được ảnh')));
    doc.onload = () => {
      const img = new Image();
      img.onerror = () => hong(new Error(T('không mở được ảnh')));
      img.onload = () => {
        const tl = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * tl); c.height = Math.round(img.height * tl);
        const b = c.getContext('2d');
        b.fillStyle = '#fff'; b.fillRect(0, 0, c.width, c.height); b.drawImage(img, 0, 0, c.width, c.height);
        c.toBlob(blob => (blob ? xong(blob) : hong(new Error(T('không nén được ảnh')))), 'image/jpeg', 0.85);
      };
      img.src = doc.result;
    };
    doc.readAsDataURL(file);
  });
}
async function khiDan(e) {
  if (!S.nhap || e.target.id !== 'o-nhap') return;
  const tep = [...((e.clipboardData && e.clipboardData.items) || [])].filter(i => i.type.startsWith('image/')).map(i => i.getAsFile()).filter(Boolean);
  if (!tep.length) return;
  e.preventDefault();
  for (const f of tep) {
    try {
      const r = await api(`/api/anh?duAn=${encodeURIComponent(NOI.duAn)}&viec=${encodeURIComponent(NOI.viec)}`, { method: 'POST', body: await thuNho(f) });
      if (!S.nhap) return;
      S.nhap.anh.push(r.tep); luu();
      const cho = $('anh-nhap');
      if (cho) cho.innerHTML = veAnhNhap();
    } catch (err) { loiLuu = T('ảnh chưa lưu được ({0})', err.message); veTrangThai(); }
  }
}

// Thanh nổi "Hỏi về đoạn này / Góp ý đoạn này" khi chủ dự án bôi đen chữ trong một khối.
const phanTu = n => n && (n.nodeType === 1 ? n : n.parentElement);
let bamNoi = 0;   // lúc ngón tay vừa chạm vào thanh nổi
function xetBoiDen() {
  // Chạm vào thanh nổi làm điện thoại bỏ vùng đang bôi đen trước khi lần bấm tới nơi: giữ nguyên thanh và đoạn đã ghi nhận cho lần bấm đó.
  if (chonTam && Date.now() - bamNoi < 1500) return;
  const noi = $('noi'), sel = window.getSelection();
  const an = () => { noi.style.display = 'none'; chonTam = null; };
  const dangGo = document.activeElement && /^(TEXTAREA|INPUT)$/.test(document.activeElement.tagName);
  if (dangGo || khoa || !sel || sel.isCollapsed || !sel.rangeCount) return an();
  let r = sel.getRangeAt(0);
  const dau = phanTu(r.startContainer), cuoi = phanTu(r.endContainer), CAM = '.ghi, .nhap, .pa-rieng, .pr-khung, textarea, #noi';
  if ((dau && dau.closest(CAM)) || (cuoi && cuoi.closest(CAM))) return an();
  let kh = dau && dau.closest('[data-k]');
  if (kh) { if (!kh.contains(r.endContainer)) { r = r.cloneRange(); r.setEnd(kh, kh.childNodes.length); } }
  else { kh = cuoi && cuoi.closest('[data-k]'); if (kh) { r = r.cloneRange(); r.setStart(kh, 0); } }
  const chu = kh ? r.toString().replace(/\s+/g, ' ').trim() : '';
  if (chu.length < 2) return an();
  chonTam = { khoi: kh.dataset.k, doan: chu.slice(0, 600) };
  const k = sel.getRangeAt(0).getBoundingClientRect();
  noi.style.display = 'flex';
  // Màn hẹp: thanh nằm sát đáy màn hình (trang.css), không chen với bảng chọn mà điện thoại tự hiện cạnh vùng bôi đen.
  if (hep()) { noi.style.top = noi.style.left = ''; return; }
  let tren = k.top + window.scrollY - noi.offsetHeight - 8;
  if (k.top < noi.offsetHeight + 130) tren = k.bottom + window.scrollY + 8;  // sát mép trên thì đặt thanh ở dưới đoạn
  noi.style.top = Math.max(4, tren) + 'px';
  noi.style.left = Math.max(4, Math.min(k.left + window.scrollX, document.documentElement.clientWidth - noi.offsetWidth - 4)) + 'px';
}
// Ô gõ đang mở mà con trỏ rơi khỏi nó (không ô nào trên trang giữ con trỏ) thì phím chữ đưa con trỏ về lại ô.
// Nếu không, chữ gõ tiếp bị mất và mỗi dấu cách cuộn trang xuống một màn hình.
function giuConTro(e) {
  if (!S.nhap || e.ctrlKey || e.metaKey || e.altKey) return;
  const a = document.activeElement, oNhap = $('o-nhap');
  if (!oNhap || oNhap.offsetParent === null || (a && a !== document.body && a !== document.documentElement)) return;
  if (!(e.key.length === 1 || e.key === 'Process' || e.key === 'Unidentified')) return;
  const r = oNhap.getBoundingClientRect();
  if (r.bottom < 0 || r.top > window.innerHeight) return;   // ô nằm ngoài màn hình: người đọc đang cuộn đọc chỗ khác
  oNhap.focus({ preventScroll: true });
  oNhap.setSelectionRange(oNhap.value.length, oNhap.value.length);
}

/* ───────── gửi cho AI ───────── */
// Lời nhắn để dán vào chat. Dự án nằm ở máy khác thì lời nhắn dành cho AI ở máy đó: nó nêu tên máy (tên chủ dự án đã thấy lúc nhận
// máy đó), mã của việc và số vòng. Tên việc và đường dẫn dự án là chữ do máy kia tự viết; đưa chúng vào đây thì một máy bị chiếm
// chen được một câu vào lời chủ dự án sẽ dán cho AI, mà AI coi lời đó là của chủ dự án. Mã của việc cũng do máy kia đặt, nhưng chỉ
// gồm chữ thường, số và dấu gạch ngang, nhiều nhất 64 ký tự; lời nhắn nói rõ nó chỉ là mã để tra.
const loiNhan = () => (R.may ? T('Tôi trả lời xong trên DOC.LAB, phần của máy “{0}”: việc mang mã “{1}” (mã chỉ để tra), vòng {2}. Đọc bằng get_answers.', R.may.ten, R.viec.id, R.vong.so)
  : T('Tôi trả lời xong trên DOC.LAB: việc “{0}”, vòng {1}. File câu trả lời: {2}', R.viec.ten, R.vong.so, `${R.duAn}/${R.tepTraLoi}`));
function gui() {
  chotNhap();
  const dangViet = chotRieng();
  S.gui = Date.now(); suaSauGui = false; luu(true);
  const thieu = DL.filter(t => t.pa && S.chon[t.id] == null).map(t => t.nhan);   // câu chọn phương án tự thêm cũng là câu đã chọn
  const chuaThay = DL.filter(coMoi).map(t => t.nhan);   // AI vừa thêm phương án mà thẻ của nó chưa hiện ra trước mắt người đọc
  const nhac = (thieu.length ? T(' Còn câu chưa chọn: {0}.', thieu.join(', ')) : '') +
    (chuaThay.length ? T(' AI mới thêm phương án mà bạn chưa xem ở {0}.', chuaThay.join(', ')) : '') +
    (dangViet.length ? T(' Phương án bạn đang viết ở {0} chưa có tên nên chưa được lưu.', dangViet.join(', ')) : '');
  $('bao-chep').textContent = T('Dán lời nhắn vào chat để AI đọc câu trả lời.') + nhac;
  $('sau-gui').scrollIntoView({ block: 'nearest' });
  guiThread(nhac);
}
// Trang do AI viết trong một thread của T3 Code (vòng mang mã thread, R.vong.t3): máy chủ tự gửi lời nhắn vào đúng thread đó, chủ
// dự án không phải chép và dán. Gửi sau khi câu trả lời đã lưu xong, để AI đọc đúng bản mới. Không gửi được thì lời báo nói lý do,
// và nút "Chép lời nhắn cho AI" vẫn ở đó như trước. Trang của máy khác không có mã thread: AI ở máy đó, thread ở máy đó.
// Trang của máy khác mà AI ở đó viết trong T3 Code hoặc Claude Code (R.vong.bao): DOC.LAB ở máy đó đang chờ thì nó tự lấy câu trả
// lời về và báo AI ở đó trong vài giây (app/cho-ai.mjs). Máy chủ ở đây chỉ biết máy đó có đang hỏi không (R.may.cho), hỏi lại lúc gửi.
async function baoMayKhac(nhac) {
  const bc = $('bao-chep');
  for (let i = 0; i < 80 && (dangLuu || canLuu); i++) await new Promise(x => setTimeout(x, 100));
  if (loiLuu || lech || dangLuu || canLuu) return;
  let cho = false;
  try { cho = !!(await api('/api/vong?' + thamSo())).may?.cho; } catch { /* không hỏi được: coi như máy đó không chờ */ }
  bc.textContent = (cho ? T('DOC.LAB ở máy {0} đang chờ: nó lấy câu trả lời về và báo AI ở đó trong vài giây. Không cần dán gì.', R.may.ten)
    : T('DOC.LAB ở máy {0} chưa chờ câu trả lời (máy tắt, hoặc AI ở đó chưa gọi công cụ doc-lab nào từ lúc bật máy). Chép lời nhắn rồi dán vào chat ở máy đó.', R.may.ten)) + nhac;
}
async function guiThread(nhac) {
  if (!TINH && R.may && !R.may.daGo && R.vong.bao) return baoMayKhac(nhac);
  if (TINH || R.may || !R.vong.t3) return;
  const bc = $('bao-chep');
  for (let i = 0; i < 80 && (dangLuu || canLuu); i++) await new Promise(x => setTimeout(x, 100));
  if (loiLuu || lech || dangLuu || canLuu) { bc.textContent = T('Câu trả lời chưa lưu xong nên chưa gửi vào thread chat. Chép lời nhắn rồi dán vào chat.') + nhac; return; }
  bc.textContent = T('Đang gửi lời nhắn vào thread chat của AI…') + nhac;
  try {
    await api('/api/gui-ai?' + thamSo(), { method: 'POST', body: JSON.stringify({ nn: NN() }) });
    bc.textContent = T('Đã gửi lời nhắn vào thread chat của AI. Không cần dán gì.') + nhac;
  } catch (e) { bc.textContent = T('Chưa gửi được vào thread chat ({0}). Chép lời nhắn rồi dán vào chat.', e.message) + nhac; }
}
/* ───────── đánh dấu đã xong ───────── */
// Dấu của chủ dự án: vòng này xong, không còn nằm trong "Đang chờ bạn". Trang vẫn đọc và trả lời được; bỏ dấu thì vòng trở lại như cũ.
// Trong cửa sổ app nút nằm ở đầu ô (ui/app.js); trang mở ở cửa sổ riêng thì nút nằm ở đầu trang.
function veXong() {
  const b = $('xong'); if (!b || TINH) return;
  b.hidden = false; b.setAttribute('aria-pressed', String(!!R.xong));
  b.textContent = R.xong ? T('✓ Đã xong') : T('Đánh dấu đã xong');
}
async function doiXong() {
  try { const r = await api('/api/xong?' + thamSo(), { method: 'POST', body: JSON.stringify({ xong: !R.xong }) }); R.xong = r.xong; veXong(); baoCuaSoMe(); }
  catch (e) { loiLuu = e.message; veTrangThai(); }
}
function chepChu(chu, xong) {
  const tay = () => {
    const t = document.createElement('textarea'); let ok = false;
    t.value = chu; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0';
    document.body.appendChild(t); t.select();
    try { ok = document.execCommand('copy'); } catch { /* không chép được */ }
    t.remove(); xong(ok);
  };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(chu).then(() => xong(true), tay); else tay();
}

/* ───────── sự kiện ───────── */
/* ───────── xem ảnh to ───────── */
// Bấm vào một ảnh (ảnh minh họa của AI, ảnh dán trong ghi chú hay trong ô gõ) thì ảnh mở thành một lớp phủ kín ô trang, như cách
// T3 Code mở ảnh: ảnh vừa khít màn, cuộn chuột để phóng to hay thu nhỏ quanh chỗ con trỏ, kéo để dời, bấm đúp để chuyển giữa vừa màn
// và gấp đôi, hai ngón để phóng trên điện thoại. Bấm ra ngoài ảnh, nút Đóng, hoặc Esc thì đóng. Chỉ có một lớp phủ cho cả trang,
// dựng lần đầu cần tới. s là tỉ lệ so với cỡ thật của ảnh; x, y là chỗ góc trên trái của ảnh trên màn.
const XEM = { el: null, img: null, s: 1, x: 0, y: 0, vua: 1, ngon: new Map(), keo: null, truoc: null };
const XA_THANH = 72;   // chỗ dành cho thanh nút ở đáy lớp phủ
function veXem() {
  XEM.img.style.transform = `translate(${XEM.x}px,${XEM.y}px) scale(${XEM.s})`;
  XEM.el.querySelector('.xa-ti').textContent = Math.round(XEM.s * 100) + ' %';
}
// Ảnh vừa khít phần màn còn lại trên thanh nút, nằm giữa. Ảnh nhỏ hơn màn thì giữ cỡ thật, không phóng mờ ra.
function khopXem() {
  const nw = XEM.img.naturalWidth || 1, nh = XEM.img.naturalHeight || 1, W = window.innerWidth, H = window.innerHeight - XA_THANH;
  XEM.vua = XEM.s = Math.min(1, (W - 32) / nw, (H - 32) / nh);
  XEM.x = (W - nw * XEM.s) / 2; XEM.y = (H - nh * XEM.s) / 2;
  veXem();
}
// Phóng theo hệ số k quanh một điểm trên màn (cx, cy): điểm của ảnh nằm dưới đó đứng yên.
function phongXem(k, cx, cy) {
  const s = Math.max(Math.min(XEM.vua, 1) / 4, Math.min(Math.max(XEM.vua * 10, 8), XEM.s * k));
  k = s / XEM.s; XEM.x = cx - (cx - XEM.x) * k; XEM.y = cy - (cy - XEM.y) * k; XEM.s = s;
  veXem();
}
const giuaXem = () => [window.innerWidth / 2, (window.innerHeight - XA_THANH) / 2];
function dongXem() {
  if (!XEM.el || XEM.el.hidden) return;
  XEM.el.hidden = true; XEM.ngon.clear(); XEM.keo = null; XEM.img.removeAttribute('src');
  document.documentElement.classList.remove('dang-xem-anh');
  if (XEM.truoc && XEM.truoc.isConnected) XEM.truoc.focus({ preventScroll: true });
}
function lopXem() {
  if (XEM.el) return;
  const el = XEM.el = document.createElement('div');
  el.id = 'xem-anh'; el.hidden = true;
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', T('Xem ảnh to'));
  el.innerHTML = '<img alt="" draggable="false"><div class="xa-thanh"><button data-xa="nho" data-t-aria-label="Thu nhỏ" data-t-title="Thu nhỏ (phím −)">−</button>' +
    '<span class="xa-ti" aria-live="polite"></span><button data-xa="to" data-t-aria-label="Phóng to" data-t-title="Phóng to (phím +)">+</button>' +
    '<button data-xa="vua" data-t-title="Vừa màn (phím 0)" data-t="Vừa màn"></button><button data-xa="that" data-t-title="Cỡ thật của ảnh (phím 1)" data-t="Cỡ thật"></button>' +
    '<button data-xa="dong" data-t-title="Đóng (Esc)" data-t="Đóng"></button></div>';
  dichTinh(el);
  document.body.appendChild(el);
  XEM.img = el.querySelector('img');
  XEM.img.addEventListener('load', khopXem);
  el.addEventListener('click', e => {
    e.stopPropagation();   // không để lần bấm trong lớp phủ rơi xuống trang bên dưới
    const b = e.target.closest('button');
    if (!b) return;
    const [cx, cy] = giuaXem(), d = b.dataset.xa;
    if (d === 'dong') dongXem();
    else if (d === 'vua') khopXem();
    else if (d === 'that') phongXem(1 / XEM.s, cx, cy);
    else phongXem(d === 'to' ? 1.25 : 0.8, cx, cy);
  });
  // Cuộn chuột (hay vuốt hai ngón trên bàn di chuột) là phóng, không cuộn trang. Trình duyệt báo bước cuộn theo dòng hoặc theo
  // trang ở vài nơi: đổi ra điểm ảnh trước.
  el.addEventListener('wheel', e => {
    e.preventDefault();
    const d = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1);
    phongXem(Math.exp(-d * (e.ctrlKey ? 0.01 : 0.0015)), e.clientX, e.clientY);
  }, { passive: false });
  el.addEventListener('dblclick', e => {
    if (e.target.closest('.xa-thanh')) return;
    if (Math.abs(XEM.s - XEM.vua) < 0.01) phongXem(Math.max(1, XEM.vua * 2) / XEM.s, e.clientX, e.clientY); else khopXem();
  });
  // Một ngón (hay chuột) kéo để dời ảnh; hai ngón thì vừa phóng vừa dời. Nhấn rồi nhả ở ngoài ảnh mà không kéo là đóng.
  el.addEventListener('pointerdown', e => {
    if (e.target.closest('.xa-thanh') || (e.pointerType === 'mouse' && e.button !== 0)) return;
    el.setPointerCapture(e.pointerId);
    XEM.ngon.set(e.pointerId, { x: e.clientX, y: e.clientY });
    XEM.keo = XEM.ngon.size === 1 ? { x: e.clientX, y: e.clientY, ngoai: e.target !== XEM.img, dich: false } : XEM.keo && { ...XEM.keo, dich: true };
    el.classList.toggle('dang-keo', true);
  });
  el.addEventListener('pointermove', e => {
    const cu = XEM.ngon.get(e.pointerId);
    if (!cu || !XEM.keo) return;
    const ds = [...XEM.ngon.values()], moi = { x: e.clientX, y: e.clientY };
    if (ds.length === 2) {
      const khac = ds.find(p => p !== cu), kc = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) || 1;
      XEM.x += (moi.x - cu.x) / 2; XEM.y += (moi.y - cu.y) / 2;
      phongXem(kc(moi, khac) / kc(cu, khac), (moi.x + khac.x) / 2, (moi.y + khac.y) / 2);
    } else { XEM.x += moi.x - cu.x; XEM.y += moi.y - cu.y; veXem(); }
    XEM.ngon.set(e.pointerId, moi);
    if (Math.hypot(moi.x - XEM.keo.x, moi.y - XEM.keo.y) > 4) XEM.keo.dich = true;
  });
  const nha = e => {
    if (!XEM.ngon.delete(e.pointerId)) return;
    if (XEM.ngon.size) return;
    const k = XEM.keo; XEM.keo = null; el.classList.remove('dang-keo');
    if (e.type === 'pointerup' && k && k.ngoai && !k.dich) dongXem();
  };
  el.addEventListener('pointerup', nha); el.addEventListener('pointercancel', nha);
  // Phím: bắt ở cửa sổ, trước mọi chỗ nghe phím khác của trang (giuConTro sẽ kéo con trỏ về ô gõ), và không để phím nào cuộn trang dưới.
  window.addEventListener('keydown', e => {
    if (el.hidden) return;
    const [cx, cy] = giuaXem(), dung = () => { e.preventDefault(); e.stopPropagation(); };
    if (e.key === 'Escape') { dung(); dongXem(); }
    else if (e.key === '+' || e.key === '=') { dung(); phongXem(1.25, cx, cy); }
    else if (e.key === '-' || e.key === '_') { dung(); phongXem(0.8, cx, cy); }
    else if (e.key === '0') { dung(); khopXem(); }
    else if (e.key === '1') { dung(); phongXem(1 / XEM.s, cx, cy); }
    else if (e.key !== 'Tab' && !e.target.closest?.('#xem-anh button')) dung();
  }, true);
  window.addEventListener('resize', () => { if (!el.hidden && Math.abs(XEM.s - XEM.vua) < 0.01) khopXem(); });
}
function moXem(anh) {
  lopXem();
  XEM.truoc = document.activeElement;
  XEM.img.alt = anh.alt;
  XEM.el.hidden = false;
  document.documentElement.classList.add('dang-xem-anh');
  window.getSelection().removeAllRanges(); $('noi').style.display = 'none'; chonTam = null;
  if (XEM.img.src === anh.src && XEM.img.complete) khopXem(); else XEM.img.src = anh.src;
  XEM.el.querySelector('[data-xa="dong"]').focus({ preventScroll: true });
}

function khiBam(e) {
  const anh = e.target.closest('.anh img, .hinh-anh img');
  if (anh) { moXem(anh); return; }
  const b = e.target.closest('button');
  if (!b) return;
  const d = b.dataset, to = b.closest('.to'), id = to ? to.dataset.to : '';
  if (d.tab) moTab(+d.tab);
  else if (d.di) moTab(tab + (+d.di), true);
  else if (b.id === 'nap-lai') location.reload();
  else if (b.id === 'xong') doiXong();
  else if (khoa) return;
  else if (d.chon) { const k = d.chon === 'rieng' ? 'rieng' : +d.chon; if (S.chon[id] === k) delete S.chon[id]; else S.chon[id] = k; luu(); toChon(timTab(id)); veMucLuc(); }
  else if (d.pr === 'them' || d.pr === 'sua') moRieng(id);
  else if (d.pr === 'luu') luuRieng(id);
  else if (d.pr === 'bo') veRieng(id);
  else if (d.pr === 'xoa') xoaRieng(id, b);
  else if (d.chung) moNhap(id + '/chung', d.chung, '');
  else if (d.luu) {
    const oNhap = $('o-nhap');
    if (S.nhap && oNhap && !oNhap.value.trim() && !S.nhap.anh.length) { oNhap.placeholder = T('Ô còn trống. Gõ vào đây rồi bấm lưu.'); oNhap.focus({ preventScroll: true }); }
    else chotNhap();
  }
  else if (d.bo) boNhap();
  else if (d.sua) suaGhi(+d.sua);
  else if (d.xoa) xoaGhi(+d.xoa, b);
  else if (d.boAnh) { S.nhap.anh.splice(+d.boAnh, 1); luu(); $('anh-nhap').innerHTML = veAnhNhap(); }
  else if (d.gui || b.id === 'gui') gui();
  else if (b.id === 'chep-nhan') chepChu(loiNhan(), ok => { $('bao-chep').textContent = ok ? T('Đã chép lời nhắn. Quay lại chat và dán bằng Ctrl+V.') : T('Chưa chép được. Lời nhắn: {0}', loiNhan()); });
}
function ganSuKien() {
  document.addEventListener('click', khiBam);
  if (khoa) return;
  document.addEventListener('input', e => {
    const t = e.target;
    if (t.dataset && t.dataset.loi) { if (t.value.trim()) S.loi[t.dataset.loi] = t.value; else delete S.loi[t.dataset.loi]; luu(); }
    else if (t.id === 'o-nhap' && S.nhap) { S.nhap.chu = t.value; luu(); }
  });
  document.addEventListener('keydown', giuConTro, true);
  document.addEventListener('keydown', e => {
    // Khung viết phương án của chủ dự án: Enter ở ô tên, hoặc Ctrl+Enter ở ô mô tả, là lưu. Đang gõ dở một chữ bằng bộ gõ thì không.
    const kr = e.target.closest ? e.target.closest('[data-pa-rieng]') : null;
    if (kr && e.key === 'Enter' && !e.isComposing && (e.target.tagName === 'INPUT' || e.ctrlKey || e.metaKey)) { e.preventDefault(); luuRieng(kr.dataset.paRieng); return; }
    if (e.target.id !== 'o-nhap') return;
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); chotNhap(); }
    else if (e.key === 'Escape' && !e.target.value.trim() && !(S.nhap && S.nhap.anh.length)) boNhap();
  });
  document.addEventListener('paste', khiDan);
  document.addEventListener('mouseup', () => setTimeout(xetBoiDen, 10));
  document.addEventListener('touchend', () => setTimeout(xetBoiDen, 10));
  document.addEventListener('keyup', e => { if (e.shiftKey || e.key === 'Shift') xetBoiDen(); });
  // Màn hẹp: bôi đen bằng ngón tay (nhấn giữ, rồi kéo hai mốc) không báo qua mouseup hay touchend một cách đáng tin, nên nghe
  // thẳng việc vùng chọn đổi, chờ nó đứng yên rồi mới xét.
  let henChon = null;
  document.addEventListener('selectionchange', () => { if (!hep()) return; clearTimeout(henChon); henChon = setTimeout(xetBoiDen, 300); });
  const noi = $('noi');
  noi.addEventListener('touchstart', () => { bamNoi = Date.now(); }, { passive: true });
  noi.addEventListener('mousedown', e => e.preventDefault());  // giữ nguyên vùng đang bôi đen
  noi.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || !chonTam) return;
    e.stopPropagation();
    const c = chonTam;
    bamNoi = 0; chonTam = null;
    noi.style.display = 'none'; window.getSelection().removeAllRanges();
    moNhap(c.khoi, b.dataset.loai, c.doan);
  });
  // Đóng cửa sổ, đổi trang trong ô, hoặc thu cửa sổ xuống khi còn thay đổi chưa ghi: ghi nốt ngay.
  window.addEventListener('pagehide', () => { clearTimeout(hen); day(true); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { clearTimeout(hen); day(true); } });
}

/* ───────── AI thêm phương án vào trang đang mở ───────── */
// Thứ người đọc đang nhìn: ô họ đang gõ, đoạn họ đang bôi đen, hoặc khối đầu tiên nằm dưới thanh đầu trang.
function mocNhin() {
  const to = document.querySelector('.to:not([hidden])'), a = document.activeElement;
  if (!to) return null;
  const trongMan = el => { const r = el.getBoundingClientRect(); return r.height > 0 && r.bottom > 0 && r.top < window.innerHeight; };
  if (a && to.contains(a) && trongMan(a)) return a;
  const kh = chonTam && document.querySelector(`[data-k="${chonTam.khoi}"]`);
  if (kh && trongMan(kh)) return kh;
  const san = hep() ? 0 : document.querySelector('.dau').getBoundingClientRect().bottom;   // màn rộng: thanh đầu trang dính ở trên và che phần dưới nó
  return [...to.querySelectorAll('[data-k], textarea, input, button')].find(el => { const r = el.getBoundingClientRect(); return r.height > 0 && r.top >= san; }) || null;
}
// Chèn thứ gì đó vào trang mà chỗ người đọc đang nhìn không xê dịch: nhớ vị trí của một mốc, chèn, rồi cuộn bù đúng khoảng mốc đó
// bị đẩy đi. Trình duyệt có cách tự bù của nó (scroll anchoring) nhưng không phải trình duyệt nào cũng có, và mốc nó chọn không
// phải lúc nào cũng là ô đang gõ; nên tắt cách đó trong lúc chèn rồi tự đo và tự bù, để không bao giờ bị bù hai lần.
function giuChoNhin(chen) {
  const moc = mocNhin(), truoc = moc ? moc.getBoundingClientRect().top : 0, goc = document.documentElement;
  goc.style.overflowAnchor = 'none';
  try {
    chen();
    const xe = moc && moc.isConnected ? moc.getBoundingClientRect().top - truoc : 0;
    if (Math.abs(xe) >= 1) window.scrollBy(0, xe);
  } finally { goc.style.overflowAnchor = ''; }
}
// Nội dung trang đã đổi dưới tay người đọc (không phải một phương án nối thêm): cửa sổ ngừng lưu thật, đúng như lời báo. Lựa chọn
// và ghi chú bám theo số thứ tự của phương án và mã của khối; lưu tiếp lên một nội dung khác thì chúng bám nhầm chỗ.
const baoSua = () => { lech = true; clearTimeout(hen); { const b = $('canh-lech').querySelector('b'); b.dataset.t = 'AI vừa sửa nội dung của trang này.'; b.textContent = T(b.dataset.t); } $('canh-lech').hidden = false; veTrangThai(); };
// Nội dung trang vừa đọc lại từ máy chủ. Thứ duy nhất được đổi trên một trang đã viết là phương án nối thêm vào cuối một câu (công
// cụ add_option): chèn đúng các thẻ mới đó. Không vẽ lại thứ gì khác và không nạp lại trang, nên chữ đang gõ, con trỏ, vùng đang
// bôi đen, ô đang mở và chỗ đang đọc còn nguyên. Số thứ tự và mã khối của các phương án có trước không đổi, nên lựa chọn và ghi
// chú vẫn bám đúng chỗ. Đổi kiểu khác (có người sửa tay file) thì chỉ mời nạp lại, như trước.
function nhanNoiDung(nd) {
  if (!nd || !Array.isArray(nd.tab) || nd.tab.length !== DL.length) return baoSua();
  const them = [];
  for (let i = 0; i < DL.length; i++) {
    const a = DL[i], b = nd.tab[i], n = a.pa && b.pa ? Math.min(a.pa.length, b.pa.length) : 0;
    const cat = t => JSON.stringify(t.pa ? { ...t, pa: t.pa.slice(0, n) } : t);   // so mọi thứ trừ các phương án nối thêm
    if (cat(a) !== cat(b)) return baoSua();
    if (a.pa && b.pa.length > a.pa.length) them.push([a, b.pa.slice(a.pa.length)]);   // bản đọc về có ít phương án hơn trang đang có là một bản đọc trễ: bỏ qua
  }
  if (!them.length) return;
  const moi = [];
  giuChoNhin(() => {
    for (const [t, ds] of them) for (const p of ds) moi.push([t, t.pa.push(p) - 1]);
    KHOI = lapKhoi(DL);
    for (const [t, k] of moi) {
      const to = document.querySelector(`[data-to="${t.id}"]`);
      to.querySelector('[data-pa-rieng]').insertAdjacentHTML('beforebegin', vePA(t, k));
      to.querySelector('[data-so-pa]').textContent = tenSoPA(t);
    }
  });
  for (const [t, k] of moi) theoDoiMoi(t, k);
  if (chonTam) xetBoiDen();   // thanh Hỏi / Góp ý đang nổi cạnh một đoạn bôi đen: đặt lại theo chỗ mới của đoạn đó
}
// Hỏi lại máy chủ về vòng này. Việc đã có vòng mới: trang đóng lại thành chỉ để đọc, và đó là lần duy nhất trang tự nạp lại.
// Còn lại: nhận phương án mới nếu có.
async function xemLai() {
  const moi = await api('/api/vong?' + thamSo()).catch(() => null);
  if (!moi || khoa) return;
  if (moi.khoa) { clearTimeout(hen); await day(); location.reload(); return; }
  if (moi.vong.tao !== R.vong.tao) return baoSua();   // việc đã bị xoá rồi làm lại: vòng cùng số giờ là một trang khác
  nhanNoiDung(moi.noiDung);
}

/* ───────── kênh giữa các cửa sổ ───────── */
// Máy chủ báo khi file của việc đổi: việc có vòng mới (viec.json), hoặc AI thêm phương án vào trang này (file của vòng).
function khiDoi(d) {
  if (khoa || !d || d.duAn !== NOI.duAn) return;
  // "*": rất nhiều file của dự án vừa đổi cùng lúc, máy chủ báo gộp một lần thay vì báo từng file.
  if (d.tep === '*' || d.tep === `${NOI.viec}/vong-${NOI.vong}.json` || d.tep === `${NOI.viec}/viec.json`) xemLai();
  if (d.tep === '*' || d.tep === `${NOI.viec}/vong-${NOI.vong}.xong.json`) api('/api/vong?' + thamSo()).then(m => { R.xong = m.xong || null; veXong(); }, () => {});
}
// Cửa sổ app giữ một đường nối sự kiện tới máy chủ và phát lại cho mọi trang qua kênh 'doclab'. Trang chỉ tự nối khi không có
// cửa sổ app nào: trình duyệt cho mỗi máy chủ 6 đường nối, mỗi trang giữ một đường thì mở vài trang là nghẽn.
// Trang mở ở cửa sổ riêng còn báo tên mình trên kênh, để danh mục của app ghi "Cửa sổ riêng" cạnh nó.
// Luồng tự nối cũng có thể nối được mà không đưa gì tới (đường hầm miễn phí của Cloudflare giữ cả luồng lại). Máy chủ gửi một nhịp
// mỗi 20 giây; 45 giây không nghe thấy gì mà cũng không có cửa sổ app nào báo thay thì trang tự hỏi lại máy chủ 10 giây một lần,
// chỉ khi đang được nhìn (một tab bỏ quên không được giữ cho đường hầm bật mãi). Hai mốc này đi cùng các mốc trong ui/app.js.
function noiKenh() {
  let es = null, coApp = false, ngheLuc = 0;
  const nghe = () => { ngheLuc = Date.now(); };
  const tuNoi = () => {
    if (es || coApp) return;
    es = new EventSource('/api/events?vai=trang');
    // Vừa nối, hoặc nối lại sau khi đứt: hỏi lại máy chủ một lần, vì tin báo đổi phát ra lúc chưa có đường nối thì trang này không nhận được.
    es.addEventListener('hello', () => { nghe(); xemLai(); }); es.addEventListener('nhip', nghe);
    es.addEventListener('doi', ev => { nghe(); khiDoi(JSON.parse(ev.data)); });
  };
  const hoiLai = () => { if (es && !coApp && !khoa && !document.hidden && Date.now() - ngheLuc > 45000) xemLai(); };
  const tuHoi = () => { setInterval(hoiLai, 10000); document.addEventListener('visibilitychange', hoiLai); };
  if (typeof BroadcastChannel !== 'function') { if (!khoa) { tuNoi(); tuHoi(); } return; }
  const kenh = new BroadcastChannel('doclab'), toi = JSON.stringify([NOI.duAn, NOI.viec, +NOI.vong]), rieng = window.parent === window;
  const hoiApp = () => { coApp = false; kenh.postMessage({ hoi: 'app' }); setTimeout(tuNoi, 700); };
  kenh.onmessage = e => {
    const d = e.data || {};
    if (d.co === 'app') { coApp = true; if (es) { es.close(); es = null; } }
    else if (d.ten === 'doi') khiDoi(d.data);
    else if (d.hoi === 'trang' && rieng) kenh.postMessage({ co: 'trang', khoa: toi });
    else if (d.goi === toi && rieng) window.focus();
  };
  if (rieng) { kenh.postMessage({ co: 'trang', khoa: toi }); window.addEventListener('pagehide', () => kenh.postMessage({ dong: toi })); }
  if (!khoa) { hoiApp(); setInterval(hoiApp, 15000); tuHoi(); }
}

// Trang lưu sẵn (một file HTML được đưa vào việc) mở ở cửa sổ riêng: luôn nằm trong một khung bị chốt, không bao giờ là trang của
// chính cửa sổ. Là trang của cửa sổ thì chữ lệnh trong nó tự đưa được cửa sổ sang một địa chỉ khác, mà cửa sổ app không hiện địa
// chỉ. Trong khung thì nó không ra khỏi khung được (frame-src 'self' của trang này) và không đụng được tới cửa sổ.
// Trang lưu sẵn do một máy khác gửi lên chạy trong cùng kiểu khung đó: chủ dự án đọc báo cáo của mọi máy ở đây, nên báo cáo phải
// chạy được ở đây. Phía trên khung có một dòng của chính DOC.LAB nói trang này của máy nào, để trang không tự nhận là DOC.LAB được.
// Máy đã bị gỡ thì trang của nó chỉ còn để đọc: khung không có allow-scripts, và máy chủ gửi kèm luật cấm chữ lệnh.
function hienTrangLuu() {
  document.title = `${R.vong.ten} · DOC.LAB`;
  const k = document.createElement('iframe'), chiDoc = !!R.may?.daGo;
  k.className = 'khung-luu'; k.title = R.vong.ten; k.setAttribute('sandbox', chiDoc ? '' : 'allow-scripts'); k.src = '/api/html?' + thamSo();
  if (!R.may) return document.body.replaceChildren(k);
  const d = document.createElement('div');
  d.className = 'thanh-luu'; d.textContent = T('Trang HTML do AI ở máy {0} gửi lên', R.may.ten) + (chiDoc ? T(' (máy đã gỡ). Chỉ để đọc: chữ lệnh trong trang không chạy, và nút trong trang không phải nút của DOC.LAB.') : T('. Nút trong trang là của trang đó, không phải nút của DOC.LAB.'));
  k.classList.add('duoi-thanh'); document.body.classList.add('co-thanh');
  document.body.replaceChildren(d, k);
}
async function khoiDong() {
  if (TINH) { R = TINH; khoa = true; }
  else {
    R = await api('/api/vong?' + thamSo());
    if (R.vong.loai !== 'trang') { hienTrangLuu(); return; }
    khoa = R.khoa; rev = R.traLoi.rev || 0; coRieng = R.traLoi.rieng !== undefined;
    try { tab = +localStorage.getItem(KHOA_TAB()) || 0; } catch { /* mở tab đầu */ }
  }
  DL = R.noiDung.tab; KHOI = lapKhoi(DL);
  for (const k of Object.keys(S)) if (R.traLoi[k] !== undefined) S[k] = R.traLoi[k];
  if (khoa) { S.nhap = null; document.documentElement.classList.add('chi-xem'); }
  if (!TINH && window.parent !== window) document.documentElement.classList.add('trong-khung');   // tên trang đã có ở đầu ô của app
  $('ten-trang').textContent = `${R.viec.ten} · ${R.vong.ten}`; document.title = `${R.vong.ten} · DOC.LAB`;
  if (TINH || khoa) $('canh-doc').hidden = false;
  else $('tep-tra-loi').textContent = R.may ? R.may.tepTraLoi : `${R.duAn}/${R.tepTraLoi}`;
  if (R.may) $('noi-may').hidden = false;
  veDau(); ve(); ganSuKien(); baoCuaSoMe();
  if (!TINH) noiKenh();
}
// Chữ của DOC.LAB ở đầu trang, vẽ lại được khi đổi ngôn ngữ.
function veDau() {
  dichTinh(); veXong();
  if (TINH) $('chu-doc').textContent = T('Đây là bản lưu của vòng {0}, ghi lúc {1}. Muốn trả lời thì mở việc này trong DOC.LAB.', R.vong.so, R.luc);
  else if (khoa) $('chu-doc').textContent = T('Vòng này đã đóng vì việc đã có vòng mới hơn (vòng {0}). Trang chỉ để đọc.', R.moiNhat);
  if (R.may) {   // dự án nằm ở một máy khác của chủ dự án: nêu tên máy đó và đường dẫn của dự án ở đó
    $('noi-may').textContent = T('Trang của AI ở máy {0}', R.may.ten) + (R.may.daGo ? T(' (máy đã gỡ khỏi DOC.LAB: không còn ai đọc câu trả lời)') : '') + T(' · dự án {0}', R.may.duong);
    $('noi-gui').textContent = T('Đã gửi. AI ở máy {0} đọc bằng công cụ; câu trả lời được lưu về thư mục dự án ở máy đó:', R.may.ten);
  }
}
// Ngôn ngữ hay giao diện vừa đổi (ở cửa sổ app, hoặc hệ điều hành đổi sáng tối): giao diện thì chỉ đổi màu; ngôn ngữ thì vẽ lại chữ
// của app. Ô đang gõ giữ chữ (S.nhap), lựa chọn và ghi chú nằm trong S nên vẽ lại không mất gì. Lớp xem ảnh dựng lại lần mở sau.
apGiaoDien();
ngheDoi(loai => {
  apGiaoDien();
  if (loai !== 'nn' || !R || !DL.length) return;
  const oNhap = $('o-nhap'); if (oNhap && S.nhap) S.nhap.chu = oNhap.value;
  if (XEM.el && XEM.el.hidden) { XEM.el.remove(); XEM.el = null; }
  veDau(); veMucLuc(); ve();
});
khoiDong().catch(e => { $('than').innerHTML = `<div class="hop canh"><p><b>${T('Không mở được trang.')}</b> ${esc(e.message)}</p></div>`; });
