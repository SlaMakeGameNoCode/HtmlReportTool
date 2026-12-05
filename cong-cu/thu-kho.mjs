// Phép thử cho phần ghi file (app/store.mjs, app/trang.mjs). Chạy trên một dự án thử nằm ở DataRam, không đụng dự án thật.
//   node cong-cu/thu-kho.mjs
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';

const GOC = path.join(os.homedir(), 'DataRam', 'doc-lab-thu', 'kho');
fs.rmSync(GOC, { recursive: true, force: true }); fs.mkdirSync(path.join(GOC, 'du-an'), { recursive: true });
process.env.DOCLAB_DATA = path.join(GOC, 'data'); process.env.DOCLAB_ROOTS = GOC;
const S = await import('../app/trang.mjs');
const P = path.join(GOC, 'du-an');
let dat = 0;
const loi = async (fn, mau, code) => { try { await fn(); } catch (e) { assert.match(e.message, mau, e.message); if (code) assert.equal(e.code, code); dat++; return; } assert.fail('phải báo lỗi: ' + mau); };
const ok = (dk, ten) => { assert.ok(dk, ten); dat++; };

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
await loi(async () => S.checkProject('/etc'), /outside the folders/, 'FORBIDDEN');   // máy chủ và công cụ luôn gọi checkProject trước khi đụng tới dự án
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
await loi(() => S.addHtml(P, { viec: r1.job, tep: '/etc/hostname' }), /not an \.html file/);
ok((await S.traLoiChoAI(P, r1.job)).round === 2, 'bản cho AI lấy vòng mới nhất có câu trả lời');

fs.rmSync(GOC, { recursive: true, force: true });
console.log(`ĐẠT: ${dat} phép thử phần ghi file.`);
