# DOC.LAB

Nơi chủ dự án đọc và trả lời. AI (Claude Code, Codex, opencode...) viết một trang gồm các tab chữ và các câu hỏi có phương án; chủ dự án mở cửa sổ app để đọc, chọn phương án, bôi đen một đoạn để hỏi hoặc góp ý ngay cạnh đoạn đó, dán ảnh; AI đọc lại câu trả lời bằng công cụ rồi làm tiếp hoặc viết vòng sau.

Trang và câu trả lời là file trong thư mục dự án. App không có AI riêng và không cần khoá API nào.

## Cài đặt

Cần một máy Linux, Node 20 trở lên và `git`. Windows và macOS chưa được hỗ trợ: bộ cài từ chối chạy ở đó.

Cách ít việc nhất là nhờ AI của bạn (Claude Code, Codex...), bằng một câu: "cài DOC.LAB từ https://github.com/SlaMakeGameNoCode/HtmlReportTool". AI đọc file `skill/cai-dat-doc-lab/SKILL.md` của repo này (đọc thẳng trên GitHub, hoặc tải mã về rồi đọc) và làm theo từng bước trong đó: tải mã về, hỏi dự án của bạn nằm ở đâu nếu nó chưa biết, chạy bộ cài, kiểm lại, rồi hỏi bạn một câu về việc đọc từ xa.

Tự cài:

```
git clone https://github.com/SlaMakeGameNoCode/HtmlReportTool ~/.local/share/doc-lab
cd ~/.local/share/doc-lab
node cai-dat.mjs           cài; chạy lại bao nhiêu lần cũng được
node cai-dat.mjs kiem      kiểm: mã thoát 0 khi đủ, thiếu gì thì nêu tên từng thứ
```

Bộ cài in mỗi việc một dòng: `xong`, `đã có`, `bỏ qua` kèm lý do, hoặc `lỗi` kèm cách chữa. Nó làm bốn việc:

- đặt lệnh `doc-lab` vào `~/.local/bin`;
- thêm mục DOC.LAB vào menu ứng dụng (máy KDE dùng Chrome bản Flatpak: kèm một luật cửa sổ, để app có biểu tượng riêng trên thanh tác vụ);
- với Claude Code: chép skill `doc-lab` và đăng ký máy chủ MCP `doc-lab` cho từng hồ sơ (AI khác: xem "Chưa có");
- ghi những gì đã cài vào `cai-dat.json` trong thư mục dữ liệu, để về sau kiểm và gỡ.

Dự án của bạn nằm ngoài thư mục nhà (ổ khác, `/mnt/...`) thì khai thêm: `node cai-dat.mjs --thu-muc <thư mục>`. Thêm `--xem` vào lệnh nào của bộ cài cũng được: nó chỉ in ra việc sẽ làm, không đổi gì. Mọi tham số: `node cai-dat.mjs --help`. Công cụ và skill có mặt ở các phiên AI mở sau khi cài. Máy đã cài thì gọi bộ cài bằng `doc-lab cai-dat`.

- **Đọc từ xa** (không bắt buộc): `doc-lab cai-dat tailscale` đặt một link cố định để đọc và trả lời trang từ điện thoại hoặc máy khác. Việc này dùng Tailscale (miễn phí, cần một tài khoản) và tạo một link công khai trên Internet: ai cầm link kèm khoá thì mở được. Lệnh dừng lại ở mỗi việc chỉ bạn làm được (đăng nhập Tailscale, bấm bật hai tính năng trên trang tài khoản, chạy một lệnh `sudo`) và nói rõ việc đó; làm xong thì chạy lại nó, tới khi nó in ra link. Xem "Địa chỉ cố định".
- **Cập nhật:** `git pull` trong thư mục app, rồi `doc-lab cai-dat`. Nó nhắc khi máy chủ đang chạy cần khởi động lại.
- **Gỡ:** `doc-lab cai-dat go`. Trang và câu trả lời trong các dự án không bị đụng tới; thư mục dữ liệu của app được giữ, trừ khi thêm `--ca-du-lieu`.

## Dùng

Nói với AI bằng lời, ví dụ: "đưa các phương án lên DOC.LAB cho tôi chọn", "tôi trả lời xong rồi, đọc đi". AI gọi các công cụ của MCP `doc-lab`, hoặc cùng các công cụ đó qua lệnh `doc-lab goi`. Công cụ làm việc thẳng trên file và không bật thứ gì; chỉ `open_viewer` mở cửa sổ.

Máy đã cài có lệnh `doc-lab`:

```
doc-lab                      mở cửa sổ app
doc-lab <thư mục dự án>      mở app ở trang mới nhất của dự án đó
doc-lab --no-open            chỉ bật máy chủ
doc-lab status               xem trạng thái
doc-lab stop                 tắt máy chủ
doc-lab xa                   mở từ xa: in ra link có khoá để mở app trên điện thoại hoặc máy khác (xem "Dùng từ xa")
doc-lab xa tat               tắt mở từ xa
doc-lab xa co-dinh <tên>     đặt một địa chỉ cố định cho mở từ xa: link dùng mãi (xem "Địa chỉ cố định")
doc-lab xa khoa-moi          đổi khoá của địa chỉ cố định
doc-lab mcp                  máy chủ MCP qua stdio (dòng lệnh đăng ký với công cụ AI)
doc-lab goi <công cụ> ...    gọi một công cụ từ dòng lệnh; doc-lab goi liệt kê công cụ
doc-lab cai-dat ...          bộ cài: cập nhật, kiểm (kiem), đặt đọc từ xa (tailscale), gỡ (go); xem "Cài đặt"
```

Không ngồi ở máy đang chạy app thì mở app từ xa bằng `doc-lab xa`: xem mục "Dùng từ xa".

Ba skill đi kèm nằm trong `skill/`: `doc-lab` (trình tự một phiên dùng app), `spec-truoc-plan-sau` (quy trình: spec trước, plan sau, và cách xếp loại một yêu cầu mới) và `cai-dat-doc-lab` (cho AI cài app giúp người dùng). Bộ cài chép `doc-lab` vào Claude Code; hai skill kia được chép khi thêm `--them-skill <tên>`. Công cụ AI khác: chép thư mục của skill vào thư mục skill của công cụ đó.

Máy chưa cài lệnh đó: `open_viewer` tự bật máy chủ và mở trang `http://127.0.0.1:8161/` trong trình duyệt mặc định. Mở tay: `node <thư mục app>/app/server.mjs`, rồi mở địa chỉ trên. Máy chủ tự thoát sau 20 phút không còn cửa sổ nào mở và không có yêu cầu nào.

Trong cửa sổ app:

- Cột trái là danh mục. "Theo dự án": dự án, rồi việc, rồi các vòng, vòng mới nhất ở trên. "Mới nhất": một danh sách, trang vừa đổi ở trên, có ô lọc theo dự án khi có từ hai dự án. Trang đang chờ chủ dự án được ghim ở nhóm "Đang chờ bạn". Ô tìm tìm theo tên việc, tên trang và tên dự án, không cần gõ dấu.
- Bấm một dòng thì trang mở ở ô bên phải. "Chia đôi" mở hai trang cạnh nhau; trang bấm tiếp theo mở ở ô đang dùng (ô có gạch xanh), bấm vào ô nào thì ô đó thành ô đang dùng.
- "Cửa sổ riêng" tách trang ra một cửa sổ khác. Dòng của nó trong danh mục mang nhãn "Cửa sổ riêng" cho tới khi cửa sổ đó đóng.
- Kéo bằng chuột cũng làm được hai việc trên. Kéo một dòng của danh mục, hoặc tiêu đề của một ô, rồi thả vào nửa trái hay nửa phải của vùng trang: trang mở ở ô đó; thả vào nửa phải khi chưa chia thì app tự chia đôi; trang đang ở ô kia thì hai ô đổi trang cho nhau. Kéo ra ngoài cửa sổ app rồi thả: trang mở ở cửa sổ riêng.

Trong một trang:

- Bấm "Chọn phương án này" để chọn, bấm lần nữa để bỏ chọn. Ô "Ý của bạn cho câu này" để ghi thêm.
- Không phương án nào vừa ý thì bấm "Thêm phương án của tôi" ở dưới các phương án của câu đó: viết tên phương án và, nếu muốn, vài dòng mô tả, rồi bấm "Lưu phương án". Nó hiện thành một thẻ mang tên "Phương án của bạn", nằm sau các phương án của AI, và được chọn luôn; chọn sang phương án khác thì thẻ vẫn còn đó. Mỗi câu một phương án của bạn; sửa và xoá bằng hai nút trên thẻ. Phương án bạn thêm không có phần hệ quả: AI nêu hệ quả của nó trong báo cáo hoặc ở vòng sau, và hỏi lại trước khi làm nếu trong đó có điều bạn cần biết.
- Khi một cách làm mới nảy ra trong chat lúc trang còn chờ bạn, AI thêm nó vào đúng câu đó, có đủ phần "Là gì" và "Hệ quả". Thẻ mới hiện ngay trên trang đang mở, cuối các phương án của AI, mang nhãn "Mới thêm", và chọn được như các phương án khác. Trang không nạp lại: chữ bạn đang gõ và chỗ bạn đang đọc giữ nguyên. Câu đó nằm ở tab khác, hoặc thẻ mới nằm ngoài màn hình, thì nút tab của câu mang dấu "mới" cho tới khi thẻ đó hiện ra trước mắt bạn. Bấm "Gửi cho AI" khi còn phương án mới chưa xem thì lời báo sau khi gửi nhắc câu đó. Bạn đã gửi rồi thì AI không thêm vào trang đó nữa mà viết vòng mới.
- Bôi đen một đoạn chữ rồi bấm "Hỏi về đoạn này" hoặc "Góp ý đoạn này": ô gõ mở ở cột bên phải, ngang với đoạn đó. Ctrl+Enter để lưu. Cuối mỗi tab có hai nút để hỏi và góp ý chung cho cả tab.
- Dán ảnh vào ô gõ bằng Ctrl+V. Ảnh được thu nhỏ còn tối đa 1600 điểm ảnh cạnh dài và lưu thành file.
- Mọi thay đổi tự lưu. Trả lời xong thì bấm "Gửi cho AI", rồi nhắn AI trong chat; nút "Chép lời nhắn cho AI" chép sẵn một câu có đường dẫn file câu trả lời. Sửa sau khi gửi thì dấu đã gửi tự gỡ, cần bấm gửi lại.
- Việc có vòng mới thì các vòng cũ chỉ còn để đọc.

## Dùng từ xa

Không ngồi ở máy đang chạy app thì mở app qua một đường hầm của Cloudflare. Máy chủ của app vẫn chỉ nghe ở máy đó; một chương trình tên `cloudflared` chạy cạnh nó và đưa yêu cầu từ một địa chỉ công khai dạng `https://<tên ngẫu nhiên>.trycloudflare.com` vào. Không cần tài khoản Cloudflare và không cần tên miền riêng.

```
doc-lab xa        bật mở từ xa và in ra link có khoá
doc-lab xa tat    tắt: link và khoá hết dùng được
```

- `doc-lab xa` bật máy chủ nếu nó chưa chạy (không mở cửa sổ nào), bật đường hầm, rồi in hai dòng: dòng đầu là link dạng `https://<tên>.trycloudflare.com/?k=<khoá>`, dòng sau nói link tự tắt khi nào. Chạy lại khi đang bật thì nó in lại đúng link đang có. Đường hầm vừa mở thì link có thể cần tới một phút mới vào được, và dòng thứ hai nói điều đó.
- Mở link đó trên điện thoại hoặc máy khác. Ở lần mở đầu, trình duyệt giữ khoá lại và địa chỉ không còn mang khoá; từ đó app chạy như ở máy: đọc trang, chọn phương án, ghi câu hỏi và góp ý, bấm "Gửi cho AI". Câu trả lời vẫn được lưu vào thư mục dự án trên máy chạy app.
- Ai có link thì vào được như bạn: đọc mọi trang của mọi dự án app đang biết, và ghi câu trả lời. Giữ link như giữ mật khẩu; gửi nó qua ứng dụng chat nào thì ứng dụng đó cũng thấy nó. Nghi link đã lộ thì `doc-lab xa tat`, rồi `doc-lab xa` để có địa chỉ mới và khoá mới (với địa chỉ cố định: `doc-lab xa khoa-moi`).
- Qua đường hầm tạm này, mở từ xa tự tắt sau 120 phút không có yêu cầu từ xa nào (`DOCLAB_XA_IDLE_MIN`), và sau tối đa 12 giờ kể từ lúc bật (`DOCLAB_XA_MAX_H`). Mỗi lần bật là một địa chỉ mới và một khoá mới. Trong lúc nó đang bật, máy chủ không tự thoát vì rảnh; `doc-lab stop` tắt cả máy chủ lẫn đường hầm.
- Lệnh `cloudflared` được tìm ở biến `DOCLAB_CLOUDFLARED`, rồi `PATH`, rồi bản T3 Code đã tải về (`~/.t3/tools/cloudflared`). Không thấy thì `doc-lab xa` nói cách cài; nó không tự cài.
- AI xem trạng thái bằng công cụ `status`: `viewer.remote.on`, và khi đang bật thì `viewer.remote.url` là link có khoá.

### Địa chỉ cố định

Đường hầm tạm cho mỗi lần bật một địa chỉ mới, và Cloudflare giới hạn số lần mở từ một mạng. Muốn một link dùng mãi thì để một thứ khác giữ đường hầm chạy suốt tới cổng của app, rồi báo cho app tên công khai của đường hầm đó. Với Tailscale Funnel (miễn phí, không cần tên miền riêng), một lệnh làm hết:

```
doc-lab cai-dat tailscale     đặt link cố định qua Tailscale Funnel; dừng ở đâu thì nói phải làm gì, rồi chạy lại nó
```

Lệnh đó lần lượt: xem máy đã có Tailscale và đã đăng nhập chưa; xem mạng Tailscale đã bật chứng chỉ HTTPS và Funnel chưa; nối `https://<máy>.<mạng>.ts.net` tới cổng của app; cho systemd giữ máy chủ của app chạy, kể cả sau khi máy khởi động lại; đặt địa chỉ cố định; gọi thử link từ Internet; rồi in ra link có khoá. Bốn việc nó không tự làm được, vì chỉ bạn có quyền: cài và đăng nhập Tailscale, bấm bật chứng chỉ HTTPS, bấm bật Funnel (hai nút trên trang tài khoản Tailscale), và chạy một lệnh `sudo`. Tới mỗi việc đó nó dừng, in ra đúng trang cần mở hoặc đúng lệnh cần chạy, và bạn chạy lại nó sau khi làm xong. Bộ cài không bao giờ tự gọi `sudo`. Trên máy đã đặt xong, chạy lại lệnh này không đổi gì: nó kiểm lại từng khâu và in lại đúng link cũ. Cổng 443 của máy đang được Tailscale dùng cho việc khác thì nó dừng, không ghi đè.

Bên dưới, lệnh đó chạy ba lệnh mà bạn cũng tự chạy được:

```
sudo tailscale funnel --bg 8161            làm một lần: nối https://<máy>.<mạng>.ts.net tới cổng của app
doc-lab xa co-dinh <máy>.<mạng>.ts.net     đặt địa chỉ cố định và in ra link có khoá
doc-lab xa khoa-moi                        đổi khoá: link cũ hết dùng được, in ra link mới
```

- Link giữ nguyên qua các lần máy chủ khởi động lại và không tự tắt: nó dùng được cho tới khi `doc-lab xa tat` hoặc `doc-lab xa khoa-moi`. Tên và khoá nằm trong file `xa.json` của thư mục dữ liệu, chỉ người dùng của máy đọc được.
- `doc-lab xa tat` tắt mà vẫn nhớ địa chỉ và khoá: `doc-lab xa` bật lại đúng link cũ. Nghi link đã lộ thì dùng `doc-lab xa khoa-moi`.
- Link chỉ vào được khi máy chủ của app đang chạy. Mở từ xa đang bật thì máy chủ không tự thoát vì rảnh. `doc-lab cai-dat tailscale` cho systemd giữ máy chủ chạy (lệnh `doc-lab may-chu`), nên nó tự chạy lại sau khi máy khởi động lại hoặc khi nó chết; máy không có systemd của người dùng thì link chỉ vào được khi máy chủ đang chạy, và `doc-lab xa` bật nó lại.
- Link không vào được: `doc-lab cai-dat tailscale` kiểm lại từng khâu, bù khâu thiếu, và in lại link.
- Tắt mở từ xa không gỡ đường hầm: lúc đó mọi yêu cầu tới địa chỉ công khai nhận mã 403 với thân trống. Gỡ đường hầm là việc của thứ giữ nó (Tailscale: `sudo tailscale funnel --https=443 off`).
- Tên máy trong địa chỉ là công khai: chứng chỉ HTTPS của nó nằm trong sổ chứng chỉ mà ai cũng tra được.

Trên điện thoại (màn rộng dưới 720 điểm ảnh) app bày lại:

- Danh mục là một màn riêng. Chạm một dòng thì sang màn trang; nút "Danh mục" hoặc nút lùi của trình duyệt đưa về. Mỗi lúc một trang: không chia đôi, không kéo thả, không cửa sổ riêng.
- Trong trang, câu hỏi và góp ý nằm ngay dưới đoạn chúng nói tới. Nhấn giữ vào chữ để bôi đen một đoạn, rồi bấm "Hỏi về đoạn này" hoặc "Góp ý đoạn này" ở cuối màn hình. Hai nút hỏi và góp ý chung ở cuối mỗi phần thì lúc nào cũng dùng được.
- Đường hầm tạm của Cloudflare không chuyển tin báo tức thời của máy chủ, nên app tự hỏi lại danh mục khoảng 10 giây một lần: trang AI vừa viết, và phương án AI vừa thêm vào trang đang mở, hiện ra sau chừng đó. Qua Tailscale Funnel thì tin báo tới ngay.

Máy không có lệnh `doc-lab` thì gọi thẳng máy chủ, từ chính máy đó, kèm tiêu đề `X-DocLab: 1`: `POST /api/xa` với thân `{ "cloudflared": "<đường dẫn tuyệt đối của lệnh cloudflared>" }` bật và trả về link; `GET /api/xa` xem; `DELETE /api/xa` tắt. Thân `{ "host": "<tên miền>" }` dùng khi đường hầm do thứ khác chạy: máy chủ không chạy gì, chỉ nhận yêu cầu mang tên miền đó. Thêm `"keep": true` thì đó là địa chỉ cố định; thêm cả `"newKey": true` thì đổi khoá.

Không dùng được đường hầm (máy không có `cloudflared`, mạng chặn) thì AI dựng một bản chỉ để đọc của trang bằng `node cong-cu/trang-cho-chat.mjs <vong-<n>.json> <file .html>` rồi hiện nó trong khung chat (T3 Code: công cụ `html_render`); chủ dự án trả lời trong chat bằng số câu và tên phương án.

## Trang nằm ở đâu

```
<dự án>/docs/trang/<việc>/
  viec.json               tên việc và danh sách vòng
  vong-<n>.json           trang AI viết; viết xong thì chỉ còn nhận thêm phương án (add_option), và chỉ ở vòng mới nhất khi chủ dự án chưa gửi
  vong-<n>.tra-loi.json   câu trả lời của chủ dự án, kể cả phương án họ tự thêm; chỉ cửa sổ app ghi
  vong-<n>.html           bản lưu để đọc, mở được không cần app
  anh/                    ảnh của trang và ảnh chủ dự án dán
```

Một trang HTML có sẵn (báo cáo, trang cũ) cũng đưa vào được bằng công cụ `add_html`: nó được chép thành `vong-<n>.html`, hiện nguyên như cũ và không nhận câu trả lời.

App nhớ các dự án đã có trang trong `state.json` của thư mục dữ liệu (`DOCLAB_DATA`; mặc định `~/DataRam/doc-lab`, máy không có `~/DataRam` thì `~/.doc-lab`). Dự án phải nằm trong các thư mục được phép (`DOCLAB_ROOTS`, cách nhau như `PATH`; mặc định là thư mục nhà). Bộ cài ghi danh sách của máy vào lệnh `doc-lab`; thêm một thư mục bằng `doc-lab cai-dat --thu-muc <thư mục>`.

## Bên trong

- Node 20 trở lên, không gói ngoài. Giao diện là module ES thuần, không qua bước build.
- `app/store.mjs`, `app/trang.mjs`: mọi việc đọc và ghi file. Máy chủ của app, máy chủ MCP và dòng lệnh dùng chung hai file này. Ghi file theo kiểu ghi ra file tạm rồi đổi tên; file nào nhiều tiến trình cùng ghi thì có khoá.
- `app/tinh.mjs`: dựng bản lưu `.html` của từng vòng.
- `app/tools.mjs`: chín công cụ cho AI (`status`, `get_guide`, `list_jobs`, `create_round`, `add_option`, `add_html`, `get_answers`, `get_round`, `open_viewer`). `app/mcp.mjs` đưa chúng ra qua MCP, `app/cli.mjs` đưa ra qua dòng lệnh.
- `app/server.mjs`: máy chủ của cửa sổ app, cổng 8161 (`DOCLAB_PORT`).
- `app/xa.mjs`: mở từ xa. Giữ khoá, xét từng yêu cầu từ xa, chạy và tắt `cloudflared`, tự tắt khi hết giờ, nhớ địa chỉ cố định trong `xa.json`.
- `ui/`: cửa sổ app (`index.html`, `app.js`, `style.css`) và trang làm việc (`trang.html`, `trang.js`, `trang.css`, `khoi.mjs`). Cách bày cho điện thoại nằm ở cuối `style.css` và cuối `trang.css`.
- `rules/doc-rules.md`: luật viết trang, AI đọc bằng `get_guide`.
- `bin/doc-lab`: lệnh `doc-lab` (file lệnh của Linux). `cai-dat.mjs`: bộ cài; nó sinh ra lệnh `~/.local/bin/doc-lab`, một file nhỏ mang thiết lập của máy rồi gọi `bin/doc-lab`.

Hai cửa sổ cùng mở một trang: cửa sổ ghi sau bị dừng lưu và hiện dòng báo, không ghi đè lên cửa sổ kia. Phương án AI thêm vào trang thì tới mọi cửa sổ đang mở trang đó, không cửa sổ nào phải nạp lại. Mọi cửa sổ của app dùng chung một đường nối sự kiện tới máy chủ.

AI thêm phương án bằng công cụ `add_option` (việc, tab của câu hỏi, và một phương án có `ten`, `la`, `hq`). Công cụ nối phương án vào cuối câu đó trong file của vòng mới nhất và dựng lại bản lưu `.html`; các phương án có trước giữ nguyên chỗ, nên lựa chọn và ghi chú của chủ dự án vẫn bám đúng. Nó từ chối khi: vòng mới nhất của việc là một file HTML lưu sẵn chứ không phải trang có câu hỏi, tab không phải câu hỏi, câu đã đủ bốn phương án, câu đã có phương án cùng tên, hoặc chủ dự án đã gửi vòng đó. Nó không sửa, không xoá phương án và không đụng tới file câu trả lời.

## An toàn

- Máy chủ chỉ nghe ở `127.0.0.1`. Nó kiểm `Host`, `Origin`, `Sec-Fetch-Site` và một tiêu đề riêng, nên trang web khác mở trong cùng trình duyệt không gọi được nó.
- Nó chỉ đưa ra file nằm dưới `docs/trang` của dự án, không đưa file hay thư mục ẩn.
- Trang HTML lưu sẵn chạy trong khung bị chốt: mã trong đó không gọi được máy chủ của app, không tải được gì từ mạng và không đọc được dữ liệu của cửa sổ app.
- Không công cụ nào cho AI ghi câu trả lời của chủ dự án.
- Mở từ xa không đổi điều đầu tiên: máy chủ vẫn chỉ nghe ở `127.0.0.1`, và `cloudflared` chạy trên cùng máy đưa yêu cầu từ địa chỉ công khai vào cổng đó. Cloudflare đứng giữa và giải mã đường truyền ở phía họ, nên về kỹ thuật họ thấy được nội dung đi qua. Với Tailscale Funnel, đường truyền được giải mã ngay trên máy chạy app; máy chuyển tiếp của Tailscale không đọc được nội dung.
- Một yêu cầu từ xa chỉ được trả lời khi mở từ xa đang bật, tên miền nó gọi đúng là tên của đường hầm, và nó có khoá: khoá nằm trong link ở lần mở đầu, từ đó trình duyệt tự gửi kèm. Khoá là 32 byte ngẫu nhiên, sinh mới mỗi lần bật, chỉ nằm trong bộ nhớ của máy chủ. Riêng địa chỉ cố định thì khoá được giữ trong `xa.json` (chỉ người dùng của máy đọc được) cho tới khi đổi khoá, và không có giờ tự tắt. Thiếu một điều thì câu trả lời là mã 403 với thân trống, không nói lý do; đưa khoá sai thì còn bị trả lời chậm lại.
- Từ xa không bật, tắt hay xem được mở từ xa, không điều khiển được cửa sổ app ở máy, và không hỏi được gì về máy (thư mục dữ liệu, số tiến trình).
- Yêu cầu do một trang web khác gây ra bị từ chối cả khi trình duyệt đã có khoá. Riêng lần bấm link có khoá từ một trang khác, ví dụ từ khung chat, thì được nhận.
- Máy chủ chỉ chạy lệnh `cloudflared` nằm ở `PATH` của nó, ở `~/.t3/tools/cloudflared`, hoặc đúng file mà biến `DOCLAB_CLOUDFLARED` của chính nó trỏ tới. Nó không chạy một đường dẫn bất kỳ do yêu cầu gửi tới.

## Chưa có

- Nghiệm thu (chấm từng kết quả), video trong trang, bản tóm tắt trong chat.
- Sửa một trang đã tạo: AI chỉ thêm được phương án vào câu hỏi của trang đang chờ. Đổi chữ, bỏ một phương án, thêm vào trang đã gửi hoặc vào vòng cũ thì viết vòng mới.
- Phương án của bạn: chưa kèm được ảnh. Chữ đang gõ trong khung mà chưa bấm "Lưu phương án" thì mất khi trang nạp lại (chữ trong ô câu hỏi và góp ý thì không mất); bấm "Gửi cho AI" khi khung còn mở và đã có tên thì nó được lưu luôn. Dấu "mới" trên nút tab được nhớ theo từng trình duyệt: mở trang trên máy khác thì nó báo lại một lần.
- Tìm trong nội dung trang; xoá việc hoặc trang từ trong app.
- Mở từ xa: dán ảnh từ điện thoại, một trang chung cho nhiều máy. Địa chỉ cố định cần một đường hầm do thứ khác giữ; bộ cài chỉ biết đặt đường hầm của Tailscale Funnel.
- Windows và macOS: bộ cài từ chối chạy, và lệnh `doc-lab` là một file lệnh của Linux. Các công cụ cho AI và máy chủ của app là Node thuần nhưng chưa được thử ở hai hệ đó.
- Codex và các công cụ AI khác: bộ cài chưa đăng ký máy chủ MCP và chưa chép skill cho chúng; nó chỉ làm việc đó cho Claude Code. Tự đăng ký một máy chủ MCP có dòng lệnh `~/.local/bin/doc-lab mcp`, hoặc để AI gọi công cụ bằng `doc-lab goi`.
- Trên điện thoại thật chưa thử: cách bày cho màn hẹp mới chạy trong Chrome giả lập điện thoại.
