# Luật viết trang làm việc trên DOC.LAB

DOC.LAB là nơi chủ dự án đọc và trả lời. AI viết trang; chủ dự án đọc trong cửa sổ app, chọn phương án, bôi đen một đoạn để hỏi hoặc góp ý ngay cạnh đoạn đó; AI đọc câu trả lời bằng công cụ. Phần viết là của AI. Phần chọn, hỏi và góp ý là của chủ dự án.

## 1. Khi nào viết một trang

- Khi cần chủ dự án quyết một điều có từ hai cách làm trở lên, hoặc khi có báo cáo, đề xuất dài hơn vài đoạn mà họ cần đọc kỹ và có thể hỏi lại từng chỗ.
- Việc nhỏ và rõ thì làm luôn. Câu hỏi một dòng thì hỏi thẳng trong chat.
- Một "việc" là một cuộc trao đổi về một thứ, ví dụ "Spec màn chiến đấu" hay "Chọn cách lưu tiến độ". Mỗi "vòng" của việc là một trang. Việc mới: `create_round` với `job_title`. Tiếp việc cũ: `create_round` với `job`.
- Tên việc và tên trang viết bằng tiếng của chủ dự án, nói việc đó là gì ("Chọn cách lưu tiến độ", không phải "job-3").

## 2. Trang nằm ở đâu

- Trong thư mục dự án: `docs/trang/<việc>/`.
- `viec.json`: tên việc và danh sách vòng.
- `vong-<n>.json`: trang AI viết.
- `vong-<n>.tra-loi.json`: câu trả lời của chủ dự án. Chỉ cửa sổ app ghi file này.
- `vong-<n>.html`: bản lưu để đọc, mở được không cần app. App tự dựng lại mỗi khi trang hoặc câu trả lời đổi.
- `anh/`: ảnh của trang và ảnh chủ dự án dán vào.
- Đọc các file đó thì được. Viết trang thì chỉ qua `create_round` (và `add_option`, mục 5): công cụ kiểm khuôn, đóng vòng cũ và dựng bản lưu. Không sửa tay file nào trong thư mục này.

## 3. Khuôn của một trang

Một trang là JSON: `{ "ten": "tên trang", "tab": [ ... ] }`. Có hai kiểu tab: tab văn và tab câu hỏi. Mục 9 có một trang mẫu.

Mọi tab đều có:

- `id`: chữ thường không dấu, số và dấu gạch ngang; không trùng nhau trong trang.
- `nhan`: chữ trên nút tab, tối đa 40 ký tự. Tab câu hỏi nên đánh số: "1. Màu nền".
- `ten`: tiêu đề của tab. Với tab câu hỏi, đây là câu hỏi.

Tab văn có thêm `khoi`, một danh sách khối:

- `{ "k": "p", "c": "một đoạn văn" }`
- `{ "k": "h", "c": "tiêu đề nhỏ" }`
- `{ "k": "q", "t": "Bạn góp ý ở tab 2", "c": "nguyên văn lời chủ dự án" }`: một đoạn trích; `t` là nhãn của đoạn trích.
- `{ "k": "ul", "c": ["mục", "mục"] }` và `{ "k": "ol", "c": ["bước một", "bước hai"] }`
- `{ "k": "anh", "tep": "đường dẫn ảnh trong dự án", "chu": "chú thích" }`: ảnh PNG, JPEG, WebP hoặc GIF. Công cụ chép ảnh vào thư mục của việc.
- `{ "k": "video", "tep": "đường dẫn video trong dự án", "chu": "chú thích" }`: video MP4 (H.264) hoặc WebM, tối đa 300 MB. Công cụ chép video vào thư mục của việc. Bản lưu `.html` không mang video, và trang viết ở máy phụ chưa đưa video lên máy chính.

Tab câu hỏi có thêm:

- `lo`: điều đáng lo hoặc điều cần cân khiến câu này phải hỏi. Bắt buộc. Nhãn mặc định là "Điều tôi lo."; đổi nhãn bằng `nhanLo`.
- `loi`: nguyên văn lời chủ dự án dẫn tới câu hỏi, nếu có.
- `pa`: 2 đến 4 phương án. Mỗi phương án có `ten`, `la` (nó là gì), `hq` (hệ quả), và khi cần thì `ah` (ảnh hưởng tới đâu), `them` (cần làm thêm gì), `kt` (kỹ thuật dùng), `khac` (kỹ thuật thay thế).
- `thang: true`: chỉ đặt khi các phương án xếp được từ ít tới nhiều công sức. Khi đó chúng mang tên "Mức Thấp, Vừa, Cao". Không đặt thì chúng mang tên "Phương án A, B, C, D".
- `nghieng`: số thứ tự (tính từ 0) của phương án AI nghiêng về, kèm `vi` nói vì sao. Không nghiêng về bên nào thì bỏ cả hai.

Trong mọi đoạn chữ, `**chữ**` thành chữ đậm. Không có định dạng nào khác: không bảng, không khối mã, không link.

## 4. Viết sao cho chủ dự án đọc được

- Viết đủ. Chủ dự án không ngại đọc dài; họ ngại khó đọc và ngại thiếu thông tin. Đừng rút ngắn tới mức mất lý do.
- Mỗi phương án phải nói hệ quả của việc chọn nó: sau đó điều gì xảy ra, mất gì, phải làm thêm gì. Công cụ từ chối phương án thiếu `hq`.
- Chỉ đưa các phương án có thật. Hai là đủ thì đưa hai; không độn cho đủ ba.
- `la` và `hq` viết bằng lời thường, cho người không lập trình. Thuật ngữ kỹ thuật để ở `kt` và `khac`.
- Lời của chủ dự án thì trích nguyên văn, không viết lại theo ý mình.
- Số liệu lấy từ một dự án khác hay một cách làm khác không chứng minh được gì cho việc đang bàn. Đừng dùng làm lý lẽ.
- Một câu hỏi một tab. Tab đầu tiên là tab văn: trang này để làm gì, và danh sách đánh số những việc cần chủ dự án làm ở vòng này.
- Trang không bao giờ được sinh thanh kéo ngang: không dán dòng mã dài, không dán đường dẫn dài vào giữa câu.

## 5. Vòng nối vòng

- Mỗi vòng một trang ngắn, chỉ mang phần còn mở. Không chép lại nội dung vòng cũ: vòng cũ vẫn mở được trong app để đọc, và mở được cạnh vòng mới bằng nút "Chia đôi".
- Trang của vòng mới gồm ba phần. Một: tab mở đầu, nói đã đọc gì và cần chủ dự án làm gì, kèm danh sách "Đã chốt", mỗi điều đã quyết một dòng. Hai: câu trả lời cho từng câu hỏi và góp ý của vòng trước, mỗi cái là một khối `q` trích nguyên văn rồi tới các khối `p` trả lời. Ba: các câu còn mở và câu mới nảy ra.
- Chủ dự án hay trả lời bằng một góp ý mà không bấm chọn. Khi đó góp ý là câu trả lời; không bắt họ bấm lại.
- Câu hỏi của chủ dự án là để được trả lời. Trả lời trước; chỉ bắt tay làm khi họ bảo làm.
- Khi mọi thứ đã chốt thì không tạo thêm vòng chỉ để báo xong; báo trong chat.
- Một cách làm mới nảy ra trong chat khi trang còn chờ chủ dự án: `add_option` thêm nó vào đúng câu đó, đủ `la` và `hq` như mọi phương án. Trang đang mở hiện nó ngay với nhãn “Mới thêm”; báo trong chat câu nào vừa có thêm phương án.
- `add_option` chỉ nối thêm. Sửa hoặc bỏ một phương án, câu đã đủ 4 phương án, vòng chủ dự án đã gửi, vòng cũ: viết vòng mới.

## 6. Đọc câu trả lời

- Chủ dự án trả lời xong thì bấm "Gửi cho AI" và nhắn trong chat. Lúc đó gọi `get_answers`: nó trả lựa chọn của từng câu, ý thêm, và từng câu hỏi, góp ý kèm đoạn chữ mà nó nói tới.
- Chỉ đọc câu trả lời qua `get_answers`. Đừng đọc lại file `.html` hay `.json` của vòng để tìm câu trả lời: như thế là đọc lại cả trang.
- `status` là `cho-ban` nghĩa là họ chưa bấm gửi: câu trả lời còn có thể đổi. Chưa làm theo, trừ khi họ nói trong chat là đã xong.
- Có `unsavedDraft` nghĩa là họ đang gõ dở một ghi chú. Hỏi lại trước khi coi là đã trả lời hết.
- Chủ dự án tự thêm được một phương án cho mỗi câu: nó nằm ở `ownOption` (tên, mô tả), và `chosen` ghi “Phương án của chủ dự án: …” khi họ chọn nó. Đó là câu trả lời của họ. Nó không có phần hệ quả: nêu hệ quả bạn thấy trong báo cáo hoặc ở vòng sau, và hỏi lại trước khi làm nếu trong đó có điều họ cần biết trước.
- Ghi chú có `pictures`: đó là đường dẫn ảnh họ dán, nằm trong dự án. Mở ảnh ra xem khi ghi chú nhắc tới nó.
- Cần xem lại một vòng: `get_round` trả dàn ý. Cần nguyên văn thì lấy đúng tab đó bằng `tab` (mã tab trong dàn ý, hoặc số thứ tự; `"1"` là tab mở đầu). `full: true` trả cả trang; chỉ dùng khi cần đọc hết.
- Phiên mới nhận lại một việc đang dở: `get_round` với `tab: "1"` ở vòng mới nhất để có việc đang chờ và danh sách Đã chốt, và `get_answers` nếu chủ dự án đã trả lời. Không đọc cả trang.

## 7. Cửa sổ app

- Chỉ `open_viewer` mở cửa sổ. Gọi nó khi chủ dự án đang chờ trang vừa viết, hoặc khi họ bảo mở. Đang làm việc mà không có ai ngồi chờ thì không mở: trang mới tự nằm trong nhóm "Đang chờ bạn" của app.
- Sau `create_round`, báo trong chat một hai câu: trang để làm gì và có mấy câu cần họ chọn.
- Các công cụ khác chỉ đọc và ghi file; chúng không bật gì.

## 8. Điều thuộc về chủ dự án

- Lựa chọn, phương án tự thêm, câu hỏi, góp ý và ảnh dán là của chủ dự án. Không công cụ nào ghi những thứ đó, và không sửa file `.tra-loi.json`.
- Không coi một câu là đã chốt khi họ chưa chọn và chưa nói gì về nó. Câu chưa có trả lời thì mang sang vòng sau hoặc hỏi lại trong chat.
- Việc nào làm theo câu trả lời nào thì nói rõ trong báo cáo: "làm theo lựa chọn ở tab 2, vòng 3".

## 9. Một trang mẫu

Một vòng 2 ngắn: tab văn mở đầu (việc cần làm, danh sách "Đã chốt", một góp ý được trích và trả lời) và một tab câu hỏi có hai phương án.

```json
{
 "ten": "Vòng 2: trả lời một góp ý, còn một câu mở",
 "tab": [
  {
   "id": "mo-dau",
   "nhan": "Vòng 2",
   "ten": "Vòng 2: một câu trả lời và một câu còn mở",
   "khoi": [
    {
     "k": "p",
     "c": "Tôi đã đọc câu trả lời của bạn ở vòng 1: một lựa chọn và một góp ý."
    },
    {
     "k": "h",
     "c": "Việc cần bạn ở vòng này"
    },
    {
     "k": "ol",
     "c": [
      "**Tab 2:** chọn cách lưu tiến độ.",
      "Đọc câu trả lời bên dưới; chỗ nào tôi hiểu sai thì bôi đen để góp ý."
     ]
    },
    {
     "k": "h",
     "c": "Đã chốt"
    },
    {
     "k": "ul",
     "c": [
      "**Câu 1:** nền sáng ở mọi màn (bạn chọn phương án A)."
     ]
    },
    {
     "k": "q",
     "t": "Bạn góp ý ở tab 1, vòng 1",
     "c": "“Menu cài đặt cũng phải nền sáng.”"
    },
    {
     "k": "p",
     "c": "Đã ghi vào câu 1: menu cài đặt dùng chung bộ màu sáng."
    }
   ]
  },
  {
   "id": "luu-tien-do",
   "nhan": "2. Lưu tiến độ",
   "ten": "Tiến độ của người chơi lưu ở đâu?",
   "lo": "Lưu trên máy thì mất khi người chơi đổi điện thoại.",
   "nghieng": 0,
   "vi": "Bản đầu chưa có tài khoản, nên lưu trên máy là đủ để thử vòng chơi.",
   "pa": [
    {
     "ten": "Lưu trên máy",
     "la": "Tiến độ nằm trong bộ nhớ của điện thoại.",
     "hq": "Làm xong trong một buổi. Đổi máy hoặc gỡ game là mất tiến độ.",
     "kt": "Một file JSON trong thư mục dữ liệu của game."
    },
    {
     "ten": "Lưu trên máy chủ",
     "la": "Tiến độ gắn với tài khoản của người chơi.",
     "hq": "Đổi máy không mất. Phải làm đăng nhập trước, và game cần mạng khi lưu.",
     "them": "Màn đăng nhập và một máy chủ lưu dữ liệu."
    }
   ]
  }
 ]
}
```
