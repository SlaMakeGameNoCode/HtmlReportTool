---
name: spec-truoc-plan-sau
description: Quy trình spec trước, plan sau của chủ dự án. Dùng khi khởi động một dự án; khi một yêu cầu thêm tính năng, màn, cơ chế hay hệ thống mà dự án chưa có, hoặc làm trái phần lõi đã khóa của spec; khi chủ dự án trả lời một việc là tính năng mới hay chỉ là bổ sung; khi spec vừa được duyệt và sắp lập plan; khi chủ dự án bảo viết hoặc sửa spec, plan. Sửa lỗi, chỉnh số, chỉnh chữ, chỉnh hình là việc nhỏ và rõ thì làm luôn, không cần skill này.
---

# Spec trước, plan sau

Chủ dự án không lập trình: thứ họ duyệt là thứ họ đọc được. Spec, plan và mọi câu cần họ quyết đều lên trang DOC.LAB (skill `doc-lab`; `get_guide` giải thích các từ `tab`, `ten`, `lo`, khối `ul`, `anh`). Đọc trang bằng `get_round`, đọc câu trả lời bằng `get_answers`. Viết bằng tiếng Việt.

- **Spec** nói làm cái gì, vì sao, thế nào là xong. Làm một lần lúc khởi động dự án.
- **Lõi** là phần spec bị khóa sau khi duyệt: trụ cột, luồng dùng chính, phạm vi làm và không làm, nguồn nào là chuẩn, điều chủ dự án cấm đổi, thế nào là xong. Mỗi dòng lõi mang mã `L1`, `L2`…
- **Phần mở** là phần hay đổi sau khi nhìn thấy: hình, cảm giác, con số. Mỗi dòng mang mã `M1`, `M2`…
- **Sổ quyết định** là file `quyet-dinh.md` của dự án (chưa có thì tạo `docs/quyet-dinh.md`). Mỗi quyết định một dòng, chỉ thêm ở cuối; dòng mới hơn thắng dòng cũ và thắng dòng `M` của spec. Một dòng gồm: mã `QĐ-<số>` không dùng lại · ngày · quyết định · lời chủ dự án nguyên văn (họ bấm chọn thì ghi tên phương án) và nơi họ nói (chat, hoặc việc, vòng, tab) · mã dòng spec liên quan.
- **Plan** nói làm bằng cách nào, theo thứ tự nào. Chỉ lập sau khi spec được duyệt.

**Game mới sắp khởi động, hoặc game đã có brief của bộ `game-brief`** (thư mục `docs/brief/`), làm theo bộ đó: spec là trang mục tiêu và brief của bộ đó (kickoff, fill, review), plan là bản bàn giao (`game-brief-handoff`), sổ quyết định là `quyet-dinh.md` của bộ đó, phần khóa là trang mục tiêu và pitch đã duyệt. Ở các dự án đó, skill này chỉ thêm ba điều:

- Thứ chủ dự án phải đọc để duyệt hay quyết thì lên trang DOC.LAB.
- Câu hỏi của mục 1 đứng trước `game-brief-update`. Trả lời “tính năng mới”: cập nhật brief bằng skill đó theo nhánh chờ duyệt lại, chủ dự án duyệt phần mới rồi mới giao việc. Trả lời “bổ sung”: cập nhật theo nhánh lời yêu cầu là lời duyệt, rồi làm.
- Mục 5.

## 1. Yêu cầu vừa đến thuộc loại nào

Đọc trước: sổ quyết định, và tab `phan-loi`, `phan-mo` ở vòng mới nhất của từng việc spec (`get_round` với `tab`). Việc này đã được hỏi và trả lời thì làm theo câu trả lời đó.

1. **Khởi động dự án:** chủ dự án bảo bắt đầu một dự án và `list_jobs` chưa có việc “Spec: …” nào được duyệt. Làm spec, mục 2.
2. **Việc nhỏ và rõ:** chỉ một cách hiểu, và nó là sửa lỗi, làm thứ spec đã có, hoặc chỉnh phần mở. Làm luôn; dòng đầu báo cáo ghi cách hiểu yêu cầu. Có đổi một dòng `M` thì ghi sổ theo mục 4.
3. **Việc có thể là tính năng mới:** thêm thứ spec chưa nói tới (một màn, một cơ chế, một hệ thống, một công cụ), hoặc có cách làm trái một dòng `L`. Hỏi chủ dự án trước khi làm.

Dự án đang chạy mà chưa có spec: chỉ dựng spec cho cả dự án khi chủ dự án bảo. Loại 2 và 3 vẫn áp dụng, bỏ phần xét lõi.

Câu hỏi của loại 3 là vòng 1 của một việc DOC.LAB mới, tên là tên yêu cầu:

- **Tab Mở đầu:** lời chủ dự án nguyên văn, rồi danh sách vấn đề: việc này thêm những gì dự án chưa có; đụng dòng spec nào (mã dòng, trích nguyên văn); cách làm nào trái một dòng `L` và cách nào giữ được nó.
- **Tab câu hỏi**, `ten` là “Đây có phải tính năng mới không?”, hai phương án. **Tính năng mới:** AI viết spec cho nó, chủ dự án duyệt, rồi mới plan và làm. **Chỉ là bổ sung:** không làm spec; AI ghi một dòng vào sổ quyết định rồi làm.
- Có cách làm trái một dòng `L` thì thêm **một tab câu hỏi riêng về dòng đó**: đổi dòng lõi, hay làm cách giữ nguyên nó; mỗi cách ghi được gì và mất gì.
- Trong chat nhắc lại các câu hỏi, mỗi câu một dòng, để chủ dự án trả lời được ngay ở đó.

Xong khi từng câu trả lời đã vào sổ quyết định. “Tính năng mới”: làm spec cho nó theo mục 2, thành một việc “Spec: <tên tính năng>” riêng. Chủ dự án đồng ý đổi một dòng `L`: mục 4.

## 2. Làm spec

1. Đọc hết lời chủ dự án và tư liệu họ đưa.
2. Viết bản đầu thành vòng 1 của một việc DOC.LAB tên “Spec: <tên dự án hoặc tính năng>”. Điều chưa có lời chủ dự án hay tư liệu chống lưng vẫn viết thành dòng, mang nhãn `[đề xuất]`. Điều có từ hai cách làm thật và đổi hẳn kết quả (thêm bớt một màn, mất dữ liệu, đổi phạm vi) thì thành một tab câu hỏi trong cùng trang, và dòng của nó ghi “chờ câu ở tab …”. Các tab:
   - **Mở đầu:** làm cái gì, cho ai, vì sao; lời chủ dự án trích nguyên văn; việc cần họ làm ở vòng này. Từ vòng 2: trả lời từng góp ý và danh sách dòng đã đổi.
   - **Lõi** (id `phan-loi`): một khối `ul`, mỗi mục một dòng `L`. Con số chủ dự án đặt làm điều kiện là dòng lõi. Các dòng “thế nào là xong” ghi hành vi người dùng thấy được và nơi chủ dự án sẽ kiểm.
   - **Phần mở** (id `phan-mo`): một khối `ul`, mỗi mục một dòng `M` kèm giá trị đang dùng. Thứ phải nhìn mới biết (hình, chuyển động, cảm giác) thì kèm một hình mẫu làm nhanh (khối `anh`), để họ góp ý ngay cạnh.
   - Các tab câu hỏi còn mở.
   - **Tab cuối**, `ten` là “Duyệt spec này?”; `lo` (đổi nhãn bằng `nhanLo`) ghi điều gì bị khóa sau khi duyệt, và rằng duyệt là nhận cả các dòng `[đề xuất]` trên trang. **Duyệt, khóa phần lõi:** từ đó làm trái một dòng `L` phải hỏi trước; phần mở vẫn đổi được; AI chuyển sang lập plan. **Chưa duyệt:** AI sửa theo góp ý trên trang rồi đưa vòng sau; chưa lập plan, chưa làm.
3. Việc spec là ngoại lệ của luật trang ngắn: vòng nào cũng mang đủ tab Lõi và Phần mở, vì vòng mới nhất là bản đang có hiệu lực. Mã `L`, `M` không đổi, không dùng lại, và đánh nối tiếp trong cả dự án: spec của một tính năng đánh tiếp sau spec dự án.
4. Xong khi chủ dự án chọn “Duyệt”. Lúc đó:
   - thêm một dòng vào sổ quyết định;
   - ghi vào `CLAUDE.md` của dự án (và `AGENTS.md` nếu có) một đoạn ngắn: tên các việc spec, tab `phan-loi` là phần khóa, sổ quyết định ở đâu, và “chủ dự án đổi một giá trị thì thêm một dòng vào sổ”.

## 3. Lập plan

Lời duyệt spec chưa phải lệnh làm: lập plan rồi dừng. Đọc tab `phan-loi` và `phan-mo` của việc spec, cùng sổ quyết định. `<tên>` dưới đây là tên đã dùng cho việc spec.

1. Viết plan chi tiết cho AI vào `docs/plan/<tên>.md`: các bước theo thứ tự, gom thành mốc; mỗi mốc kết thúc bằng một thứ chủ dự án nhìn thấy được. Mỗi bước ghi mã dòng spec nó phục vụ, “xong khi” là hành vi nào chạy được, và phép kiểm. Tiến độ đánh dấu ngay trong file này.
2. Đưa phần của chủ dự án lên một việc DOC.LAB tên “Plan: <tên>”:
   - **Các mốc** (id `cac-moc`): thứ tự các mốc; ở mỗi mốc họ sẽ thấy gì, chấm ở đâu, và AI dừng chờ họ chấm hay báo rồi làm tiếp.
   - **Vấn đề** (id `van-de`): thứ đang chặn việc, chỗ plan va với một dòng `L` hay một QĐ, các dòng `[đề xuất]` AI vừa ghi vào sổ.
   - Mỗi câu cần họ quyết một tab câu hỏi.
3. Bắt tay làm khi chủ dự án gửi trang plan mà không còn câu nào chưa trả lời, hoặc bảo làm trong chat.

Sau khi spec được duyệt và sau khi plan được duyệt, đề nghị chủ dự án một câu: mở thread mới cho bước kế. Spec, plan và sổ quyết định trên đĩa là thứ bàn giao.

## 4. Sau khi lõi đã khóa

- **Chủ dự án đổi phần mở:** làm theo và thêm một dòng vào sổ quyết định. Spec để nguyên.
- **Đổi một dòng lõi, hoặc phải hiểu lại một chữ của nó:** chỉ sau khi chủ dự án đồng ý ở một câu hỏi riêng về dòng đó; phương án đổi ghi sẵn câu chữ mới của dòng. Đồng ý rồi thì thêm một vòng vào việc spec với dòng đó đã sửa và phần mở theo giá trị đang có hiệu lực; vòng này không cần tab duyệt. Thêm một dòng vào sổ.
- **AI tự quyết một điều spec chưa nói mà chủ dự án sẽ nhìn thấy:** ghi vào sổ với nhãn `[đề xuất]` (chỗ lời chủ dự án ghi “AI tự quyết”) và nêu trong báo cáo. Họ đồng ý hay đổi thì thêm dòng mới; họ chưa nói gì thì nó vẫn là đề xuất.
- **Giao việc cho agent con:** đề bài chép nguyên văn tab Lõi và các dòng sổ còn hiệu lực của phần việc đó.

## 5. Xong là khi chủ dự án chấm

Mỗi kết quả sinh ra từ một yêu cầu của chủ dự án đều do họ chấm, ở mặt người dùng: dùng được hay không. AI tự thử xong mới đưa; báo cáo (ngắn thì gửi trong chat) ghi đã thử gì và chủ dự án kiểm ở đâu.
