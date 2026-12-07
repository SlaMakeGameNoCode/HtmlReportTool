// Phép thử cho phần ghi file (app/store.mjs, app/trang.mjs). Chạy trên một dự án thử nằm ở DataRam, không đụng dự án thật.
//   node cong-cu/thu-kho.mjs
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';

const GOC = path.join(process.env.DOCLAB_THU || (fs.existsSync(path.join(os.homedir(), 'DataRam')) ? path.join(os.homedir(), 'DataRam', 'doc-lab-thu') : path.join(os.tmpdir(), 'doc-lab-thu')), 'kho');
fs.rmSync(GOC, { recursive: true, force: true }); fs.mkdirSync(path.join(GOC, 'du-an'), { recursive: true });
process.env.DOCLAB_DATA = path.join(GOC, 'data'); process.env.DOCLAB_ROOTS = GOC;
const S = await import('../app/trang.mjs');
const P = path.join(GOC, 'du-an');
let dat = 0;
const loi = async (fn, mau, code) => { try { await fn(); } catch (e) { assert.match(e.message, mau, e.message); if (code) assert.equal(e.code, code); dat++; return; } assert.fail('phải báo lỗi: ' + mau); };
const ok = (dk, ten) => { assert.ok(dk, ten); dat++; };
// Một thư mục có thật nằm ngoài các thư mục được phép, và một file có thật không phải .html. Windows không có /etc.
const WIN = process.platform === 'win32', NGOAI = WIN ? process.env.SystemRoot : '/etc', KHONG_HTML = WIN ? process.execPath : '/etc/hostname';

const TRANG = { tab: [
  { id: 'mo-dau', nhan: 'Mở đầu', ten: 'Trang thử', khoi: [{ k: 'p', c: 'Đoạn **đậm** đầu tiên.' }, { k: 'ul', c: ['Dòng một', 'Dòng hai'] }, { k: 'q', t: 'Bạn viết', c: '“lời trích”' }] },
  { id: 'cau-1', nhan: '1. Chọn', ten: '1. Chọn cách nào?', lo: 'Vì sao hỏi.', nghieng: 0, vi: 'vì nó gọn.', pa: [{ ten: 'Cách A', la: 'Là A.', hq: 'Hệ quả của A.' }, { ten: 'Cách B', la: 'Là B.', hq: 'Hệ quả của B.', kt: 'Kỹ thuật B.' }] },
] };

// 1) Nội dung trang được kiểm: thiếu hệ quả thì từ chối
await loi(() => S.createRound(P, { tenViec: 'Việc thử', noiDung: { tab: [{ ...TRANG.tab[1], pa: [{ ten: 'A', la: 'x' }, { ten: 'B', la: 'y', hq: 'z' }] }] } }), /pa\[0\]\.hq/);
await loi(() => S.createRound(P, { tenViec: 'Việc thử', noiDung: { tab: [TRANG.tab[0], TRANG.tab[0]] } }), /used twice/);
await loi(() => S.createRound(P, { tenViec: 'Việc thử', noiDung: { tab: [{ ...TRANG.tab[1], pa: [TRANG.tab[1].pa[0]] }] } }), /2 to 4 options/);
await loi(() => S.createRound(P, { viec: 'viec-thu', tenViec: 'x', noiDung: TRANG }), /not both/);
await loi(() => S.createRound(P, { viec: 'chua-co', noiDung: TRANG }), /no job/, 'NOT_FOUND');
await loi(async () => S.checkProject(NGOAI), /outside the folders/, 'FORBIDDEN');   // máy chủ và công cụ luôn gọi checkProject trước khi đụng tới dự án
ok(!fs.existsSync(S.trangDir(P)), 'lời gọi hỏng không được để lại file');

// 2) Tạo việc và vòng 1; đọc lại; mục lục
const r1 = await S.createRound(P, { tenViec: 'Việc thử: bàn cách làm', noiDung: TRANG });
assert.deepEqual([r1.job, r1.round, r1.tabs, r1.questions], ['viec-thu-ban-cach-lam', 1, 2, 1]); dat++;
const v1 = await S.readVong(P, r1.job, 1);
assert.deepEqual([v1.tinhTrang, v1.khoa, v1.traLoi.rev, v1.noiDung.tab.length], ['cho-ban', false, 0, 2]); dat++;
const ml = await S.mucLuc();
assert.deepEqual([ml.duAn.length, ml.duAn[0].duong, ml.duAn[0].viec[0].vong[0].tinhTrang, ml.duAn[0].viec[0].vong[0].soCau], [1, P, 'cho-ban', 1]); dat++;

// 3) Câu trả lời của chủ dự án: lưu, số bản, chặn ghi đè, lọc dữ liệu lạ
const TL = { chon: { 'cau-1': 1, 'khong-co': 0 }, loi: { 'cau-1': 'Thêm ý.' }, stt: 2, gui: null, nhap: { khoi: 'mo-dau/b0', loai: 'hoi', doan: '', chu: 'đang gõ', anh: [] },
  ghi: [{ id: 1, khoi: 'cau-1/pa1/hq', loai: 'hoi', doan: 'Hệ quả của B', chu: 'Hệ quả gì nữa?', anh: ['anh/a.jpg', '../../etc/passwd'] }, { id: 2, khoi: 'mo-dau/chung', loai: 'gopy', doan: '', chu: 'Ghi chung.', anh: [] }] };
const s1 = await S.saveTraLoi(P, r1.job, 1, TL, 0);
assert.equal(s1.rev, 1); dat++;
await loi(() => S.saveTraLoi(P, r1.job, 1, TL, 0), /changed somewhere else/, 'CONFLICT');
await loi(() => S.saveTraLoi(P, r1.job, 1, { ...TL, ghi: [{ id: 3, khoi: 'khong/co', loai: 'hoi', chu: 'x' }] }, 1), /no such block/);
const d1 = (await S.readVong(P, r1.job, 1)).traLoi;
assert.deepEqual([d1.chon, d1.ghi[0].anh, d1.ghi[0].tab, d1.rev], [{ 'cau-1': 1 }, ['anh/a.jpg'], 'cau-1', 1]); dat++;
const a1 = await S.traLoiChoAI(P, r1.job);
assert.deepEqual([a1.round, a1.status, a1.choices[0].chosen, a1.choices[0].remark, a1.notes.map(n => n.so + '@' + n.block), a1.unsavedDraft.text],
  [1, 'cho-ban', 'Phương án B: Cách B', 'Thêm ý.', ['Góp ý 1@mo-dau/chung', 'Hỏi 1@cau-1/pa1/hq'], 'đang gõ']); dat++;
ok(/has not pressed/.test(a1.note) && a1.notes[1].about === 'đoạn “Hệ quả của B”' && a1.notes[0].about === 'ghi chung cho cả tab', 'bản cho AI');
const s2 = await S.saveTraLoi(P, r1.job, 1, { ...TL, gui: Date.now(), nhap: null }, 1);
assert.equal((await S.traLoiChoAI(P, r1.job)).status, 'cho-ai'); assert.equal(s2.rev, 2); dat++;

// 4) Ảnh dán: chỉ nhận ảnh thật; file hiện được chỉ nằm trong docs/trang, không tên ẩn
const jpg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(40)]);
const anh = await S.saveAnh(P, r1.job, jpg);
ok(/^anh\/\d{8}-\d{6}-[0-9a-f]{6}\.jpg$/.test(anh.tep) && fs.existsSync(path.join(S.viecDir(P, r1.job), anh.tep)), 'ảnh được lưu');
await loi(() => S.saveAnh(P, r1.job, Buffer.from('không phải ảnh')), /only JPEG/);
ok(S.shownFile(P, `docs/trang/${r1.job}/${anh.tep}`).endsWith('.jpg'), 'file trong docs/trang hiện được');
for (const x of ['docs/trang/../../x', '../x', 'docs/trang/.an/x', 'README.md']) await loi(async () => S.shownFile(P, x), /only files under docs\/trang|hidden/, 'FORBIDDEN');

// 5) Vòng 2 đóng vòng 1; trang HTML thường; mục lục có cả hai
const r2 = await S.createRound(P, { viec: r1.job, ten: 'Vòng 2: trả lời', noiDung: TRANG });
assert.equal(r2.round, 2); dat++;
assert.deepEqual([(await S.readVong(P, r1.job, 1)).tinhTrang, (await S.readVong(P, r1.job, 2)).tinhTrang], ['cu', 'cho-ban']); dat++;
await loi(() => S.saveTraLoi(P, r1.job, 1, TL, 2), /is closed/, 'FORBIDDEN');
fs.writeFileSync(path.join(GOC, 'cu.html'), '<!doctype html><title>cũ</title><p>trang cũ');
const r3 = await S.addHtml(P, { viec: r1.job, ten: 'Trang cũ', tep: path.join(GOC, 'cu.html') });
assert.deepEqual([r3.round, (await S.readVong(P, r1.job, 3)).tinhTrang, (await S.listViec(P))[0].vong.map(v => v.loai + ':' + v.tinhTrang)], [3, 'xem', ['trang:cu', 'trang:cu', 'html:xem']]); dat++;
await loi(() => S.addHtml(P, { viec: r1.job, tep: KHONG_HTML }), /not an \.html file/);
ok((await S.traLoiChoAI(P, r1.job)).round === 2, 'bản cho AI lấy vòng mới nhất có câu trả lời');

// 6) Phương án của chủ dự án: nằm trong file câu trả lời (rieng), được chọn bằng chon = "rieng", không bao giờ là một số thứ tự
const PA = (ten, them = {}) => ({ ten, la: `Là ${ten}.`, hq: `Hệ quả của ${ten}.`, ...them });
const TRANG2 = { tab: [TRANG.tab[0],
  { id: 'hai', nhan: '1. Hai', ten: 'Câu hai phương án', lo: 'Lo.', pa: [PA('Cách A'), PA('Cách B', { moi: 5 })] },
  { id: 'thang', nhan: '2. Thang', ten: 'Câu ba mức', lo: 'Lo.', thang: true, pa: [PA('Ít'), PA('Vừa phải'), PA('Nhiều')] },
  { id: 'thang-hai', nhan: '3. Thang hai', ten: 'Câu hai mức', lo: 'Lo.', thang: true, pa: [PA('Một'), PA('Hai')] },
  { id: 'bon', nhan: '4. Bốn', ten: 'Câu bốn phương án', lo: 'Lo.', pa: [PA('B1'), PA('B2'), PA('B3'), PA('B4')] }] };
const r4 = await S.createRound(P, { tenViec: 'Thêm phương án', noiDung: TRANG2 }), V = r4.job;
const tepND = S.vongFile(P, V, 1, 'json'), tepTL = S.vongFile(P, V, 1, 'tra-loi.json'), doc = f => JSON.parse(fs.readFileSync(f, 'utf8'));
ok(!('moi' in doc(tepND).tab[1].pa[1]), 'create_round không nhận dấu "moi" do người gọi tự đặt');
const dai = 'x'.repeat(400);
await S.saveTraLoi(P, V, 1, { chon: { hai: 'rieng', thang: 'rieng', bon: 'rieng', 'mo-dau': 'rieng', 'thang-hai': 1 }, ghi: [],
  rieng: { hai: { ten: '  Cách của tôi ', la: ' dòng một\ndòng hai ' }, bon: { ten: dai }, thang: { ten: '   ', la: 'không tên' }, 'mo-dau': { ten: 'ở tab văn' }, 'khong-co': { ten: 'x' }, 'thang-hai': 'không phải object' } }, 0);
let d6 = doc(tepTL);
assert.deepEqual(d6.rieng, { hai: { ten: 'Cách của tôi', la: 'dòng một\ndòng hai' }, bon: { ten: dai.slice(0, 300), la: '' } }); dat++;   // chỉ ở tab câu hỏi, phải có tên, cắt theo độ dài
assert.deepEqual(d6.chon, { hai: 'rieng', bon: 'rieng', 'thang-hai': 1 }); dat++;   // "rieng" chỉ được nhận khi câu đó có phương án tự thêm
let ml6 = (await S.listViec(P)).find(v => v.id === V).vong[0];
assert.deepEqual([ml6.soCau, ml6.daChon, ml6.soPA], [4, 3, 11]); dat++;   // câu chọn phương án tự thêm được tính là đã chọn
let a6 = (await S.traLoiChoAI(P, V)).choices;
assert.deepEqual(a6[0], { tab: '1. Hai', question: 'Câu hai phương án', chosen: 'Phương án của chủ dự án: Cách của tôi', ownOption: { name: 'Cách của tôi', description: 'dòng một\ndòng hai' } }); dat++;
assert.deepEqual([a6[1], a6[2].chosen, a6[3].ownOption], [{ tab: '2. Thang', question: 'Câu ba mức', chosen: null }, 'Mức 2: Hai', { name: dai.slice(0, 300) }]); dat++;
await S.saveTraLoi(P, V, 1, { chon: { hai: 0 }, rieng: { hai: { ten: 'Cách của tôi' } }, ghi: [] }, 1);
a6 = (await S.traLoiChoAI(P, V)).choices;
assert.deepEqual([a6[0].chosen, a6[0].ownOption], ['Phương án A: Cách A', { name: 'Cách của tôi' }]); dat++;   // chọn phương án khác: phương án tự thêm vẫn còn, bản cho AI vẫn nêu
await S.saveTraLoi(P, V, 1, { chon: { hai: 'rieng' }, rieng: {}, ghi: [] }, 2);
assert.deepEqual([doc(tepTL).chon, doc(tepTL).rieng], [{}, {}]); dat++;   // xoá phương án tự thêm đang được chọn: lựa chọn không còn

// 7) File câu trả lời viết trước khi có phương án tự thêm (không có "rieng") vẫn đọc như cũ và ghi tiếp được
fs.writeFileSync(tepTL, JSON.stringify({ version: 1, rev: 7, chon: { hai: 1, thang: 2 }, loi: { hai: 'ý cũ' }, ghi: [{ id: 1, khoi: 'hai/pa1/hq', tab: 'hai', loai: 'hoi', doan: 'Hệ quả', chu: 'hỏi cũ', anh: [] }], nhap: null, stt: 1, sua: 1700000000000, gui: null }));
const cu7 = fs.readFileSync(tepTL, 'utf8'), v7 = await S.readVong(P, V, 1);
assert.deepEqual([v7.traLoi.chon, v7.traLoi.rieng, v7.traLoi.rev, v7.traLoi.ghi.length, v7.tinhTrang], [{ hai: 1, thang: 2 }, {}, 7, 1, 'cho-ban']); dat++;
a6 = await S.traLoiChoAI(P, V);
assert.deepEqual([a6.choices[0], a6.choices[1].chosen, a6.notes[0].about], [{ tab: '1. Hai', question: 'Câu hai phương án', chosen: 'Phương án B: Cách B', remark: 'ý cũ' }, 'Mức Cao: Nhiều', 'đoạn “Hệ quả”']); dat++;
ok(fs.readFileSync(tepTL, 'utf8') === cu7, 'đọc không sửa file cũ');

// 8) AI thêm phương án vào trang đang chờ: nối vào cuối câu, mang dấu "moi"; phương án có trước giữ nguyên chỗ, tên và mã khối
const khoiCu = S.lapKhoi(doc(tepND).tab), ndCu = doc(tepND), mtimeTL = fs.statSync(tepTL).mtimeMs, luc8 = Date.now();
let p8 = await S.addOption(P, V, 'hai', { ...PA('Cách C', { kt: 'Kỹ thuật C.' }), moi: 5, la2: 'thừa' });
assert.deepEqual(p8, { project: P, job: V, round: 1, tab: 'hai', option: 'Phương án C: Cách C', options: 3 }); dat++;
let nd8 = doc(tepND), moi8 = nd8.tab[1].pa[2];
assert.deepEqual([Object.keys(moi8), moi8.ten, moi8.kt], [['ten', 'la', 'hq', 'kt', 'moi'], 'Cách C', 'Kỹ thuật C.']); dat++;
ok(Number.isInteger(moi8.moi) && moi8.moi >= luc8 && moi8.moi <= Date.now(), 'dấu "moi" là giờ lúc thêm, do công cụ đặt');
assert.deepEqual([nd8.tab[1].pa.slice(0, 2), nd8.tab[0], nd8.tab.slice(2)], [ndCu.tab[1].pa, ndCu.tab[0], ndCu.tab.slice(2)]); dat++;   // ngoài phương án mới, trang không đổi gì
const khoiMoi = S.lapKhoi(nd8.tab);
ok(Object.keys(khoiCu).every(k => khoiMoi[k] && khoiMoi[k].src === khoiCu[k].src) && khoiMoi['hai/pa2/ten'].src === 'Cách C' && Object.keys(khoiMoi).length === Object.keys(khoiCu).length + 4, 'mã khối cũ giữ nguyên, phương án mới có mã khối riêng');
ok(fs.readFileSync(tepTL, 'utf8') === cu7 && fs.statSync(tepTL).mtimeMs === mtimeTL && !fs.readdirSync(S.viecDir(P, V)).some(f => /\.(lock|tmp)$/.test(f)), 'thêm phương án không đụng tới file câu trả lời, không để lại file khoá');
a6 = await S.traLoiChoAI(P, V);
assert.deepEqual([a6.choices[0].chosen, a6.notes[0].block, a6.notes[0].about], ['Phương án B: Cách B', 'hai/pa1/hq', 'đoạn “Hệ quả”']); dat++;   // lựa chọn và ghi chú vẫn bám đúng phương án
assert.equal((await S.listViec(P)).find(v => v.id === V).vong[0].soPA, 12); dat++;
// Tên hiển thị: chữ cái thì lấy chữ kế tiếp; trên một thang thì các mức gốc giữ tên, phương án thêm không mang tên mức
p8 = await S.addOption(P, V, '3', PA('Cách khác'));   // tab theo số thứ tự: tab thứ ba là "thang"
assert.equal(p8.option, 'Phương án thêm: Cách khác'); dat++;
assert.deepEqual([0, 1, 2, 3].map(k => S.tenPA(doc(tepND).tab[2], k)), ['Mức Thấp', 'Mức Vừa', 'Mức Cao', 'Phương án thêm']); dat++;
assert.equal((await S.traLoiChoAI(P, V)).choices[1].chosen, 'Mức Cao: Nhiều'); dat++;
await S.addOption(P, V, 'thang-hai', PA('Thêm một')); p8 = await S.addOption(P, V, 'thang-hai', PA('Thêm hai'));
assert.deepEqual([p8.option, [0, 1, 2, 3].map(k => S.tenPA(doc(tepND).tab[3], k))], ['Phương án thêm 2: Thêm hai', ['Mức 1', 'Mức 2', 'Phương án thêm', 'Phương án thêm 2']]); dat++;
// Các lời từ chối
await loi(() => S.addOption(P, V, 'mo-dau', PA('x')), /is a text tab: only a question takes options\. The questions of this page: 2 "hai" \(1\. Hai\)/);
await loi(() => S.addOption(P, V, 'khong-co', PA('x')), /has no tab "khong-co"\. Its tabs: 1 "mo-dau"/, 'NOT_FOUND');
await loi(() => S.addOption(P, V, '', PA('x')), /tab: the id of the question's tab/);
await loi(() => S.addOption(P, V, 'bon', PA('B5')), /already has 4 options, the most a question takes\. Write a new round \(create_round\)/);
await loi(() => S.addOption(P, V, 'thang-hai', PA('Thêm ba')), /already has 4 options/);
await loi(() => S.addOption(P, V, 'hai', { ten: 'Thiếu', la: 'x' }), /option\.hq \(what follows from choosing it\): missing/);
await loi(() => S.addOption(P, V, 'hai', 'không phải object'), /option: an object with "ten", "la" and "hq"/);
await loi(() => S.addOption(P, V, 'hai', PA('Cách C')), /already has an option named "Cách C" \(Phương án C\): nothing was added/);
await loi(() => S.addOption(P, 'chua-co', 'hai', PA('x')), /no job "chua-co"/, 'NOT_FOUND');
ok(!fs.existsSync(S.viecDir(P, 'chua-co')) && doc(tepND).tab[1].pa.length === 3, 'lời gọi bị từ chối không ghi gì');
// Chủ dự án đã gửi thì trang đã trả lời xong: không thêm được nữa. Họ sửa sau khi gửi (dấu gửi tự gỡ) thì lại thêm được.
await S.saveTraLoi(P, V, 1, { chon: { hai: 2, thang: 3 }, rieng: { hai: { ten: 'Của tôi' } }, ghi: [], gui: Date.now() }, 7);
await loi(() => S.addOption(P, V, 'hai', PA('Sau khi gửi')), /the owner has already sent their answers to round 1 of job "them-phuong-an": that page is answered\. Put the new option in a new round \(create_round\)/, 'FORBIDDEN');
await S.saveTraLoi(P, V, 1, { chon: { hai: 'rieng', thang: 3 }, rieng: { hai: { ten: 'Của tôi' } }, ghi: [], gui: null }, 8);
p8 = await S.addOption(P, V, 'hai', PA('Cách D'));
assert.deepEqual([p8.option, doc(tepTL).chon], ['Phương án D: Cách D', { hai: 'rieng', thang: 3 }]); dat++;   // lựa chọn "rieng" không phải số thứ tự nên không lệch khi có thêm phương án
// Chỉ vòng mới nhất đổi được: việc có vòng 2 thì phương án vào vòng 2, vòng 1 đứng yên; vòng mới nhất là trang HTML thì từ chối
const nd1 = fs.readFileSync(tepND, 'utf8');
await S.createRound(P, { viec: V, noiDung: TRANG2 });
p8 = await S.addOption(P, V, 'hai', PA('Vào vòng hai'));
ok(p8.round === 2 && fs.readFileSync(tepND, 'utf8') === nd1 && doc(S.vongFile(P, V, 2, 'json')).tab[1].pa.length === 3, 'phương án vào vòng mới nhất, vòng cũ không đổi');
await S.addHtml(P, { viec: V, tep: path.join(GOC, 'cu.html') });
await loi(() => S.addOption(P, V, 'hai', PA('Sau trang HTML')), /the newest round of job "them-phuong-an" is a stored HTML page: it has no question to add an option to/);
const r5 = await S.addHtml(P, { tenViec: 'Chỉ có trang HTML', tep: path.join(GOC, 'cu.html') });
await loi(() => S.addOption(P, r5.job, '1', PA('x')), /is a stored HTML page/);

// 9) Bước đổi tên file tạm thành file thật hỏng (ở đây: chỗ của file thật bị một thư mục chiếm): lỗi được đưa ra, và file tạm vừa
// ghi không nằm lại cạnh nó.
const biChiem = path.join(GOC, 'bi-chiem.json'); fs.mkdirSync(biChiem); fs.writeFileSync(path.join(biChiem, 'giu-cho'), '');
let hongDoiTen = null; try { await S.writeFileAtomic(biChiem, '{}\n'); } catch (e) { hongDoiTen = e; }
ok(hongDoiTen && fs.statSync(biChiem).isDirectory() && !fs.readdirSync(GOC).some(t => /\.tmp$/.test(t)), 'đổi tên file tạm hỏng: lỗi được đưa ra, file tạm không nằm lại');

fs.rmSync(GOC, { recursive: true, force: true });
console.log(`ĐẠT: ${dat} phép thử phần ghi file.`);
