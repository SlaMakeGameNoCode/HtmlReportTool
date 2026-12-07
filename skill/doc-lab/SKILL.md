---
name: doc-lab
description: Trang làm việc DOC.LAB cho chủ dự án, qua công cụ doc-lab: đưa câu hỏi cần họ quyết (2 đến 4 phương án, mỗi phương án kèm hệ quả), báo cáo, spec hoặc plan lên một trang để họ chọn, hỏi và góp ý ngay cạnh đoạn chữ, rồi đọc câu trả lời của họ. Dùng khi sắp hỏi chủ dự án một quyết định có từ hai cách làm, khi sắp đưa họ một bản viết dài hơn vài đoạn, khi họ nhắn đã trả lời xong trên DOC.LAB, hoặc khi họ nhắc DOC.LAB ("mở doc lab", "đưa lên trang", "đọc câu trả lời của tôi").
---

# DOC.LAB: trang làm việc cho chủ dự án

Trang là nơi chủ dự án đọc, chọn và góp ý; chat chỉ mang lời báo ngắn. Luật viết trang và khuôn JSON nằm trong app, đọc bằng `get_guide`; file này ghi trình tự một phiên và cách gỡ lỗi. Viết trang và trả lời bằng tiếng Việt.

Công cụ đến qua MCP `doc-lab`. Phiên không có MCP đó thì gọi cùng công cụ bằng lệnh `doc-lab goi <tên công cụ> '<tham số JSON>'`; `doc-lab goi` liệt kê công cụ.

Cài, cập nhật, gỡ app, hoặc đặt link đọc từ xa cố định: lệnh `doc-lab cai-dat` (`--help` liệt kê cách dùng).

## Trình tự một phiên

1. `get_guide` một lần mỗi phiên. Mọi công cụ nhận `project` là đường dẫn tuyệt đối của thư mục dự án.
2. `list_jobs`: việc sắp trao đổi đã có chưa. Có rồi thì vòng mới dùng `job`; chưa có thì `job_title`. Xong bước này khi biết chắc trang sắp viết thuộc việc nào.
3. Tiếp một việc cũ: `get_answers` trước khi viết. Xong khi mỗi lựa chọn, câu hỏi và góp ý của chủ dự án ở vòng trước đã có chỗ trong trang mới: một câu trả lời, một dòng "Đã chốt", hoặc một câu còn mở.
4. Viết trang. Trang ngắn thì đưa thẳng qua `content`; trang dài thì viết ra một file JSON tạm của phiên rồi đưa qua `content_file`. Gọi `create_round`. Công cụ từ chối thì sửa đúng chỗ lời báo nêu rồi gọi lại. Xong khi công cụ trả về `round`.
5. Báo trong chat: trang để làm gì và có mấy câu cần chọn. Chủ dự án đang chờ trang thì `open_viewer`. Họ không ngồi ở máy (dùng điện thoại, máy khác) thì chạy lệnh `doc-lab xa` và gửi họ link nó in ra thay cho `open_viewer`; link mang khoá, chỉ gửi trong chat với chủ dự án.
6. Họ nhắn đã trả lời: `get_answers`. `status` là `cho-ai` thì làm theo; là `cho-ban` thì hỏi họ đã trả lời xong chưa. Trong báo cáo, mỗi việc đã làm ghi rõ làm theo câu trả lời nào. Lời nhắn nêu "phần của máy <tên>" là việc của AI ở máy đó: máy này không mang tên ấy thì nói lại với chủ dự án như vậy, không tìm đọc trang ấy (máy phụ xem tên mình ở `status.viewer.mainMachine.thisMachine`; ở máy chính thì tên nào cũng là máy khác).
7. Trước khi báo xong phiên: `status`. `viewer.windows` hoặc `viewer.pageWindows` lớn hơn 0 thì để nguyên và ghi trong báo cáo là DOC.LAB còn mở. `viewer.remote.on` là true thì cũng để nguyên: chủ dự án đọc từ xa qua link đó. Cả ba đều không thì chạy `doc-lab stop` thành một lệnh riêng nếu `viewer.running` là true.

Lựa chọn, câu hỏi, góp ý và ảnh dán là của chủ dự án: AI viết trang rồi chờ họ.

## Trên máy phụ

`status` trả `viewer.mainMachine` thì máy này là máy phụ: DOC.LAB chạy ở một máy khác của chủ dự án (máy chính), ở đây không có cửa sổ và máy chủ. Trình tự trên giữ nguyên, với ba điều khác:

- Kết quả của công cụ ghi và của `get_answers` có `mainMachine`. `synced: false` nghĩa là trang mới chỉ nằm trong thư mục dự án ở đây, hoặc câu trả lời là bản lấy về lần trước: báo chủ dự án điều `note` nói, kèm nguyên câu hay lệnh trong đó.
- Chủ dự án đọc và trả lời ở máy chính, hoặc qua link đọc từ xa của máy chính; link đó do AI ở máy chính đưa, lệnh `doc-lab xa` không chạy ở đây. `open_viewer` mở trang qua link đó khi nó đang bật, không thì `note` nói họ làm được gì.
- Trước khi báo xong phiên: `status.notOnMainMachineYet` còn việc thì chạy `doc-lab gui`, và ghi vào báo cáo việc nào vẫn chưa lên.

Máy phụ chạy Windows: công cụ qua MCP dùng như trên. Gọi lệnh `doc-lab` thì khác hai điều:

- Gõ `doc-lab` mà máy báo không thấy lệnh: gọi `~/.local/bin/doc-lab` trong Git Bash, hoặc `& "$env:USERPROFILE\.local\bin\doc-lab.cmd"` trong PowerShell.
- `doc-lab goi <tên công cụ> '<tham số JSON>'` chỉ dùng trong Git Bash, với đường dẫn viết bằng `/` (`C:/Users/...`). Trong PowerShell và cmd: ghi tham số ra một file JSON rồi gọi `doc-lab goi <tên công cụ> --tep <file>`.

## Gỡ lỗi

Lời báo của công cụ viết bằng tiếng Anh và nêu luôn cách sửa; phần lớn chỉ cần làm theo. Năm trường hợp cần việc ngoài lời gọi công cụ:

- Chủ dự án báo link mở từ xa không vào được: chạy `doc-lab xa`. Nó bật lại máy chủ nếu máy chủ đã tắt và in link đang dùng; máy có địa chỉ cố định thì đó vẫn là link cũ, máy không có thì là link mới, gửi lại cho họ.
- "is outside the folders DOC.LAB may use": dự án nằm ngoài các thư mục được phép (`status` liệt kê ở `mayUse`). Báo chủ dự án và đề nghị thêm thư mục đó bằng `doc-lab cai-dat --thu-muc <thư mục>`; rồi làm theo dòng `lưu ý` về khởi động lại máy chủ và mở phiên mới. Trên máy phụ lệnh đó là `doc-lab cai-dat noi <tên máy chính> --thu-muc <thư mục>` (tên máy chính ở `status.viewer.mainMachine.name`), rồi mở phiên mới.
- "DOC.LAB did not start on port": cổng đang bị thứ khác dùng, hoặc Node không chạy được. Lời báo kèm lệnh bật tay; đưa nguyên lệnh đó cho chủ dự án. Các công cụ khác vẫn ghi trang bình thường khi cửa sổ chưa mở.
- "is being written by something else; try again": một tiến trình khác đang ghi cùng file. Gọi lại công cụ sau một giây.
- Cửa sổ báo "Mất nối với máy chủ", hoặc trang báo "Chưa lưu được": máy chủ của app đã tắt. `open_viewer` bật lại; trang tự lưu tiếp phần đang chờ. Trang và câu trả lời là file trong `docs/trang` của dự án nên không mất gì.
