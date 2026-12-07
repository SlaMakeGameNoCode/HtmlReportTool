// DOC.LAB, cửa sổ app: cột danh mục (dự án, việc, vòng) và một hoặc hai ô trang. Mỗi ô là một khung chạy ui/trang.html
// (hoặc một trang HTML lưu sẵn). Một trang cũng mở được ở cửa sổ riêng; đóng cửa sổ đó thì nó trở lại bình thường trong danh mục.
// Màn hẹp (điện thoại, dưới 720 px): danh mục và trang là hai màn riêng, chỉ một ô trang, không chia đôi, không kéo thả,
// không cửa sổ riêng. Phần bày biện nằm ở cuối style.css; ở đây chỉ có việc chuyển qua lại giữa hai màn.
import { KHOA_GD, KHOA_NN, T, apGiaoDien, chonGD, chonNN, dichTinh, ghiNho, ngheDoi } from './chu.mjs';
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const api = duong => fetch(duong, { headers: { 'X-DocLab': '1' } }).then(async r => { const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || T('máy chủ trả mã {0}', r.status)); return j; });
const TEN_TT = { 'cho-ban': 'Chờ bạn', 'cho-ai': 'Chờ AI', cu: 'Đã đóng', xem: 'Trang lưu', xong: 'Đã xong' };   // chữ gốc; hiện qua T()
const NHO = 'doclab:cua-so';
const boDau = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
const luc = ms => { if (!ms) return ''; const d = new Date(ms), z = n => String(n).padStart(2, '0'); return `${z(d.getDate())}/${z(d.getMonth() + 1)} ${z(d.getHours())}:${z(d.getMinutes())}`; };
const khoaCua = (duAn, viec, so) => JSON.stringify([duAn, viec, so]);
const HEP = window.matchMedia('(max-width: 719.98px)');
const XA = !/^(127\.0\.0\.1|localhost)$/.test(location.hostname);   // app đang được mở từ xa, qua đường hầm

let ML = { duAn: [] }, DS = [];              // mục lục do máy chủ đọc từ các thư mục dự án; DS = mọi vòng của mọi việc
let xem = 'du-an', tim = '', loc = '', chia = false, hoat = 0;
const O = [{ khoa: null }, { khoa: null }];  // hai ô trang
const rieng = new Map();                     // khoá trang → { w: cửa sổ do app này mở (nếu có), luc: lần cuối trang báo tên trên kênh }
const gap = new Set();                       // các nhóm đang gập lại trong danh mục
let manTrang = false;                        // màn hẹp: đang ở màn trang (true) hay màn danh mục (false)
const kenh = new BroadcastChannel('doclab'); // kênh chung của mọi cửa sổ DOC.LAB trong trình duyệt này

function nho() { try { localStorage.setItem(NHO, JSON.stringify({ xem, chia, o: O.map(x => x.khoa), anCot: $('app').classList.contains('an-cot'), gap: [...gap] })); } catch { /* không nhớ được thì thôi */ } }
let henBao = null, mat = false;   // mat: máy chủ không trả lời lần hỏi mục lục gần nhất
const LOI_MAT = () => (XA ? T('Mất nối với DOC.LAB. Link mở từ xa có thể đã tắt hoặc hết hạn: nhờ AI bật lại và gửi link mới.') : T('Mất nối với máy chủ DOC.LAB. Mở lại app từ menu để nối lại; chữ đã gõ không mất.'));
// Lời báo nằm ở thanh trên vùng trang; ở màn hẹp nó hiện cả ở màn danh mục (#bao-cot), vì lúc đó vùng trang đang cất đi.
function datBao(chu) { $('bao').textContent = chu; $('bao-cot').textContent = chu; $('bao-cot').hidden = !chu; }
function bao(chu) { viecCho = null; datBao(chu); clearTimeout(henBao); henBao = setTimeout(() => datBao(mat ? LOI_MAT() : ''), 6000); }
let viecCho = null;   // việc sẽ làm khi người dùng bấm nút trong lời báo
function baoNut(chu, nhan, viec) { clearTimeout(henBao); viecCho = viec; $('bao').innerHTML = `${esc(chu)} <button class="nut nho" id="bao-nut">${esc(nhan)}</button>`; }
function lapDS() {
  DS = [];
  for (const d of ML.duAn) for (const v of d.viec) for (const g of v.vong) DS.push({ duAn: d.duong, tenDuAn: d.ten, may: d.may, duongMay: d.duongMay, daGo: d.daGo, viec: v.id, tenViec: v.ten, v: g, moiNhat: g.so === v.vong.at(-1).so, khoa: khoaCua(d.duong, v.id, g.so) });
}
// Dự án nằm ở một máy khác của chủ dự án (máy chủ ghi `may`, tên máy đó, và `duongMay`, đường dẫn của dự án ở máy đó): chỗ nào nêu
// tên dự án thì nêu kèm hai thứ này. Máy đã bị gỡ khỏi DOC.LAB thì ghi rõ. Dự án của chính máy này: chuỗi rỗng.
const tenMay = x => (x.may ? T('máy {0}', x.may) + (x.daGo ? T(' (đã gỡ)') : '') : '');
const dongMay = (x, lop) => (x.may ? `<span class="${lop}">${esc(tenMay(x))} · ${esc(x.duongMay)}</span>` : '');
const tim1 = khoa => DS.find(x => x.khoa === khoa);
const khop = x => (!tim || boDau(`${x.tenViec} ${x.v.ten} ${x.tenDuAn} ${x.may || ''}`).includes(boDau(tim)));
const conRieng = r => (r.w ? !r.w.closed : Date.now() - r.luc <= 5000);

/* ───────── danh mục ───────── */
function nutVong(x, phang) {
  const dangMo = O.some((o, i) => o.khoa === x.khoa && (i === 0 || chia)), oRieng = rieng.has(x.khoa);
  const dem = x.v.loai === 'trang' ? T('{0}/{1} câu đã chọn · {2} ghi chú', x.v.daChon, x.v.soCau, x.v.soGhi) : T('chỉ để đọc');
  // Tên vòng đã mở đầu bằng "Vòng 3" thì dòng phụ không nhắc lại số vòng.
  const phu = phang ? `${x.tenDuAn} · ${x.v.ten}` : (new RegExp(`^(vòng|round)\\s*${x.v.so}(\\D|$)`, 'i').test(x.v.ten) ? '' : T('Vòng {0} · ', x.v.so)) + dem;
  return `<button class="vong${dangMo ? ' dang-mo' : ''}" draggable="${!HEP.matches}" data-mo="${esc(x.khoa)}" title="${esc(x.tenViec + ' · ' + x.v.ten + (x.may ? ' · ' + tenMay(x) : ''))}">` +
    `<span class="v-ten">${esc(phang ? x.tenViec : x.v.ten)}</span>` +
    `<span class="the ${oRieng ? 'rieng' : x.v.tinhTrang}">${oRieng ? T('Cửa sổ riêng') : T(TEN_TT[x.v.tinhTrang])}</span>` +
    `<span class="v-phu">${esc(phu)}</span><span class="v-luc">${luc(x.v.sua)}</span>${phang ? dongMay(x, 'v-may') : ''}</button>`;
}
// `them`: một dòng nhỏ dưới tên nhóm (đã là HTML), dùng cho dự án nằm ở máy khác.
const nhom = (ma, lop, ten, dem, than, them = '') => `<details class="nhom ${lop}" data-nhom="${esc(ma)}"${gap.has(ma) && !tim ? '' : ' open'}><summary><span>${esc(ten)}${them}</span><span class="dem">${dem}</span></summary>${than}</details>`;
function veMucLuc() {
  if (keo) { veLaiSauKeo = true; return; }   // đang kéo một dòng: vẽ lại lúc này sẽ gỡ mất chính dòng đang kéo
  const loc1 = DS.filter(khop);
  $('so-trang').textContent = DS.length ? T('{0} việc, {1} trang', ML.duAn.reduce((n, d) => n + d.viec.length, 0), DS.length) : '';
  $('loc').hidden = xem !== 'moi' || ML.duAn.length < 2;
  $('loc').innerHTML = `<option value="">${T('Mọi dự án')}</option>` + ML.duAn.map(d => `<option value="${esc(d.duong)}"${loc === d.duong ? ' selected' : ''}>${esc(d.ten + (d.may ? ` (${tenMay(d)})` : ''))}</option>`).join('');
  let h = '';
  if (!DS.length) h = `<p class="rong"><b>${T('Chưa có trang nào.')}</b><br>${T('Khi AI tạo trang đầu tiên cho một dự án, dự án đó hiện ở đây.')}</p>`;
  else {
    // Việc đang chờ chủ dự án được ghim lên đầu, ở cả hai cách xem.
    const trongLoc = x => xem !== 'moi' || !loc || x.duAn === loc;
    const cho = loc1.filter(x => x.v.tinhTrang === 'cho-ban' && trongLoc(x)).sort((a, b) => b.v.sua - a.v.sua);
    if (cho.length) h += nhom('ghim', 'ghim', T('Đang chờ bạn'), cho.length, `<div class="ds-vong phang">${cho.map(x => nutVong(x, true)).join('')}</div>`);
    if (xem === 'moi') {
      // Các trang đang chờ đã nằm ở nhóm ghim phía trên; phần còn lại xếp theo lúc đổi gần nhất.
      const con = loc1.filter(x => x.v.tinhTrang !== 'cho-ban' && trongLoc(x)).sort((a, b) => b.v.sua - a.v.sua);
      h += `<div class="ds-vong phang">${con.map(x => nutVong(x, true)).join('')}</div>`;
      if (loc1.length && !cho.length && !con.length) h += `<p class="rong">${T('Dự án này chưa có trang nào khớp.')}</p>`;
    } else {
      for (const d of ML.duAn) {
        const viec = d.viec.map(v => ({ v, ds: loc1.filter(x => x.duAn === d.duong && x.viec === v.id).reverse() })).filter(k => k.ds.length).reverse();
        if (!viec.length) continue;
        h += nhom('da:' + d.duong, 'du-an', d.ten, T('{0} việc', viec.length), viec.map(k => nhom(`v:${d.duong}|${k.v.id}`, 'viec', k.v.ten, T('{0} vòng', k.ds.length), `<div class="ds-vong">${k.ds.map(x => nutVong(x, false)).join('')}</div>`)).join(''), dongMay(d, 'n-may'));
      }
    }
    if (!loc1.length) h += `<p class="rong">${T('Không có việc hay trang nào khớp chữ đang tìm.')}</p>`;
  }
  $('muc-luc').innerHTML = h;
  document.querySelectorAll('.doi-xem button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.xem === xem)));
}
// Máy chủ không trả lời lần hỏi mục lục gần nhất: báo rõ và giữ lời báo tới khi nó trả lời lại.
function baoMat(co) {
  if (!co && !mat) return;
  mat = co; clearTimeout(henBao); viecCho = null; datBao(co ? LOI_MAT() : '');
}
const soVong = m => new Map(m.duAn.flatMap(d => d.viec.map(v => [JSON.stringify([d.duong, v.id]), v.vong.length])));
// Số phương án của từng trang (máy chủ bản trước 0.2.0 không cho số này): nó tăng khi AI thêm một phương án vào trang đang chờ.
const soPA = m => new Map(m.duAn.flatMap(d => d.viec.flatMap(v => v.vong.filter(g => g.soPA != null).map(g => [JSON.stringify([d.duong, v.id, g.so]), g.soPA]))));
// Đọc lại mục lục. Có tin báo đổi trong lúc đang đọc thì đọc thêm một lần nữa khi xong, để không bỏ sót thay đổi cuối.
// Mục lục không đổi thì không vẽ lại gì: vẽ lại là thay mọi dòng của danh mục, và một lần bấm rơi đúng lúc đó sẽ hụt.
let dangNap = null, canNap = false, chuML = '';
function napMucLuc() {
  if (dangNap) { canNap = true; return dangNap; }
  dangNap = api('/api/muc-luc').then(m => {
    baoMat(false);
    const chu = JSON.stringify(m);
    if (chu === chuML) return;
    chuML = chu;
    const cu = soVong(ML), cuPA = soPA(ML); ML = m; lapDS(); veMucLuc(); veO(0); veO(1);
    // Luồng sự kiện không chạy thì các trang không được báo khi việc của chúng có vòng mới: báo thay, để trang vòng cũ tự đóng lại.
    // Cũng vậy khi AI thêm một phương án vào một trang: báo thay bằng tên file của vòng đó, để trang đang mở nhận phương án mới.
    if (luongSong()) return;
    for (const [k, n] of soVong(m)) if (cu.has(k) && cu.get(k) !== n) { const [duAn, viec] = JSON.parse(k); kenh.postMessage({ ten: 'doi', data: { duAn, tep: `${viec}/viec.json` } }); }
    for (const [k, n] of soPA(m)) if (cuPA.has(k) && cuPA.get(k) !== n) { const [duAn, viec, so] = JSON.parse(k); kenh.postMessage({ ten: 'doi', data: { duAn, tep: `${viec}/vong-${so}.json` } }); }
  }, () => baoMat(true)).catch(() => {}).finally(() => { dangNap = null; if (canNap) { canNap = false; napMucLuc(); } });
  return dangNap;
}

/* ───────── các ô trang ───────── */
// Trang lưu sẵn của chính máy này nằm thẳng trong ô, trong khung bị chốt. Trang lưu sẵn do máy khác gửi lên thì đi qua trang.html:
// trang đó đặt một dòng của DOC.LAB lên trên, nói trang của máy nào, rồi hiện nó trong cùng kiểu khung (ui/trang.js, hienTrangLuu).
const quaTrang = x => x.v.loai === 'trang' || !!x.may;
const duongTrang = x => { const q = `duAn=${encodeURIComponent(x.duAn)}&viec=${encodeURIComponent(x.viec)}&vong=${x.v.so}`; return quaTrang(x) ? `/trang.html?${q}` : `/api/html?${q}`; };
function veO(i) {
  const el = document.querySelector(`.o-trang[data-o="${i}"]`), than = el.querySelector('.o-than');
  if (O[i].khoa && !tim1(O[i].khoa) && DS.length) O[i].khoa = null;   // trang không còn trong mục lục
  const x = O[i].khoa ? tim1(O[i].khoa) : null;
  el.hidden = i === 1 && !chia;
  el.classList.toggle('hoat', i === hoat);
  const tenO = el.querySelector('.o-ten');
  tenO.textContent = x ? `${x.tenViec} · ${x.v.ten}${x.v.loai === 'trang' ? '' : T(' (trang lưu, chỉ để đọc)')}${x.may ? ` · ${tenMay(x)}` : ''}` : T('Chưa mở trang nào');
  tenO.title = x ? tenO.textContent + (x.may ? ` · ${x.duongMay}` : '') : '';
  el.querySelectorAll('[data-rieng], [data-dong]').forEach(b => { b.hidden = !x; });
  // Nút đánh dấu đã xong: dùng cho mọi trang, cả trang HTML lưu sẵn (trang đó không có đầu trang của DOC.LAB).
  const nx = el.querySelector('[data-xong]'), xg = !!x && x.v.tinhTrang === 'xong';
  nx.hidden = !x; nx.setAttribute('aria-pressed', String(xg)); nx.textContent = xg ? T('✓ Đã xong') : T('Đánh dấu đã xong');
  el.querySelector('.o-dau').draggable = !!x && !HEP.matches;
  const src = x ? duongTrang(x) : '', cu = than.querySelector('iframe');
  if (!x) than.innerHTML = `<p class="trong">${chia ? T('Bấm một trang trong danh mục để mở ở ô này.') : T('Bấm một trang trong danh mục để đọc.')}</p>`;
  else if (!cu || cu.dataset.src !== src) {
    // Trang HTML lưu sẵn chạy không có nguồn gốc riêng: nó không gọi được máy chủ của app và không đọc được dữ liệu của cửa sổ này.
    than.innerHTML = `<iframe title="${esc(x.v.ten)}" data-src="${esc(src)}" src="${esc(src)}"${quaTrang(x) ? '' : ' sandbox="allow-scripts"'}></iframe>`;
  }
}
function datHoat(i) { hoat = chia ? i : 0; document.querySelectorAll('.o-trang').forEach((el, j) => el.classList.toggle('hoat', j === hoat)); }
// Màn hẹp: chuyển giữa màn danh mục và màn trang. Sang màn trang thì thêm một bước vào lịch sử của trình duyệt, để nút lùi
// của điện thoại đưa về danh mục thay vì rời app.
function datMan(trang) { manTrang = !!trang; $('app').classList.toggle('hep-trang', manTrang); }
function vaoTrang() {
  if (!HEP.matches) return;
  if (!(history.state && history.state.man === 'trang')) history.pushState({ man: 'trang' }, '');
  datMan(true);
}
function veDanhMuc() { if (history.state && history.state.man === 'trang') history.back(); else datMan(false); }
window.addEventListener('popstate', e => datMan(!!(e.state && e.state.man === 'trang' && O[hoat].khoa)));
HEP.addEventListener('change', () => { veMucLuc(); veO(0); veO(1); });
function mo(khoa, i = hoat) {
  const r = rieng.get(khoa);
  if (r && conRieng(r)) {   // trang đang ở cửa sổ riêng: đưa cửa sổ đó lên, không mở bản thứ hai
    if (r.w) r.w.focus(); else kenh.postMessage({ goi: khoa });
    bao(T('Trang này đang mở ở một cửa sổ riêng.')); return;
  }
  const khac = O.findIndex((o, j) => o.khoa === khoa && j !== i && (j === 0 || chia));
  if (khac >= 0) { datHoat(khac); vaoTrang(); return; }   // trang đã mở ở ô kia: chuyển sang ô đó, không mở hai lần
  O[i].khoa = khoa; datHoat(i); veO(i); veMucLuc(); nho(); vaoTrang();
}
function dong(i) { O[i].khoa = null; veO(i); veMucLuc(); nho(); }
// Bật chia đôi: ô mới (bên phải) thành ô đang dùng, trang bấm tiếp theo mở ở đó. Tắt: giữ lại trang của ô đang dùng.
function datChia(bat) {
  chia = bat;
  if (!chia) { if (hoat === 1 && O[1].khoa) O[0].khoa = O[1].khoa; O[1].khoa = null; hoat = 0; }
  else if (!O[1].khoa) hoat = 1;
  $('cac-o').classList.toggle('hai', chia); $('chia').setAttribute('aria-pressed', String(chia));
  $('chia').textContent = chia ? T('Bỏ chia đôi') : T('Chia đôi');
  veO(0); veO(1); veMucLuc(); nho();
}
// Tách trang ra cửa sổ riêng. Trong danh mục nó mang nhãn "Cửa sổ riêng" cho tới khi cửa sổ đó đóng.
function tachKhoa(khoa) {
  const x = khoa && tim1(khoa), r = x && rieng.get(khoa);
  if (!x) return;
  if (r && conRieng(r)) { mo(khoa); return; }   // đã ở cửa sổ riêng rồi
  // Cửa sổ riêng luôn mở trang của app (trang.html). Trang lưu sẵn thì trang đó đặt vào một khung bị chốt: file HTML ấy không bao
  // giờ là trang của chính cửa sổ, nên chữ lệnh trong nó không đưa được cửa sổ sang địa chỉ khác.
  const w = window.open(`/trang.html?duAn=${encodeURIComponent(x.duAn)}&viec=${encodeURIComponent(x.viec)}&vong=${x.v.so}`, 'doclab-' + boDau(`${x.viec}-${x.v.so}`).replace(/[^a-z0-9-]/g, ''), 'popup,width=1180,height=940');
  // Trình duyệt chỉ cho mở cửa sổ ngay sau một lần bấm. Kéo lâu quá vài giây thì nó chặn: đưa ra một nút để bấm.
  if (!w) { baoNut(T('Trình duyệt chưa cho mở cửa sổ mới.'), T('Bấm vào đây để mở'), () => tachKhoa(khoa)); return; }
  rieng.set(khoa, { w, luc: Date.now() });
  O.forEach((o, i) => { if (o.khoa === khoa) { o.khoa = null; veO(i); } });
  veMucLuc(); nho();
}
const tach = i => tachKhoa(O[i].khoa);
// Đánh dấu trang của một ô là đã xong, hoặc bỏ dấu. Máy chủ ghi dấu thành một file cạnh vòng đó; danh mục đọc lại ngay.
async function doiXong(i, nut) {
  const x = O[i].khoa && tim1(O[i].khoa);
  if (!x) return;
  nut.disabled = true;
  try {
    const r = await fetch(`/api/xong?duAn=${encodeURIComponent(x.duAn)}&viec=${encodeURIComponent(x.viec)}&vong=${x.v.so}`, { method: 'POST', headers: { 'X-DocLab': '1', 'Content-Type': 'application/json' }, body: JSON.stringify({ xong: x.v.tinhTrang !== 'xong' }) });
    if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || T('máy chủ trả mã {0}', r.status));
    await napMucLuc();
  } catch (e) { bao(e.message); } finally { nut.disabled = false; }
}
setInterval(() => {
  let doi = false;
  for (const [k, r] of rieng) if (!conRieng(r)) { rieng.delete(k); doi = true; }
  if (doi) veMucLuc();
  kenh.postMessage({ hoi: 'trang' });
}, 1500);
// Mở theo lời gọi của AI (open_viewer) hoặc theo địa chỉ: không nói vòng thì lấy vòng mới nhất, không nói việc thì lấy việc vừa đổi gần nhất.
// Có `may`: dự án nằm ở máy đó, và `duAn` là đường dẫn của nó ở đó (AI ở máy phụ mở trang của nó qua link đọc từ xa).
function moTheo({ duAn, viec, vong, may }) {
  const x = DS.filter(y => (may ? y.may === may && y.duongMay === duAn : y.duAn === duAn) && (!viec || y.viec === viec) && (vong ? y.v.so === +vong : y.moiNhat)).sort((a, b) => b.v.sua - a.v.sua)[0];
  if (x) mo(x.khoa);
}

/* ───────── kéo thả ───────── */
// Kéo một dòng của danh mục, hoặc tiêu đề của một ô. Thả vào nửa trái hay nửa phải của vùng trang: trang mở ở ô đó (thả vào nửa
// phải khi chưa chia thì app tự chia đôi). Thả ra ngoài cửa sổ app: trang mở ở cửa sổ riêng. Trong lúc kéo có một tấm phủ nằm
// trên vùng trang, vì khung trang (iframe) nuốt mất sự kiện kéo nếu để trần.
let keo = null, veLaiSauKeo = false;   // keo = { khoa, ngoai: con trỏ đang ở ngoài cửa sổ }
function thaVao(khoa, nua) {
  const r = rieng.get(khoa);
  if (r && conRieng(r)) { mo(khoa); return; }
  if (nua === 1 && !chia) datChia(true);
  const kia = 1 - nua;
  if (O[kia].khoa === khoa) O[kia].khoa = chia ? O[nua].khoa : null;   // trang đang ở ô kia: hai ô đổi trang cho nhau
  O[nua].khoa = khoa; hoat = chia ? nua : 0;
  veO(0); veO(1); veMucLuc(); nho();
}
function nguonKeo(e) {
  const t = e.target instanceof Element ? e.target : null, nut = t && t.closest('.vong'), dau = !nut && t && t.closest('.o-dau');
  return nut ? nut.dataset.mo : dau ? O[+dau.parentElement.dataset.o].khoa : null;
}
document.addEventListener('dragstart', e => {
  const khoa = nguonKeo(e);
  if (!khoa || !tim1(khoa)) return;
  if (HEP.matches) { e.preventDefault(); return; }   // màn hẹp không kéo thả
  keo = { khoa, ngoai: false };
  e.dataTransfer.effectAllowed = 'move';
  e.dataTransfer.setData('application/x-doclab', khoa);   // kiểu riêng: thả nhầm vào app khác thì app đó không nhận gì
  const chu = $('tha').querySelectorAll('.nua span');
  chu[0].textContent = chia ? T('Thả vào đây: mở ở ô trái') : T('Thả vào đây: mở ở ô này');
  chu[1].textContent = chia ? T('Thả vào đây: mở ở ô phải') : T('Thả vào đây: chia đôi, mở ở bên phải');
  setTimeout(() => { if (keo) $('tha').hidden = false; }, 0);   // hiện tấm phủ sau khi lần kéo đã bắt đầu; đổi trang ngay trong dragstart có thể làm hỏng lần kéo
});
// Con trỏ còn trong cửa sổ thì dragover đến đều đặn. Rời cửa sổ: một dragleave không có nơi đến, rồi không còn dragover nào nữa.
document.addEventListener('dragover', () => { if (keo) keo.ngoai = false; });
document.addEventListener('dragleave', e => { if (keo && !e.relatedTarget) keo.ngoai = true; });
$('tha').addEventListener('dragover', e => {
  const n = keo && e.target.closest('.nua');
  $('tha').querySelectorAll('.nua').forEach(x => x.classList.toggle('tren', x === n));
  if (n) { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; }
});
// Dọn sau một lần kéo: cất tấm phủ, vẽ lại danh mục nếu có tin đổi đến giữa chừng. Trả về lần kéo vừa xong (null nếu đã dọn rồi).
function xongKeo() {
  const k = keo; keo = null;
  $('tha').hidden = true; $('tha').querySelectorAll('.nua').forEach(x => x.classList.remove('tren'));
  if (veLaiSauKeo) { veLaiSauKeo = false; veMucLuc(); }
  return k;
}
$('tha').addEventListener('drop', e => {
  const n = keo && e.target.closest('.nua');
  if (!n) return;
  e.preventDefault();
  thaVao(xongKeo().khoa, +n.dataset.nua);
});
// Lần kéo kết thúc mà chưa thả vào nửa nào: nếu con trỏ đang ở ngoài cửa sổ thì đó là kéo ra ngoài.
document.addEventListener('dragend', () => { const k = xongKeo(); if (k && k.ngoai) tachKhoa(k.khoa); });

/* ───────── sự kiện ───────── */
document.addEventListener('click', e => {
  const oTr = e.target.closest('.o-trang');
  if (oTr) datHoat(+oTr.dataset.o);
  const b = e.target.closest('button');
  if (!b) return;
  const d = b.dataset;
  if (d.mo) mo(d.mo);
  else if (b.id === 'bao-nut') { const viec = viecCho; viecCho = null; $('bao').textContent = ''; if (viec) viec(); }
  else if (d.xem) { xem = d.xem; veMucLuc(); nho(); }
  else if (b.classList.contains('ve-ml')) veDanhMuc();
  else if (d.rieng) tach(+d.rieng);
  else if (d.dong) dong(+d.dong);
  else if (d.xong) doiXong(+d.xong, b);
  else if (b.id === 'chia') datChia(!chia);
  else if (b.id === 'an-cot') { const an = $('app').classList.toggle('an-cot'); b.setAttribute('aria-pressed', String(an)); b.textContent = an ? T('Hiện danh mục') : T('Ẩn danh mục'); nho(); }
});
$('tim').addEventListener('input', e => { tim = e.target.value.trim(); veMucLuc(); });
$('loc').addEventListener('change', e => { loc = e.target.value; veMucLuc(); });
$('muc-luc').addEventListener('toggle', e => { const n = e.target.dataset && e.target.dataset.nhom; if (!n || tim) return; if (e.target.open) gap.delete(n); else gap.add(n); nho(); }, true);
// Bấm vào trong một khung trang thì ô đó thành ô đang dùng.
window.addEventListener('blur', () => setTimeout(() => { const a = document.activeElement; if (a && a.tagName === 'IFRAME') datHoat(+a.closest('.o-trang').dataset.o); }, 0));
window.addEventListener('message', e => { if (e.origin === location.origin && e.data && e.data.doclab === 'trang') napMucLuc(); });
// Kênh chung: trả lời trang nào hỏi "có cửa sổ app không", và ghi nhận các trang đang mở ở cửa sổ riêng.
kenh.onmessage = e => {
  const d = e.data || {};
  if (d.hoi === 'app') kenh.postMessage({ co: 'app' });
  else if (d.co === 'trang') { const r = rieng.get(d.khoa); if (r) r.luc = Date.now(); else { rieng.set(d.khoa, { w: null, luc: Date.now() }); veMucLuc(); } }
  else if (d.dong) { const r = rieng.get(d.dong); if (r && !(r.w && !r.w.closed)) { rieng.delete(d.dong); veMucLuc(); } }
};
// Cửa sổ app là nơi duy nhất nối tới luồng sự kiện của máy chủ; nó phát lại cho các trang qua kênh chung.
// Luồng có thể không dùng được: không nối được, bị đứt, hoặc nối được mà không đưa gì tới (đường hầm miễn phí của Cloudflare giữ
// cả luồng lại). Máy chủ gửi một nhịp mỗi 20 giây; quá 45 giây không nghe thấy gì thì coi như luồng chết, và app tự hỏi lại
// mục lục 10 giây một lần cho tới khi luồng sống lại. Lưu câu trả lời không đi qua luồng này nên vẫn chạy.
let henNap = null, ngheLuc = 0;
function luongSong() { return Date.now() - ngheLuc < 45000; }
const nghe = () => { ngheLuc = Date.now(); };
const es = new EventSource('/api/events?vai=app');
es.addEventListener('hello', () => { nghe(); if (mat) napMucLuc(); });
es.addEventListener('nhip', nghe);
es.addEventListener('doi', ev => { nghe(); kenh.postMessage({ ten: 'doi', data: JSON.parse(ev.data) }); clearTimeout(henNap); henNap = setTimeout(napMucLuc, 250); });
es.addEventListener('mo', ev => { nghe(); const d = JSON.parse(ev.data); napMucLuc().then(() => moTheo(d)); });
// Luồng vừa đứt: hỏi mục lục ngay một lần. Máy chủ còn trả lời thì chỉ luồng hỏng; không thì báo mất nối (baoMat). Trình duyệt tự thử nối lại luồng.
es.onerror = () => { const vuaDut = luongSong(); ngheLuc = 0; if (vuaDut) napMucLuc(); };
setInterval(() => { if (!luongSong() && !document.hidden) napMucLuc(); }, 10000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && !luongSong()) napMucLuc(); });

/* ───────── cài đặt: ngôn ngữ và giao diện ───────── */
// Hai ô chọn ở đầu cột danh mục. Lựa chọn lưu trong trình duyệt của thiết bị này (ui/chu.mjs); các trang trong ô và ở cửa sổ riêng
// nhận sự kiện "storage" và đổi theo. Đổi ngôn ngữ thì vẽ lại chữ của cửa sổ app tại chỗ, không nạp lại trang nào.
function veChuApp() {
  apGiaoDien(); dichTinh();
  $('chia').textContent = chia ? T('Bỏ chia đôi') : T('Chia đôi');
  $('an-cot').textContent = $('app').classList.contains('an-cot') ? T('Hiện danh mục') : T('Ẩn danh mục');
  if (!mat) datBao(''); else datBao(LOI_MAT());
  veMucLuc(); veO(0); veO(1);
}
$('chon-nn').value = chonNN(); $('chon-gd').value = chonGD();
$('chon-nn').addEventListener('change', e => { ghiNho(KHOA_NN, e.target.value); veChuApp(); });
$('chon-gd').addEventListener('change', e => { ghiNho(KHOA_GD, e.target.value); apGiaoDien(); });
ngheDoi(loai => { $('chon-nn').value = chonNN(); $('chon-gd').value = chonGD(); if (loai === 'nn') veChuApp(); else apGiaoDien(); });
apGiaoDien(); dichTinh();

/* ───────── khởi động ───────── */
(async () => {
  let cu = {}; try { cu = JSON.parse(localStorage.getItem(NHO) || '{}') || {}; } catch { /* bắt đầu sạch */ }
  if (cu.xem === 'moi') xem = 'moi';
  for (const n of cu.gap || []) gap.add(n);
  if (cu.anCot) { $('app').classList.add('an-cot'); $('an-cot').setAttribute('aria-pressed', 'true'); $('an-cot').textContent = T('Hiện danh mục'); }
  kenh.postMessage({ co: 'app' });
  await napMucLuc();
  const q = new URLSearchParams(location.search), co = k => k && tim1(k);
  if (co(cu.o?.[0])) O[0].khoa = cu.o[0];
  if (cu.chia && co(cu.o?.[1]) && cu.o[1] !== O[0].khoa) O[1].khoa = cu.o[1];
  datChia(!!(cu.chia && O[1].khoa));
  if (q.get('duAn')) moTheo({ duAn: q.get('duAn'), viec: q.get('viec'), vong: q.get('vong'), may: q.get('may') });
  // Màn hẹp mở ra ở danh mục (trang đang chờ nằm trên cùng), không tự mở trang nào.
  else if (!O[0].khoa && !HEP.matches) { const cho = DS.filter(x => x.v.tinhTrang === 'cho-ban').sort((a, b) => b.v.sua - a.v.sua)[0]; if (cho) mo(cho.khoa, 0); }
  datMan(manTrang || !!(history.state && history.state.man === 'trang' && O[hoat].khoa));   // nạp lại khi đang ở màn trang: ở lại màn trang
})();
