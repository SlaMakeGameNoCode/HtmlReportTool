// Sổ các khối chữ của một trang. Mỗi đoạn chữ có một mã cố định, để câu hỏi và góp ý của chủ dự án bám vào đúng đoạn.
// Dùng chung: trang trong cửa sổ (ui/trang.js) và phần đọc câu trả lời cho AI (app/store.mjs).
//   <tab>/ten                 tiêu đề của tab
//   <tab>/chung               ghi chú chung cho cả tab (không bám vào đoạn nào)
//   <tab>/b<i>  <tab>/b<i>/<j>  khối thứ i của tab dạng văn; mục thứ j của một danh sách
//   <tab>/loi  <tab>/lo  <tab>/vi  lời trích, đoạn mở đầu, lý do AI nghiêng về một phương án (tab dạng câu hỏi)
//   <tab>/pa<k>/<mục>         phương án thứ k: ten, la, hq, ah, them, kt, khac
// Phương án AI thêm vào sau (công cụ add_option, mang dấu `moi`) luôn nằm cuối danh sách: số thứ tự k và mã khối của các phương án
// có trước không bao giờ đổi. Phương án chủ dự án tự thêm nằm trong file câu trả lời, không có mã khối.
export const NHAN = [['la', 'Là gì'], ['hq', 'Hệ quả'], ['ah', 'Ảnh hưởng tới'], ['them', 'Cần làm thêm'], ['kt', 'Kỹ thuật dùng'], ['khac', 'Kỹ thuật thay thế']];
export const MUC = ['Thấp', 'Vừa', 'Cao'];
export const soGoc = t => t.pa.filter(p => !p.moi).length;   // số phương án trang có từ lúc viết
// Chỉ ghi "mức" khi trang nói rõ các phương án xếp được theo công sức (thang: true); không thì ghi A, B, C, D.
// Tên của phương án có từ lúc viết trang không đổi khi có phương án thêm vào sau: "mức" tính theo số phương án gốc, và phương án
// thêm vào một thang thì không mang tên mức (nó không nằm trên thang) mà là "Phương án thêm".
export function tenPA(t, k) {
  if (t.thang !== true) return 'Phương án ' + 'ABCD'.charAt(k);
  const goc = soGoc(t);
  if (k >= goc) return 'Phương án thêm' + (k > goc ? ' ' + (k - goc + 1) : '');
  return goc === 3 ? 'Mức ' + MUC[k] : 'Mức ' + (k + 1);
}
export const tron = src => String(src).split('**').join('');   // nguồn chữ dùng **đậm**: bỏ dấu ** để có chữ trơn

export function lapKhoi(tabs) {
  const KHOI = {};
  const them = (ma, tab, src) => { KHOI[ma] = { tab, src }; };
  for (const t of tabs) {
    them(t.id + '/ten', t.id, t.ten);
    them(t.id + '/chung', t.id, '');
    if (!t.pa) {
      t.khoi.forEach((b, i) => {
        if (Array.isArray(b.c)) b.c.forEach((c, j) => them(`${t.id}/b${i}/${j}`, t.id, c));
        else if (b.k === 'anh' || b.k === 'video') them(`${t.id}/b${i}`, t.id, b.chu || '');
        else them(`${t.id}/b${i}`, t.id, b.c);
      });
    } else {
      if (t.loi) them(t.id + '/loi', t.id, t.loi);
      them(t.id + '/lo', t.id, t.lo);
      if (t.vi) them(t.id + '/vi', t.id, t.vi);
      t.pa.forEach((p, k) => {
        them(`${t.id}/pa${k}/ten`, t.id, p.ten);
        for (const [f] of NHAN) if (p[f]) them(`${t.id}/pa${k}/${f}`, t.id, p[f]);
      });
    }
  }
  return KHOI;
}
