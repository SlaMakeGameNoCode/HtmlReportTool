# DOC.LAB: ghi chú cho người sửa app

Cách dùng app nằm ở `README.md`. File này ghi những gì người sửa mã cần biết thêm.

## Thư mục nguồn

```
app/ ui/ rules/ README.md   app
bin/doc-lab                 lệnh chạy trên Linux (ba dòng đầu phần thiết lập là của riêng máy)
skill/doc-lab/SKILL.md      skill cho AI; bản đã cài là bản sao của file này
skill/spec-truoc-plan-sau/  skill quy trình: spec trước, plan sau, và cách xếp loại một yêu cầu mới
cong-cu/                    phép thử và công cụ chụp ảnh giao diện
docs/trang/                 các trang của chính dự án này (cuộc trao đổi dẫn tới app)
docs/nghien-cuu/            nghiên cứu lúc mở đầu cuộc trao đổi
docs/trang-thu/             trang thử của ba vòng đầu, trước khi có app; app không dùng tới (xem docs/README.md)
PHAT-TRIEN.md               file này
```

## Thử

```
node cong-cu/thu.mjs           chạy cả năm bộ
node cong-cu/thu-kho.mjs       phần ghi file
node cong-cu/thu-may-chu.mjs   máy chủ, các chốt chặn, công cụ qua dòng lệnh và MCP, lệnh doc-lab
node cong-cu/thu-trang.mjs     trang làm việc, trong Chrome không màn hình
node cong-cu/thu-cua-so.mjs    cửa sổ app, trong Chrome không màn hình
node cong-cu/thu-keo-tha.mjs   kéo thả trong cửa sổ app
node cong-cu/chup.mjs          chụp ảnh giao diện trên một dự án giả, để nhìn lại sau khi sửa
node cong-cu/trang-cho-chat.mjs <vong-<n>.json> <file .html>
                               dựng bản chỉ để đọc của một trang cho khung chat của T3 Code (chưa có phép thử riêng)
```

Mọi bộ chạy trên dự án giả trong `~/DataRam/doc-lab-thu/`, cổng 8163 tới 8167, thư mục dữ liệu riêng. Không thử trên dự án thật và không dùng cổng 8161. Chrome không màn hình lấy ở `~/.t3/tools/chrome-headless-shell/`; máy khác thì đặt biến `DOCLAB_CHROME`.

Các phép thử thao tác như người dùng (bấm chuột, kéo chuột bôi đen, gõ phím, dán ảnh) rồi đọc file trong dự án giả để xem thứ vừa làm đã lưu đúng chưa. `ui/trang.js` và `ui/app.js` là module nên phép thử không đọc được biến bên trong; nó chỉ nhìn DOM và file.

Chưa có phép thử cho: gõ tiếng Việt qua bộ gõ của hệ điều hành, cửa sổ Chrome thật ở chế độ app, danh mục có hàng trăm trang, và cử chỉ thật của việc kéo một trang ra ngoài cửa sổ (Chrome không màn hình không có "ngoài cửa sổ"; phép thử chỉ phát lại chuỗi sự kiện bắt đầu kéo, rời cửa sổ, kết thúc kéo).

## Những chỗ dễ sửa sai

- Trang không tự nạp lại khi file đổi. Lần duy nhất nó tự nạp lại là khi việc có vòng mới và trang đang mở trở thành chỉ để đọc. Lỗi cũ của trang thử: hai tab tự nạp lại lẫn nhau, tab đang gõ mất con trỏ và tụt xuống cuối trang.
- Chỉ cửa sổ app nối tới `/api/events`; nó phát lại sự kiện cho các trang qua `BroadcastChannel('doclab')`. Trang chỉ tự nối khi không cửa sổ app nào trả lời. Mỗi trang giữ một đường nối riêng thì mở sáu trang là trình duyệt hết đường nối tới máy chủ và mọi lần lưu bị treo.
- `ui/khoi.mjs` dùng chung cho trình duyệt và Node: mã khối phải giống nhau ở hai nơi, vì ghi chú của chủ dự án bám vào mã khối.
- `app/tinh.mjs` ghép `ui/trang.html`, `trang.css`, `khoi.mjs`, `trang.js` thành một file. `trang.js` chỉ được có đúng một dòng `import`, và `khoi.mjs` không được `import` gì.
- Bản lưu `.html` được dựng lại sau lần lưu cuối 2 giây, không dựng theo từng phím gõ.
- Máy chủ đọc lại cả mục lục mỗi khi có file đổi. Với vài chục trang thì nhanh; hàng trăm trang thì cần nhớ đệm theo giờ sửa của file.
- Kéo ra ngoài cửa sổ được nhận ra bằng thứ tự sự kiện, không bằng toạ độ: một `dragleave` không có nơi đến mà sau đó không còn `dragover` nào. Cửa sổ app chạy kiểu Wayland, ở đó toạ độ lúc nhả chuột ngoài cửa sổ không tin được.
- Trong lúc đang kéo, danh mục không được vẽ lại: vẽ lại sẽ gỡ chính dòng đang kéo khỏi trang và sự kiện kết thúc kéo không tới nơi nữa.
- Thêm một kiểu khối: sửa `checkNoiDung` (app/store.mjs), `lapKhoi` (ui/khoi.mjs), `veVan` (ui/trang.js), mục 3 của `rules/doc-rules.md`, và trang mẫu `cong-cu/mau-trang.json`.

## Đã cài gì lên máy

Cài ngày 2026-12-05, sau khi chủ dự án chọn "cài đủ bốn thứ" ở câu 15, vòng 4.

- Lệnh: `~/.local/bin/doc-lab`, bản sao của `bin/doc-lab`. Sửa `bin/doc-lab` xong thì `install -m 755 bin/doc-lab ~/.local/bin/`, rồi chạy `--help` và `status`. Muốn thử bật và tắt thì dùng một cổng thử (`DOCLAB_PORT=8169` cùng `DOCLAB_DATA` và `DOCLAB_ROOTS` riêng); không bật tắt máy chủ thật ở cổng 8161 khi chủ dự án đang mở cửa sổ.
- Mục trong menu ứng dụng: `~/.local/share/applications/doc-lab.desktop`. Biểu tượng: `~/.local/share/icons/hicolor/scalable/apps/doc-lab.svg`, bản sao của `ui/icon.svg`. Sửa file `.desktop` xong thì `desktop-file-validate` rồi `kbuildsycoca6`.
- Biểu tượng riêng trên thanh tác vụ (KDE Plasma, Wayland): Chrome bản Flatpak đặt mọi cửa sổ của nó dưới tên `com.google.Chrome`, kể cả cửa sổ `--app`; `--class` và biến `CHROME_DESKTOP` không đổi được điều đó (đã thử ngày 2026-12-05), nên cửa sổ DOC.LAB bị gộp vào biểu tượng Chrome. Cách chữa trên máy này là một luật cửa sổ của KWin, nhóm `doc-lab-cua-so` trong `~/.config/kwinrulesrc`: cửa sổ có lớp khớp `com\.google\.[Cc]hrome` và tiêu đề khớp `DOC\.LAB$` thì bị ép `desktopfile=doc-lab` (`desktopfilerule=2`). Ghi bằng `kwriteconfig6 --file kwinrulesrc --group doc-lab-cua-so --key …`, rồi `qdbus-qt6 org.kde.KWin /KWin reconfigure`. Vì luật dựa vào tiêu đề, mọi cửa sổ của app phải giữ tiêu đề kết thúc bằng `DOC.LAB`. Mục `applications:doc-lab.desktop` đã được ghim vào thanh tác vụ. Kiểm: `qdbus-qt6 org.kde.KWin /KWin getWindowInfo <mã cửa sổ>` phải ra `desktopFile: doc-lab`.
- MCP `doc-lab`: Claude Code, hai hồ sơ `~/.claude` và `~/.claude-horus` (scope user), dòng lệnh `~/.local/bin/doc-lab mcp`. Kiểm bằng `claude mcp get doc-lab` cho từng hồ sơ; không dùng `claude mcp list`.
- Skill `doc-lab`: `~/.claude/skills/doc-lab/SKILL.md`, bản sao của `skill/doc-lab/SKILL.md`. Thư mục skills của hồ sơ Horus là một lối tắt trỏ về thư mục đó, nên cả hai hồ sơ dùng chung một file.
- Dữ liệu app: `~/DataRam/doc-lab/` (`state.json`, `server.log`, `app.log`).
- Hồ sơ Chrome của cửa sổ app: `~/.var/app/com.google.Chrome/data/doc-lab-app/`.

Gỡ: `doc-lab stop`, `claude mcp remove doc-lab -s user` cho từng hồ sơ, rồi xoá các file trên.

Chưa làm: đăng ký cho Codex và các AI khác, đưa app vào gói `bo-cai` của kho kinh nghiệm.

## Skill quy trình

`skill/spec-truoc-plan-sau/SKILL.md` viết ngày 2026-12-05 từ danh sách "Đã chốt" của việc "Quy trình làm việc và app DOC.LAB" (câu 1, 2 và 7). Theo câu trả lời của chủ dự án cho vòng 7 (câu 22 và 23), nó được cài cho mọi dự án trên máy: `~/.claude/skills/spec-truoc-plan-sau/SKILL.md` là bản sao của file này, hai hồ sơ Claude dùng chung. Sửa file nguồn xong thì chép lại sang đó. Skill không nhắc tới bộ game-brief: chủ dự án dặn không nối bộ đó vào và sẽ đưa cấu trúc mới sau.

Thử skill bằng agent mới, mỗi agent một tình huống, trên dự án giả có sẵn một spec đã duyệt: việc nhỏ, việc có thể là tính năng mới, câu trả lời "bổ sung" mà đụng dòng lõi, khởi động dự án, lập plan, dự án game, và một lượt chỉ đưa phần mô tả để xem nó có gọi skill đúng lúc không. Các dự án giả gọi công cụ qua một lệnh bọc đặt `DOCLAB_DATA`, `DOCLAB_ROOTS` và `DOCLAB_PORT` riêng, để app thật không thấy chúng. Mỗi agent trả về tin nó sẽ gửi chủ dự án, file đã đổi, và nhật ký những câu trong skill nó phải đoán nghĩa.

## Git

Remote `origin` là repo công khai `SlaMakeGameNoCode/HtmlReportTool` trên GitHub, đi qua bí danh SSH `github-htmlreporttool` (khoá deploy riêng của repo này trong `~/.ssh/config`). Thư mục `docs/` nằm trong `.gitignore`: nó chứa các trang trao đổi có lời và ảnh của chủ dự án, chưa đưa lên repo công khai cho tới khi chủ dự án quyết. Stage theo đường dẫn, không `git add -A`.
