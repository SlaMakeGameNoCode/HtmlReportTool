# DOC.LAB

Nơi chủ dự án đọc và trả lời. AI (Claude Code, Codex, opencode...) viết một trang gồm các tab chữ và các câu hỏi có phương án; chủ dự án mở cửa sổ app để đọc, chọn phương án, bôi đen một đoạn để hỏi hoặc góp ý ngay cạnh đoạn đó, dán ảnh; AI đọc lại câu trả lời bằng công cụ rồi làm tiếp hoặc viết vòng sau.

Trang và câu trả lời là file trong thư mục dự án. App không có AI riêng và không cần khoá API nào.

## Dùng

Nói với AI bằng lời, ví dụ: "đưa các phương án lên DOC.LAB cho tôi chọn", "tôi trả lời xong rồi, đọc đi". AI gọi các công cụ của MCP `doc-lab`, hoặc cùng các công cụ đó qua lệnh `doc-lab goi`. Công cụ làm việc thẳng trên file và không bật thứ gì; chỉ `open_viewer` mở cửa sổ.

Máy Linux có lệnh `doc-lab`:

```
doc-lab                      mở cửa sổ app
doc-lab <thư mục dự án>      mở app ở trang mới nhất của dự án đó
doc-lab --no-open            chỉ bật máy chủ
doc-lab status               xem trạng thái
doc-lab stop                 tắt máy chủ
doc-lab mcp                  máy chủ MCP qua stdio (dòng lệnh đăng ký với công cụ AI)
doc-lab goi <công cụ> ...    gọi một công cụ từ dòng lệnh; doc-lab goi liệt kê công cụ
```

Không ngồi ở máy đang chạy app thì chưa mở được cửa sổ app từ xa. Lúc đó AI dựng một bản chỉ để đọc của trang bằng `node cong-cu/trang-cho-chat.mjs <vong-<n>.json> <file .html>` rồi hiện nó trong khung chat (T3 Code: công cụ `html_render`); chủ dự án trả lời trong chat bằng số câu và tên phương án.

Hai skill đi kèm nằm trong `skill/`: `doc-lab` (trình tự một phiên dùng app) và `spec-truoc-plan-sau` (quy trình: spec trước, plan sau, và cách xếp loại một yêu cầu mới). Cài bằng cách chép thư mục của skill vào thư mục skill của công cụ AI.

Máy không có lệnh đó: `open_viewer` tự bật máy chủ và mở trang `http://127.0.0.1:8161/` trong trình duyệt mặc định. Mở tay: `node <thư mục app>/app/server.mjs`, rồi mở địa chỉ trên. Máy chủ tự thoát sau 20 phút không còn cửa sổ nào mở và không có yêu cầu nào.

Trong cửa sổ app:

- Cột trái là danh mục. "Theo dự án": dự án, rồi việc, rồi các vòng, vòng mới nhất ở trên. "Mới nhất": một danh sách, trang vừa đổi ở trên, có ô lọc theo dự án khi có từ hai dự án. Trang đang chờ chủ dự án được ghim ở nhóm "Đang chờ bạn". Ô tìm tìm theo tên việc, tên trang và tên dự án, không cần gõ dấu.
- Bấm một dòng thì trang mở ở ô bên phải. "Chia đôi" mở hai trang cạnh nhau; trang bấm tiếp theo mở ở ô đang dùng (ô có gạch xanh), bấm vào ô nào thì ô đó thành ô đang dùng.
- "Cửa sổ riêng" tách trang ra một cửa sổ khác. Dòng của nó trong danh mục mang nhãn "Cửa sổ riêng" cho tới khi cửa sổ đó đóng.
- Kéo bằng chuột cũng làm được hai việc trên. Kéo một dòng của danh mục, hoặc tiêu đề của một ô, rồi thả vào nửa trái hay nửa phải của vùng trang: trang mở ở ô đó; thả vào nửa phải khi chưa chia thì app tự chia đôi; trang đang ở ô kia thì hai ô đổi trang cho nhau. Kéo ra ngoài cửa sổ app rồi thả: trang mở ở cửa sổ riêng.

Trong một trang:

- Bấm "Chọn phương án này" để chọn, bấm lần nữa để bỏ chọn. Ô "Ý của bạn cho câu này" để ghi thêm.
- Bôi đen một đoạn chữ rồi bấm "Hỏi về đoạn này" hoặc "Góp ý đoạn này": ô gõ mở ở cột bên phải, ngang với đoạn đó. Ctrl+Enter để lưu. Cuối mỗi tab có hai nút để hỏi và góp ý chung cho cả tab.
- Dán ảnh vào ô gõ bằng Ctrl+V. Ảnh được thu nhỏ còn tối đa 1600 điểm ảnh cạnh dài và lưu thành file.
- Mọi thay đổi tự lưu. Trả lời xong thì bấm "Gửi cho AI", rồi nhắn AI trong chat; nút "Chép lời nhắn cho AI" chép sẵn một câu có đường dẫn file câu trả lời. Sửa sau khi gửi thì dấu đã gửi tự gỡ, cần bấm gửi lại.
- Việc có vòng mới thì các vòng cũ chỉ còn để đọc.

## Trang nằm ở đâu

```
<dự án>/docs/trang/<việc>/
  viec.json               tên việc và danh sách vòng
  vong-<n>.json           trang AI viết
  vong-<n>.tra-loi.json   câu trả lời của chủ dự án; chỉ cửa sổ app ghi
  vong-<n>.html           bản lưu để đọc, mở được không cần app
  anh/                    ảnh của trang và ảnh chủ dự án dán
```

Một trang HTML có sẵn (báo cáo, trang cũ) cũng đưa vào được bằng công cụ `add_html`: nó được chép thành `vong-<n>.html`, hiện nguyên như cũ và không nhận câu trả lời.

App nhớ các dự án đã có trang trong `state.json` của thư mục dữ liệu (`DOCLAB_DATA`; mặc định `~/DataRam/doc-lab`, máy không có `~/DataRam` thì `~/.doc-lab`). Dự án phải nằm trong các thư mục được phép (`DOCLAB_ROOTS`, cách nhau như `PATH`; mặc định là thư mục nhà, lệnh `doc-lab` đặt danh sách riêng của máy).

## Bên trong

- Node 20 trở lên, không gói ngoài. Giao diện là module ES thuần, không qua bước build.
- `app/store.mjs`, `app/trang.mjs`: mọi việc đọc và ghi file. Máy chủ của app, máy chủ MCP và dòng lệnh dùng chung hai file này. Ghi file theo kiểu ghi ra file tạm rồi đổi tên; file nào nhiều tiến trình cùng ghi thì có khoá.
- `app/tinh.mjs`: dựng bản lưu `.html` của từng vòng.
- `app/tools.mjs`: tám công cụ cho AI (`status`, `get_guide`, `list_jobs`, `create_round`, `add_html`, `get_answers`, `get_round`, `open_viewer`). `app/mcp.mjs` đưa chúng ra qua MCP, `app/cli.mjs` đưa ra qua dòng lệnh.
- `app/server.mjs`: máy chủ của cửa sổ app, cổng 8161 (`DOCLAB_PORT`).
- `ui/`: cửa sổ app (`index.html`, `app.js`, `style.css`) và trang làm việc (`trang.html`, `trang.js`, `trang.css`, `khoi.mjs`).
- `rules/doc-rules.md`: luật viết trang, AI đọc bằng `get_guide`.

Hai cửa sổ cùng mở một trang: cửa sổ ghi sau bị dừng lưu và hiện dòng báo, không ghi đè lên cửa sổ kia. Mọi cửa sổ của app dùng chung một đường nối sự kiện tới máy chủ.

## An toàn

- Máy chủ chỉ nghe ở `127.0.0.1`. Nó kiểm `Host`, `Origin`, `Sec-Fetch-Site` và một tiêu đề riêng, nên trang web khác mở trong cùng trình duyệt không gọi được nó.
- Nó chỉ đưa ra file nằm dưới `docs/trang` của dự án, không đưa file hay thư mục ẩn.
- Trang HTML lưu sẵn chạy trong khung bị chốt: mã trong đó không gọi được máy chủ của app, không tải được gì từ mạng và không đọc được dữ liệu của cửa sổ app.
- Không công cụ nào cho AI ghi câu trả lời của chủ dự án.

## Chưa có

- Nghiệm thu (chấm từng kết quả), video trong trang, bản tóm tắt trong chat.
- Sửa một trang đã tạo: muốn đổi nội dung thì viết vòng mới.
- Tìm trong nội dung trang; xoá việc hoặc trang từ trong app.
- Trên Windows và macOS chưa thử.
