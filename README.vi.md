[English](README.md) · **Tiếng Việt**

# DOC.LAB

Nơi chủ dự án đọc và trả lời những gì AI viết cho mình. AI (Claude Code, Codex, opencode...) viết một trang gồm các tab chữ và các câu hỏi có phương án. Chủ dự án mở cửa sổ DOC.LAB để đọc, chọn phương án, bôi đen một đoạn để hỏi hoặc góp ý ngay cạnh đoạn đó, dán ảnh, rồi bấm "Gửi cho AI". AI đọc câu trả lời bằng công cụ rồi làm tiếp, hoặc viết vòng sau.

Trang và câu trả lời là file nằm trong thư mục dự án. App không có AI riêng, không cần khoá API và không gửi gì ra ngoài máy, trừ khi bạn bật đọc từ xa.

## Có gì

- **Trang làm việc:** tab chữ, câu hỏi với 2 đến 4 phương án (mỗi phương án kèm hệ quả), ảnh và video trong trang. Bấm vào ảnh là mở lớp xem ảnh to: cuộn chuột để phóng, kéo để dời.
- **Trả lời:** chọn phương án, tự thêm phương án của mình, hỏi hoặc góp ý vào đúng đoạn chữ, dán ảnh. Mọi thứ tự lưu vào thư mục dự án.
- **Gửi cho AI:**
  - AI viết trang trong T3 Code (Claude Code hay Codex): lời nhắn tự vào đúng thread chat.
  - AI là Claude Code chạy trong terminal, app Desktop hay IDE: phiên đã viết trang tự thức dậy, nhờ một hook do bộ cài đặt.
  - Ở chỗ khác: chép một lời nhắn rồi dán vào chat.
- **Đã xong:** đánh dấu một trang (kể cả trang HTML lưu sẵn) là đã xong, để nó ra khỏi danh sách đang chờ.
- **Cài đặt của giao diện:** tiếng Việt hoặc tiếng Anh, giao diện sáng hoặc tối. Nội dung trang giữ nguyên tiếng AI viết.
- **Đọc từ xa:** mở app trên điện thoại hoặc máy khác qua một link có khoá.
- **Nhiều máy, một DOC.LAB:** AI ở vài máy cùng gửi trang về một chỗ để bạn đọc.

## Cài đặt

Cần Node 20 trở lên và `git`. Linux và Windows đều cài được, cả hai kiểu. macOS chưa: bộ cài từ chối chạy ở đó (mã thoát 3).

Mỗi máy cài theo một trong hai kiểu:

- **Máy chính:** có máy chủ của app và cửa sổ DOC.LAB, nơi bạn đọc và trả lời. Máy chỉ có một mình thì đây là kiểu của nó.
- **Máy phụ:** chỉ có công cụ cho AI; trang AI viết ở đó đi lên DOC.LAB của một máy chính của bạn, qua mạng Tailscale (mục "Nhiều máy, một DOC.LAB").

Cách ít việc nhất là nhờ AI của bạn, bằng một câu: "cài DOC.LAB từ https://github.com/SlaMakeGameNoCode/HtmlReportTool". AI đọc file `skill/cai-dat-doc-lab/SKILL.md` của repo này và làm theo từng bước trong đó: hỏi bạn máy này là máy chính hay máy phụ, tải mã về, hỏi dự án của bạn nằm ở đâu nếu nó chưa biết, chạy bộ cài, kiểm lại, rồi hỏi bạn về việc đọc từ xa.

Tự cài máy chính:

```
git clone https://github.com/SlaMakeGameNoCode/HtmlReportTool ~/.local/share/doc-lab
cd ~/.local/share/doc-lab
node cai-dat.mjs           cài; chạy lại bao nhiêu lần cũng được
node cai-dat.mjs kiem      kiểm: mã thoát 0 khi đủ, thiếu gì thì nêu tên từng thứ
```

Trên Windows thì cùng các lệnh đó, chạy trong thư mục `C:\Users\<bạn>\.local\share\doc-lab`. Cài máy phụ: `node cai-dat.mjs noi <tên máy chính>` (mục "Nhiều máy, một DOC.LAB").

Bộ cài in mỗi việc một dòng: `xong`, `đã có`, `bỏ qua` kèm lý do, hoặc `lỗi` kèm cách chữa. Trên một máy chính nó:

- đặt lệnh `doc-lab` vào `~/.local/bin` (Windows: `C:\Users\<bạn>\.local\bin`, ba file `doc-lab.cmd`, `doc-lab`, `doc-lab.mjs`; bộ cài không tự sửa PATH mà in cách gọi đầy đủ);
- thêm mục DOC.LAB vào menu ứng dụng. Linux: file `.desktop`, và trên máy KDE dùng Chrome bản Flatpak thì kèm một luật cửa sổ để app có biểu tượng riêng trên thanh tác vụ. Windows: một lối tắt trong menu Start, có biểu tượng của app;
- với Claude Code, ở từng hồ sơ: chép skill `doc-lab`, đăng ký máy chủ MCP `doc-lab`, và đặt hook đánh thức phiên khi bạn bấm "Gửi cho AI" (mục "Gửi cho AI"). Hook chỉ là một mục của DOC.LAB trong `settings.json`; các hook khác của bạn không bị đụng tới, và `settings.json` không đọc được thì bộ cài dừng ở việc đó và nói cách chữa, không ghi đè; và thêm một khối luật ngắn của DOC.LAB vào cuối `CLAUDE.md` của hồ sơ (bản viết dài và câu hỏi có phương án đưa lên trang DOC.LAB ngay từ đầu, chat chỉ mang lời báo ngắn). Khối nằm giữa hai dòng dấu; phần còn lại của `CLAUDE.md` giữ nguyên, và `doc-lab cai-dat go` chỉ bỏ đúng khối đó;
- ghi những gì đã cài vào `cai-dat.json` trong thư mục dữ liệu, để về sau kiểm và gỡ.

Dự án của bạn nằm ngoài thư mục nhà (ổ khác, `/mnt/...`, `D:\...`) thì khai thêm: `node cai-dat.mjs --thu-muc <thư mục>`. Thêm `--xem` vào lệnh nào của bộ cài cũng được: nó chỉ in ra việc sẽ làm. Mọi tham số: `node cai-dat.mjs --help`. Công cụ, skill và hook có mặt ở các phiên AI mở sau khi cài. Máy đã cài thì gọi bộ cài bằng `doc-lab cai-dat`.

- **Đọc từ xa** (không bắt buộc): `doc-lab cai-dat tailscale` đặt một link cố định để đọc và trả lời từ điện thoại hoặc máy khác. Xem "Dùng từ xa".
- **Máy chủ luôn chạy:** Linux dùng một dịch vụ systemd của người dùng; Windows dùng một lối tắt trong thư mục Startup, chạy máy chủ khi bạn đăng nhập và bật lại nó khi nó chết. Bộ cài đặt cái này khi bạn bật đọc từ xa hoặc nhiều máy.
- **Cập nhật:** `git pull` trong thư mục app, rồi `doc-lab cai-dat`. Nó nhắc khi máy chủ đang chạy cần khởi động lại.
- **Gỡ:** `doc-lab cai-dat go`. Trang và câu trả lời trong các dự án không bị đụng tới; thư mục dữ liệu của app được giữ, trừ khi thêm `--ca-du-lieu`.

## Dùng

Nói với AI bằng lời, ví dụ: "đưa các phương án lên DOC.LAB cho tôi chọn", "tôi trả lời xong rồi, đọc đi". AI gọi các công cụ của MCP `doc-lab`, hoặc cùng các công cụ đó qua lệnh `doc-lab goi`. Công cụ làm việc thẳng trên file và không bật thứ gì; chỉ `open_viewer` mở cửa sổ.

Máy chính có lệnh `doc-lab`:

```
doc-lab                      mở cửa sổ app
doc-lab <thư mục dự án>      mở app ở trang mới nhất của dự án đó
doc-lab --no-open            chỉ bật máy chủ
doc-lab status               xem trạng thái
doc-lab stop                 tắt máy chủ
doc-lab xa                   mở từ xa: in ra link có khoá (xem "Dùng từ xa")
doc-lab xa tat               tắt mở từ xa
doc-lab xa co-dinh <tên>     đặt một địa chỉ cố định cho mở từ xa (xem "Địa chỉ cố định")
doc-lab xa khoa-moi          đổi khoá của địa chỉ cố định
doc-lab may                  nhiều máy, ở máy chính: xem, nhận (may cho <tên>), gỡ (may bo <tên>) các máy khác
doc-lab gui                  nhiều máy, ở máy phụ: gửi lên máy chính các trang chưa lên
doc-lab mcp                  máy chủ MCP qua stdio (dòng lệnh đăng ký với công cụ AI)
doc-lab goi <công cụ> ...    gọi một công cụ từ dòng lệnh; doc-lab goi liệt kê công cụ (PowerShell, cmd: --tep <file.json>)
doc-lab cai-dat ...          bộ cài: cập nhật, kiểm (kiem), đọc từ xa (tailscale), nhiều máy (nhieu-may, noi <tên>), gỡ (go)
```

Ba skill đi kèm nằm trong `skill/`: `doc-lab` (trình tự một phiên dùng app), `spec-truoc-plan-sau` (quy trình: spec trước, plan sau) và `cai-dat-doc-lab` (cho AI cài app giúp người dùng). Bộ cài chép `doc-lab` vào Claude Code; hai skill kia được chép khi thêm `--them-skill <tên>`.

Máy chưa cài lệnh đó: `open_viewer` tự bật máy chủ và mở `http://127.0.0.1:8161/` trong trình duyệt mặc định. Mở tay: `node <thư mục app>/app/server.mjs`, rồi mở địa chỉ trên. Máy chủ tự thoát sau 20 phút không còn cửa sổ nào mở và không có yêu cầu nào.

### Cửa sổ app

- Cột trái là danh mục. "Theo dự án": dự án, rồi việc, rồi các vòng, vòng mới nhất ở trên. "Mới nhất": một danh sách, trang vừa đổi ở trên, có ô lọc theo dự án khi có từ hai dự án. Trang đang chờ bạn được ghim ở nhóm "Đang chờ bạn". Ô tìm tìm theo tên việc, tên trang và tên dự án, không cần gõ dấu.
- **Cài đặt** (nút ở đầu cột danh mục): Ngôn ngữ là Tự động (theo trình duyệt), Tiếng Việt hoặc English; Giao diện là Sáng (mặc định), Tối hoặc Theo máy. Lựa chọn được nhớ riêng ở từng thiết bị. Đổi ở đây thì mọi trang đang mở đổi theo ngay, không nạp lại. Chỉ chữ của app đổi theo ngôn ngữ; nội dung trang giữ nguyên tiếng AI viết.
- Bấm một dòng thì trang mở ở ô bên phải. "Chia đôi" mở hai trang cạnh nhau; trang bấm tiếp theo mở ở ô đang dùng (ô có gạch xanh).
- Đầu mỗi ô có **"Đánh dấu đã xong"**: trang đó mang nhãn "Đã xong" trong danh mục và ra khỏi nhóm "Đang chờ bạn". Bấm lần nữa để bỏ dấu. Trang đã xong vẫn đọc và trả lời được.
- "Cửa sổ riêng" tách trang ra một cửa sổ khác. Kéo một dòng của danh mục, hoặc tiêu đề của một ô, rồi thả vào nửa trái hay nửa phải của vùng trang: trang mở ở ô đó; thả ra ngoài cửa sổ app: trang mở ở cửa sổ riêng.

### Trong một trang

- Bấm "Chọn phương án này" để chọn, bấm lần nữa để bỏ chọn. Ô "Ý của bạn cho câu này" để ghi thêm.
- Không phương án nào vừa ý thì bấm "Thêm phương án của tôi": viết tên và, nếu muốn, vài dòng mô tả. Nó hiện thành thẻ "Phương án của bạn" và được chọn luôn. Mỗi câu một phương án của bạn.
- Khi một cách làm mới nảy ra trong chat lúc trang còn chờ bạn, AI thêm nó vào đúng câu đó (công cụ `add_option`). Thẻ mới hiện ngay trên trang đang mở, mang nhãn "Mới thêm"; trang không nạp lại, chữ bạn đang gõ giữ nguyên. Nút tab của câu đó mang dấu "mới" cho tới khi thẻ hiện ra trước mắt bạn.
- Bôi đen một đoạn chữ rồi bấm "Hỏi về đoạn này" hoặc "Góp ý đoạn này": ô gõ mở ở cột bên phải, ngang với đoạn đó. Ctrl+Enter để lưu. Cuối mỗi tab có hai nút để hỏi và góp ý chung cho cả tab.
- Dán ảnh vào ô gõ bằng Ctrl+V. Ảnh được thu nhỏ còn tối đa 1600 điểm ảnh cạnh dài và lưu thành file.
- Bấm vào một ảnh (ảnh AI đưa vào trang hay ảnh bạn dán): ảnh mở thành một lớp riêng, nền tối. Cuộn chuột để phóng to hay thu nhỏ quanh con trỏ, kéo để dời, bấm đúp để chuyển giữa vừa màn và gấp đôi, phím `+` `-` `0` `1`, hai ngón trên điện thoại. Esc, nút Đóng hoặc bấm ra ngoài ảnh để đóng.
- Video trong trang phát ngay trong trang, tua được và xem toàn màn hình được.
- Mọi thay đổi tự lưu. Việc có vòng mới thì các vòng cũ chỉ còn để đọc.

### Gửi cho AI

Trả lời xong thì bấm "Gửi cho AI". Câu trả lời đã lưu sẵn; nút này đánh dấu là bạn đã xong và báo cho AI:

- **AI viết trang trong T3 Code** (Claude Code hay Codex): sau khi câu trả lời lưu xong, máy chủ gửi một lời nhắn vào đúng thread chat đã viết trang, bằng lệnh `t3 thread send` của máy. Lời nhắn nêu tên việc, số vòng và đường dẫn file câu trả lời. Dòng báo dưới nút nói đã gửi, hoặc nói lý do không gửi được.
- **AI là Claude Code chạy ngoài T3 Code** (terminal, app Desktop, IDE): hook bộ cài đặt cho Claude Code chờ ở nền sau mỗi lượt của AI. Bạn bấm gửi thì phiên đã viết trang thức dậy, kể cả khi nó đang nghỉ, và đọc câu trả lời. Đã thử với Claude Code trong terminal trên Linux; chưa thử trên app Desktop.
- **Trang của máy phụ** (mục "Nhiều máy, một DOC.LAB") mà AI ở đó viết trong T3 Code hay Claude Code: DOC.LAB ở máy đó tự làm việc này ở máy đó. Sau mỗi lần gọi công cụ `doc-lab`, nó giữ một tiến trình nhỏ chạy nền ở máy đó, cứ vài giây hỏi máy chính xem bạn đã trả lời chưa. Bạn bấm gửi thì trong vài giây nó lấy câu trả lời về thư mục dự án ở máy đó và gửi lời nhắn vào thread T3 Code ở máy đó (Claude Code ngoài T3 Code thì hook ở đó đánh thức phiên). Dòng báo dưới nút nói máy đó có đang chờ không; không chờ (máy tắt, hoặc AI ở đó chưa gọi công cụ `doc-lab` nào từ lúc bật máy) thì chép lời nhắn như cũ. Tiến trình nền tự thoát khi không còn trang nào của máy đó chờ bạn, và chậm nhất sau 3 ngày.
- **Ở chỗ khác** (Codex ngoài T3 Code, AI khác): bấm "Chép lời nhắn cho AI" rồi dán vào chat. Lời nhắn có đường dẫn file câu trả lời.

Sửa sau khi gửi thì dấu đã gửi tự gỡ, cần bấm gửi lại.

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

## Nhiều máy, một DOC.LAB

Bạn làm việc trên vài máy, mỗi máy có AI và dự án của riêng nó, và muốn đọc trang của mọi máy ở một chỗ, qua một link. Khi đó chọn một máy làm **máy chính**: máy đó chạy DOC.LAB như thường, có cửa sổ app và link đọc từ xa nếu bạn đã đặt. Các máy còn lại là **máy phụ**: ở đó chỉ có công cụ cho AI, không có máy chủ, không có cửa sổ app, không có đường hầm. AI ở máy phụ viết trang như ở bất kỳ máy nào; trang đi qua mạng Tailscale lên máy chính và hiện trong cùng danh mục, có ghi tên máy. Bạn trả lời ở máy chính, hoặc qua link đọc từ xa đang dùng; AI ở máy phụ đọc câu trả lời bằng công cụ. AI máy nào vẫn chạy ở máy đó, dự án máy nào vẫn nằm ở máy đó.

Mỗi máy cần gì:

- Mọi máy: Tailscale đã cài và đăng nhập cùng một mạng. Tài khoản miễn phí là đủ.
- Máy chính: đã cài DOC.LAB theo mục "Cài đặt", và nên bật gần như suốt. Các máy phụ gọi tới cổng 8162 của nó qua mạng Tailscale; tường lửa của máy đang chặn cổng đó thì bộ cài in ra đúng một lệnh cần chạy.
- Máy phụ: Linux hoặc Windows, Node 20 trở lên và `git`. Máy Windows cần thêm vài thứ: xem "Máy Windows" bên dưới.

Làm bằng lời, mỗi lần một câu:

1. Ở máy chính, nói với AI: "cho các máy khác của tôi gửi trang lên DOC.LAB này". AI chạy `doc-lab cai-dat nhieu-may`. Lệnh kiểm Tailscale, cho systemd giữ máy chủ của app chạy, mở "cửa cho máy khác" ở địa chỉ Tailscale của máy, rồi in ra tên của máy trong mạng và địa chỉ của cửa.
2. Ở mỗi máy phụ, nói với AI: "cài DOC.LAB làm máy phụ của máy `<máy-chính>`, từ https://github.com/SlaMakeGameNoCode/HtmlReportTool". AI tải mã về rồi chạy `node cai-dat.mjs noi <máy-chính>`. Máy đó gửi lời xin vào, và lệnh dừng lại chờ bạn.
3. Về máy chính, nói với AI: "cho máy `<tên máy phụ>` vào DOC.LAB". AI cho bạn xem các máy đang chờ (`doc-lab may`), rồi nhận đúng máy bạn nêu (`doc-lab may cho <tên>`). Chỉ nhận máy bạn biết là của mình.
4. Ở máy phụ, AI chạy lại lệnh của bước 2: lần này nó xong. Từ đó AI ở máy phụ viết trang như thường.

### Máy Windows

Máy Windows làm được cả máy chính lẫn máy phụ. Máy đó cần có sẵn bốn thứ, mỗi thứ cài theo cách thường của nó (máy chính chỉ cần Tailscale khi bạn bật đọc từ xa hoặc nhiều máy):

- Node 20 trở lên (https://nodejs.org);
- Git for Windows (https://git-scm.com/download/win), bộ có kèm Git Bash;
- Tailscale (https://tailscale.com/download/windows), đã đăng nhập bằng đúng tài khoản đang dùng ở máy chính;
- Claude Code, đã đăng nhập.

Máy chính: `node cai-dat.mjs` như ở mục "Cài đặt"; máy chủ của app, cửa sổ app (Chrome, Edge hoặc Brave ở chế độ app), lối tắt trong menu Start, đọc từ xa qua Tailscale và cửa cho máy khác đều chạy như trên Linux. Thay cho systemd, một lối tắt trong thư mục Startup chạy `doc-lab may-chu --nen` khi bạn đăng nhập.

Máy phụ: làm đúng bốn bước ở trên. Câu nói với AI ở máy Windows giống hệt ở máy Linux: "cài DOC.LAB làm máy phụ của máy `<máy-chính>`, từ https://github.com/SlaMakeGameNoCode/HtmlReportTool". AI tải mã về `C:\Users\<bạn>\.local\share\doc-lab` rồi chạy `node cai-dat.mjs noi <máy-chính>` trong thư mục đó.

Trên máy phụ Windows bộ cài làm ba việc, và chỉ ba việc đó:

- đặt lệnh `doc-lab` vào `C:\Users\<bạn>\.local\bin`, thành ba file: `doc-lab.cmd` cho cmd và PowerShell, `doc-lab` cho Git Bash, và `doc-lab.mjs` mà hai file kia gọi. Thư mục đó chưa nằm trong PATH thì bộ cài không tự sửa PATH: nó in một dòng `lưu ý` kèm lệnh đầy đủ để gọi, và cách tự thêm thư mục vào PATH nếu bạn muốn. Công cụ của AI không cần PATH;
- chép skill `doc-lab`, đăng ký máy chủ MCP `doc-lab` và đặt hook đánh thức và khối luật DOC.LAB trong `CLAUDE.md` cho từng hồ sơ Claude Code (thêm hồ sơ bằng `--ho-so <thư mục>`, như trên Linux). Dòng lệnh được đăng ký là `node.exe` kèm đường dẫn file `doc-lab.mjs`;
- ghi file nối với máy chính (kèm khoá riêng của máy) và bản kê cài đặt vào thư mục dữ liệu, `C:\Users\<bạn>\.doc-lab`.

Trên máy phụ nó không thêm gì vào menu Start, không đặt gì chạy lúc đăng nhập, không sửa registry và không sửa PATH. Ở máy phụ không có cửa sổ DOC.LAB: bạn đọc và trả lời ở máy chính, hoặc qua link đọc từ xa của máy chính. Lệnh `doc-lab` ở đó có `status`, `gui`, `goi`, `mcp` và `cai-dat` (`noi`, `kiem`, `go`); lệnh khác được trả lời bằng một câu nói rõ điều đó.

Ba điều riêng của Windows:

- Dự án nằm ngoài thư mục nhà (ví dụ ở ổ `D:`) thì khai lúc cài: `node cai-dat.mjs noi <máy-chính> --thu-muc D:\du-an`. Một thư mục dù được gõ theo cách nào (chữ hoa hay thường, dấu `\` hay `/`, kiểu Git Bash `/d/du-an`) vẫn là một dự án ở máy chính.
- Trong PowerShell và cmd, tham số của `doc-lab goi` đưa bằng một file: `doc-lab goi <công cụ> --tep <file.json>` (hai shell đó không chuyển nguyên một đoạn JSON gõ trên dòng lệnh). Trong Git Bash thì gõ JSON thẳng được.
- File giữ khoá của máy nằm trong thư mục nhà, nơi Windows chỉ cho bạn, SYSTEM và nhóm Administrators đọc. Thư mục dữ liệu đặt ở chỗ khác (biến `DOCLAB_DATA`) mà cho người dùng khác của máy đọc thì bộ cài chốt riêng file đó, và nói rõ trong dòng kết quả.

Phần Windows đã được thử trên máy Windows của GitHub (Windows Server 2025): lệnh `tailscale` ở đó là lệnh giả, và Claude Code thật, chưa đăng nhập, được dùng cho riêng việc đăng ký công cụ và hook. Nó chưa được thử trên một máy Windows thật có người đăng nhập và Tailscale thật (mục "Chưa có").

Trong cửa sổ app, chỗ nào nêu tên dự án (danh mục, danh sách "Mới nhất", đầu trang) thì dự án của máy khác có thêm tên máy đó và đường dẫn của dự án ở máy đó. Ô tìm tìm được theo tên máy. Bấm "Gửi cho AI" trên một trang như vậy thì lời nhắn để chép nêu tên máy, mã của việc và số vòng: dán nó vào chat với AI ở máy đó, trong đúng dự án đó, và AI đọc câu trả lời bằng `get_answers`. Lời nhắn không nêu tên việc hay đường dẫn dự án: đó là chữ do máy kia tự viết, mà thứ bạn dán vào chat thì AI coi là lời của bạn. AI máy nào đọc trang và câu trả lời của máy đó: công cụ của DOC.LAB ở máy chính không đọc trang của máy khác cho AI ở máy chính, và nếu bạn dán nhầm lời nhắn cho nó thì nó được dặn nói lại là việc đó của AI ở máy kia.

Một trang HTML lưu sẵn (`add_html`) do AI ở máy phụ gửi lên thì ở máy chính chạy như trang lưu sẵn của chính máy chính: nút bấm và biểu đồ vẽ bằng mã hoạt động, trong cùng khung bị chốt (mục "An toàn"), và phía trên trang có một dòng của DOC.LAB ghi trang do máy nào gửi. Gỡ một máy khỏi DOC.LAB thì các trang HTML lưu sẵn của nó chỉ còn để đọc: mã trong trang không chạy nữa. Trang có câu hỏi thì do DOC.LAB của máy chính vẽ từ nội dung đã kiểm, với máy nào cũng vậy.

File nằm ở đâu:

- File trang nằm trong `docs/trang` của dự án, trên máy phụ, như mọi khi. Máy chính giữ một bản sao để hiện, trong thư mục dữ liệu của nó (`may/<phần của máy đó>/<dự án>/docs/trang/`).
- Câu trả lời của bạn được lưu ở máy chính. Mỗi lần AI ở máy phụ gọi `get_answers` hoặc `status`, công cụ lấy câu trả lời và ảnh bạn dán về thư mục dự án ở máy phụ. Khi có trang của máy đó đang chờ bạn, một tiến trình nền ở đó cũng lấy về ngay khi bạn bấm "Gửi cho AI", rồi báo AI ở đó (mục "Gửi cho AI").
- File trang chỉ đi từ máy phụ lên máy chính, file câu trả lời chỉ đi chiều ngược lại: không file nào bị ghi từ hai phía.

Máy chính đang tắt, hoặc máy phụ không vào được mạng Tailscale: AI ở máy phụ vẫn viết trang, file vẫn nằm trong thư mục dự án, và công cụ nói rõ là trang chưa tới DOC.LAB. Trang tự lên ở lần gọi công cụ đầu tiên sau khi máy chính chạy lại, hoặc ngay khi chạy `doc-lab gui` trên máy phụ. Không gì bị mất. Trong lúc đó `get_answers` trả bản câu trả lời đã lấy về lần trước và nói rõ điều đó. Công cụ không bao giờ treo: mỗi lần gọi chỉ chờ máy chính vài giây, và khi Tailscale ở máy phụ đang tắt thì nó không gọi đi đâu cả, trả lời ngay.

```
doc-lab may                  máy chính: cửa đang mở hay tắt, các máy đã nhận, các máy đang chờ, các máy đã gỡ
doc-lab may cho <tên>        máy chính: nhận một máy đang chờ
doc-lab may bo <tên>         máy chính: gỡ một máy; thêm --xoa thì xoá cả các trang của nó ở máy chính
doc-lab may tat              máy chính: tắt cửa cho máy khác; mở lại bằng doc-lab cai-dat nhieu-may
doc-lab gui                  máy phụ: gửi các trang chưa lên, lấy câu trả lời mới về
doc-lab status               máy phụ: máy chính có trả lời không, và đã nhận máy này chưa
```

- **Gỡ một máy.** Ở máy chính, nói với AI: "bỏ máy `<tên>` khỏi DOC.LAB" (`doc-lab may bo <tên>`). Khoá của máy đó hết dùng ngay. Các trang nó đã gửi vẫn đọc được, có ghi "đã gỡ"; thêm `--xoa` thì chúng bị xoá khỏi máy chính, còn file trong thư mục dự án trên máy đó không bị đụng tới. Máy đã gỡ muốn vào lại: `doc-lab cai-dat noi <máy-chính> --xin-lai` trên máy đó, rồi bạn nhận lại nó ở máy chính.
- **Gỡ DOC.LAB khỏi một máy phụ:** `doc-lab cai-dat go` trên máy đó. Máy chính vẫn nhớ máy đó và giữ các trang của nó cho tới khi bạn gỡ nó ở máy chính.
- **Đổi kiểu của một máy** (máy phụ thành máy có DOC.LAB riêng, hoặc ngược lại): gỡ bằng `doc-lab cai-dat go`, rồi cài lại theo kiểu kia. Hai kiểu không ở chung một máy, và bộ cài từ chối khi bạn thử.
- **Đọc trang khi đang ngồi ở máy phụ:** mở link đọc từ xa của máy chính trong trình duyệt của máy đó (mục "Địa chỉ cố định"). Khi link đó đang bật, AI ở máy phụ gọi `open_viewer` thì trình duyệt mở đúng trang qua link đó.
- **Lời xin vào** được máy chính giữ 7 ngày, mỗi lúc nhiều nhất 8 lời xin. Bỏ một lời xin: `doc-lab may bo <tên>`.
- **Tên máy chính** ở lệnh `noi` là tên Tailscale đặt cho máy đó trong mạng của bạn, đúng như lệnh ở bước 1 in ra; địa chỉ của máy đó trong mạng Tailscale cũng được. Tên một máy tự đặt cho mình thì lệnh không nhận: máy nào cũng tự đặt được một cái tên bất kỳ. Hai máy cùng ứng với một tên thì lệnh dừng và kể cả hai, không tự chọn. Máy phụ nhớ đúng thiết bị nó đã nối: về sau cái tên đó thuộc về một máy khác thì lệnh `noi` dừng lại hỏi bạn, không gửi gì tới máy kia.
- **Chỗ trên đĩa của máy chính:** trang của mỗi máy phụ được chiếm nhiều nhất 2 GB ở máy chính. Đầy thì trang mới của máy đó bị từ chối kèm lý do, và nằm chờ trong thư mục dự án ở máy đó. Lấy lại chỗ: gỡ máy đó kèm xoá trang (`doc-lab may bo <tên> --xoa`) rồi cho nó xin vào lại; chưa xoá được từng việc (xem "Chưa có"). Đổi trần: đặt biến `DOCLAB_MAY_MAX_MB` cho máy chủ của app. Mỗi máy phụ còn có trần 2.000 việc và 20.000 vòng ở máy chính, tính trên mọi dự án của nó.
- **Tailscale cấp địa chỉ mới cho một máy** (hiếm): máy chính thì chạy lại `doc-lab cai-dat nhieu-may` ở đó; rồi ở mỗi máy phụ chạy lại `doc-lab cai-dat noi <máy-chính>`. Máy phụ đổi địa chỉ thì chỉ cần chạy lại lệnh `noi` ở máy đó.
- **Thôi nhận trang của máy khác:** `doc-lab may tat` trên máy chính. Cửa đóng, các máy đã nhận vẫn được nhớ, trang chúng viết nằm chờ ở máy chúng; `doc-lab cai-dat nhieu-may` mở cửa lại.

## Trang nằm ở đâu

```
<dự án>/docs/trang/<việc>/
  viec.json               tên việc và danh sách vòng
  vong-<n>.json           trang AI viết; viết xong thì chỉ còn nhận thêm phương án (add_option), và chỉ ở vòng mới nhất khi chủ dự án chưa gửi
  vong-<n>.tra-loi.json   câu trả lời của chủ dự án, kể cả phương án họ tự thêm; chỉ cửa sổ app ghi
  vong-<n>.html           bản lưu để đọc, mở được không cần app (không mang video)
  vong-<n>.xong.json      dấu "Đã xong" của chủ dự án, khi có
  anh/                    ảnh và video của trang, ảnh chủ dự án dán
```

Một trang HTML có sẵn (báo cáo, trang cũ) cũng đưa vào được bằng công cụ `add_html`: nó được chép thành `vong-<n>.html`, hiện nguyên như cũ và không nhận câu trả lời.

Trên một máy chính (mục "Nhiều máy, một DOC.LAB"), bản sao trang của các máy phụ nằm trong thư mục dữ liệu, dưới `may/`, xếp đúng như trên: `may/<phần của máy đó>/<dự án>/docs/trang/<việc>/`. Chỉ cửa cho máy khác ghi vào đó; file câu trả lời ở đó do cửa sổ app ghi như với mọi dự án.

App nhớ các dự án đã có trang trong `state.json` của thư mục dữ liệu (`DOCLAB_DATA`; mặc định `~/DataRam/doc-lab`, máy không có `~/DataRam` thì `~/.doc-lab`). Dự án phải nằm trong các thư mục được phép (`DOCLAB_ROOTS`, cách nhau như `PATH`; mặc định là thư mục nhà). Bộ cài ghi danh sách của máy vào lệnh `doc-lab`; thêm một thư mục bằng `doc-lab cai-dat --thu-muc <thư mục>`.

## Bên trong

- Node 20 trở lên, không gói ngoài. Giao diện là module ES thuần, không qua bước build.
- `app/store.mjs`, `app/trang.mjs`: mọi việc đọc và ghi file. Máy chủ của app, máy chủ MCP và dòng lệnh dùng chung hai file này. Ghi file theo kiểu ghi ra file tạm rồi đổi tên; file nào nhiều tiến trình cùng ghi thì có khoá.
- `app/tinh.mjs`: dựng bản lưu `.html` của từng vòng.
- `app/tools.mjs`: chín công cụ cho AI (`status`, `get_guide`, `list_jobs`, `create_round`, `add_option`, `add_html`, `get_answers`, `get_round`, `open_viewer`). `app/mcp.mjs` đưa chúng ra qua MCP, `app/cli.mjs` đưa ra qua dòng lệnh.
- `app/server.mjs`: máy chủ của cửa sổ app, cổng 8161 (`DOCLAB_PORT`).
- `app/xa.mjs`: mở từ xa. Giữ khoá, xét từng yêu cầu từ xa, chạy và tắt `cloudflared`, tự tắt khi hết giờ, nhớ địa chỉ cố định trong `xa.json`.
- `app/may.mjs`: cửa cho máy khác, trên máy chính. Nghe ở địa chỉ Tailscale của máy, cổng 8162 (`DOCLAB_MAY_PORT`); xét từng yêu cầu của máy phụ, giữ bản sao trang của chúng, nhớ các máy đã nhận trong `nhieu-may.json`. `app/phu.mjs`: phần của máy phụ, gửi trang lên máy chính và lấy câu trả lời về. `app/nhieu-may.mjs`: các lệnh `doc-lab may` và `doc-lab gui`. Ba file này cùng `app/xa.mjs` là phần dùng mạng của app: máy chủ và công cụ chỉ nạp chúng trên máy đã bật phần đó.
- `ui/`: cửa sổ app (`index.html`, `app.js`, `style.css`) và trang làm việc (`trang.html`, `trang.js`, `trang.css`, `khoi.mjs`). Cách bày cho điện thoại nằm ở cuối `style.css` và cuối `trang.css`.
- `rules/doc-rules.md`: luật viết trang, AI đọc bằng `get_guide`.
- `bin/doc-lab`: lệnh `doc-lab` (file lệnh của Linux). `bin/doc-lab.mjs`: lệnh đó viết bằng Node, cho máy phụ chạy Windows. `cai-dat.mjs`: bộ cài; nó sinh ra lệnh `~/.local/bin/doc-lab`, một file nhỏ mang thiết lập của máy rồi gọi `bin/doc-lab` (trên Windows: ba file trong `.local\bin` của thư mục nhà, gọi `bin/doc-lab.mjs`).

Hai cửa sổ cùng mở một trang: cửa sổ ghi sau bị dừng lưu và hiện dòng báo, không ghi đè lên cửa sổ kia. Phương án AI thêm vào trang thì tới mọi cửa sổ đang mở trang đó, không cửa sổ nào phải nạp lại. Mọi cửa sổ của app dùng chung một đường nối sự kiện tới máy chủ.

AI thêm phương án bằng công cụ `add_option` (việc, tab của câu hỏi, và một phương án có `ten`, `la`, `hq`). Công cụ nối phương án vào cuối câu đó trong file của vòng mới nhất và dựng lại bản lưu `.html`; các phương án có trước giữ nguyên chỗ, nên lựa chọn và ghi chú của chủ dự án vẫn bám đúng. Nó từ chối khi: vòng mới nhất của việc là một file HTML lưu sẵn chứ không phải trang có câu hỏi, tab không phải câu hỏi, câu đã đủ bốn phương án, câu đã có phương án cùng tên, hoặc chủ dự án đã gửi vòng đó. Nó không sửa, không xoá phương án và không đụng tới file câu trả lời.

## An toàn

- Máy chủ chỉ nghe ở `127.0.0.1`. Nó kiểm `Host`, `Origin`, `Sec-Fetch-Site` và một tiêu đề riêng, nên trang web khác mở trong cùng trình duyệt không gọi được nó.
- Nó chỉ đưa ra file nằm dưới `docs/trang` của dự án, không đưa file hay thư mục ẩn.
- Trang HTML lưu sẵn luôn chạy trong một khung bị chốt, kể cả khi mở ở cửa sổ riêng: mã trong đó không gọi được máy chủ của app, không tải được gì từ mạng, không đọc được dữ liệu của cửa sổ app và không đưa được cửa sổ sang một địa chỉ khác. Trang HTML lưu sẵn do một máy khác gửi lên chạy trong cùng khung đó, và có một dòng của DOC.LAB phía trên ghi trang của máy nào. Một điều khung đó không chặn, với trang lưu sẵn của máy nào cũng vậy: sau một lần bạn bấm vào nút do trang vẽ, mã trong trang đặt được chữ của nó vào bộ nhớ tạm, tức là đổi được thứ bạn sắp dán vào chat. Nút của DOC.LAB không bao giờ nằm trong một trang lưu sẵn. Trang lưu sẵn của một máy đã gỡ khỏi DOC.LAB thì không chạy mã nào.
- Chữ trong trang không chứa ký tự không hiện ra mà chương trình vẫn đọc được (ký tự điều khiển, ký tự đảo chiều đọc, ký tự thẻ): thứ bạn chép từ một trang là đúng thứ bạn thấy. Công cụ từ chối một trang có ký tự như vậy và nói rõ ở đâu. Trong tên việc và tên vòng, các ký tự đó được đổi thành dấu cách.
- Câu trả lời được lưu cho đúng trang đang hiện trong cửa sổ. Trang bị thay bằng một trang khác trong lúc cửa sổ còn mở (việc bị xoá rồi làm lại dưới cùng tên) thì cửa sổ báo, ngừng lưu, và máy chủ từ chối mọi lần lưu từ cửa sổ đó.
- Không công cụ nào cho AI ghi câu trả lời của chủ dự án.
- Mở từ xa không đổi điều đầu tiên: máy chủ vẫn chỉ nghe ở `127.0.0.1`, và `cloudflared` chạy trên cùng máy đưa yêu cầu từ địa chỉ công khai vào cổng đó. Cloudflare đứng giữa và giải mã đường truyền ở phía họ, nên về kỹ thuật họ thấy được nội dung đi qua. Với Tailscale Funnel, đường truyền được giải mã ngay trên máy chạy app; máy chuyển tiếp của Tailscale không đọc được nội dung.
- Một yêu cầu từ xa chỉ được trả lời khi mở từ xa đang bật, tên miền nó gọi đúng là tên của đường hầm, và nó có khoá: khoá nằm trong link ở lần mở đầu, từ đó trình duyệt tự gửi kèm. Khoá là 32 byte ngẫu nhiên, sinh mới mỗi lần bật, chỉ nằm trong bộ nhớ của máy chủ. Riêng địa chỉ cố định thì khoá được giữ trong `xa.json` (chỉ người dùng của máy đọc được) cho tới khi đổi khoá, và không có giờ tự tắt. Thiếu một điều thì câu trả lời là mã 403 với thân trống, không nói lý do; đưa khoá sai thì còn bị trả lời chậm lại.
- Từ xa không bật, tắt hay xem được mở từ xa, không điều khiển được cửa sổ app ở máy, và không hỏi được gì về máy (thư mục dữ liệu, số tiến trình).
- Yêu cầu do một trang web khác gây ra bị từ chối cả khi trình duyệt đã có khoá. Riêng lần bấm link có khoá từ một trang khác, ví dụ từ khung chat, thì được nhận.
- Máy chủ chỉ chạy lệnh `cloudflared` nằm ở `PATH` của nó, ở `~/.t3/tools/cloudflared`, hoặc đúng file mà biến `DOCLAB_CLOUDFLARED` của chính nó trỏ tới. Nó không chạy một đường dẫn bất kỳ do yêu cầu gửi tới.

Nhiều máy (cửa cho máy khác, trên máy chính):

- Cửa là một cổng nghe thứ hai của máy chủ, chỉ ở địa chỉ Tailscale của máy, và tắt cho tới khi bạn bật bằng `doc-lab cai-dat nhieu-may`. Nó chỉ trả lời các yêu cầu của máy phụ: không đưa cửa sổ app, không đưa `/api`. Cổng tại máy (`127.0.0.1`) thì không bao giờ trả lời như một máy phụ. Cửa không mở gì ra Internet.
- Một yêu cầu tới cửa chỉ được trả lời khi đủ ba điều: địa chỉ gọi tới là một máy trong mạng Tailscale của bạn (máy chủ hỏi lệnh `tailscale whois`; hỏi không được thì từ chối), bạn đã nhận máy đó, và yêu cầu mang khoá riêng của máy đó. Thiếu một điều thì câu trả lời là mã 403 với thân trống, không nói lý do. Cửa nhận ra người gọi bằng địa chỉ thật của kết nối, không bằng tiêu đề nào trong yêu cầu. Riêng máy đã gửi lời xin thì được biết nó đang chờ, đã được nhận hay đã bị gỡ.
- Khoá của mỗi máy phụ là 32 byte ngẫu nhiên, sinh ở chính máy đó, nằm trong `may-chinh.json` của thư mục dữ liệu ở đó (chỉ người dùng của máy đọc được). Máy chính chỉ giữ mã băm SHA-256 của khoá. Không ai phải gõ, dán hay đọc khoá: nó không được in ra, không vào nhật ký, không vào bản kê cài đặt.
- Nhận và gỡ máy, bật và tắt cửa chỉ làm được từ chính máy chính. Qua link đọc từ xa không làm được việc nào trong đó, và không xem được danh sách máy.
- Một máy đã nhận chỉ làm được ba việc: gửi trang của các dự án của nó, đọc lại câu trả lời và tình trạng các việc của nó, và hỏi tên miền của link đọc từ xa khi link đang bật (không bao giờ là khoá của link). Nó không đọc được trang hay câu trả lời của máy khác, kể cả của máy chính.
- Máy chính không tin thứ gì một máy đã nhận gửi tới. Tên file phải thuộc bốn loại của một việc (file việc, trang của một vòng, file `.html` của một vòng lưu sẵn, ảnh của trang); file câu trả lời và mọi thứ khác đều bị từ chối. Trang đi qua đúng phép kiểm của một trang viết tại máy. Cỡ file, số dự án, số việc, số vòng, số ảnh, số yêu cầu được trả lời cùng lúc và tổng chỗ một máy chiếm trên đĩa đều có trần. Mọi thứ nằm trong phần riêng của máy đó trong thư mục dữ liệu; đường dẫn dự án máy đó nêu chỉ là một cái nhãn, và cùng tên việc, tên vòng, nó phải là một dòng chữ không có ký tự không hiện ra. Một máy gửi bao nhiêu dự án cũng không đẩy được dự án của máy chính hay của máy khác ra khỏi danh mục.
- Cửa giữ nhiều nhất 8 kết nối cho một địa chỉ: một máy trong mạng, kể cả máy chưa được nhận, không chiếm hết cửa của các máy khác. Một cửa sổ thôi đọc luồng sự kiện thì bị cắt luồng, và một đợt thật nhiều file đổi cùng lúc được báo gộp: một máy gửi dồn dập không làm bộ nhớ của máy chủ lớn mãi.
- Gỡ một máy là dừng ngay: file máy đó đang gửi dở lúc bị gỡ cũng không được ghi. Việc gỡ được ghi xuống đĩa trước khi file của máy đó bị đụng tới, nên khoá của nó không sống lại sau một lần máy chủ khởi động lại.
- Phía máy phụ cũng vậy: nó chỉ lấy về file câu trả lời và ảnh bạn dán, và chỉ ghi vào thư mục của đúng việc đó.
- Máy phụ chỉ gọi máy chính từ địa chỉ Tailscale của chính nó. Tailscale ở máy phụ đang tắt thì công cụ không gửi gì đi (khoá, trang) và không nhận câu trả lời từ ai: một máy lạ đứng ở cùng địa chỉ trên mạng khác, như Wi-Fi công cộng, không đóng giả máy chính được.
- Máy phụ nhớ máy chính bằng mã Tailscale đánh cho thiết bị đó, không chỉ bằng tên: một máy khác trong mạng tự đặt trùng tên với máy chính không nhận được khoá hay trang của máy phụ. Lệnh `noi` tìm máy chính theo tên và địa chỉ do Tailscale cấp, không theo tên máy tự đặt; Tailscale không nêu mã của máy đó thì lệnh không nối.
- Công cụ của DOC.LAB ở máy chính không đọc bản sao trang của máy khác cho AI ở máy chính, và không ghi vào đó: trang và câu trả lời của máy nào do AI ở máy đó đọc. `status` ở máy chính chỉ nêu tên máy, mã việc và số vòng của các trang đó. Đây là luật của công cụ, không phải một lớp khoá: bản sao là file trong thư mục dữ liệu của máy chính, nên một AI ở máy chính được phép đọc file thì vẫn mở được chúng bằng cách khác.
- Đường truyền giữa các máy do Tailscale mã hoá; bên trong đường đó, cửa nói HTTP thường. Người quản trị mạng Tailscale của bạn quyết máy nào gọi được tới máy nào; DOC.LAB chỉ thêm hai lớp nhận máy và khoá ở trên đó.

Máy phụ chạy Windows:

- Bộ cài và công cụ không chạy lệnh nào qua cmd.exe hay PowerShell, và không chạy file `.cmd`, `.bat`: một tên máy, một đường dẫn hay một địa chỉ không bao giờ được ghép vào một dòng lệnh cho shell đọc. Lệnh `claude` do npm cài là một file `.cmd`: bộ cài đọc trong đó chương trình nó gọi rồi chạy thẳng chương trình ấy; không đọc ra thì nó bỏ qua việc đăng ký và in lệnh để bạn tự gõ.
- `open_viewer` mở trình duyệt bằng chương trình mở địa chỉ của Windows (`rundll32.exe` trong thư mục Windows, gọi bằng đường dẫn đầy đủ), và chỉ với địa chỉ `http`, `https`.
- File giữ khoá: Windows không có quyền 600 của Linux. Bộ cài đọc danh sách quyền của file bằng lệnh `icacls` của Windows; thấy ai khác ngoài bạn, SYSTEM và nhóm Administrators thì nó chốt riêng file đó trước khi ghi khoá vào, và chốt không được thì không ghi khoá ra đĩa. Nó không đọc được danh sách đó (lệnh hỏng) thì nói rõ trong dòng kết quả.
- Lệnh `doc-lab.cmd` tìm `node.exe` trong PATH (không thấy thì dùng Node đã ghi lúc cài): một file `node.exe` lạ nằm trong thư mục bạn đang đứng không được chạy thay.

## Chưa có

- Nghiệm thu (chấm từng kết quả), bản tóm tắt trong chat.
- Video: bản lưu `.html` không mang video; trang có video viết ở máy phụ chưa đưa video lên máy chính. Ngôn ngữ của giao diện chưa có thứ tiếng thứ ba. Lớp xem ảnh to phủ ô trang, không phủ cả cửa sổ khi chia đôi. Trang HTML lưu sẵn mở ở cửa sổ riêng không có nút "Đã xong" (dùng nút ở đầu ô của cửa sổ app).
- Gửi cho AI: Codex chạy ngoài T3 Code vẫn chép và dán. Hook đánh thức chưa được thử trên app Claude Desktop, và chưa thử với Claude thật trên Windows.
- Sửa một trang đã tạo: AI chỉ thêm được phương án vào câu hỏi của trang đang chờ. Đổi chữ, bỏ một phương án, thêm vào trang đã gửi hoặc vào vòng cũ thì viết vòng mới.
- Phương án của bạn: chưa kèm được ảnh. Chữ đang gõ trong khung mà chưa bấm "Lưu phương án" thì mất khi trang nạp lại (chữ trong ô câu hỏi và góp ý thì không mất); bấm "Gửi cho AI" khi khung còn mở và đã có tên thì nó được lưu luôn. Dấu "mới" trên nút tab được nhớ theo từng trình duyệt: mở trang trên máy khác thì nó báo lại một lần.
- Tìm trong nội dung trang; xoá việc hoặc trang từ trong app.
- Mở từ xa: dán ảnh từ điện thoại. Địa chỉ cố định cần một đường hầm do thứ khác giữ; bộ cài chỉ biết đặt đường hầm của Tailscale Funnel.
- Nhiều máy: máy phụ chạy macOS. Xoá khỏi máy chính một việc hay một dự án của máy phụ (mới xoá được mọi trang của một máy, bằng `doc-lab may bo <tên> --xoa`); xoá một việc ở máy phụ không xoá bản sao của nó ở máy chính. Dự án ở máy phụ bị dời sang thư mục khác thì máy chính coi là một dự án mới. Gộp danh mục của hai máy cùng có DOC.LAB riêng. Địa chỉ Tailscale của máy chính đổi thì phải chạy lại `doc-lab cai-dat nhieu-may` ở máy chính và `doc-lab cai-dat noi <máy-chính>` ở từng máy phụ. Phần này mới được thử trên các máy giả trong một máy, và một lần với Tailscale thật trên chính một máy; chưa thử giữa hai máy thật. Máy phụ chạy Windows mới được thử trên máy Windows của GitHub, với lệnh `tailscale` giả và máy chính chạy ngay trên máy thử đó: chưa thử trên một máy Windows thật có Tailscale thật, và chưa thử từ một máy Windows tới một máy chính Linux thật.
- Windows: máy chính mới được thử trên máy Windows của GitHub, không có người đăng nhập: chưa thấy tận mắt lối tắt trong menu Start, và chưa thử lối tắt Startup chạy máy chủ ở một lần đăng nhập thật. Đường hầm Cloudflare tạm (`doc-lab xa` không có địa chỉ cố định) cần `cloudflared.exe`. Chưa có: lệnh `doc-lab` cho PowerShell dưới dạng file `.ps1` (PowerShell dùng `doc-lab.cmd`), và việc thêm thư mục của lệnh vào PATH (người dùng tự thêm nếu muốn). macOS: bộ cài từ chối chạy.
- Codex và các công cụ AI khác: bộ cài chưa đăng ký máy chủ MCP và chưa chép skill cho chúng; nó chỉ làm việc đó cho Claude Code. Tự đăng ký một máy chủ MCP có dòng lệnh `~/.local/bin/doc-lab mcp` (Windows: `node` kèm đường dẫn file `doc-lab.mjs` trong `.local\bin` của thư mục nhà, rồi `mcp`; bộ cài in sẵn dòng đó khi máy không có Claude Code), hoặc để AI gọi công cụ bằng `doc-lab goi`.
- Trên điện thoại thật chưa thử: cách bày cho màn hẹp mới chạy trong Chrome giả lập điện thoại.
