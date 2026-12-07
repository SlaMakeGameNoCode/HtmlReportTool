// DOC.LAB, Windows: dựng file lối tắt (.lnk) mà không cần chương trình nào khác. Bộ cài (cai-dat.mjs) ghi hai lối tắt trên một máy
// chính chạy Windows: mục DOC.LAB trong menu Start, và lối tắt trong thư mục Startup giữ máy chủ chạy từ lúc đăng nhập.
// Cách quen thuộc để tạo lối tắt là gọi WScript.Shell qua PowerShell hay một file .vbs; app không bao giờ chạy shell hay file lệnh
// (PHAT-TRIEN.md, "Không shell nào"), nên file được viết thẳng theo định dạng Shell Link của Microsoft ([MS-SHLLINK]):
//   phần đầu 76 byte · danh sách ID của Shell (LinkTargetIDList: Máy tính, ổ đĩa, rồi từng thư mục và file, mỗi mục kèm tên dài
//   bằng UTF-16) · LinkInfo (đường dẫn của chương trình, cả bản ANSI lẫn bản Unicode) · các chuỗi (mô tả, thư mục làm việc, tham số,
//   biểu tượng), viết bằng UTF-16 · một khối EnvironmentVariableDataBlock mang lại đường dẫn chương trình · bốn byte 0.
// Mở lối tắt (ShellExecute) chạy được chỉ với LinkInfo; danh sách ID là thứ hộp thoại Properties, WScript.Shell và Explorer đọc ra
// đường dẫn của chương trình (không có nó, TargetPath là chuỗi rỗng: đo trên máy thử Windows của GitHub, ngày 2026-12-07).
// Cùng một đầu vào thì ra đúng cùng các byte (không có giờ, không có số ổ đĩa), nên bộ cài so file đang có với file nó sẽ ghi.

const CLSID = Buffer.from('0114020000000000c000000000000046', 'hex');   // 00021401-0000-0000-C000-000000000046
const CO = { HasLinkInfo: 0x2, HasName: 0x4, HasWorkingDir: 0x10, HasArguments: 0x20, HasIconLocation: 0x40, IsUnicode: 0x80, HasExpString: 0x200 };
const u16 = s => Buffer.from(s, 'utf16le');
// Chữ ANSI chỉ được dùng khi đường dẫn là ASCII thuần; Windows đọc bản Unicode đi kèm, nên ký tự khác viết thành "?" ở bản ANSI.
const ansi = s => Buffer.from(String(s).replace(/[^\x20-\x7e]/g, '?'), 'latin1');
const so32 = n => { const b = Buffer.alloc(4); b.writeUInt32LE(n >>> 0); return b; };
// Một mục của danh sách ID cho một thư mục (0x31) hay một file (0x32): tên chính ANSI, rồi khối mở rộng 0xBEEF0004 phiên bản 3 mang
// tên dài bằng UTF-16; hai byte cuối là vị trí của khối đó trong mục. Giờ, cỡ file để 0: Windows không dựa vào chúng để tìm file.
function mucTep(ten, laTep) {
  let chinh = Buffer.concat([ansi(ten), Buffer.from([0])]);
  if (chinh.length % 2) chinh = Buffer.concat([chinh, Buffer.from([0])]);
  const dau = Buffer.alloc(14); dau[2] = laTep ? 0x32 : 0x31; dau.writeUInt16LE(laTep ? 0x20 : 0x10, 12);
  const tenU = Buffer.concat([u16(ten), Buffer.alloc(2)]), ext = Buffer.alloc(18), cuoi = Buffer.alloc(2);
  ext.writeUInt16LE(18 + tenU.length + 2, 0); ext.writeUInt16LE(3, 2); ext.writeUInt32LE(0xBEEF0004, 4); ext.writeUInt16LE(0x14, 16);
  cuoi.writeUInt16LE(14 + chinh.length);
  const muc = Buffer.concat([dau, chinh, ext, tenU, cuoi]); muc.writeUInt16LE(muc.length, 0);
  return muc;
}
/** Danh sách ID của Shell cho "X:\\a\\b\\c.exe", hoặc null với đường dẫn khác (đường dẫn mạng; đường dẫn kiểu Linux của phép thử giả lập). */
function dsID(dich) {
  const m = /^([A-Za-z]):\\(.+)$/.exec(dich);
  if (!m) return null;
  const may = Buffer.concat([Buffer.from([0x14, 0, 0x1f, 0x50]), Buffer.from('e04fd020ea3a6910a2d808002b30309d', 'hex')]);   // Máy tính: {20D04FE0-3AEA-1069-A2D8-08002B30309D}
  const o = Buffer.alloc(25); o.writeUInt16LE(25, 0); o[2] = 0x2f; o.write(`${m[1].toUpperCase()}:\\`, 3, 'latin1');
  const phan = m[2].split('\\').filter(Boolean), tong = Buffer.concat([may, o, ...phan.map((t, i) => mucTep(t, i === phan.length - 1)), Buffer.alloc(2)]), d = Buffer.alloc(2);
  d.writeUInt16LE(tong.length);
  return Buffer.concat([d, tong]);
}
const chuoi = s => { const b = u16(s), d = Buffer.alloc(2); d.writeUInt16LE(s.length); return Buffer.concat([d, b]); };   // CountCharacters, rồi các ký tự (không có ký tự kết thúc)

/** Một file .lnk trỏ tới chương trình `dich` (đường dẫn đầy đủ). `thamSo`: chuỗi tham số, viết sẵn dấu nháy. `thuMuc`: thư mục làm
 *  việc. `bieuTuong`: file .ico. `moTa`: chữ hiện khi trỏ chuột vào. `thuNho`: mở cửa sổ thu nhỏ, không lấy tiêu điểm (một chương trình
 *  dòng lệnh chạy rồi thoát ngay thì không có cửa sổ nào hiện ra trước mặt người dùng). */
export function lnk({ dich, thamSo = '', thuMuc = '', bieuTuong = '', moTa = '', thuNho = false }) {
  if (!/^[A-Za-z]:\\/.test(dich) && !/^\\\\/.test(dich) && !dich.startsWith('/')) throw new Error(`lối tắt cần đường dẫn đầy đủ của chương trình, không phải "${dich}"`);
  for (const s of [dich, thamSo, thuMuc, bieuTuong, moTa]) if (s.length > 1024 || /[\0\r\n]/.test(s)) throw new Error('một chuỗi của lối tắt quá dài hoặc có ký tự điều khiển');
  const ds = dsID(dich);
  let co = CO.HasLinkInfo | CO.IsUnicode | CO.HasExpString | (ds ? 0x1 : 0);
  if (moTa) co |= CO.HasName;
  if (thuMuc) co |= CO.HasWorkingDir;
  if (thamSo) co |= CO.HasArguments;
  if (bieuTuong) co |= CO.HasIconLocation;
  // Phần đầu: kích thước, CLSID, cờ, thuộc tính file (ARCHIVE), ba mốc giờ để 0, cỡ file 0, chỉ số biểu tượng 0, cách mở cửa sổ,
  // phím tắt 0, ba trường để dành.
  const dau = Buffer.alloc(76);
  dau.writeUInt32LE(76, 0); CLSID.copy(dau, 4); dau.writeUInt32LE(co, 20); dau.writeUInt32LE(0x20, 24);
  dau.writeUInt32LE(thuNho ? 7 : 1, 60);   // SW_SHOWMINNOACTIVE, hoặc SW_SHOWNORMAL
  // LinkInfo: phần đầu dài 0x24 (có hai vị trí của bản Unicode), một VolumeID tối giản (ổ cố định, số ổ 0, nhãn rỗng), rồi đường dẫn.
  const vol = Buffer.concat([so32(17), so32(3), so32(0), so32(16), Buffer.from([0])]);
  const goc = Buffer.concat([ansi(dich), Buffer.from([0])]), duoi = Buffer.from([0]), gocU = Buffer.concat([u16(dich), Buffer.alloc(2)]), duoiU = Buffer.alloc(2);
  const viTri = [0x24, 0x24 + vol.length]; viTri.push(viTri[1] + goc.length); viTri.push(viTri[2] + duoi.length); viTri.push(viTri[3] + gocU.length);
  const thanInfo = Buffer.concat([vol, goc, duoi, gocU, duoiU]);
  // Kích thước · cỡ phần đầu · cờ VolumeIDAndLocalBasePath · VolumeID · LocalBasePath · (không có đường mạng) · CommonPathSuffix ·
  // LocalBasePathUnicode · CommonPathSuffixUnicode
  const info = Buffer.concat([so32(0x24 + thanInfo.length), so32(0x24), so32(1), so32(viTri[0]), so32(viTri[1]), so32(0), so32(viTri[2]), so32(viTri[3]), so32(viTri[4]), thanInfo]);
  const chu = Buffer.concat([moTa ? chuoi(moTa) : Buffer.alloc(0), thuMuc ? chuoi(thuMuc) : Buffer.alloc(0), thamSo ? chuoi(thamSo) : Buffer.alloc(0), bieuTuong ? chuoi(bieuTuong) : Buffer.alloc(0)]);
  // EnvironmentVariableDataBlock: 0x314 byte, chữ ký 0xA0000001, 260 byte ANSI, 520 byte Unicode.
  const env = Buffer.alloc(0x314); env.writeUInt32LE(0x314, 0); env.writeUInt32LE(0xA0000001, 4); ansi(dich).copy(env, 8, 0, 259); u16(dich).copy(env, 268, 0, 518);
  return Buffer.concat([dau, ds || Buffer.alloc(0), info, chu, env, Buffer.alloc(4)]);
}

/** Đọc một file .lnk: { dich, thamSo, thuMuc, bieuTuong, moTa, thuNho }, hoặc null. Đọc được cả file do hàm trên viết lẫn file đó sau
 *  khi Windows ghi lại nó: mở một lối tắt (ShellExecute) làm Windows cập nhật file với cỡ, giờ của chương trình và một LinkInfo của
 *  riêng nó (đo trên máy thử Windows của GitHub, ngày 2026-12-07). Chương trình lấy từ khối biến môi trường khi có, không thì từ
 *  LinkInfo (bản Unicode, rồi bản ANSI). */
export function docLnk(b) {
  try {
    if (b.length < 80 || b.readUInt32LE(0) !== 76 || !b.subarray(4, 20).equals(CLSID)) return null;
    const co = b.readUInt32LE(20), o = { thuNho: b.readUInt32LE(60) === 7, dich: '', thamSo: '', thuMuc: '', bieuTuong: '', moTa: '' };
    const den0 = (s, buoc) => { let e = s; while (e + buoc <= b.length && (buoc === 2 ? b.readUInt16LE(e) : b[e])) e += buoc; return e; };
    let k = 76;
    if (co & 0x1) k += 2 + b.readUInt16LE(k);
    if (co & CO.HasLinkInfo) {
      const n = b.readUInt32LE(k), h = b.readUInt32LE(k + 4), fl = b.readUInt32LE(k + 8);
      if (h >= 0x24 && b.readUInt32LE(k + 28)) { const s = k + b.readUInt32LE(k + 28); o.dich = b.toString('utf16le', s, den0(s, 2)); const t = b.readUInt32LE(k + 32); if (t) { const u = k + t; o.dich += b.toString('utf16le', u, den0(u, 2)); } }
      else if (fl & 1) { const s = k + b.readUInt32LE(k + 16), t = k + b.readUInt32LE(k + 24); o.dich = b.toString('latin1', s, den0(s, 1)) + b.toString('latin1', t, den0(t, 1)); }
      k += n;
    }
    const doc1 = () => { const n = b.readUInt16LE(k), s = b.toString('utf16le', k + 2, k + 2 + n * 2); k += 2 + n * 2; return s; };
    if (co & CO.HasName) o.moTa = doc1();
    if (co & 0x8) doc1();
    if (co & CO.HasWorkingDir) o.thuMuc = doc1();
    if (co & CO.HasArguments) o.thamSo = doc1();
    if (co & CO.HasIconLocation) o.bieuTuong = doc1();
    for (let n; k + 8 <= b.length && (n = b.readUInt32LE(k)) >= 8; k += n) {
      if (b.readUInt32LE(k + 4) === 0xA0000001 && n >= 0x314) { const d = b.toString('utf16le', k + 268, den0(k + 268, 2)); if (d) o.dich = d; }
    }
    return o;
  } catch { return null; }
}

/** Hai lối tắt làm cùng một việc: cùng chương trình và thư mục làm việc (so sau `chuan`, mặc định không kể chữ hoa chữ thường; bộ cài
 *  đưa thêm phép đổi tên ngắn 8.3 thành tên dài), cùng tham số, biểu tượng, mô tả, kiểu cửa sổ. */
export const cungViec = (a, b, chuan = d => d.toLowerCase()) => !!a && !!b && ['thamSo', 'bieuTuong', 'moTa'].every(t => a[t] === b[t]) && a.thuNho === b.thuNho && ['dich', 'thuMuc'].every(t => chuan(a[t]) === chuan(b[t]));
