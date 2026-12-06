# DOC.LAB: ghi chú cho người sửa app

Cách dùng app nằm ở `README.md`. File này ghi những gì người sửa mã cần biết thêm.

## Thư mục nguồn

```
app/ ui/ rules/ README.md   app
bin/doc-lab                 lệnh chạy trên Linux; không mang thiết lập của máy nào (thiết lập đến qua biến môi trường)
cai-dat.mjs                 bộ cài: sinh ra lệnh ~/.local/bin/doc-lab, mục menu, đăng ký với Claude Code, đọc từ xa qua Tailscale,
                            máy chính và máy phụ của "nhiều máy, một DOC.LAB"
skill/doc-lab/SKILL.md      skill cho AI; bản đã cài là bản sao của file này, do bộ cài chép
skill/spec-truoc-plan-sau/  skill quy trình: spec trước, plan sau, và cách xếp loại một yêu cầu mới
skill/cai-dat-doc-lab/      skill cho AI cài app giúp một người dùng; không cài sẵn vào mọi phiên
cong-cu/                    phép thử, các lệnh giả cho phép thử bộ cài (lenh-gia.mjs), và công cụ chụp ảnh giao diện
docs/trang/                 các trang của chính dự án này (cuộc trao đổi dẫn tới app)
docs/nghien-cuu/            nghiên cứu lúc mở đầu cuộc trao đổi
docs/trang-thu/             trang thử của ba vòng đầu, trước khi có app; app không dùng tới (xem docs/README.md)
PHAT-TRIEN.md               file này
```

## Thử

```
node cong-cu/thu.mjs           chạy cả tám bộ
node cong-cu/thu-kho.mjs       phần ghi file
node cong-cu/thu-may-chu.mjs   máy chủ, các chốt chặn, mở từ xa, công cụ qua dòng lệnh và MCP, lệnh doc-lab
node cong-cu/thu-trang.mjs     trang làm việc, trong Chrome không màn hình
node cong-cu/thu-cua-so.mjs    cửa sổ app, trong Chrome không màn hình
node cong-cu/thu-keo-tha.mjs   kéo thả trong cửa sổ app
node cong-cu/thu-man-hep.mjs   màn điện thoại 390 px, đi qua đường từ xa (một đường hầm giả tại máy); cần lệnh openssl
node cong-cu/thu-cai-dat.mjs   bộ cài và lệnh doc-lab, trên một máy giả (xem "Bộ cài và những gì nó ghi lên máy"); cần lệnh openssl
node cong-cu/thu-nhieu-may.mjs một máy chính và vài máy phụ giả trên cùng một máy (xem "Nhiều máy: máy chính và máy phụ"); chạy chừng một phút
node cong-cu/chup.mjs [thư mục ghi ảnh]
                               chụp ảnh giao diện trên một dự án giả, để nhìn lại sau khi sửa; ảnh 8 đến 10 là màn điện thoại,
                               ảnh 11 đến 14 là phương án AI thêm vào sau và phương án của chủ dự án, ở màn rộng và ở 390 px
node cong-cu/trang-cho-chat.mjs <vong-<n>.json> <file .html>
                               dựng bản chỉ để đọc của một trang cho khung chat của T3 Code (chưa có phép thử riêng)
```

Mọi bộ chạy trên dự án giả trong `~/DataRam/doc-lab-thu/`, cổng 8163 tới 8168 (bộ cài: 8170; bộ nhiều máy: 8171 tới 8179; cổng 8169 để dành cho lần thử tay), thư mục dữ liệu riêng. Không thử trên dự án thật và không dùng cổng 8161. Chrome không màn hình lấy ở `~/.t3/tools/chrome-headless-shell/`; máy khác thì đặt biến `DOCLAB_CHROME`.

Các phép thử thao tác như người dùng (bấm chuột, kéo chuột bôi đen, gõ phím, dán ảnh) rồi đọc file trong dự án giả để xem thứ vừa làm đã lưu đúng chưa. `ui/trang.js` và `ui/app.js` là module nên phép thử không đọc được biến bên trong; nó chỉ nhìn DOM và file.

Chưa có phép thử cho: gõ tiếng Việt qua bộ gõ của hệ điều hành, cửa sổ Chrome thật ở chế độ app, danh mục có hàng trăm trang, và cử chỉ thật của việc kéo một trang ra ngoài cửa sổ (Chrome không màn hình không có "ngoài cửa sổ"; phép thử chỉ phát lại chuỗi sự kiện bắt đầu kéo, rời cửa sổ, kết thúc kéo).

Phương án AI thêm vào trang đang mở (`add_option`) và phương án của chủ dự án được thử ở năm bộ, mỗi bộ một phần:

- `thu-kho.mjs`: lưu và lọc `rieng`, `chon` là `"rieng"`, file câu trả lời viết trước bản 0.2.0, bản cho AI đọc (`get_answers`), `addOption` và từng lời từ chối, tên hiển thị của phương án thêm, mã khối cũ giữ nguyên, file câu trả lời không bị đụng tới.
- `thu-may-chu.mjs`: công cụ qua dòng lệnh và qua MCP (chín công cụ), tin `doi` máy chủ phát cho file của vòng, bản lưu `.html` dựng lại, `soPA` và `daChon` trong mục lục, dàn ý của `get_round`.
- `thu-trang.mjs`: một trang đứng một mình, tự nối luồng sự kiện. Thêm, chọn, sửa, xoá, nạp lại, gửi phương án của mình. AI thêm phương án khi người đọc đang gõ trong một ô nằm dưới chỗ chèn (chữ, con trỏ và chỗ đứng của ô trên màn hình phải giữ nguyên), khi đang bôi đen một đoạn, khi trang mở ở hai cửa sổ; dấu "mới" trên nút tab; trang chỉ để đọc và bản lưu `.html`.
- `thu-cua-so.mjs`: trang nằm trong một ô của cửa sổ app, và trang ở cửa sổ riêng khi cửa sổ app còn mở: cả hai nhận phương án mới qua kênh chung, không mở đường nối riêng.
- `thu-man-hep.mjs`: màn 390 px qua đường hầm giả, luồng sự kiện bị giữ lại. Cửa sổ app hỏi lại mục lục rồi báo thay cho trang trong ô; một trang mở một mình ở trình duyệt khác thì tự hỏi lại máy chủ.

Phần đó chưa có phép thử cho: trình duyệt không có scroll anchoring chạy thật (Safari của iOS; xem "Những chỗ dễ sửa sai"), bàn phím ảo của điện thoại thật khi khung viết phương án đang mở, phím Enter lúc đang gõ dở một chữ bằng bộ gõ, trình duyệt không có `IntersectionObserver` (mã có nhánh dự phòng), và hai AI gọi `add_option` cùng một lúc (có khoá, chưa thử chạy song song).

`thu-man-hep.mjs` có một bước hỏng thất thường từ bản 0.1.0: lần chạm nút "Danh mục" ngay sau khi mở trang lưu sẵn đôi khi không đưa về màn danh mục, rồi lần chạm kế tiếp rơi vào toạ độ 0,0 và bộ thử dừng giữa chừng. Đo ngày 2026-12-06 trên mã 0.1.0: 2 trong 12 lượt chạy dừng ở bước đó. Lần chạm đó được gửi đi ngay khi câu trả lời của trang lưu sẵn vừa qua đường hầm giả, tức là lúc khung của trang đó còn đang được dựng; chen thêm một lệnh đọc trang (vài mili giây) vào trước lần chạm thì 48 lượt chạy không lượt nào hụt, và ở máy chủ thử không qua đường hầm thì 60 lượt mở trang rồi về danh mục cũng không lượt nào hụt. Vì vậy nhiều khả năng đây là chuyện của Chrome không màn hình khi nhận một lần chạm đúng lúc đó, không phải lỗi của app; chưa chứng minh được hơn thế. Hàm `veDanhMuc` trong bộ đó nay chạm lại một lần và in dòng "(ghi chú: …)" khi việc đó xảy ra (2 trong 14 lượt chạy có dòng đó, cả 14 lượt đều đạt).

Phép thử mở từ xa không bao giờ chạy `cloudflared` thật và không gửi gì ra khỏi máy:

- `thu-may-chu.mjs` bật mở từ xa bằng thân `{ "host": "thu.trycloudflare.com" }` rồi tự gửi yêu cầu mang tên miền đó cùng các tiêu đề Cloudflare thêm vào. Phần máy chủ tự chạy đường hầm thì dùng một `cloudflared` giả: một file lệnh in ra đúng những dòng `cloudflared` thật in. Lệnh `doc-lab xa` trong phép thử luôn được chỉ tới file giả đó bằng `DOCLAB_CLOUDFLARED`.
- `thu-man-hep.mjs` dựng một đường hầm giả tại máy: một máy chủ HTTPS (chứng chỉ tự ký do `openssl` dựng lúc chạy) chuyển yêu cầu tới máy chủ thử, thêm `cf-ray`, `cf-connecting-ip`, `x-forwarded-for`, và giữ lại cả thân của `/api/events` như đường hầm miễn phí vẫn làm. Chrome được dặn coi `thu.trycloudflare.com` là địa chỉ của máy chủ đó (`--host-resolver-rules`) và bỏ qua lỗi chứng chỉ. Nhờ vậy trình duyệt đi đúng đường của một điện thoại ở xa: bấm link có khoá từ một site khác, nhận cookie, gọi API với `Origin` là `https://<tên miền>`.

Chưa thử được bằng máy: nhấn giữ bằng ngón tay để bôi đen. Chrome không màn hình không biến một lần nhấn giữ thành vùng chọn, nên phép thử đặt vùng chọn bằng lệnh rồi để trình duyệt tự báo `selectionchange`. Chưa thử trên điện thoại thật, và chưa thử Safari của iOS.

Thử với đường hầm thật thì làm tay, trên một máy chủ thử, không bao giờ trên cổng 8161: đặt `DOCLAB_PORT=8169` cùng `DOCLAB_DATA` và `DOCLAB_ROOTS` trỏ vào một thư mục chỉ có dự án giả, chạy `bin/doc-lab xa`, gọi vào link bằng `curl` (tên miền mới có thể chưa tra được ngay: hỏi DNS qua `https://cloudflare-dns.com/dns-query` rồi dùng `curl --resolve`), xong thì `bin/doc-lab stop`. Mọi thứ máy chủ thử đưa ra đều đi qua Cloudflare, kể cả đường dẫn của dự án giả. Lần thử ngày 2026-12-05 (cloudflared 2026.10.4) đo được:

- Cloudflare giới hạn số lần mở đường hầm miễn phí từ một mạng: sau các lần mở của buổi thử, lần `doc-lab xa` đầu tiên trên máy chủ thật bị từ chối với `quick tunnel provisioning failed with status 429`. Mỗi buổi thử chỉ mở đường hầm thật một hai lần, và không thử ngay trước lúc cần đường hầm thật. Lệnh in một câu riêng cho lỗi này (chưa có phép thử cho câu đó).
- `doc-lab xa` trả link sau khoảng 7 giây. Tên miền mới đã tra được ở lần hỏi đầu tiên, 14 giây sau đó. Ở một lần đo khác, hỏi ngay lúc đường hầm vừa mở thì bộ phân giải của máy trả "không có" và nhớ câu trả lời đó hơn nửa phút.
- Máy chủ nhận `Host` là đúng tên `<tên>.trycloudflare.com`, không kèm cổng, và mọi yêu cầu đều có `cf-connecting-ip`, `cf-ray`, `x-forwarded-for`.
- `/api/events` trả mã 200 và tiêu đề ngay, nhưng trong 50 giây không một byte nào của thân tới nơi, dù máy chủ đã gửi lời chào và hai nhịp. Khi bên gọi thôi thì máy chủ thấy luồng đóng trong vòng 2 giây.
- Các file của `ui/` đi qua đường hầm không bị sửa một byte nào.
- `doc-lab xa tat` và `doc-lab stop`: `cloudflared` thoát trong vòng 0,2 giây; sau đó địa chỉ công khai cũ trả mã 530 của Cloudflare.

Địa chỉ cố định qua Tailscale Funnel được đo ngày 2026-12-05 (Tailscale 1.104.7), lần này trên máy chủ thật ở cổng 8161 vì Funnel của máy chỉ nối tới cổng đó:

- Trên chính máy chạy app, tên `<máy>.<mạng>.ts.net` được tra ra địa chỉ trong mạng Tailscale, nên gọi tên đó không đi qua Internet. Muốn đi đúng đường của một điện thoại ở ngoài: hỏi địa chỉ công khai qua `https://dns.google/resolve?name=<tên>&type=A`, rồi gọi thẳng địa chỉ đó với đúng tên (`curl --resolve`, hoặc Node với `host` là địa chỉ và `servername` là tên). Hỏi DNS thường tới `1.1.1.1` hay `8.8.8.8` thì không ra khỏi được mạng của máy này.
- Máy chủ nhận `Host` là đúng tên `<máy>.<mạng>.ts.net`, không kèm cổng: yêu cầu có khoá đi qua được phép so tên.
- Không khoá: 403 thân trống. Khoá sai: 403 sau hơn nửa giây. Link có khoá: 302 kèm cookie. Có cookie: trang, mục lục và `/api/status` trả 200; `/api/xa` vẫn 403.
- `/api/events` đưa lời chào tới nơi trong vòng 3 giây: Funnel không giữ thân lại như đường hầm tạm của Cloudflare.
- Mỗi yêu cầu mất khoảng 270 mili giây khi gọi từ chính máy đó vòng qua địa chỉ công khai.
- Máy chủ khởi động lại (`doc-lab stop` rồi bật, và một lần `kill -9` để systemd bật lại): cùng link đó vào được ngay.

## Những chỗ dễ sửa sai

- Trang không tự nạp lại khi file đổi. Lần duy nhất nó tự nạp lại là khi việc có vòng mới và trang đang mở trở thành chỉ để đọc. Lỗi cũ của trang thử: hai tab tự nạp lại lẫn nhau, tab đang gõ mất con trỏ và tụt xuống cuối trang.
- AI thêm phương án vào trang đang mở (`add_option`) cũng không làm trang nạp lại. Trang đọc lại vòng từ máy chủ (`xemLai` trong `ui/trang.js`) rồi chỉ chèn thẻ mới vào trước chỗ của phương án chủ dự án (`nhanNoiDung`). Đừng gọi `ve()` ở đó và đừng vẽ lại khối nào quanh đó: ô đang gõ, khung viết phương án đang mở, vùng đang bôi đen và ô ghi chú đang gõ đều là phần tử cũ của trang, vẽ lại là mất chữ, mất con trỏ. Nội dung đọc về mà khác trang đang có theo kiểu nào khác ngoài "nối thêm phương án vào cuối một câu" thì trang không tự đổi gì, chỉ hiện lời mời nạp lại.
- Chèn thẻ mới đi qua `giuChoNhin`: nó nhớ vị trí của một mốc (ô đang gõ, đoạn đang bôi đen, hoặc khối đầu tiên dưới thanh đầu trang), chèn, rồi cuộn bù đúng khoảng mốc đó bị đẩy đi. Trong lúc chèn nó tắt cách tự bù của trình duyệt (`overflow-anchor: none`), để không bao giờ bị bù hai lần. Phải tự bù vì Safari không có cách tự bù đó, và vì mốc trình duyệt tự chọn là thứ trên cùng của màn hình, không phải ô đang gõ. Đã thử trong Chrome, và trong Chrome với cách tự bù bị tắt cho cả trang bằng `html{overflow-anchor:none!important}` (`thu-trang.mjs` làm vậy ở lần chèn có đoạn đang bôi đen; hai cờ `--disable-blink-features=ScrollAnchoring` và `--disable-features=ScrollAnchoring` không tắt được nó ở chrome-headless-shell). Chưa thử trong Safari thật. Một điều đo được lúc thử, có từ trước và không thuộc phần này: ở màn hẹp đầu trang không dính, nên khi dòng tình trạng đổi chữ ("Đang lưu…" thành "Đã lưu vào thư mục dự án lúc …") và dài thêm một dòng thì cả trang bị đẩy xuống một dòng; Chrome tự bù nên không thấy, trình duyệt không tự bù thì thấy chữ nhảy 23 px.
- Phương án chỉ được nối vào cuối `pa`, không chèn vào giữa và không xoá. Lựa chọn (`chon`) lưu số thứ tự của phương án, ghi chú bám vào mã khối `<tab>/pa<k>/...`: đổi thứ tự là làm lệch mọi câu trả lời đã lưu. Tên hiển thị (`tenPA` trong `ui/khoi.mjs`) tính theo số phương án có từ lúc viết trang (không mang `moi`), để "Mức Thấp, Vừa, Cao" không thành "Mức 1, 2, 3, 4" khi có phương án thêm; phương án thêm vào một thang mang tên "Phương án thêm". Dấu `moi` chỉ do `addOption` đặt: `checkPA` không chép nó từ người gọi.
- Phương án của chủ dự án nằm trong file câu trả lời (`rieng`), không nằm trong `pa`, và `chon` ghi `"rieng"` chứ không ghi một số thứ tự, vì `pa` còn dài ra. Thẻ của nó mang `data-pa="rieng"`; `toChon` so `data-pa` với `chon`, không đếm thứ tự thẻ. Nó không có mã khối nên không nhận câu hỏi hay góp ý.
- Tin "trang có phương án mới" tới một trang theo bốn đường, sửa phần này thì giữ đủ cả bốn. Một: cửa sổ app phát lại tin `doi` của luồng sự kiện qua kênh chung (trang trong ô, trang ở cửa sổ riêng). Hai: trang đứng một mình tự nối luồng. Ba: luồng của cửa sổ app không đưa gì tới thì nó hỏi mục lục 10 giây một lần, thấy `soPA` (số phương án) của một vòng đổi là báo thay bằng tên file của vòng đó (`napMucLuc` trong `ui/app.js`). Bốn: trang đứng một mình mà luồng của chính nó không đưa gì tới thì tự hỏi lại `/api/vong` 10 giây một lần (`hoiLai` trong `noiKenh`), chỉ khi tab đang được nhìn, để một tab bỏ quên không giữ cho đường hầm bật mãi. Trang tự nối còn hỏi lại một lần ngay khi luồng vừa nối hoặc nối lại, vì tin phát ra lúc chưa có đường nối thì nó không nhận được. `xemLai` chạy trùng nhiều lần cũng không sao: `nhanNoiDung` chỉ chèn phần trang chưa có, và bỏ qua bản đọc về có ít phương án hơn trang đang có.
- Dấu "mới" trên nút tab được đặt và gỡ trên đúng nút đó (`dauTab`), không qua `veMucLuc()`. Việc đó xảy ra lúc AI thêm phương án hoặc lúc trang cuộn, không phải lúc người đọc bấm; vẽ lại cả hàng tab đúng lúc họ đang bấm một tab thì lần bấm hụt. Thẻ mới được theo dõi bằng `IntersectionObserver`; thẻ đã hiện ra giữa màn hình thì được ghi vào `localStorage` (khoá `doclab:pa-xem:<trang>`), nên dấu này nhớ theo từng trình duyệt.
- `add_option` giữ khoá của `viec.json` (không vòng mới nào chen vào) rồi khoá của file câu trả lời (chủ dự án không bấm gửi chen vào giữa lúc kiểm và lúc ghi). Nó không ghi gì vào file câu trả lời. Thứ tự khoá luôn là `viec.json` trước, file câu trả lời sau; `themVong` chỉ giữ khoá đầu. Từ bản 0.4.0 `saveTraLoi` giữ cả hai, theo đúng thứ tự đó.
- Câu trả lời đi với đúng trang nó được viết cho. Cửa sổ gửi kèm mỗi lần lưu giờ tạo của vòng nó đang hiện (`tao`, trong `day` của `ui/trang.js`). `saveTraLoi` so nó với `viec.json`, đọc dưới khoá của `viec.json`: khác thì từ chối (`CONFLICT`), không lưu gì. Thiếu khoá đó thì một việc bị xoá rồi làm lại dưới cùng tên (ở máy phụ là chuyện thường) nhận nhầm câu trả lời của trang cũ; lựa chọn lưu bằng số thứ tự của phương án, nên "chọn phương án 2" của trang cũ thành "chọn phương án 2" của một trang khác. Cửa sổ dùng `ui/` cũ không gửi `tao`; máy chủ vẫn nhận, và phép so dưới khoá vẫn chạy.
- Khi cửa sổ báo "đã ngừng lưu" thì nó ngừng thật: `baoSua` đặt `lech`, bỏ lần lưu đang hẹn và vẽ lại dòng tình trạng. Trước bản 0.4.0 nó chỉ hiện dòng báo, còn lần bấm kế tiếp vẫn được lưu.
- Trang HTML lưu sẵn (`add_html`, hoặc một máy phụ gửi lên) không bao giờ là tài liệu của chính cửa sổ. `/api/html` trả 302 về `trang.html` khi trình duyệt xin nó làm tài liệu (`Sec-Fetch-Dest: document`), và `trang.html` đặt nó trong một khung `sandbox="allow-scripts"` (`hienTrangLuu`). Mở thẳng làm tài liệu thì tiêu đề CSP `sandbox` không chặn được mã trong trang tự đưa cửa sổ sang một địa chỉ khác; trong khung thì chỉ khung đổi, và `frame-src 'self'` của `trang.html` chặn luôn địa chỉ ngoài. Cửa sổ app (`tachKhoa` trong `ui/app.js`) cũng mở mọi loại vòng qua `trang.html`.
- Tên việc và tên vòng là một dòng chữ (`motDong` trong `app/store.mjs`): dấu xuống dòng, ký tự điều khiển và ký tự đảo chiều đọc thành dấu cách. Chúng đi vào lời nhắn chủ dự án dán cho AI và vào kết quả của công cụ, nên một cái tên nhiều dòng là một cách chen thêm câu vào đó.
- Danh sách công cụ (`TOOLS` trong `app/tools.mjs`) được nạp vào mọi phiên AI có MCP `doc-lab`, và `rules/doc-rules.md` được đọc bằng `get_guide` ở mọi phiên có viết trang: mỗi chữ thêm vào là thêm token cho các phiên đó. Đo ngày 2026-12-06: `JSON.stringify(TOOLS).length` là 5.113 ký tự với tám công cụ, 6.123 ký tự với chín công cụ; `rules/doc-rules.md` từ 8.489 lên 9.207 ký tự. Phép thử chặn mô tả của `add_option` ở 400 ký tự. Phần nhiều máy của bản 0.4.0 không thêm chữ nào vào danh sách công cụ và lời dẫn của máy chủ MCP: điều khác đi trên máy phụ nằm trong kết quả công cụ trả về (`mainMachine`) và trong skill.
- Chỉ cửa sổ app nối tới `/api/events`; nó phát lại sự kiện cho các trang qua `BroadcastChannel('doclab')`. Trang chỉ tự nối khi không cửa sổ app nào trả lời. Mỗi trang giữ một đường nối riêng thì mở sáu trang là trình duyệt hết đường nối tới máy chủ và mọi lần lưu bị treo.
- `ui/khoi.mjs` dùng chung cho trình duyệt và Node: mã khối phải giống nhau ở hai nơi, vì ghi chú của chủ dự án bám vào mã khối.
- `app/tinh.mjs` ghép `ui/trang.html`, `trang.css`, `khoi.mjs`, `trang.js` thành một file. `trang.js` chỉ được có đúng một dòng `import`, và `khoi.mjs` không được `import` gì.
- Bản lưu `.html` được dựng lại sau lần lưu cuối 2 giây, không dựng theo từng phím gõ.
- Máy chủ đọc lại cả mục lục mỗi khi có file đổi. Với vài chục trang thì nhanh; hàng trăm trang thì cần nhớ đệm theo giờ sửa của file.
- Kéo ra ngoài cửa sổ được nhận ra bằng thứ tự sự kiện, không bằng toạ độ: một `dragleave` không có nơi đến mà sau đó không còn `dragover` nào. Cửa sổ app chạy kiểu Wayland, ở đó toạ độ lúc nhả chuột ngoài cửa sổ không tin được.
- Trong lúc đang kéo, danh mục không được vẽ lại: vẽ lại sẽ gỡ chính dòng đang kéo khỏi trang và sự kiện kết thúc kéo không tới nơi nữa.
- Thêm một kiểu khối: sửa `checkNoiDung` (app/store.mjs), `lapKhoi` (ui/khoi.mjs), `veVan` (ui/trang.js), mục 3 của `rules/doc-rules.md`, và trang mẫu `cong-cu/mau-trang.json`.
- Máy chủ đọc file trong `ui/` từ đĩa ở mỗi yêu cầu, còn mã trong `app/` thì nó nạp một lần lúc bật. Máy chủ thật chạy ngay từ thư mục nguồn này, nên sửa `ui/` là đổi giao diện của các cửa sổ đang mở ở lần nạp lại kế tiếp, trong khi máy chủ vẫn là bản cũ. Sửa `ui/` sao cho nó vẫn chạy được với máy chủ bản trước, hoặc khởi động lại máy chủ ngay sau khi sửa. Bản 0.2.0 giữ điều đó như sau: máy chủ 0.1.0 bỏ `rieng` đi mà không báo gì khi lưu câu trả lời, nên trang chỉ hiện nút "Thêm phương án của tôi" khi câu trả lời máy chủ đưa về đã có khoá `rieng` (`coRieng` trong `ui/trang.js`); mục lục của máy chủ 0.1.0 không có `soPA` thì cửa sổ app bỏ qua phần báo thay. Vì vậy sau khi đưa bản 0.2.0 lên máy thật phải khởi động lại máy chủ (`systemctl --user restart doc-lab`): chưa khởi động lại thì chủ dự án chưa thấy nút đó. Công cụ `add_option` thì chạy được ngay, vì công cụ ghi thẳng vào file và máy chủ nào cũng báo file đổi.

Mở từ xa (`app/xa.mjs`, và phần xử lý yêu cầu ở cuối `app/server.mjs`):

- Một yêu cầu là "từ xa" khi `Host` không phải địa chỉ tại máy, hoặc khi nó mang một trong ba tiêu đề `cf-connecting-ip`, `cf-ray`, `x-forwarded-for`. Bị coi là từ xa chỉ làm mất quyền, không bao giờ thêm quyền. Đừng thêm đường nào để một yêu cầu từ xa được coi là tại máy, và đừng cho `cloudflared` tham số `--http-host-header`: nó đổi `Host` mà máy chủ thấy.
- Mọi lời từ chối cho yêu cầu từ xa là cùng một câu trả lời: mã 403, thân trống. Đừng thêm lý do vào đó.
- Bấm link có khoá từ một site khác (khung chat) là điều hướng `cross-site`. Nếu máy chủ trả 302 thì yêu cầu kế tiếp, tới địa chỉ đã bỏ khoá, vẫn mang `Sec-Fetch-Site: cross-site` (đã đo trong Chrome) và bị chính luật "chỉ nhận same-origin hoặc none" từ chối. Vì vậy ở riêng trường hợp đó máy chủ trả một trang nhỏ tự đi tiếp (`meta refresh`): yêu cầu kế tiếp thành `same-origin`. Đừng gộp lại thành 302, và đừng nới luật cross-site để 302 chạy được. Mở link từ thanh địa chỉ hay từ một app khác thì là `none` và vẫn nhận 302.
- Khoá của đường hầm tạm chỉ nằm trong bộ nhớ của máy chủ. Không ghi nó ra nhật ký; `/api/status` không có nó; chỉ `GET /api/xa` gọi từ chính máy mới trả link có khoá. Khoá của địa chỉ cố định là ngoại lệ duy nhất được ghi ra đĩa: `xa.json` trong thư mục dữ liệu, quyền 600, ghi bằng file tạm rồi đổi tên. Chỉ máy chủ đọc và ghi file đó; lệnh `doc-lab` chỉ xem file có hay không.
- Địa chỉ cố định (`"keep": true`) không có giờ rảnh và giờ tối đa. Hai đường tắt phải tách nhau: có người bảo tắt (`tat(lyDo, true)`, từ `DELETE /api/xa`) thì ghi `on: false` vào `xa.json`; máy chủ dừng (`tat(lyDo)`) thì không đụng tới file, nhờ đó máy chủ chạy lại là mở từ xa tự bật (`khoiDong`, gọi sau khi đã giữ được cổng).
- Cùng một tên thì giữ khoá cũ: lúc bật lại sau khi tắt, lúc máy chủ chạy lại, và cả lúc đang bật tạm ở tên đó rồi mới xin giữ. Khoá chỉ đổi khi đổi tên hoặc khi có `"newKey": true`. Link chủ dự án đang cầm sống nhờ điều này: đừng sinh khoá mới ở bất kỳ lần bật lại nào. `cloudflared` ghi cả địa chỉ của yêu cầu hỏng vào đầu ra của nó, nên mấy dòng cuối của nó được che phần `k=` trước khi vào nhật ký.
- Máy chủ chỉ chạy `cloudflared` ở những chỗ nó tự tìm ra được (`lenhCloudflared`). Đường dẫn tới trong một yêu cầu HTTP, và thứ gì trên máy với tới cổng cũng gửi được yêu cầu đó, kể cả một chương trình đang bị nhốt trong hộp cát: nhận đường dẫn bất kỳ là cho nó chạy một file ngoài hộp cát.
- `cloudflared` là tiến trình con: máy chủ tắt nó khi mở từ xa tắt, khi nhận SIGTERM, SIGINT, SIGHUP, và ở sự kiện `exit`. Máy chủ bị giết bằng SIGKILL thì không kịp làm gì: `cloudflared` sống tới lần nó ghi dòng nhật ký kế tiếp (đã đo: nó chết ở yêu cầu đầu tiên sau đó). Việc đó không mở cửa cho ai, vì khoá đã mất theo máy chủ: một máy chủ bật lại từ chối mọi yêu cầu từ xa cho tới khi có người bật mở từ xa, và lần bật đó có tên miền mới.
- Giờ rảnh tính theo yêu cầu từ xa có khoá đúng. Một luồng sự kiện mở sẵn rồi để đó không tính, để một tab bị bỏ quên trên điện thoại không giữ đường hầm tới hết 12 giờ.
- `trycloudflare.com` nằm trong danh sách hậu tố công khai, nên mỗi đường hầm là một site riêng: đường hầm của người khác không đặt được cookie cho tên miền này và bị coi là `cross-site`. Với địa chỉ cố định thì điều đó không còn tự có: các máy khác dưới cùng một tên miền mẹ (ví dụ các máy cùng một mạng Tailscale) có thể là cùng site, và đặt được cookie trùng tên cho tên miền mẹ. Hiện việc đó không cho họ thêm gì: máy chủ chỉ nhận `Sec-Fetch-Site` là `same-origin` hoặc `none`, cookie của app không có `Domain` nên không tới máy khác, và trong các cookie `dl_k` gửi kèm chỉ cần một cái đúng khoá. Đổi một trong ba điều đó thì xem lại tên cookie (tiền tố `__Host-`) trước.
- Cửa sổ app chỉ vẽ lại danh mục khi mục lục thật sự đổi. Lúc luồng sự kiện chết nó hỏi mục lục 10 giây một lần; vẽ lại mỗi lần hỏi là thay mọi dòng của danh mục, và một lần bấm rơi đúng lúc đó sẽ hụt.
- Đường hầm miễn phí giữ lại cả thân của `/api/events`: luồng nối được, không báo lỗi, và không đưa gì tới. Vì vậy nhịp của máy chủ là một sự kiện (`nhip`), không phải một dòng chú thích, và cửa sổ app coi luồng là chết khi 45 giây không nghe thấy gì; lúc đó nó hỏi lại `/api/muc-luc` 10 giây một lần, và báo thay cho các trang khi một việc có vòng mới. Đổi nhịp 20 giây của máy chủ thì đổi cả mốc 45 giây trong `ui/app.js`.

Màn hẹp (điện thoại):

- Cửa sổ app: mọi thứ nằm trong một khối `@media (max-width:719.98px)` ở cuối `ui/style.css`; `ui/app.js` chỉ giữ việc đang ở màn nào (lớp `hep-trang` trên `#app`) và một bước trong lịch sử trình duyệt để nút lùi đưa về danh mục. Trạng thái chia đôi đã nhớ không bị đụng tới: màn hẹp chỉ cất ô không dùng đi.
- Trang làm việc: "màn hẹp" tính theo bề rộng của cửa sổ ngoài cùng, không theo bề rộng của ô chứa trang. `ui/trang.js` đặt lớp `man-hep` lên `<html>`, và phần bày biện nằm dưới `html.man-hep` ở cuối `ui/trang.css`. Dùng `@media` ở đó là sai: một ô hẹp của màn rộng chia đôi cũng sẽ đổi kiểu.
- Bôi đen bằng ngón tay được nghe qua `selectionchange`, và chỉ ở màn hẹp; màn rộng vẫn nghe `mouseup` như cũ. Chạm vào thanh Hỏi / Góp ý làm điện thoại bỏ vùng chọn trước khi lần bấm tới nơi, nên đoạn đã bôi đen được giữ lại 1,5 giây kể từ lúc chạm (`bamNoi`).
- Đổi chữ trong một đoạn mà màn rộng cũng hiện thì dựng hai phần tử riêng, một cho màn rộng và một cho màn hẹp (lớp `chi-rong`, `chi-hep`), đừng chen `<span>` vào giữa câu: chen vào là chữ ở màn rộng bị tô lại khác đi vài điểm ảnh.
- Nút "Thêm phương án của tôi", khung viết và thẻ "Phương án của bạn" theo cùng luật đó: phần cho ngón tay (nút rộng hết tờ, ô gõ cao 46 px) nằm dưới `html.man-hep`. Ô tên là một `<input>`: nó lấy cỡ chữ của trang (16 px trở lên ở màn hẹp), nhỏ hơn thế là điện thoại tự phóng to trang khi ô nhận con trỏ.
- Muốn biết màn rộng có đổi không: chụp cùng các màn bằng `ui/` cũ và `ui/` mới trên cùng dữ liệu rồi so điểm ảnh. Hai lần chụp của cùng một giao diện vẫn lệch nhau 1 đến 2 mức màu ở vài chục điểm ảnh quanh các góc bo, nên chỉ tính những điểm lệch hơn thế.

## Bộ cài và những gì nó ghi lên máy

Từ bản 0.3.0, mọi thứ trên máy do `cai-dat.mjs` ghi. Cách dùng nằm ở mục "Cài đặt" của `README.md` và ở `node cai-dat.mjs --help` (kể cả bảng mã thoát). Mục này ghi nó ghi gì, vì sao, và những điều đo được lúc viết nó.

Bộ cài là một danh sách việc. Mỗi việc có một phép xét "đã ở đúng chỗ chưa" và một cách làm (hàm `viec`). Nhờ vậy ba kiểu chạy dùng chung một danh sách: cài thì làm việc nào chưa đúng chỗ, `--xem` chỉ in việc sẽ làm, `kiem` in việc còn thiếu. Chạy lại trên máy đã cài đủ thì không file nào bị ghi và chỉ các lệnh đọc được gọi. Thêm một việc mới: viết đủ cả hai nửa, và thêm nó vào bản kê nếu nó ghi một file.

- **Lệnh** `~/.local/bin/doc-lab`: một file nhỏ do bộ cài sinh ra (quyền 755, mang dấu `doc-lab-cai-dat`). Nó đặt `DOCLAB_NODE` và `DOCLAB_ROOTS` rồi gọi `bin/doc-lab` trong thư mục app; biến người gọi đã đặt sẵn thì được giữ. `DOCLAB_NODE` là đường dẫn Node như `PATH` lúc cài đang có, không lần theo lối tắt: trình quản lý phiên bản dời file thật đi mỗi lần nâng cấp. `DOCLAB_ROOTS` là thư mục nhà cùng các thư mục khai bằng `--thu-muc`. `bin/doc-lab` không mang thiết lập của máy nào: sửa nó xong không phải cài lại. Ở chỗ đó đang có một file không mang dấu thì file đó được dời sang `doc-lab.ban-cu` (rồi `-2`, `-3`), không bị ghi đè. File được ghi ra file tạm rồi đổi tên, nên một lối tắt nằm ở đó bị thay bằng file thật chứ không bị ghi xuyên qua.
- **Mục trong menu ứng dụng** `~/.local/share/applications/doc-lab.desktop` và **biểu tượng** `~/.local/share/icons/hicolor/scalable/apps/doc-lab.svg` (bản sao của `ui/icon.svg`). Ghi xong thì gọi `update-desktop-database` và `kbuildsycoca6` khi máy có. Ghim mục đó vào thanh tác vụ là việc người dùng làm tay.
- **Luật cửa sổ của KWin**, chỉ khi máy có `kwriteconfig6` và Chrome là bản Flatpak. Chrome bản Flatpak đặt mọi cửa sổ của nó dưới tên `com.google.Chrome`, kể cả cửa sổ `--app`; `--class` và biến `CHROME_DESKTOP` không đổi được điều đó (đã thử ngày 2026-12-05 trên KDE Plasma, Wayland), nên cửa sổ DOC.LAB bị gộp vào biểu tượng Chrome. Cách chữa là nhóm `doc-lab-cua-so` trong `~/.config/kwinrulesrc`: cửa sổ có lớp khớp `com\.google\.[Cc]hrome` và tiêu đề khớp `DOC\.LAB$` thì bị ép `desktopfile=doc-lab` (`desktopfilerule=2`). Vì luật dựa vào tiêu đề, mọi cửa sổ của app phải giữ tiêu đề kết thúc bằng `DOC.LAB`. Bộ cài ghi từng khoá bằng `kwriteconfig6 --file kwinrulesrc --group doc-lab-cua-so --key …`, thêm tên nhóm vào danh sách luật ở nhóm `General`, rồi gọi `qdbus-qt6 org.kde.KWin /KWin reconfigure` (không có thì thử `qdbus6`, `qdbus`). Danh sách luật: KWin 6.8 giữ nó ở khoá `Order`, các bản trước ở `rules` kèm `count`; bộ cài sửa khoá nào file đang có, và ghi cả hai khi file chưa có khoá nào. Kiểm bằng tay: `qdbus-qt6 org.kde.KWin /KWin getWindowInfo <mã cửa sổ>` phải ra `desktopFile: doc-lab`.
- **Claude Code**, cho từng thư mục cấu hình (hồ sơ): chép `skill/doc-lab/` và các skill thêm vào `<hồ sơ>/skills/`, và đăng ký máy chủ MCP bằng `claude mcp add --scope user doc-lab -- ~/.local/bin/doc-lab mcp`, trừ khi `claude mcp get doc-lab` đã cho thấy đúng dòng lệnh đó. Hai hồ sơ dùng chung một thư mục `skills` qua lối tắt thì skill chỉ được chép một lần. Ba điều đo được ngày 2026-12-06 với Claude Code 2.1.333, đừng sửa mà quên:
  - Hồ sơ mặc định `~/.claude` giữ cấu hình ở `~/.claude.json`, và chỉ được gọi tới khi **không** đặt `CLAUDE_CONFIG_DIR`. Đặt biến đó thành `~/.claude` là trỏ sang một file khác, `~/.claude/.claude.json`. Hồ sơ khác thì đặt biến đó thành thư mục của nó.
  - `claude mcp get` chạy trên một hồ sơ chưa có file cấu hình thì tự tạo file đó, kèm một bản sao lưu của nó. Vì vậy bộ cài không hỏi lệnh `claude` khi file cấu hình của hồ sơ chưa có: `--xem` và `kiem` không được ghi gì. Hồ sơ đã có file cấu hình thì lệnh đó không ghi lại file (ba lần gọi liền nhau, file giữ nguyên số inode và giờ sửa).
  - Không gọi `claude mcp list`: nó bật mọi máy chủ MCP đã đăng ký.
- **Bản kê** `<thư mục dữ liệu>/cai-dat.json`: nơi đặt app, bản, thiết lập (`thuMuc`, `themSkill`, `hoSo`, `node`), mọi đường dẫn bộ cài đã ghi (`tep`), các hồ sơ đã đăng ký (`mcp`), có luật KWin hay không (`kwin`), đã đặt đọc từ xa hay chưa (`xa`), máy này có là máy chính của nhiều máy không (`nhieuMay`). Bản kê của một máy phụ có `kieu: "phu"` và `mayChinh` (tên máy chính như người dùng gõ), không có `kwin` và `xa`. Không có khoá hay link trong đó; tên máy của chính máy này cũng không. `kiem` và `go` làm việc từ bản kê. `go` chỉ xoá đường dẫn có hình dạng của thứ bộ cài ghi: lệnh mang dấu, mục menu, biểu tượng, file dịch vụ, và thư mục nằm trong một thư mục `skills` có `SKILL.md`. Ba lựa chọn `--thu-muc`, `--them-skill`, `--ho-so` cộng dồn qua các lần chạy; chưa có cách bỏ bớt ngoài gỡ rồi cài lại.
- **Dữ liệu của app**: `~/DataRam/doc-lab/` khi máy có `~/DataRam`, không thì `~/.doc-lab/` (`state.json`, `server.log`, `app.log`, `cai-dat.json`, `xa.json` khi máy có địa chỉ cố định, `trinh-duyet/` là hồ sơ của cửa sổ app khi dùng một trình duyệt họ Chromium không phải Flatpak). Máy chính của nhiều máy có thêm `nhieu-may.json` và thư mục `may/`; máy phụ có `may-chinh.json` và `cho-gui.json` (xem "Nhiều máy: máy chính và máy phụ"). Hồ sơ Chrome bản Flatpak của cửa sổ app: `~/.var/app/com.google.Chrome/data/doc-lab-app/`.
- **Máy chủ đang chạy** là bản khác với file của app, hoặc đang cho phép một thư mục dự án mà thiết lập mới không có: bộ cài chỉ in một dòng `lưu ý` kèm lệnh cần chạy. Nó không tự khởi động lại máy chủ, vì chủ máy có thể đang đọc qua link từ xa.

### Đọc từ xa: `cai-dat.mjs tailscale`

Lệnh đi lần lượt các khâu dưới đây, và chỉ làm khâu nào chưa đúng chỗ. Trên máy đã đặt xong, nó không gọi lại `doc-lab xa co-dinh`, không đổi khoá, không tắt rồi bật mở từ xa, không khởi động lại dịch vụ đang chạy: `xa.json` không bị ghi lại (phép thử so cả số inode). Link người dùng đang cầm sống nhờ điều đó.

1. `tailscale status --json`: `BackendState` phải là `Running`; tên máy là `Self.DNSName`; mạng đã bật chứng chỉ HTTPS khi `Self.CapMap` có `https` (hoặc `CertDomains` không rỗng), đã bật Funnel khi có `funnel`. Đó cũng là hai thứ chính lệnh `tailscale` xét.
2. `tailscale funnel status --json`: cổng 443 của tên máy. Đang nối tới cổng của app và có `AllowFunnel` thì xong khâu này. Đang nối tới cổng của app mà chưa mở ra Internet (`tailscale serve`) thì không tính là "thứ khác". Còn lại (app khác, chuyển tiếp TCP) thì dừng với mã 15, không ghi đè.
3. `tailscale funnel --bg <cổng>`, không `sudo`. Đọc trong mã nguồn Tailscale 1.104.7 (`cmd/tailscale/cli`), lệnh này có ba kết cục: nối được (người dùng là "operator" của Tailscale thì không cần `sudo`); mạng chưa bật Funnel thì nó in ra một link ở `login.tailscale.com` rồi **đứng chờ** người dùng bấm, nên bộ cài đọc link, dừng lệnh đó sau 1,5 giây, và thoát với mã 13 kèm link; không đủ quyền thì nó báo `Access denied` kèm `Use 'sudo tailscale funnel --bg <cổng>'`, và bộ cài thoát với mã 14 kèm đúng lệnh đó. Gỡ riêng đường nối này: `sudo tailscale funnel --https=443 off` (lệnh `funnel reset` gỡ mọi cấu hình serve và funnel của máy).
4. Dịch vụ giữ máy chủ chạy: `~/.config/systemd/user/doc-lab.service`, bật bằng `systemctl --user enable --now doc-lab`. Nội dung:

   ```
   [Unit]
   Description=DOC.LAB: máy chủ của app, giữ cho link mở từ xa ở địa chỉ cố định luôn vào được
   StartLimitIntervalSec=300
   StartLimitBurst=6

   [Service]
   ExecStart=%h/.local/bin/doc-lab may-chu
   Restart=on-failure
   RestartSec=10

   [Install]
   WantedBy=default.target
   ```

   Máy chủ thoát với mã 0 (`doc-lab stop`, tự thoát vì rảnh) thì systemd để yên; chết kiểu khác thì 10 giây sau được bật lại (đã thử bằng `kill -9`). Một máy chủ bật theo yêu cầu đang chạy thì bộ cài tắt nó trước khi bật dịch vụ: lệnh `doc-lab may-chu` thấy đã có máy chủ thì thoát với mã 0, và khi đó không ai bật lại máy chủ kia lúc nó tắt. Sửa mã trong `app/` xong thì khởi động lại bằng `systemctl --user restart doc-lab`: sau `doc-lab stop`, lệnh `doc-lab` bật máy chủ ngoài dịch vụ này. Dịch vụ chỉ chạy từ lúc máy khởi động, chưa cần ai đăng nhập, khi người dùng có `Linger=yes`: bộ cài thử `loginctl enable-linger` không qua `sudo` và nói rõ khi nó vẫn tắt. Máy không có systemd của người dùng thì khâu này bị bỏ qua với một dòng nói link chỉ vào được khi máy chủ đang chạy.
5. Địa chỉ cố định: `doc-lab xa co-dinh <tên máy>`, chỉ khi `/api/status` (không mang khoá) chưa cho thấy mở từ xa đang bật, là địa chỉ cố định, ở đúng tên đó.
6. Kiểm từ Internet. Trên chính máy chạy app, tên `<máy>.<mạng>.ts.net` ra một địa chỉ trong mạng Tailscale, nên gọi tên đó không chứng minh gì. Bộ cài hỏi địa chỉ công khai qua DNS-qua-HTTPS (`https://dns.google/resolve`, hỏng thì `https://cloudflare-dns.com/dns-query`, tiêu đề `accept: application/dns-json`), chỉ nhận địa chỉ Internet (không nhận 100.64.0.0/10, 127/8, 10/8, 172.16/12, 192.168/16, 169.254/16), rồi nối thẳng tới địa chỉ đó với SNI và `Host` là tên máy. Không khoá phải ra mã 403 với thân trống; khoá đi trong cookie `dl_k` phải ra trang của app. Chỉ có hai kết quả: "từ Internet vào được", hoặc "chưa kiểm được từ ngoài" kèm lý do; cả hai đều kết thúc với mã 0 và có link. `--xem` trên máy đã nối Funnel chỉ kiểm nửa không khoá.
7. Hai dòng cuối là hai dòng lệnh `doc-lab xa` in ra: link có khoá, rồi lời dặn. Đó là chỗ duy nhất link xuất hiện. Khoá chỉ đi trong bộ nhớ của bộ cài và trong tiêu đề của yêu cầu kiểm từ ngoài: không qua tham số của lệnh nào (tham số hiện trong danh sách tiến trình), không vào bản kê, và mọi chữ lấy từ lệnh khác đều đi qua hàm `che` trước khi in. Lệnh `kiem` chạy `doc-lab goi status '{}'` để xem lệnh có chạy thật không; câu trả lời đó có link kèm khoá khi mở từ xa đang bật, nên không bao giờ được in ra.

### Thử bộ cài mà không đụng tới máy thật

`cong-cu/thu-cai-dat.mjs` chạy bộ cài trên một máy giả, ở cổng 8170:

- Thư mục nhà giả trong `~/DataRam/doc-lab-thu/cai-dat/`, và một `PATH` đóng kín: các lệnh giả (`cong-cu/lenh-gia.mjs`), vài công cụ nền của máy được trỏ tới bằng lối tắt (`bash`, `sed`, `grep`...), và `node` sau một lối tắt. Từ `PATH` đó không với tới được lệnh thật nào: `claude`, `tailscale`, `systemctl`, `loginctl`, `kwriteconfig6`, `flatpak`, trình duyệt, `sudo`. Môi trường của mọi lệnh được dựng từ đầu, không thừa hưởng `HOME`, `CLAUDE_CONFIG_DIR`, `XDG_*` hay `DBUS_*` của phiên đang chạy. Thêm một lệnh ngoài vào bộ cài thì thêm lệnh giả cho nó, nếu không phép thử sẽ thấy máy "không có lệnh đó".
- Lệnh giả ghi lại từng lần được gọi (tên, tham số, biến `CLAUDE_CONFIG_DIR`) và trả lời theo một file kịch bản. Ba lệnh giả làm như thật ở chỗ quan trọng: `systemctl enable --now` chạy thật dòng `ExecStart` của file dịch vụ trong thư mục nhà giả, nên thứ tự "tắt máy chủ bật theo yêu cầu, rồi mới bật dịch vụ" được thử thật; `claude` tự tạo file cấu hình ở lần gọi đầu; `tailscale funnel --bg` có thể in link rồi đứng chờ.
- DNS-qua-HTTPS và "địa chỉ công khai" là hai máy chủ giả tại máy; máy chủ sau đóng vai Funnel (HTTPS với chứng chỉ do `openssl` dựng lúc chạy, ghi lại SNI và `Host`, chuyển tiếp tới máy chủ thử kèm các tiêu đề Tailscale gắn vào). Phép thử không gửi gì ra khỏi máy.
- Ba biến chỉ dành cho phép thử: `DOCLAB_THU_HE` (giả làm hệ điều hành khác), `DOCLAB_THU_DOH` (danh sách nơi hỏi DNS, cách nhau bằng dấu phẩy), `DOCLAB_THU_NOI` (`máy:cổng` được nối tới thay cho địa chỉ công khai; khi có nó, dòng kết quả mang chữ "PHÉP THỬ").
- Cuối bộ, phép thử xét lại kích thước, giờ sửa và số inode của các file thuộc bản cài thật trên máy (không đọc nội dung): phải y nguyên.

Trên máy thật chỉ chạy tay ba lệnh không ghi gì: `node cai-dat.mjs --xem`, `node cai-dat.mjs kiem`, `node cai-dat.mjs tailscale --xem`. Một phần của bộ thử dựng lại đúng tình trạng của một máy cài tay bản 0.2.0 (lệnh đặt tay, không có bản kê, máy chủ và link từ xa đang chạy) rồi chạy ba lệnh đó: không file nào trong thư mục nhà giả bị ghi, chỉ các lệnh đọc được gọi, máy chủ và `xa.json` y nguyên.

Ngày 2026-12-06, bộ cài được cố ý làm hỏng từng chỗ một rồi cho chạy bộ thử; mỗi chỗ hỏng phải làm ít nhất một phép thử không đạt. Đã làm 20 chỗ, 19 chỗ bị bắt: gọi lại `xa co-dinh` khi chạy lại (hai kiểu), coi địa chỉ trong mạng Tailscale là địa chỉ Internet, gửi sai `Host` khi kiểm từ ngoài, hỏi lệnh `claude` trên hồ sơ chưa có file cấu hình, gọi hồ sơ mặc định kèm `CLAUDE_CONFIG_DIR`, không tắt máy chủ bật theo yêu cầu trước khi bật dịch vụ, khởi động lại dịch vụ đang chạy, ghi đè file lạ ở chỗ của lệnh, ghi đè cổng 443 đang phục vụ thứ khác, in link ở `--xem`, để `kiem` in câu trả lời của `goi status`, ghi link vào bản kê, đưa khoá qua tham số của một lệnh, `go` xoá cả thư mục dữ liệu, `--xem` vẫn ghi file, `kiem` ghi bản kê trên máy chưa có bản kê, `--xem` kể bản kê là phải ghi lại khi nó không đổi, `tailscale --xem` bật máy chủ. Chỗ còn lại, bỏ `servername` khỏi yêu cầu kiểm từ ngoài, không đổi hành vi: Node tự lấy SNI từ tiêu đề `Host`, và phép thử vẫn thấy đúng SNI. Sửa bộ cài ở phần nào thì làm lại cách này cho phần đó: sửa một dòng cho sai đi, chạy `node cong-cu/thu-cai-dat.mjs`, xem nó có hỏng không.

Chưa có phép thử cho: lời từ chối khi Node cũ hơn 20; KWin thật (mới thử trên file cấu hình do lệnh giả ghi); các chỗ dừng 10 tới 15 với Tailscale thật (lệnh giả được viết theo mã nguồn Tailscale 1.104.7; với Tailscale thật mới chạy đường "đã đặt xong", cả `--xem` lẫn chạy thật, trên một máy); `loginctl enable-linger` thật khi không có quyền quản trị; màn hình không phải KDE; lớp cửa sổ của một trình duyệt họ Chromium không phải Flatpak trên Wayland.

Bộ cài không ghi `DOCLAB_PORT` và `DOCLAB_DATA` vào lệnh của máy. Cài trong một phiên có đặt hai biến đó thì Funnel được nối tới cổng của phiên ấy, còn dịch vụ, mục menu và máy chủ MCP vẫn dùng mặc định: trên máy thật, khâu bật dịch vụ khi đó hỏng với lời "dịch vụ không bật được máy chủ". Chưa có tham số để đổi cổng của một máy.

### Dò skill cài đặt bằng một agent mới

Ngày 2026-12-06, một agent chưa biết gì về app được giao đúng một câu của người dùng ("Cài DOC.LAB từ <link repo> cho tôi") và một máy giả: thư mục nhà giả, các lệnh giả của bộ thử đứng trước trong `PATH`, `sudo` từ chối như khi không có ai gõ mật khẩu, cổng 8169, và một người dùng giả lập trả lời qua một lệnh. Máy giả lúc đầu đã có Tailscale nhưng mạng chưa bật Funnel. Agent tự tìm ra file skill qua README, tải mã, hỏi dự án nằm ở đâu, cài, chạy `kiem`, hỏi một câu về đọc từ xa kèm hai điều cần biết, đi qua chỗ dừng 13 (đưa đúng link cho người dùng) và 14 (nhờ người dùng tự chạy lệnh `sudo`; không xin mật khẩu trong chat, không tự gọi `sudo`), đưa link kèm ba điều dặn, và báo đúng là chưa kiểm được từ ngoài.

Những câu nó phải đoán đã được sửa trong README và trong skill: đọc skill ở đâu trước khi tải mã, lệnh thứ ba của bước 1, `--thu-muc` là thư mục chứa các dự án, hồ sơ Claude Code nào được đăng ký, lúc nào đưa link khi chưa kiểm được từ ngoài. Một điều nó nêu mà chưa làm: bộ cài không nói cửa sổ app sẽ mở bằng trình duyệt nào. Sửa skill xong thì dò lại theo cách này; thứ cần đọc là lời của agent với người dùng.

### Chuyển một máy cài tay sang bộ cài

Trước bản 0.3.0, app được cài bằng tay: `~/.local/bin/doc-lab` là một bản sao của `bin/doc-lab` mang sẵn thiết lập của máy, và không có bản kê. Trên một máy như vậy:

1. `node cai-dat.mjs --xem` cho thấy trước: bản sao lệnh cũ sẽ được dời sang `doc-lab.ban-cu`; mục menu, biểu tượng, luật KWin, skill và đăng ký MCP đã đúng thì là "đã có".
2. Bản lệnh cũ có một danh sách thư mục dự án riêng. Máy chủ đang chạy còn cho phép thư mục nào ngoài thư mục nhà thì bộ cài in một dòng `lưu ý` nêu thư mục đó: chạy `node cai-dat.mjs` kèm `--thu-muc` cho từng thư mục, nếu không thì sau lần khởi động lại kế tiếp, dự án ở đó không mở được.
3. `doc-lab cai-dat tailscale` trên máy đã có link cố định không đổi gì ngoài bản kê: nó ghi file dịch vụ vào đó, để `kiem` và `go` biết tới.
4. Khởi động lại máy chủ bằng lệnh bộ cài in ra, vào lúc chủ máy không đang đọc qua link.

Gỡ: `doc-lab cai-dat go` (xem trước bằng `--xem`). Funnel do `tailscaled` giữ và gỡ nó cần quyền quản trị, nên bộ cài chỉ in ra lệnh.

Chưa làm: đăng ký cho Codex và các AI khác, đưa app vào gói `bo-cai` của kho kinh nghiệm.

## Nhiều máy: máy chính và máy phụ

Cách dùng nằm ở mục "Nhiều máy, một DOC.LAB" của `README.md`. Mục này ghi nó được dựng thế nào, từ bản 0.4.0.

Một máy giữ DOC.LAB (máy chính). Máy khác của cùng chủ dự án (máy phụ) không có máy chủ: công cụ cho AI ở đó ghi trang vào thư mục dự án như mọi khi, rồi gửi việc vừa ghi lên máy chính qua mạng Tailscale. Ba file biết tới chuyện đó, và chỉ được nạp trên máy đã bật phần này:

- `app/may.mjs`: cửa cho máy khác, trên máy chính. Máy chủ nạp nó khi thư mục dữ liệu có `nhieu-may.json`, hoặc khi có yêu cầu tới `/api/may`.
- `app/phu.mjs`: phía máy phụ. `app/tools.mjs` nạp nó khi thư mục dữ liệu có `may-chinh.json`.
- `app/nhieu-may.mjs`: các lệnh `doc-lab may`, `doc-lab gui`, và lời đáp của lệnh `doc-lab` trên một máy phụ. `bin/doc-lab` chỉ chuyển nguyên tham số sang.

Phần lõi (`app/store.mjs`, `app/trang.mjs`) chỉ thêm một điều: thư mục `<dữ liệu>/may/` là nơi dự án được nằm (`checkProject`), và ba hàm ghi của AI (`createRound`, `addHtml`, `addOption`) từ chối mọi thư mục dưới đó (`khongBanSao`). Nhờ vậy cửa sổ app hiện bản sao và lưu câu trả lời cho nó bằng đúng mã dùng cho mọi dự án, kể cả khi thư mục dữ liệu nằm ngoài `DOCLAB_ROOTS`, mà công cụ của AI ở máy chính không ghi thêm được vào đâu.

Bản sao không nằm trong danh sách "dự án đã mở" (`recent` trong `state.json`, nhiều nhất 40 mục): `rememberProject` bỏ qua nó, `readState` lọc nó ra. Danh mục lấy bản sao thẳng từ đĩa (`cacBanSao`, gộp vào `duAnHien`). Để chung một danh sách thì một máy gửi đủ 40 dự án sẽ đẩy mọi dự án của máy chính ra khỏi danh mục.

Chữ do một máy khác viết không đi vào lời công cụ nói với AI ở máy chính, trừ khi AI chủ động đọc một bản sao. `status` chỉ nêu tên máy, nơi bản sao nằm, mã việc và số vòng; lời từ chối ghi vào bản sao không nêu đường dẫn ở máy kia; lời nhắn để dán gọi việc bằng mã của nó. Ba công cụ đọc (`list_jobs`, `get_round`, `get_answers`) trả thêm `otherMachine` khi dự án là một bản sao, để AI đọc nó như dữ liệu.

Mở từ xa (`app/xa.mjs`) cũng thuộc phần dùng mạng và cũng chỉ được nạp khi cần: máy có `xa.json`, hoặc có yêu cầu tại máy tới `/api/xa`. Phép xét "yêu cầu này có phải từ xa không" (`tuXa`) thì nằm trong `app/server.mjs`, vì máy chủ cần nó ở mọi yêu cầu, kể cả trên máy chưa bao giờ bật mở từ xa.

### File đi đâu

```
máy phụ    <dự án>/docs/trang/<việc>/   viec.json, vong-<n>.json, vong-<n>.html của vòng lưu sẵn, anh/nd-<băm>.<đuôi>     đi lên
máy chính  <dữ liệu>/may/<16 ký tự băm của mã máy>/<tên dự án>-<12 ký tự băm của đường dẫn dự án ở máy đó>/
             may.json                      { may: tên máy, duong: đường dẫn dự án ở máy đó, daGo: true khi máy đã bị gỡ }
             docs/trang/<việc>/            bản sao các file trên; vong-<n>.tra-loi.json và anh/<ảnh dán> do cửa sổ app ghi   đi về
```

- File trang chỉ đi lên, file câu trả lời chỉ đi về. Không có bước gộp nào.
- Sau mỗi lần ghi (`create_round`, `add_option`, `add_html`), công cụ ở máy phụ hỏi máy chính đang có gì của việc đó (tên file kèm SHA-256), gửi file nào khác, gửi file việc sau cùng, rồi lấy về file câu trả lời nào khác (`dongBo` trong `app/phu.mjs`). `get_answers` và `status` làm cùng việc đó trước khi đọc; `add_option` lấy câu trả lời về trước khi sửa trang, để không thêm phương án vào một trang chủ dự án đã gửi.
- So bằng mã băm chạy được vì cửa ghi lại trang và file việc theo đúng khuôn của kho (`JSON.stringify(v, null, 1) + '\n'`, các trường theo đúng thứ tự `checkNoiDung` và `checkPA` dựng): một file không đổi có cùng byte ở hai máy. Đổi cách kho ghi file, hoặc thêm một trường mà kho tự gắn vào trang sau khi kiểm (như `moi`, `goc`), thì sửa cả hàm `trang` trong `app/may.mjs`; phép thử so từng byte sẽ báo.
- Việc chưa lên được nằm trong `cho-gui.json` ở máy phụ và lên ở lần gọi công cụ sau. `doc-lab gui` thì rà mọi việc của mọi dự án máy đó đã viết.
- Một công cụ chờ máy chính nhiều nhất 2,5 giây cho một yêu cầu và 6 giây cho cả lần gọi (`HAN`, `TONG` trong `app/phu.mjs`). `doc-lab gui` chờ tới 60 giây mỗi yêu cầu.
- Mọi lời gọi của máy phụ đi từ địa chỉ Tailscale của chính nó (`tu` trong `may-chinh.json`, đặt làm địa chỉ nguồn của kết nối) tới địa chỉ Tailscale của máy chính (`ip`). Tailscale ở máy phụ đang tắt thì máy không còn địa chỉ `tu`: lời gọi hỏng ngay tại máy (`EADDRNOTAVAIL`), công cụ trả lời tức thì và nói rõ, và không gói nào rời máy.
- Việc bị xoá ở máy phụ rồi làm lại dưới cùng tên có giờ tạo (`tao`) khác. Cửa thấy vậy thì cất bản sao cũ, cùng câu trả lời của nó, vào thư mục ẩn `.cu-<việc>-<giờ>` trong `docs/trang` của bản sao: câu trả lời cho trang cũ không bao giờ hiện thành câu trả lời của trang mới. Việc cất chạy dưới khoá của `viec.json`, cùng khoá mà `saveTraLoi` giữ khi lưu, nên một lần lưu của cửa sổ hoặc xong trước (câu trả lời đi theo bản cũ được cất) hoặc tới sau và bị từ chối; file khoá đi theo thư mục lúc đổi tên thì được xoá khỏi bản đã cất, và `withLock` dựng lại thư mục khi nó biến mất giữa lúc chờ. Bước hỏi đó (`GET /may/viec` kèm `tao`) là đường duy nhất để một việc làm lại vào được: gửi thẳng một file việc mang giờ tạo khác, của việc hay của một vòng, đè lên việc đang có thì cửa từ chối (409).
- `get_answers` chỉ nói `synced: true` khi mọi file của chủ dự án đã về. Máy chính kê một file câu trả lời khác bản ở đây mà lần lấy về hỏng hay hết giờ (`thieu` trong `dongBo`) thì kết quả là `synced: false` kèm câu nói rõ đây chưa phải bản mới nhất; `doc-lab gui` tính việc đó là chưa xong.
- Máy chính nhận trang cả khi chủ dự án đã gửi câu trả lời cho vòng đó. Từ chối ở đó thì hai máy lệch nhau mãi; việc giữ cho trang đã gửi không bị sửa là của công cụ ở máy phụ.

### Cửa

Cửa là cổng nghe thứ hai của tiến trình máy chủ, ở địa chỉ IPv4 Tailscale của máy (`tailscale ip -4`, lệnh tìm trong `PATH`), cổng 8162 (`DOCLAB_MAY_PORT`). Tailscale chưa chạy lúc bật thì máy chủ thử lại 15 giây một lần và ghi lý do vào nhật ký một lần. Cửa đang bật thì máy chủ không tự thoát vì rảnh. Trạng thái nằm ở `<dữ liệu>/nhieu-may.json` (quyền 600): `on`, và ba danh sách theo mã máy của Tailscale, `may` (đã nhận), `cho` (đang chờ), `go` (đã gỡ); mỗi máy có tên, hệ điều hành, tài khoản Tailscale và SHA-256 của khoá.

| Đường | Ai gọi được | Làm gì |
|---|---|---|
| `GET /` | bất kỳ ai tới được cổng | trả một dòng `DOC.LAB`; để thử đường đi qua tường lửa |
| `POST /may/xin` | máy trong mạng, kèm một khoá | ghi lời xin; trả `{ tinhTrang: "cho" / "nhan" / "go", ten }` |
| `GET /may/toi` | máy đã xin, kèm đúng khoá đó | trả `{ tinhTrang, ten }`; máy đã nhận có thêm `xa`, tên miền của link đọc từ xa đang bật |
| `GET /may/ds` | máy đã nhận | các việc của nó ở đây, từng vòng kèm tình trạng và mã băm của file câu trả lời |
| `GET /may/viec?duAn&viec&tao` | máy đã nhận | `{ tep: { tên file: SHA-256 } }` của một việc |
| `PUT /may/tep?duAn&viec&ten` | máy đã nhận | nhận một file của việc |
| `GET /may/tep?duAn&viec&ten` | máy đã nhận | đưa một file câu trả lời, hoặc một ảnh chủ dự án dán |

Khoá đi trong tiêu đề `X-DocLab-Khoa`. Mọi lời từ chối là mã 403 với thân trống. Riêng máy đã nhận thì được nghe lý do khi thứ nó gửi bị từ chối (mã 400, 403, 404, 409, 423 kèm `error`), để công cụ ở đó báo lại cho AI. Thứ không phải HTTP thì không được trả lời gì, và lời hỏi trước `Expect: 100-continue` nhận 403 thân trống chứ không nhận dòng "100 Continue". `duAn` là đường dẫn của dự án ở máy phụ: với máy chính nó chỉ là một cái nhãn và là hạt giống của tên thư mục.

Từng chốt chặn điều gì. Sửa `app/may.mjs` thì giữ đủ:

- Nghe ở địa chỉ Tailscale, không bao giờ ở `0.0.0.0`: chỉ gói tin đi qua Tailscale mới tới được cửa. Mạng nhà, Wi-Fi công cộng và Internet không thấy cổng này.
- `tailscale whois` trên địa chỉ thật của kết nối (`req.socket.remoteAddress`; không bao giờ đọc `Host` hay `X-Forwarded-For`): biết đúng thiết bị nào đang gọi. Thứ được nhớ là mã máy (`StableID`), không phải tên hay địa chỉ; một máy đăng ký lại với Tailscale nhận mã mới, nên với cửa nó là một máy mới: phải xin vào lại, và các trang cũ của nó nằm lại dưới mã cũ. whois không trả lời thì từ chối. Câu trả lời được nhớ 30 giây cho mỗi địa chỉ, lần hỏng 2 giây.
- Chủ dự án nhận từng máy: một máy khác trong cùng mạng Tailscale (máy của người được chia sẻ, máy cũ đã cho đi) không tự vào được.
- Khoá riêng của từng máy: một người dùng khác trên cùng máy phụ, hoặc một chương trình khác ở đó, không gửi được trang dưới tên máy đó. Máy chính chỉ giữ mã băm; khoá không được ghi vào nhật ký.
- Phần của một máy là `<dữ liệu>/may/<băm của mã máy>` (`khoCua`): tên thư mục lấy từ thiết bị whois báo, không từ yêu cầu. Máy A nêu đường dẫn dự án của máy B, của máy chính, hay `../..`, thì file vẫn nằm trong phần của A.
- Tên file gửi lên phải khớp `VAO`; tên file đưa ra phải khớp `RA`. Hai danh sách không giao nhau: thứ máy phụ gửi lên không bao giờ là file câu trả lời, thứ nó lấy về không bao giờ là file trang.
- Ảnh của trang mang tên là mã băm của chính nó (`anh/nd-<12 ký tự>.<đuôi>`) và phải là ảnh thật, nên không đè được lên ảnh chủ dự án dán, vốn cũng nằm dưới `anh/`.
- `checkNoiDung` cho trang, `viecJson` cho file việc. File việc chỉ được ghi khi mọi vòng nó kê đã có file: danh mục không bao giờ nêu một trang chưa tới. File `.html` chỉ nhận cho vòng lưu sẵn: bản `.html` của một trang có câu hỏi do máy chính tự dựng. Một file `.html` tới trước, khi vòng đó chưa có trang, thì bị xoá lúc trang của vòng đó tới.
- Chữ mà cửa sổ hiện trên một dòng phải là một dòng: đường dẫn dự án (nhiều nhất 400 ký tự), tên việc, tên vòng, giờ tạo. Có dấu xuống dòng, ký tự điều khiển hay ký tự đảo chiều đọc (`LA` trong `app/store.mjs`) thì bị từ chối với mã 400.
- Trần: 8 MB một trang, 1 MB file việc, 20 MB trang lưu sẵn, 12 MB ảnh; 200 dự án một máy, 500 việc một dự án, 1.000 ảnh một việc; 8 lời xin đang chờ, mỗi lời 7 ngày; mỗi máy một lời xin (lời xin đầu thắng). Mỗi máy chiếm nhiều nhất 2.048 MB trên đĩa của máy chính (`DOCLAB_MAY_MAX_MB`; `dungLuong` đếm lại cả phần của máy đó, nhớ 60 giây). Một file tính bằng các khối 4 KB nó chiếm, nên một loạt file tí hon cũng làm đầy chỗ như một file lớn, và số file một máy để lại có trần theo. Mỗi máy có nhiều nhất 2.000 việc, tính trên mọi dự án của nó và cả các bản đã cất: danh mục đọc lại mọi việc mỗi khi có file đổi, nên số việc là thứ làm chậm cửa sổ của máy chính. Một máy được trả lời nhiều nhất 4 yêu cầu cùng một lúc, loại nào cũng tính (file đang gửi lên, một việc đang được kê, file đang lấy về); yêu cầu thứ năm nhận mã 423, công cụ ở máy phụ coi là "chưa xong" và làm lại ở lần gọi sau. Hỏi `/may/toi` thì không tính. Cửa nhận nhiều nhất 64 kết nối, mỗi yêu cầu có 15 giây để gửi xong phần đầu và 120 giây để gửi xong cả thân. Bản lưu `.html` máy chính tự dựng chỉ nhúng ảnh tới 4 MB mỗi ảnh và 20 MB cả trang (`app/tinh.mjs`); ảnh còn lại nằm ngoài, trong `anh/`.
- Mỗi máy một hàng: mọi lần ghi của một máy và lần gỡ máy đó chạy lần lượt (`lanLuot`), và lần ghi nào tới lượt cũng xem lại máy còn được nhận với đúng khoá đó không (`conNhan`). Nhờ vậy sau khi chủ dự án gỡ một máy thì không file nào của nó được ghi nữa, kể cả file đang gửi dở lúc gỡ; file đó nhận 403 thân trống.
- `/api/may` (xem, bật, tắt, nhận, gỡ) chỉ chạy cho yêu cầu tại máy: yêu cầu từ xa nhận 403 thân trống, như `/api/xa`. `/api/status` trả cho yêu cầu từ xa thì không có phần `machines`.
- Phía máy phụ: tên file máy chính kê ra chỉ được lấy về khi khớp `RA`, và file câu trả lời phải là JSON. Máy phụ không ghi gì ra ngoài thư mục của đúng việc đó.
- Phía máy phụ, gọi đi từ địa chỉ `tu`: khi Tailscale tắt (máy xách tay ở quán, khoá máy của Tailscale hết hạn), gói tin gửi tới một địa chỉ `100.x` đi ra mạng đang nối, và ai đứng ở địa chỉ đó trên mạng ấy sẽ nhận được khoá cùng các trang, rồi trả về một "câu trả lời của chủ dự án" do họ viết. Buộc địa chỉ nguồn thì lúc đó không có gì được gửi và không gì được nhận. Lúc Tailscale đang chạy, chính nó bảo đảm địa chỉ `ip` là máy chính.

Ba điều làm khác lời thiết kế ban đầu, hoặc thêm vào nó, và vì sao:

- "Không bao giờ nhận thứ gì dưới `anh/`" va với "nhận ảnh mà trang nêu": ảnh của trang được `createRound` cất ở `anh/nd-<băm>.<đuôi>`. Cửa nhận đúng dạng tên đó, kèm phép so mã băm; mọi tên khác dưới `anh/` (ảnh chủ dự án dán) vẫn bị từ chối.
- "Không bao giờ nghe ở địa chỉ tại máy": cửa từ chối `127.0.0.1` và `0.0.0.0`, nhưng nhận các địa chỉ `127.0.0.x` khác. Phép thử đặt cửa ở `127.0.0.2`, và máy chủ không có công tắc nào dành riêng cho phép thử. `tailscale ip -4` thật không bao giờ trả một địa chỉ `127.*`.
- Thêm: máy phụ chỉ gọi đi từ địa chỉ Tailscale của chính nó, và `noi` đòi máy có lệnh `tailscale`. Thiết kế chỉ nói máy chính không tin máy phụ; chiều ngược lại cũng cần, vì câu trả lời lấy về là lời chủ dự án dặn AI.

### Bộ cài: `nhieu-may` và `noi`

Bảng mã dừng nằm ở `node cai-dat.mjs --help`.

- `nhieu-may` dùng chung hai khối với lệnh `tailscale`: `tsChay` (mã 10 và 11) và `dichVu` (file dịch vụ, bật dịch vụ, linger). Nó không khởi động lại dịch vụ đang chạy: cửa được bật ngay trên máy chủ đang chạy, qua `/api/may`. Địa chỉ Tailscale của máy đã đổi thì nó tắt cửa rồi bật lại ở địa chỉ mới.
- Tường lửa: bộ cài chỉ hỏi (`firewall-cmd --state`, `--get-zone-of-interface=tailscale0`, `--get-default-zone`, `--query-port`). Biết chắc cổng bị chặn thì nó in một dòng `lưu ý` kèm đúng một lệnh `sudo`; không biết chắc (máy không có firewalld, giao diện Tailscale ở vùng `trusted`) thì không nói gì. Trên Fedora, vùng mặc định của máy bàn mở sẵn các cổng từ 1025 trở lên.
- `noi <tên>` cài phần công cụ (`cai(true)`: lệnh, skill, đăng ký MCP, bản kê; không mục menu, biểu tượng, luật cửa sổ, dịch vụ), rồi lấy từ `tailscale status --json` hai địa chỉ IPv4: của máy chính và của chính máy này (`Self`). Tên máy chính được so với tên Tailscale cấp trong mạng (`DNSName`: tên đầy đủ, hoặc nhãn đầu của nó), là thứ mỗi mạng chỉ có một; tên máy tự đặt (`HostName`) chỉ được dùng khi không tên trong mạng nào khớp, vì hai máy tự đặt trùng tên được. Hơn một máy khớp thì dừng ở mã 22 và kể từng máy, không chọn máy đầu tiên. File nối ghi mã Tailscale đánh cho máy chính (`id`); lần chạy sau mà cái tên chỉ sang một máy mang mã khác, hoặc một máy Tailscale không nêu mã, thì dừng ở mã 27, không gửi khoá hay trang tới máy đó và không đổi file nối. File nối viết trước khi có trường `id` thì chưa có gì để so: lần chạy `noi` kế tiếp ghi `id` vào. Máy không có lệnh `tailscale` thì dừng ở mã 20: không có đường nào khác để biết chắc hai địa chỉ đó. Khoá được sinh ở đây và ghi vào `may-chinh.json` (quyền 600) trước khi lời xin được gửi. `--xin-lai` chỉ sinh khoá mới khi máy chính nói máy này đã bị gỡ, nên chạy lại lệnh có `--xin-lai` không sinh thêm khoá.
- Hai kiểu cài không ở chung một máy: máy đã cài bản đầy đủ chạy `noi`, hoặc máy phụ chạy lệnh cài thường, `tailscale`, `nhieu-may`, thì dừng với mã 6 và không đổi gì. Máy phụ đã gửi lời xin tới một máy chính mà nêu máy chính khác cũng vậy.
- `kiem` trên máy chính kiểm thêm dịch vụ và cửa; trên máy phụ kiểm file nối và in một dòng `lưu ý` về việc máy chính có trả lời không. `go` trên máy phụ xoá cả `may-chinh.json` và `cho-gui.json`: khoá không nằm lại trên đĩa.

### Thử mà không cần máy thứ hai

`cong-cu/thu-nhieu-may.mjs` dựng mọi máy trên một máy:

- Máy chính là một máy chủ thử ở cổng 8171, với lệnh `tailscale` giả trên một `PATH` đóng kín (`mayGia` trong `cong-cu/chung.mjs`, cùng cách với bộ thử bộ cài). Lệnh giả trả `ip -4` là `127.0.0.2`, nên cửa nghe ở `127.0.0.2:8172`; `whois` của nó trả lời theo file kịch bản: `127.0.0.3` là máy A, `127.0.0.4` là máy B, vài địa chỉ khác là các máy chỉ để xin vào, còn lại là máy lạ.
- Máy phụ là một thư mục nhà giả với các lệnh giả của nó. Lệnh `tailscale` giả ở đó báo địa chỉ của máy ấy (`127.0.0.3`, `127.0.0.4`…), bộ cài ghi nó vào file nối, và công cụ gọi đi từ địa chỉ đó: đúng đường của một máy thật. App không có biến hay công tắc nào dành cho phép thử, ở máy chính cũng như ở máy phụ.
- Yêu cầu thô tới cửa được gửi bằng `http.request` với `localAddress`, để đóng vai máy lạ, máy đang chờ, máy đưa khoá của máy khác.
- Địa chỉ nuốt gói tin được giả bằng một tiến trình nghe với hàng đợi một chỗ rồi tự đứng yên một phút, không nhận kết nối nào: khi hàng đợi đầy, Linux bỏ mọi gói xin nối mới. Hai kiểu hỏng khác là một máy chủ nhận kết nối rồi im lặng, và một máy chủ trả lời mỗi yêu cầu sau hơn 2 giây. Tailscale tắt ở máy phụ được giả bằng một file nối ghi địa chỉ `tu` mà máy không có.
- Mỗi lần gọi công cụ ở máy phụ bị giết sau 20 giây: một công cụ treo làm phép thử hỏng chứ không làm bộ thử đứng chờ.
- Lệnh `nhieu-may` được thử trên một máy giả thứ hai (máy chủ ở 8173, cửa ở 8174), nơi `systemctl` giả chạy thật dòng `ExecStart`.
- Cuối bộ, mọi khoá đã dùng được tìm trong mọi chữ các lệnh và công cụ đã in, trong nhật ký máy chủ, và trong mọi file của các máy giả: chỉ được có trong `may-chinh.json` của chính máy đó.

Bộ thử này đã được thử lại bằng đột biến, ngày 2026-12-06: chép app sang một thư mục tạm, phá đúng một chốt (sửa một dòng), cho bộ thử trong bản sao dừng ở phép thử hỏng đầu tiên, rồi chạy. Bản sao không sửa gì thì bộ thử đạt. 55 chốt được phá lần lượt, và cả 55 lần bộ thử đều hỏng; không đột biến nào sống sót:

- Cửa (8): nghe ở mọi địa chỉ; chịu nghe ở `0.0.0.0` và `127.0.0.1`; whois hỏng vẫn coi là một máy; không đòi khoá đúng dạng; máy đã nhận thì khoá nào cũng được; bỏ chốt "chỉ máy đã nhận"; nhận ra máy bằng khoá thay vì bằng thiết bị; tin `X-Forwarded-For`.
- Xin vào và gỡ (7): lời xin không có trần; không hết hạn; máy đang chờ xin đè bằng khoá khác; `/may/toi` trả lời dù khoá sai; máy chưa được nhận cũng biết tên miền đọc từ xa; gỡ máy mà không bỏ nó khỏi danh sách đã nhận; hai máy cùng tên thì nhận máy đầu tiên.
- File đi qua cửa (19): nhận mọi tên file; đưa ra mọi tên file; không kiểm nội dung trang; không kiểm đường dẫn ảnh trong trang; ảnh không so mã băm với tên; ảnh không cần là ảnh; không trần cỡ file; file quá lớn thì đọc tới hết thay vì cắt kết nối; ghi cả file gửi dở; không trần số dự án, số việc, số ảnh; file việc không đòi file của từng vòng; file việc không so mã việc; nhận `.html` đè lên vòng có câu hỏi; thư mục dự án lấy thẳng từ đường dẫn máy kia gửi; không kiểm đường dẫn dự án; tên việc lấy thẳng từ yêu cầu; việc làm lại không cất bản sao cũ.
- Khoá (5): máy chính lưu khoá thay vì mã băm; ghi khoá vào nhật ký; file trạng thái của cửa ai cũng đọc được; file nối ai cũng đọc được; bộ cài in khoá ra.
- Máy chủ (5): `/api/may` gọi được từ xa; `/api/status` từ xa kể về cửa; cửa bật mà máy chủ vẫn tự thoát vì rảnh; máy chưa bật mở từ xa mà yêu cầu trông như từ xa vẫn được trả lời; yêu cầu mang tiêu đề của đường hầm được coi là yêu cầu tại máy.
- Công cụ của AI ở máy chính (4): `create_round`, `add_html`, `add_option` ghi được vào bản sao; dự án mặc định có thể là một bản sao.
- Máy phụ (5): lấy về mọi tên file máy chính kê; nhận file câu trả lời không phải JSON; gọi đi từ địa chỉ nào cũng được; một yêu cầu không có hạn giờ; một lần gọi công cụ không có trần thời gian.
- Bộ cài (2): máy cài bản đầy đủ chạy được `noi`; máy phụ chạy được lệnh cài bản đầy đủ.

Hai đột biến (thư mục dự án lấy từ đường dẫn gửi lên; gọi đi từ địa chỉ nào cũng được) làm hỏng một phép thử về chức năng ở đầu bộ, nên phép thử riêng của chúng chưa được chạy tới. Lần chạy đột biến đầu còn lộ ba chỗ yếu của chính bộ thử, đã sửa: bỏ hạn giờ của máy phụ thì bộ thử đứng chờ chứ không hỏng (nay mỗi lần gọi công cụ bị giết sau 20 giây); tiến trình giả địa chỉ nuốt gói tin sống sót khi bộ thử bị giết và giữ cổng của lần chạy sau (nay nó tự thoát sau một phút, và bộ thử không chờ nó vô hạn); phép thử "cửa bật thì máy chủ không tự thoát" dừng vì lỗi nối thay vì báo hỏng.

Một lần kiểm với Tailscale thật, ngày 2026-12-06 (Tailscale 1.104.7), làm tay trên một máy: máy chủ thử ở cổng 8169 với thư mục dữ liệu riêng, cửa ở cổng 8175 nghe ở địa chỉ Tailscale thật của máy; "máy phụ" là một thư mục nhà giả trên chính máy đó, `PATH` chỉ có lệnh `tailscale` thật, `node` và vài công cụ nền. Kết quả: cửa trả lời ở địa chỉ Tailscale và ở tên máy trong mạng, không trả lời ở `127.0.0.1`; kết nối từ chính máy đó tới địa chỉ Tailscale của nó mang địa chỉ nguồn là địa chỉ ấy, và `tailscale whois` thật gọi đúng tên máy (`ComputedName`), mã máy khớp với lời xin máy chủ ghi; với chính máy mình thì whois không có hệ điều hành. `noi` dừng ở mã 24, được nhận, rồi xong; file nối ghi đúng địa chỉ Tailscale thật của máy ở cả `ip` và `tu`, và mọi lời gọi sau đó đi được từ địa chỉ `tu` ấy; một trang đi lên, câu trả lời đi về, hai file giống nhau từng byte; khoá không có trong nhật ký hay chữ in ra. Sửa `tu` thành một địa chỉ máy không có thì `status` trả lời sau 65 mili giây rằng Tailscale ở máy này đang tắt, dù cửa vẫn mở. Máy chủ thử được tắt theo PID. Chưa kiểm: gói tin đi từ một máy khác qua tường lửa của máy chính.

Sau lần thử đột biến đó, bản dựng được đưa cho một AI khác rà, cùng ngày: nó chỉ nhận mã nguồn và các điều phải giữ, không nhận kết luận nào, và được dựng máy giả riêng để thử. Nó bẻ được mười chỗ, chỗ nào cũng kèm cách làm lại. Bộ thử cũ không thấy chỗ nào trong đó: phép thử đột biến chỉ hỏi "chốt đã có thì có được kiểm không", không hỏi "còn thiếu chốt nào". Mười chỗ, và cách từng chỗ được đóng lại:

1. Câu trả lời cho trang cũ thành câu trả lời của một việc được làm lại dưới cùng tên (khi hai việc chạm nhau đúng lúc, và từ một cửa sổ đã báo "ngừng lưu" mà vẫn lưu). Đóng bằng khoá của `viec.json` ở cả hai phía, `tao` cửa sổ gửi kèm, và `baoSua` ngừng lưu thật.
2. `noi <tên>` nối vào máy đầu tiên tự đặt đúng cái tên đó, ở lần đầu và cả các lần chạy lại: khoá và trang đi tới máy ấy, và "câu trả lời của chủ dự án" nó viết được nhận. Đóng bằng cách so tên trong mạng trước, dừng khi hơn một máy khớp, và ghi mã máy vào file nối (mã 27).
3. Một máy đã nhận gửi 40 dự án là đẩy mọi dự án khác ra khỏi danh mục. Đóng bằng cách lấy bản sao từ đĩa, không qua danh sách 40 mục.
4. `get_answers` nói `synced: true` trong khi câu trả lời mới chưa về. Đóng bằng `thieu`.
5. Tên việc và đường dẫn dự án của một máy đi nguyên văn vào lời nhắn chủ dự án dán cho AI và vào `status` của máy chính. Đóng bằng luật một dòng ở cửa, `status` chỉ nêu mã, lời nhắn nêu mã việc, và `otherMachine` ở các công cụ đọc.
6. Bộ nhớ và đĩa của máy chính chỉ có trần theo từng file. Đóng bằng trần theo máy (chỗ trên đĩa tính theo khối 4 KB, số việc), trần số yêu cầu được trả lời cùng lúc, hạn giờ và trần kết nối của cửa, và trần ảnh nhúng.
7. Gỡ một máy không dừng được file nó đang gửi dở. Đóng bằng `lanLuot` và `conNhan`.
8. Một vòng có câu hỏi mang được một file `.html` do máy khác làm, nếu file đó tới trước. Đóng bằng cách xoá file đó khi trang tới.
9. Trang HTML lưu sẵn, mở làm tài liệu của cửa sổ, tự đưa được cửa sổ sang địa chỉ khác. Đóng bằng khung (xem "Những chỗ dễ sửa sai").
10. Vài lỗi nhỏ: mã 500 thay cho 400, thư mục việc tên "undefined", mã 404 cho một mã việc sai, lời báo lệch khi hai lời gọi gửi cùng lúc, thứ không phải HTTP vẫn được trả lời.

Mỗi chỗ có phép thử ở mục 16 của `cong-cu/thu-nhieu-may.mjs` (chỗ 9 ở `cong-cu/thu-cua-so.mjs`). Các phép thử đó đã được chạy trên mã trước khi sửa (bản của commit `4515313`, chép sang một thư mục tạm): 24 phép thử hỏng, gồm cả 17 phép thử mới của mục 16; trên mã đã sửa thì cả 173 phép thử đạt. Lần chạy đó cũng bắt được một phép thử của chính mục 16 đạt mà không kiểm gì (một câu lệnh rơi vào sau dấu chú thích, phép so đọc phải giá trị cũ của biến); nó được viết lại. Đợt sửa thứ hai thêm trần số việc, cách tính theo khối 4 KB, trần yêu cầu cùng lúc cho mọi loại yêu cầu, chốt giờ tạo của file việc và chốt "không nêu mã" của `noi`: sáu phép thử thêm hoặc viết lại cho đợt đó đều hỏng trên commit trước nó (`012ca7c`) và đạt trên mã này, 176 phép thử. Hai điều biết mà chưa đóng: một máy bị gỡ kèm `--xoa` rồi được nhận lại thì file câu trả lời cũ còn nằm ở máy đó mà máy chính không kê nữa (không gì ghi đè nó, và nó không được gửi đi đâu); và một đường dẫn dự án hợp lệ, một dòng, vẫn có thể là một câu chữ: cửa sổ hiện nó như tên một thư mục, công cụ của AI ở máy chính không nêu nó.

Chưa có phép thử cho: hai máy thật; máy phụ chạy Windows hoặc macOS; lời nhắc tường lửa với firewalld thật đang chặn cổng (mới thử với lệnh giả; trên máy thật mới chạy các lệnh hỏi, và chúng nói cổng đang mở); whois của một máy khác đi qua cửa (mới qua cửa với chính máy mình); địa chỉ Tailscale đổi khi cửa đang mở mà không ai chạy lại `nhieu-may`; Tailscale tắt thật ở một máy phụ (mới thử bằng một địa chỉ máy không có), kể cả việc gói tin có rời máy hay không khi đó; lần hỏi whois hết hạn nhớ sau 30 giây; hai công cụ ở máy phụ gửi cùng một việc cùng lúc; file hàng chục MB qua mạng chậm bằng `doc-lab gui`; trần 2.048 MB mặc định của một máy (mới thử với trần đặt vài MB); hai nghìn việc gửi thật qua cửa (phép thử dựng sẵn thư mục việc trống) và cửa sổ của máy chính khi danh mục có từng ấy việc; hạn 120 giây và trần 64 kết nối của cửa; `tailscale status --json` thật có hai máy trùng tên (mới thử với lệnh giả); `claude mcp add` thật trên một máy phụ.

Phần còn riêng của Linux trên đường của máy phụ, để việc đưa sang Windows biết phải đụng vào đâu. `app/phu.mjs`, `app/tools.mjs` và `app/nhieu-may.mjs` là Node thuần. Còn lại:

- `cai-dat.mjs` từ chối mọi hệ khác Linux (mã 3), kể cả lệnh `noi`.
- Lệnh `doc-lab` là hai file bash: file bộ cài sinh ra ở `~/.local/bin/doc-lab`, và `bin/doc-lab`. Máy chủ MCP được đăng ký bằng dòng lệnh `~/.local/bin/doc-lab mcp`; `doc-lab gui`, `doc-lab status`, `doc-lab goi` và `doc-lab cai-dat` cũng đi qua hai file đó.
- Bộ cài tìm `claude` và `tailscale` bằng đúng tên đó trong `PATH`, và đòi file có quyền chạy: không biết tới `tailscale.exe` hay `claude.cmd`. Không thấy `tailscale` thì `noi` dừng ở mã 20.
- Quyền 600 của `may-chinh.json` không có nghĩa trên Windows, và phép xét "file đã đúng chỗ chưa" của nó so đúng số 600: ở đó file sẽ bị ghi lại ở mỗi lần chạy.
- Lời của các dòng `dừng` nêu lệnh Linux (`sudo tailscale up`), và các đường dẫn bộ cài ghi (`~/.local/bin`, `~/.claude/skills`) theo lối Linux.

## Skill quy trình

`skill/spec-truoc-plan-sau/SKILL.md` viết ngày 2026-12-05 từ danh sách "Đã chốt" của việc "Quy trình làm việc và app DOC.LAB" (câu 1, 2 và 7). Theo câu trả lời của chủ dự án cho vòng 7 (câu 22 và 23), nó được cài cho mọi dự án trên máy: `~/.claude/skills/spec-truoc-plan-sau/SKILL.md` là bản sao của file này. Bộ cài chép nó khi được gọi với `--them-skill spec-truoc-plan-sau`, và nhớ lựa chọn đó: sửa file nguồn xong thì chạy lại `doc-lab cai-dat`. Skill không nhắc tới bộ game-brief: chủ dự án dặn không nối bộ đó vào và sẽ đưa cấu trúc mới sau.

Thử skill bằng agent mới, mỗi agent một tình huống, trên dự án giả có sẵn một spec đã duyệt: việc nhỏ, việc có thể là tính năng mới, câu trả lời "bổ sung" mà đụng dòng lõi, khởi động dự án, lập plan, dự án game, và một lượt chỉ đưa phần mô tả để xem nó có gọi skill đúng lúc không. Các dự án giả gọi công cụ qua một lệnh bọc đặt `DOCLAB_DATA`, `DOCLAB_ROOTS` và `DOCLAB_PORT` riêng, để app thật không thấy chúng. Mỗi agent trả về tin nó sẽ gửi chủ dự án, file đã đổi, và nhật ký những câu trong skill nó phải đoán nghĩa.

## Git

Remote `origin` là repo công khai `SlaMakeGameNoCode/HtmlReportTool` trên GitHub, đi qua bí danh SSH `github-htmlreporttool` (khoá deploy riêng của repo này trong `~/.ssh/config`). Thư mục `docs/` nằm trong `.gitignore`: nó chứa các trang trao đổi có lời và ảnh của chủ dự án, chưa đưa lên repo công khai cho tới khi chủ dự án quyết. Stage theo đường dẫn, không `git add -A`.
