---
name: cai-dat-doc-lab
description: Cài, cập nhật hoặc gỡ app DOC.LAB trên máy Linux hoặc Windows của người dùng bằng bộ cài cai-dat.mjs, đặt đường đọc từ xa qua Tailscale (một link cố định mở được trên điện thoại hoặc máy khác), và nối nhiều máy vào một DOC.LAB (máy chính, máy phụ). Dùng khi người dùng nhờ cài DOC.LAB ("cài DOC.LAB", "cài doc lab cho tôi"), nhờ cập nhật hoặc gỡ nó, muốn đọc và trả lời trang DOC.LAB từ điện thoại hay máy khác, hoặc nhắc tới máy khác của họ ("cho các máy khác gửi trang lên DOC.LAB này", "cài DOC.LAB làm máy phụ của máy X", "cho máy X vào DOC.LAB", "bỏ máy X khỏi DOC.LAB").
---

# Cài DOC.LAB cho người dùng

DOC.LAB là app trang làm việc: AI viết trang, người dùng đọc và trả lời trong cửa sổ app. Việc máy móc do bộ cài `cai-dat.mjs` làm; file này ghi thứ tự, chỗ phải hỏi người dùng, và hai thứ phải giữ kín. Người dùng có thể không lập trình: nói bằng lời thường, và chỉ đưa họ một dòng lệnh khi chính họ phải chạy nó.

Bộ cài in mỗi việc một dòng, bắt đầu bằng `xong`, `đã có`, `bỏ qua`, `lỗi`, `lưu ý`, `thiếu` hoặc `dừng`. Dòng `lỗi` và `dừng` nói luôn phải làm gì: làm đúng theo đó. Chạy lại bộ cài bao nhiêu lần cũng được; thêm `--xem` thì nó chỉ in việc sẽ làm (các dòng `sẽ làm`), không đổi gì.

## Cài

1. **Máy.** `uname -s` ra `Linux`, hoặc máy là Windows (lệnh đó ra `MINGW...` hoặc `MSYS...`, hoặc shell không có lệnh đó): xem thêm mục "Windows" bên dưới. macOS (`Darwin`): dừng, báo người dùng là DOC.LAB chưa chạy ở đó. `node --version` phải từ 20 trở lên, và `git --version` phải chạy được. Thiếu thứ nào thì nói với người dùng thiếu gì, đề nghị một cách cài hợp với máy đó (trình quản lý gói của máy, nvm cho Node; Windows: bộ cài ở nodejs.org, git-scm.com, hoặc `winget`), và chờ họ đồng ý rồi mới cài. Xong khi cả ba lệnh trả lời đúng.
2. **Hỏi đúng một câu rồi chờ trả lời: máy này là máy chính hay máy phụ?** Nói kèm hệ quả của từng kiểu, bằng lời thường:
   - Máy chính: DOC.LAB chạy ở máy này, có cửa sổ app; người dùng đọc và trả lời trang ở đây. Máy đầu tiên, hoặc máy duy nhất, của họ là máy chính.
   - Máy phụ: máy này chỉ có công cụ cho AI; trang AI ở đây viết đi lên DOC.LAB của một máy chính đã cài sẵn, qua mạng Tailscale, và người dùng đọc ở máy chính. Cần tên của máy chính đó.

   Họ nói chưa có máy nào cài DOC.LAB thì đó là máy chính. Họ chọn máy phụ thì bỏ các bước còn lại của mục này và làm mục "Nhiều máy: máy phụ". Chưa có câu trả lời thì chưa cài gì.
3. **Mã nguồn.** `git clone https://github.com/SlaMakeGameNoCode/HtmlReportTool ~/.local/share/doc-lab`. Thư mục đó đã có app thì `git -C ~/.local/share/doc-lab pull`. Người dùng chỉ một chỗ khác thì dùng chỗ đó. Xong khi thư mục app có file `cai-dat.mjs`.
4. **Dự án nằm ở đâu.** Chưa biết thì hỏi người dùng. Dự án trong thư mục nhà thì không cần gì thêm. Dự án ở chỗ khác (ổ khác, `/mnt/...`, `D:/...`) thì thư mục chứa các dự án đó, chứ không phải từng dự án, là một `--thu-muc <thư mục>` ở bước 5. Người dùng chưa rõ thì cài với thư mục nhà: sau này thêm được. Xong khi biết danh sách đó.
5. **Chạy bộ cài**, trong thư mục app: `node cai-dat.mjs`, kèm các `--thu-muc` của bước 4. Còn dòng `lỗi` thì làm theo nó rồi chạy lại. Dòng `lưu ý` nêu việc của người dùng thì chuyển cho họ. Xong khi `node cai-dat.mjs kiem` thoát với mã 0.
6. **Báo người dùng** vài dòng lời thường: máy đã có lệnh `doc-lab` và mục DOC.LAB trong menu ứng dụng (Windows: menu Start); AI dùng app qua công cụ và skill `doc-lab`, hai thứ đó có mặt ở phiên AI mở sau lúc này; dòng `bỏ qua` nào ảnh hưởng tới họ.
7. **Hỏi đúng một câu rồi chờ trả lời:** họ có cần đọc và trả lời trang từ điện thoại hoặc máy khác không? Nói kèm hai điều để họ quyết: việc đó dùng Tailscale (miễn phí, cần một tài khoản), và nó tạo một link công khai trên Internet mà ai cầm link kèm khoá cũng mở được. Câu trả lời là của họ: chưa có câu trả lời thì coi như chưa quyết.
8. **Họ trả lời có:** làm mục "Đọc từ xa". Xong khi lệnh ở đó thoát với mã 0 và người dùng đã nhận link.
9. **Họ trả lời không:** nói là sau này thêm được bằng một câu nhờ, ví dụ "đặt đọc từ xa cho DOC.LAB".
10. **Báo cáo cuối:** đã cài gì; điều gì chưa kiểm được (các dòng `bỏ qua`, `lưu ý`, "chưa kiểm được từ ngoài"); cách thử: mở DOC.LAB từ menu ứng dụng (Windows: menu Start), hoặc mở một phiên AI mới và nhờ "đưa một trang thử lên DOC.LAB".

Muốn thêm skill quy trình `spec-truoc-plan-sau`, hoặc muốn skill này có ở mọi phiên: thêm `--them-skill <tên>` ở bước 5. Bộ cài đăng ký cho hồ sơ Claude Code mặc định và hồ sơ của phiên đang chạy nó; người dùng còn hồ sơ khác thì thêm `--ho-so <thư mục>`.

## Đọc từ xa

Chạy `doc-lab cai-dat tailscale` và lặp: nó dừng ở đâu thì dòng `dừng` nói phải làm gì; việc đó xong thì chạy lại lệnh ấy, tới khi mã thoát là 0. Lần chạy lại để nguyên bước đã xong và không đổi link đang có.

| Mã thoát | Ai làm | Việc |
|---|---|---|
| 10, 11 | người dùng | cài Tailscale, đăng nhập |
| 12, 13 | người dùng | bấm bật trên trang tài khoản Tailscale của họ; đưa họ đúng link trong dòng `dừng` |
| 14 | người dùng cho quyền | một lệnh `sudo` duy nhất, in nguyên văn trong dòng `dừng` |
| 15 | người dùng quyết | cổng 443 của máy đang dùng cho việc khác: hỏi họ, để nguyên cho tới khi họ trả lời |
| 5 | AI | máy chưa cài DOC.LAB: làm mục "Cài" trước |

**Windows.** Mã 14 và lệnh gỡ Funnel in một lệnh `tailscale ...` để chạy trong một terminal mở bằng "Run as administrator", không phải `sudo`: nhờ người dùng tự mở terminal đó, chạy đúng lệnh ấy, rồi nhắn lại.

**Mật khẩu quản trị** (mã 14, trên Linux) đi qua ô nhập kín của công cụ AI đang dùng, khi công cụ có ô đó (T3 Code: `request_secret`). Công cụ không có thì nhờ người dùng tự chạy lệnh ấy trong terminal và nhắn lại khi xong. Mật khẩu không đi qua khung chat.

**Link có khoá.** Lần chạy thành công kết thúc bằng hai dòng: link, rồi một dòng lời dặn. Link chỉ đi một đường: chat với người dùng. Không ghi nó vào file, trang DOC.LAB, bộ nhớ của AI hay commit. Nói với họ ba điều:

- Ai cầm link thì đọc được mọi trang của mọi dự án app biết và ghi được câu trả lời như họ: giữ nó như mật khẩu.
- Link dùng mãi, cả sau khi máy khởi động lại; máy phải đang bật và có mạng.
- Nghi link đã lộ, hoặc muốn thôi dùng: nhờ AI. AI chạy `doc-lab xa khoa-moi` (link cũ hết dùng, có link mới) hoặc `doc-lab xa tat`.

Dòng "chưa kiểm được từ ngoài": bộ cài chưa chứng minh được link vào được từ Internet, thường vì tên máy chưa kịp có trong DNS công khai. Đưa link cho người dùng trước, rồi chạy lại một lần sau khoảng 10 phút; vẫn vậy thì ghi vào báo cáo cuối và nhờ người dùng thử link bằng mạng di động.

## Nhiều máy: máy chính

Một máy giữ DOC.LAB (máy chính); AI ở các máy khác của người dùng (máy phụ) gửi trang lên đó qua mạng Tailscale, và người dùng đọc mọi trang ở một chỗ. Mục này làm trên máy đã cài DOC.LAB mà người dùng chọn làm máy chính.

1. **Mở cửa cho máy khác:** `doc-lab cai-dat nhieu-may`, lặp như mục "Đọc từ xa": dừng ở đâu thì dòng `dừng` nói phải làm gì, xong thì chạy lại. Mã 10, 11: người dùng cài Tailscale, đăng nhập. Dòng `lưu ý` về tường lửa kèm một lệnh `sudo` (Windows: một lệnh `netsh` cho terminal "Run as administrator"): xử lý như mã 14. Xong khi mã thoát là 0.
2. **Báo người dùng** tên máy này trong mạng (ở dòng cuối lệnh in ra) và câu để nói với AI ở mỗi máy khác: "cài DOC.LAB làm máy phụ của máy `<tên>`".
3. **Nhận một máy**, khi người dùng bảo ("cho máy X vào DOC.LAB"): chạy `doc-lab may`, đưa họ danh sách máy đang chờ (tên, hệ điều hành, tài khoản Tailscale), rồi `doc-lab may cho <tên>` cho đúng máy họ nêu tên. Họ chưa nêu tên thì hỏi họ máy nào trong danh sách. Máy đang chờ mà họ không nêu tên thì ở lại danh sách chờ. Xong khi `doc-lab may` kê máy đó ở "Máy đã nhận".
4. **Gỡ một máy**, khi người dùng bảo: `doc-lab may bo <tên>`. Thêm `--xoa` khi họ bảo xoá cả các trang của máy đó ở đây.

## Nhiều máy: máy phụ

Máy phụ chỉ có công cụ cho AI: không máy chủ, không cửa sổ app. Trang AI ở đây viết nằm trong thư mục dự án ở đây và hiện trong DOC.LAB của máy chính.

1. Làm bước 1 và 3 của mục "Cài" (máy, mã nguồn). Chưa biết tên máy chính thì hỏi người dùng: đó là tên lệnh `doc-lab cai-dat nhieu-may` in ra ở máy chính.
2. Trong thư mục app: `node cai-dat.mjs noi <tên máy chính>`. Lặp theo bảng dưới, tới khi mã thoát là 0.
3. Báo người dùng: AI ở máy này viết trang như thường; họ đọc và trả lời ở máy chính, hoặc qua link đọc từ xa của máy chính; máy chính tắt thì trang nằm chờ ở máy này và tự lên sau.

| Mã thoát | Ai làm | Việc |
|---|---|---|
| 20, 21 | người dùng | cài Tailscale, đăng nhập cùng mạng với máy chính; dòng `dừng` nói "không nêu mã của máy" thì họ cập nhật Tailscale ở máy này |
| 22 | AI hỏi người dùng | tên máy chính không có trong mạng, hoặc hơn một máy ứng với tên đó: dòng `dừng` kê các máy bằng tên Tailscale cấp trong mạng; hỏi họ máy nào chạy DOC.LAB rồi chạy lại với đúng tên đó, không tự chọn. Chữ "tên máy tự đặt" trong dòng đó chỉ để họ nhận ra máy: lệnh không nhận tên đó |
| 23 | người dùng, ở máy chính | cửa của máy chính không trả lời: dòng `dừng` kê những gì máy chính cần |
| 24 | người dùng, ở máy chính | máy này đang chờ được nhận: đưa họ nguyên câu trong dòng `dừng`; họ báo đã nhận thì chạy lại |
| 25 | người dùng quyết | họ đã gỡ máy này: hỏi họ; họ đồng ý thì chạy lại kèm `--xin-lai` |
| 26 | người dùng, ở máy chính | lời xin bị từ chối: làm theo dòng `dừng` |
| 27 | người dùng quyết | tên máy chính nay thuộc về một máy khác với máy đã nối; chưa gì được gửi tới máy đó. Hỏi họ máy chính có vừa cài lại Tailscale hoặc đổi tên không. Có: làm theo dòng `dừng` (gỡ rồi nối lại). Không, hoặc họ không chắc: dừng ở đây, không gỡ và không nối |
| 6 | người dùng quyết | máy đang cài kiểu khác (bản đầy đủ, hoặc máy phụ của máy khác): hỏi họ rồi mới gỡ bằng `doc-lab cai-dat go` |

Khoá của máy phụ do bộ cài sinh và tự gửi đi: không ai gõ, đọc hay chép nó.

Máy phụ chạy Windows: cùng ba bước và cùng bảng trên, theo mục "Windows" dưới đây.

## Windows

Máy Windows làm được máy chính hoặc máy phụ, như máy Linux. Những điều khác đi:

- Máy cần Node 20 trở lên, Git for Windows (kèm Git Bash), và Claude Code; Tailscale khi dùng đọc từ xa hoặc nhiều máy (dòng `dừng` của mã 10 và 20 có link tải). Máy chính cần thêm một trình duyệt họ Chromium cho cửa sổ app: Edge có sẵn trên Windows 10 và 11, Chrome hoặc Brave cũng được.
- Chạy các lệnh trong Git Bash. Mã nguồn vẫn tải về `~/.local/share/doc-lab`. Dự án nằm ở ổ khác: thêm `--thu-muc D:/du-an`.
- Bộ cài in `lưu ý: ... chưa nằm trong PATH`: từ đó gọi lệnh bằng `~/.local/bin/doc-lab` thay cho `doc-lab`. Chuyển cho người dùng phần cuối dòng đó (cách thêm thư mục vào PATH); việc đó là của họ, không tự sửa PATH.
- Máy chính: mục DOC.LAB nằm trong menu Start. Đọc từ xa và nhiều máy giữ máy chủ chạy bằng một lối tắt trong thư mục Startup của người dùng (không cần quyền quản trị), nên máy chủ chỉ chạy sau khi người dùng đăng nhập vào máy: nói với họ điều đó khi đưa link đọc từ xa.
- Lệnh cần quyền quản trị (gỡ hay nối Funnel, mở tường lửa cho cửa) được in cho một terminal mở bằng "Run as administrator", không có `sudo`.

## Cập nhật

Máy phụ: `git -C <thư mục app> pull`, rồi `doc-lab cai-dat noi <tên máy chính>`. Máy khác:

`git -C <thư mục app> pull`, rồi `doc-lab cai-dat`. Thư mục app là dòng `APP=` trong `~/.local/bin/doc-lab` (Windows: dòng `const APP =` trong `~/.local/bin/doc-lab.mjs`). Bộ cài in `lưu ý: máy chủ DOC.LAB đang chạy là bản ...` thì chạy đúng lệnh khởi động lại trong dòng đó; người dùng đang mở cửa sổ app thì báo họ trước, cửa sổ tự nối lại. Xong khi `doc-lab cai-dat kiem` thoát với mã 0.

## Gỡ

`doc-lab cai-dat go --xem` cho thấy sẽ gỡ gì; rồi `doc-lab cai-dat go`. Thư mục dữ liệu được giữ: chỉ thêm `--ca-du-lieu` khi người dùng bảo xoá cả dữ liệu. Trang và câu trả lời nằm trong `docs/trang` của từng dự án, không bị đụng tới. Bộ cài in ra lệnh gỡ Funnel nếu còn: một lệnh `sudo`, xử lý như mã 14. Thư mục app: xoá khi người dùng bảo.

## Gỡ lỗi

- Windows, máy chính: cửa sổ app không mở. `doc-lab status` cho biết máy chủ có chạy không; `doc-lab` mở lại cửa sổ (máy không có Chrome, Edge hay Brave thì trang mở trong trình duyệt mặc định). Nhật ký: `server.log` và `app.log` trong thư mục dữ liệu (`~/.doc-lab`).
- Gõ `doc-lab` mà máy báo không thấy lệnh: `~/.local/bin` chưa nằm trong `PATH`. Dòng `lưu ý` của bộ cài có cách thêm; trước đó gọi `~/.local/bin/doc-lab` (PowerShell: `& "$env:USERPROFILE\.local\bin\doc-lab.cmd"`).
- Công cụ `doc-lab` chưa hiện trong phiên AI: mở phiên mới. Vẫn chưa thấy: `doc-lab cai-dat kiem`.
- Công cụ báo "is outside the folders DOC.LAB may use": dự án nằm ngoài các thư mục đã khai. `doc-lab cai-dat --thu-muc <thư mục>`, rồi chạy lệnh khởi động lại trong dòng `lưu ý` nó in ra, và mở phiên AI mới. Máy phụ: `doc-lab cai-dat noi <tên máy chính> --thu-muc <thư mục>`, rồi mở phiên AI mới.
- Link từ xa không vào được: `doc-lab cai-dat tailscale`. Nó kiểm lại từng khâu, bù khâu thiếu và in lại đúng link cũ.
- Máy phụ, công cụ trả `mainMachine.synced: false`: `note` nói vì sao và phải làm gì. `doc-lab status` nói máy chính có trả lời không; `doc-lab gui` gửi lại các trang chưa lên.
- AI khác Claude Code (Codex, opencode...): bộ cài chưa đăng ký cho chúng. Tự đăng ký máy chủ MCP `~/.local/bin/doc-lab mcp` (Windows: dòng lệnh bộ cài in ra khi máy không có Claude Code, là `node` kèm file `doc-lab.mjs` và `mcp`), hoặc gọi công cụ bằng `doc-lab goi`.
