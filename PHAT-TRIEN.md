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
node cong-cu/thu.mjs           chạy cả sáu bộ
node cong-cu/thu-kho.mjs       phần ghi file
node cong-cu/thu-may-chu.mjs   máy chủ, các chốt chặn, mở từ xa, công cụ qua dòng lệnh và MCP, lệnh doc-lab
node cong-cu/thu-trang.mjs     trang làm việc, trong Chrome không màn hình
node cong-cu/thu-cua-so.mjs    cửa sổ app, trong Chrome không màn hình
node cong-cu/thu-keo-tha.mjs   kéo thả trong cửa sổ app
node cong-cu/thu-man-hep.mjs   màn điện thoại 390 px, đi qua đường từ xa (một đường hầm giả tại máy); cần lệnh openssl
node cong-cu/chup.mjs [thư mục ghi ảnh]
                               chụp ảnh giao diện trên một dự án giả, để nhìn lại sau khi sửa; ảnh 8 đến 10 là màn điện thoại,
                               ảnh 11 đến 14 là phương án AI thêm vào sau và phương án của chủ dự án, ở màn rộng và ở 390 px
node cong-cu/trang-cho-chat.mjs <vong-<n>.json> <file .html>
                               dựng bản chỉ để đọc của một trang cho khung chat của T3 Code (chưa có phép thử riêng)
```

Mọi bộ chạy trên dự án giả trong `~/DataRam/doc-lab-thu/`, cổng 8163 tới 8168, thư mục dữ liệu riêng. Không thử trên dự án thật và không dùng cổng 8161. Chrome không màn hình lấy ở `~/.t3/tools/chrome-headless-shell/`; máy khác thì đặt biến `DOCLAB_CHROME`.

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
- `add_option` giữ khoá của `viec.json` (không vòng mới nào chen vào) rồi khoá của file câu trả lời (chủ dự án không bấm gửi chen vào giữa lúc kiểm và lúc ghi). Nó không ghi gì vào file câu trả lời. Thứ tự khoá luôn là `viec.json` trước, file câu trả lời sau; `themVong` chỉ giữ khoá đầu, `saveTraLoi` chỉ giữ khoá sau.
- Danh sách công cụ (`TOOLS` trong `app/tools.mjs`) được nạp vào mọi phiên AI có MCP `doc-lab`, và `rules/doc-rules.md` được đọc bằng `get_guide` ở mọi phiên có viết trang: mỗi chữ thêm vào là thêm token cho các phiên đó. Đo ngày 2026-12-06: `JSON.stringify(TOOLS).length` là 5.113 ký tự với tám công cụ, 6.123 ký tự với chín công cụ; `rules/doc-rules.md` từ 8.489 lên 9.207 ký tự. Phép thử chặn mô tả của `add_option` ở 400 ký tự.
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

## Đã cài gì lên máy

Cài ngày 2026-12-05, sau khi chủ dự án chọn "cài đủ bốn thứ" ở câu 15, vòng 4.

- Lệnh: `~/.local/bin/doc-lab`, bản sao của `bin/doc-lab`. Sửa `bin/doc-lab` xong thì `install -m 755 bin/doc-lab ~/.local/bin/`, rồi chạy `--help` và `status`. Muốn thử bật và tắt thì dùng một cổng thử (`DOCLAB_PORT=8169` cùng `DOCLAB_DATA` và `DOCLAB_ROOTS` riêng); không bật tắt máy chủ thật ở cổng 8161 khi chủ dự án đang mở cửa sổ.
- Mục trong menu ứng dụng: `~/.local/share/applications/doc-lab.desktop`. Biểu tượng: `~/.local/share/icons/hicolor/scalable/apps/doc-lab.svg`, bản sao của `ui/icon.svg`. Sửa file `.desktop` xong thì `desktop-file-validate` rồi `kbuildsycoca6`.
- Biểu tượng riêng trên thanh tác vụ (KDE Plasma, Wayland): Chrome bản Flatpak đặt mọi cửa sổ của nó dưới tên `com.google.Chrome`, kể cả cửa sổ `--app`; `--class` và biến `CHROME_DESKTOP` không đổi được điều đó (đã thử ngày 2026-12-05), nên cửa sổ DOC.LAB bị gộp vào biểu tượng Chrome. Cách chữa trên máy này là một luật cửa sổ của KWin, nhóm `doc-lab-cua-so` trong `~/.config/kwinrulesrc`: cửa sổ có lớp khớp `com\.google\.[Cc]hrome` và tiêu đề khớp `DOC\.LAB$` thì bị ép `desktopfile=doc-lab` (`desktopfilerule=2`). Ghi bằng `kwriteconfig6 --file kwinrulesrc --group doc-lab-cua-so --key …`, rồi `qdbus-qt6 org.kde.KWin /KWin reconfigure`. Vì luật dựa vào tiêu đề, mọi cửa sổ của app phải giữ tiêu đề kết thúc bằng `DOC.LAB`. Mục `applications:doc-lab.desktop` đã được ghim vào thanh tác vụ. Kiểm: `qdbus-qt6 org.kde.KWin /KWin getWindowInfo <mã cửa sổ>` phải ra `desktopFile: doc-lab`.
- MCP `doc-lab`: Claude Code, hai hồ sơ `~/.claude` và `~/.claude-horus` (scope user), dòng lệnh `~/.local/bin/doc-lab mcp`. Kiểm bằng `claude mcp get doc-lab` cho từng hồ sơ; không dùng `claude mcp list`.
- Skill `doc-lab`: `~/.claude/skills/doc-lab/SKILL.md`, bản sao của `skill/doc-lab/SKILL.md`. Thư mục skills của hồ sơ Horus là một lối tắt trỏ về thư mục đó, nên cả hai hồ sơ dùng chung một file.
- Dữ liệu app: `~/DataRam/doc-lab/` (`state.json`, `server.log`, `app.log`, và `xa.json` khi máy có địa chỉ mở từ xa cố định).
- Hồ sơ Chrome của cửa sổ app: `~/.var/app/com.google.Chrome/data/doc-lab-app/`.
- Địa chỉ mở từ xa cố định (2026-12-05, chủ dự án chọn Tailscale Funnel): Funnel và chứng chỉ HTTPS đã được chủ dự án bật cho mạng Tailscale của họ; `sudo tailscale funnel --bg 8161` đã chạy một lần, cấu hình do tailscaled giữ và còn nguyên sau khi máy khởi động lại (xem: `tailscale funnel status`); `doc-lab xa co-dinh <máy>.<mạng>.ts.net` đã đặt địa chỉ. In lại link: `doc-lab xa`.
- Dịch vụ giữ máy chủ chạy: `~/.config/systemd/user/doc-lab.service`, bật bằng `systemctl --user enable --now doc-lab`. Nội dung:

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

  Máy chủ thoát với mã 0 (`doc-lab stop`, tự thoát vì rảnh) thì systemd để yên; chết kiểu khác thì 10 giây sau được bật lại (đã thử bằng `kill -9`). Người dùng của máy có `Linger=yes`, nên dịch vụ chạy từ lúc máy khởi động, chưa cần đăng nhập. Sửa mã trong `app/` xong thì khởi động lại bằng `systemctl --user restart doc-lab`: sau `doc-lab stop`, lệnh `doc-lab` bật máy chủ ngoài dịch vụ này, và máy chủ đó chết thì không ai bật lại.

Gỡ: `systemctl --user disable --now doc-lab` rồi xoá file dịch vụ, `sudo tailscale funnel reset`, `doc-lab stop`, `claude mcp remove doc-lab -s user` cho từng hồ sơ, rồi xoá các file trên.

Chưa làm: đăng ký cho Codex và các AI khác, đưa app vào gói `bo-cai` của kho kinh nghiệm.

## Skill quy trình

`skill/spec-truoc-plan-sau/SKILL.md` viết ngày 2026-12-05 từ danh sách "Đã chốt" của việc "Quy trình làm việc và app DOC.LAB" (câu 1, 2 và 7). Theo câu trả lời của chủ dự án cho vòng 7 (câu 22 và 23), nó được cài cho mọi dự án trên máy: `~/.claude/skills/spec-truoc-plan-sau/SKILL.md` là bản sao của file này, hai hồ sơ Claude dùng chung. Sửa file nguồn xong thì chép lại sang đó. Skill không nhắc tới bộ game-brief: chủ dự án dặn không nối bộ đó vào và sẽ đưa cấu trúc mới sau.

Thử skill bằng agent mới, mỗi agent một tình huống, trên dự án giả có sẵn một spec đã duyệt: việc nhỏ, việc có thể là tính năng mới, câu trả lời "bổ sung" mà đụng dòng lõi, khởi động dự án, lập plan, dự án game, và một lượt chỉ đưa phần mô tả để xem nó có gọi skill đúng lúc không. Các dự án giả gọi công cụ qua một lệnh bọc đặt `DOCLAB_DATA`, `DOCLAB_ROOTS` và `DOCLAB_PORT` riêng, để app thật không thấy chúng. Mỗi agent trả về tin nó sẽ gửi chủ dự án, file đã đổi, và nhật ký những câu trong skill nó phải đoán nghĩa.

## Git

Remote `origin` là repo công khai `SlaMakeGameNoCode/HtmlReportTool` trên GitHub, đi qua bí danh SSH `github-htmlreporttool` (khoá deploy riêng của repo này trong `~/.ssh/config`). Thư mục `docs/` nằm trong `.gitignore`: nó chứa các trang trao đổi có lời và ảnh của chủ dự án, chưa đưa lên repo công khai cho tới khi chủ dự án quyết. Stage theo đường dẫn, không `git add -A`.
