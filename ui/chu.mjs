// DOC.LAB: ngôn ngữ của giao diện (tiếng Việt, tiếng Anh) và giao diện sáng hay tối. Dùng chung cho cửa sổ app (ui/app.js) và
// trang làm việc (ui/trang.js); bản lưu .html của một vòng mang cả file này bên trong (app/tinh.mjs).
// Chỉ chữ của app đổi theo ngôn ngữ. Nội dung trang do AI viết thì giữ nguyên tiếng AI viết.
// Chữ gốc trong mã là tiếng Việt và chính nó là khoá tra: T('Gửi cho AI') ra "Send to AI" khi giao diện là tiếng Anh. {0}, {1}...
// là chỗ của các giá trị đưa kèm. Chữ chưa có trong bảng thì hiện tiếng Việt, không bao giờ hiện khoá trống.
// Lựa chọn lưu trong trình duyệt của từng thiết bị (localStorage), nên điện thoại và máy tính chọn riêng được. Đổi ở cửa sổ app thì
// mọi trang đang mở trong cùng trình duyệt nhận sự kiện "storage" và đổi theo ngay.
export const KHOA_NN = 'doclab:ngon-ngu', KHOA_GD = 'doclab:giao-dien';
const docNho = k => { try { return localStorage.getItem(k); } catch { return null; } };
export const ghiNho = (k, v) => { try { localStorage.setItem(k, v); } catch { /* không nhớ được: lựa chọn chỉ có tác dụng tới lúc đóng */ } };
// 'tu-dong' | 'vi' | 'en'. Tự động: trình duyệt đặt tiếng Việt trước thì tiếng Việt, còn lại tiếng Anh.
export const chonNN = () => { const c = docNho(KHOA_NN); return c === 'vi' || c === 'en' ? c : 'tu-dong'; };
export const NN = () => { const c = chonNN(); if (c !== 'tu-dong') return c; try { return /^vi\b/i.test(navigator.language || '') ? 'vi' : 'en'; } catch { return 'vi'; } };
// 'sang' | 'toi' | 'theo-may'. Mặc định là sáng (chủ dự án muốn nền sáng); "theo máy" đi theo chế độ sáng hay tối của hệ điều hành.
export const chonGD = () => { const c = docNho(KHOA_GD); return c === 'toi' || c === 'theo-may' ? c : 'sang'; };
const MAY_TOI = () => { try { return matchMedia('(prefers-color-scheme: dark)').matches; } catch { return false; } };
export const toi = () => { const c = chonGD(); return c === 'toi' || (c === 'theo-may' && MAY_TOI()); };
export function apGiaoDien() {
  const h = document.documentElement;
  h.dataset.giaoDien = toi() ? 'toi' : 'sang';
  h.lang = NN();
}
export function T(vi, ...gt) {
  const s = NN() === 'en' && Object.prototype.hasOwnProperty.call(EN, vi) ? EN[vi] : vi;
  if (typeof s === 'function') return s(...gt);   // chữ tiếng Anh có số ít, số nhiều
  return gt.length ? s.replace(/\{(\d)\}/g, (_, i) => String(gt[+i])) : s;
}
const nhieu = (n, mot, nhieuChu = mot + 's') => `${n} ${+n === 1 ? mot : nhieuChu}`;
// Chữ nằm sẵn trong file HTML: phần tử mang data-t (chữ bên trong), data-t-title, data-t-placeholder, data-t-aria-label. Chữ gốc tiếng
// Việt được giữ trong thuộc tính, nên dịch đi dịch lại bao nhiêu lần cũng được.
export function dichTinh(goc = document) {
  for (const el of goc.querySelectorAll('[data-t]')) el.textContent = T(el.dataset.t);
  for (const [tt, thuoc] of [['tTitle', 'title'], ['tPlaceholder', 'placeholder'], ['tAriaLabel', 'aria-label']]) {
    for (const el of goc.querySelectorAll(`[data-t-${thuoc}]`)) el.setAttribute(thuoc, T(el.dataset[tt]));
  }
}
// Gọi `doi(loai)` khi lựa chọn đổi ở một cửa sổ khác ('nn' hoặc 'gd'), hoặc khi hệ điều hành đổi sáng/tối lúc đang chọn "theo máy".
export function ngheDoi(doi) {
  window.addEventListener('storage', e => { if (e.key === KHOA_NN) doi('nn'); else if (e.key === KHOA_GD) doi('gd'); });
  try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (chonGD() === 'theo-may') doi('gd'); }); } catch { /* trình duyệt cũ */ }
}

export const EN = {
  // Trang làm việc: đầu trang, gửi, lời báo
  'Gửi cho AI': 'Send to AI',
  'Đã gửi cho AI': 'Sent to AI',
  'Đã gửi. Câu trả lời nằm trong thư mục dự án:': 'Sent. The answers are in the project folder:',
  'Chép lời nhắn cho AI': 'Copy the message for the AI',
  'Dán lời nhắn vào chat để AI đọc câu trả lời.': 'Paste the message into the chat so the AI reads your answers.',
  'Các phần của trang': 'Sections of the page',
  'Trang này vừa được trả lời ở một cửa sổ khác.': 'This page was just answered in another window.',
  'Cửa sổ này đã ngừng lưu để hai bên không ghi đè lên nhau.': 'This window stopped saving so the two do not overwrite each other.',
  'Nạp lại để lấy bản mới nhất': 'Reload to get the latest version',
  'AI vừa sửa nội dung của trang này.': 'The AI just changed the content of this page.',
  'Ghi chú cho đoạn đang bôi đen': 'Note on the selected passage',
  'Hỏi về đoạn này': 'Ask about this',
  'Góp ý đoạn này': 'Comment on this',
  'link mở từ xa đã tắt hoặc hết hạn, cần mở link mới': 'the remote link was turned off or has expired; open a new link',
  'máy chủ trả mã {0}': 'the server answered {0}',
  'Không mở được trang.': 'Could not open the page.',
  'Đây là bản lưu của vòng {0}, ghi lúc {1}. Muốn trả lời thì mở việc này trong DOC.LAB.': 'This is the saved copy of round {0}, written at {1}. To answer, open this job in DOC.LAB.',
  'Vòng này đã đóng vì việc đã có vòng mới hơn (vòng {0}). Trang chỉ để đọc.': 'This round is closed because the job has a newer round (round {0}). Read only.',
  'Trang của AI ở máy {0}': 'Page from the AI on machine {0}',
  ' (máy đã gỡ khỏi DOC.LAB: không còn ai đọc câu trả lời)': ' (machine removed from DOC.LAB: nobody reads the answers any more)',
  ' · dự án {0}': ' · project {0}',
  'Đã gửi. AI ở máy {0} đọc bằng công cụ; câu trả lời được lưu về thư mục dự án ở máy đó:': 'Sent. The AI on machine {0} reads it with its tools; the answers are saved to the project folder on that machine:',
  'Trang HTML do AI ở máy {0} gửi lên': 'HTML page sent by the AI on machine {0}',
  ' (máy đã gỡ). Chỉ để đọc: chữ lệnh trong trang không chạy, và nút trong trang không phải nút của DOC.LAB.': ' (machine removed). Read only: scripts in the page do not run, and buttons in the page are not DOC.LAB buttons.',
  '. Nút trong trang là của trang đó, không phải nút của DOC.LAB.': '. Buttons in the page belong to that page, not to DOC.LAB.',
  // Dòng tình trạng
  'Đã chọn {0} trên {1} câu': '{0} of {1} questions chosen',
  '{0} câu hỏi, {1} góp ý.': (a, b) => `${nhieu(a, 'question')}, ${nhieu(b, 'comment')}.`,
  'Bản lưu để đọc.': 'Saved copy, read only.',
  'Vòng đã đóng, chỉ để đọc.': 'Round closed, read only.',
  'Cửa sổ này đã ngừng lưu.': 'This window stopped saving.',
  'Chưa lưu được: {0}. Đang thử lại.': 'Not saved yet: {0}. Retrying.',
  'Đang lưu…': 'Saving…',
  'Đã gửi cho AI lúc {0}.': 'Sent to the AI at {0}.',
  'Bạn vừa sửa sau khi gửi: bấm Gửi cho AI lần nữa.': 'You changed something after sending: press Send to AI again.',
  'Đã lưu lúc {0}; AI ở máy {1} đọc là thấy.': 'Saved at {0}; the AI on machine {1} sees it when it reads.',
  'Đã lưu vào thư mục dự án lúc {0}.': 'Saved to the project folder at {0}.',
  'Mọi thay đổi tự lưu; AI ở máy {0} đọc là thấy.': 'Every change saves itself; the AI on machine {0} sees it when it reads.',
  'Mọi thay đổi tự lưu vào thư mục dự án.': 'Every change saves itself to the project folder.',
  // Nội dung, phương án
  'Bạn viết': 'You wrote',
  'Hình minh họa': 'Illustration',
  'Video không nằm trong bản lưu này. Mở việc này trong DOC.LAB để xem.': 'The video is not in this saved copy. Open this job in DOC.LAB to watch it.',
  'Mới thêm': 'Just added',
  'AI nghiêng về phương án này': 'The AI leans to this option',
  'Đã chọn': 'Chosen',
  'Chọn phương án này': 'Choose this option',
  'Bỏ chọn phương án này': 'Unchoose this option',
  'Điều tôi lo.': 'What worries me.',
  'Vì sao tôi nghiêng về {0}:': 'Why I lean to {0}:',
  'Ý của bạn cho câu này': 'Your remark on this question',
  'Không bắt buộc. Ví dụ: chọn phương án này nhưng bỏ ý ...': 'Optional. For example: this option, but without ...',
  'Phương án của bạn': 'Your option',
  'Tên phương án': 'Option name',
  'Tên ngắn gọn của phương án': 'A short name for the option',
  'Mô tả': 'Description',
  'Không bắt buộc. Vài dòng nói phương án này là gì.': 'Optional. A few lines on what this option is.',
  'Lưu phương án': 'Save option',
  'Bỏ': 'Discard',
  'Sửa': 'Edit',
  'Xoá': 'Delete',
  'Bấm lần nữa để xoá': 'Press again to delete',
  'Thêm phương án của tôi': 'Add my own option',
  'Phương án cần có tên. Gõ tên vào đây rồi bấm lưu.': 'The option needs a name. Type it here, then save.',
  // Hỏi và góp ý
  'Câu hỏi và góp ý của bạn': 'Your questions and comments',
  'Muốn hỏi hoặc góp ý vào một đoạn cụ thể: bôi đen đoạn đó, rồi bấm Hỏi hoặc Góp ý. Hai nút dưới đây để ghi chung cho cả phần.': 'To ask or comment on a specific passage: select it, then press Ask or Comment. The two buttons below are for the whole section.',
  'Muốn hỏi hoặc góp ý vào một đoạn cụ thể: nhấn giữ vào chữ để bôi đen đoạn đó, rồi bấm Hỏi hoặc Góp ý ở cuối màn hình. Hai nút dưới đây để ghi chung cho cả phần.': 'To ask or comment on a specific passage: press and hold the text to select it, then press Ask or Comment at the bottom of the screen. The two buttons below are for the whole section.',
  'Hỏi chung về phần này': 'Ask about this section',
  'Góp ý chung cho phần này': 'Comment on this section',
  'Phần trước': 'Previous section',
  'Sang phần sau': 'Next section',
  'Bạn hỏi': 'You asked',
  'Bạn góp ý': 'Your comment',
  'Câu hỏi của bạn': 'Your question',
  'Góp ý của bạn': 'Your comment',
  'Về đoạn: “{0}”': 'On: “{0}”',
  'Gõ vào đây.': 'Type here.',
  'Gõ vào đây. Dán ảnh bằng Ctrl+V.': 'Type here. Paste a picture with Ctrl+V.',
  'Lưu câu hỏi': 'Save question',
  'Lưu góp ý': 'Save comment',
  'Ctrl+Enter để lưu': 'Ctrl+Enter to save',
  'Ô còn trống. Gõ vào đây rồi bấm lưu.': 'The box is empty. Type here, then save.',
  'Ảnh bạn dán': 'Picture you pasted',
  '{0}, số {1}': '{0}, number {1}',
  'Ảnh vừa dán, số {0}': 'Pasted picture, number {0}',
  'Bỏ ảnh': 'Remove picture',
  'Bấm vào ảnh để xem to': 'Click the picture to view it large',
  'không đọc được ảnh': 'could not read the picture',
  'không mở được ảnh': 'could not open the picture',
  'không nén được ảnh': 'could not compress the picture',
  'ảnh chưa lưu được ({0})': 'picture not saved ({0})',
  // Nút tab
  'AI vừa thêm một phương án vào câu này': 'The AI just added an option to this question',
  'mới': 'new',
  ': có phương án vừa thêm': ': has a newly added option',
  ', đã chọn': ', chosen',
  'Số câu hỏi và góp ý của bạn ở phần này': 'Your questions and comments in this section',
  ' ghi chú': ' notes',
  // Sau khi gửi
  'Tôi trả lời xong trên DOC.LAB, phần của máy “{0}”: việc mang mã “{1}” (mã chỉ để tra), vòng {2}. Đọc bằng get_answers.': 'I finished answering on DOC.LAB, for machine “{0}”: the job with id “{1}” (an id to look up only), round {2}. Read it with get_answers.',
  'Tôi trả lời xong trên DOC.LAB: việc “{0}”, vòng {1}. File câu trả lời: {2}': 'I finished answering on DOC.LAB: job “{0}”, round {1}. Answers file: {2}',
  ' Còn câu chưa chọn: {0}.': ' Questions not chosen yet: {0}.',
  ' AI mới thêm phương án mà bạn chưa xem ở {0}.': ' The AI added options you have not seen yet in {0}.',
  ' Phương án bạn đang viết ở {0} chưa có tên nên chưa được lưu.': ' The option you are writing in {0} has no name, so it was not saved.',
  'Đã chép lời nhắn. Quay lại chat và dán bằng Ctrl+V.': 'Message copied. Go back to the chat and paste it with Ctrl+V.',
  'Chưa chép được. Lời nhắn: {0}': 'Could not copy. The message: {0}',
  // Xem ảnh to
  'Xem ảnh to': 'Picture viewer',
  'Thu nhỏ': 'Zoom out',
  'Thu nhỏ (phím −)': 'Zoom out (− key)',
  'Phóng to': 'Zoom in',
  'Phóng to (phím +)': 'Zoom in (+ key)',
  'Vừa màn': 'Fit',
  'Vừa màn (phím 0)': 'Fit to screen (0 key)',
  'Cỡ thật': 'Actual size',
  'Cỡ thật của ảnh (phím 1)': 'Actual size of the picture (1 key)',
  'Đóng': 'Close',
  'Đóng (Esc)': 'Close (Esc)',

  // Cửa sổ app
  'Danh mục': 'Contents',
  'Cách xem danh mục': 'How to list the contents',
  'Theo dự án': 'By project',
  'Mới nhất': 'Latest',
  'Tìm việc hoặc trang': 'Search jobs or pages',
  'Lọc theo dự án': 'Filter by project',
  'Ẩn danh mục': 'Hide contents',
  'Hiện danh mục': 'Show contents',
  'Ẩn hoặc hiện cột danh mục': 'Hide or show the contents column',
  'Chia đôi': 'Split',
  'Bỏ chia đôi': 'Unsplit',
  'Mở hai trang cạnh nhau, mỗi trang một nửa': 'Open two pages side by side, half each',
  '‹ Danh mục': '‹ Contents',
  'Cửa sổ riêng': 'Own window',
  'Kéo ra ngoài cửa sổ rồi thả: trang mở ở cửa sổ riêng': 'Drag outside the window and drop: the page opens in its own window',
  'Thả vào đây: mở ở ô trái': 'Drop here: open on the left',
  'Thả vào đây: mở ở ô này': 'Drop here: open here',
  'Thả vào đây: mở ở ô phải': 'Drop here: open on the right',
  'Thả vào đây: chia đôi, mở ở bên phải': 'Drop here: split, open on the right',
  'Chờ bạn': 'Waiting for you',
  'Chờ AI': 'Waiting for AI',
  'Đã đóng': 'Closed',
  'Trang lưu': 'Saved page',
  'Mất nối với DOC.LAB. Link mở từ xa có thể đã tắt hoặc hết hạn: nhờ AI bật lại và gửi link mới.': 'Lost the connection to DOC.LAB. The remote link may be off or expired: ask the AI to turn it on and send a new link.',
  'Mất nối với máy chủ DOC.LAB. Mở lại app từ menu để nối lại; chữ đã gõ không mất.': 'Lost the connection to the DOC.LAB server. Open the app again from the menu to reconnect; nothing you typed is lost.',
  'máy {0}': 'machine {0}',
  ' (đã gỡ)': ' (removed)',
  '{0}/{1} câu đã chọn · {2} ghi chú': (a, b, c) => `${a}/${b} chosen · ${nhieu(c, 'note')}`,
  'chỉ để đọc': 'read only',
  'Vòng {0} · ': 'Round {0} · ',
  '{0} việc, {1} trang': (a, b) => `${nhieu(a, 'job')}, ${nhieu(b, 'page')}`,
  'Mọi dự án': 'All projects',
  'Chưa có trang nào.': 'No pages yet.',
  'Khi AI tạo trang đầu tiên cho một dự án, dự án đó hiện ở đây.': 'When the AI writes the first page for a project, the project shows up here.',
  'Đang chờ bạn': 'Waiting for you',
  'Dự án này chưa có trang nào khớp.': 'No page of this project matches.',
  '{0} việc': a => nhieu(a, 'job'),
  '{0} vòng': a => nhieu(a, 'round'),
  'Không có việc hay trang nào khớp chữ đang tìm.': 'No job or page matches the search.',
  ' (trang lưu, chỉ để đọc)': ' (saved page, read only)',
  'Chưa mở trang nào': 'No page open',
  'Bấm một trang trong danh mục để mở ở ô này.': 'Click a page in the contents to open it here.',
  'Bấm một trang trong danh mục để đọc.': 'Click a page in the contents to read it.',
  'Trang này đang mở ở một cửa sổ riêng.': 'This page is open in its own window.',
  'Trình duyệt chưa cho mở cửa sổ mới.': 'The browser did not allow a new window.',
  'Bấm vào đây để mở': 'Click here to open it',
  // Đã xong, gửi vào thread
  'Đã xong': 'Done',
  '✓ Đã xong': '✓ Done',
  'Đánh dấu đã xong': 'Mark as done',
  'Đang gửi lời nhắn vào thread chat của AI…': 'Posting the message into the AI’s chat thread…',
  'Đã gửi lời nhắn vào thread chat của AI. Không cần dán gì.': 'The message was posted into the AI’s chat thread. Nothing to paste.',
  'Chưa gửi được vào thread chat ({0}). Chép lời nhắn rồi dán vào chat.': 'Could not post into the chat thread ({0}). Copy the message and paste it into the chat.',
  'DOC.LAB ở máy {0} đang chờ: nó lấy câu trả lời về và báo AI ở đó trong vài giây. Không cần dán gì.': 'DOC.LAB on the machine {0} is waiting: it brings your answers over and tells the AI there within seconds. Nothing to paste.',
  'DOC.LAB ở máy {0} chưa chờ câu trả lời (máy tắt, hoặc AI ở đó chưa gọi công cụ doc-lab nào từ lúc bật máy). Chép lời nhắn rồi dán vào chat ở máy đó.': 'DOC.LAB on the machine {0} is not waiting for answers (the machine is off, or the AI there has not used a doc-lab tool since it started). Copy the message and paste it into the chat on that machine.',
  'Câu trả lời chưa lưu xong nên chưa gửi vào thread chat. Chép lời nhắn rồi dán vào chat.':'Your answers are not saved yet, so nothing was posted into the chat thread. Copy the message and paste it into the chat.',
  // Cài đặt
  'Cài đặt': 'Settings',
  'Ngôn ngữ': 'Language',
  'Tự động (theo trình duyệt)': 'Automatic (browser)',
  'Giao diện': 'Theme',
  'Sáng': 'Light',
  'Tối': 'Dark',
  'Theo máy': 'Follow the system',
  'Chỉ đổi chữ của app. Nội dung trang giữ nguyên tiếng AI viết.': 'Only the app’s own words change. Page content stays in the language the AI wrote it in.',
};
