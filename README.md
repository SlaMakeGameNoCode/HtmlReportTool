**English** · [Tiếng Việt](README.vi.md)

# DOC.LAB

The place where the project owner reads and answers what the AI writes for them. The AI (Claude Code, Codex, opencode...) writes a page made of text tabs and questions with options. The owner opens the DOC.LAB window to read, pick options, select a passage to ask about it or comment on it right next to it, paste images, then press "Send to AI". The AI reads the answers with a tool and carries on, or writes the next round.

Pages and answers are files in the project folder. The app has no AI of its own, needs no API key and sends nothing off the machine, unless you turn on remote reading.

## Features

- **Work pages:** text tabs, questions with 2 to 4 options (each option with its consequences), images and videos in the page. Click an image to open a large image viewer: scroll to zoom, drag to pan.
- **Answering:** pick options, add your own option, ask about or comment on the exact passage, paste images. Everything is saved to the project folder automatically.
- **Send to AI:**
  - The AI wrote the page in T3 Code (Claude Code or Codex): the message goes straight into the right chat thread.
  - The AI is Claude Code running in a terminal, the Desktop app or an IDE: the session that wrote the page wakes up on its own, through a hook the installer sets.
  - Anywhere else: copy a message and paste it into the chat.
- **Done:** mark a page (including a saved HTML page) as done, so it leaves the waiting list.
- **Interface settings:** Vietnamese or English, light or dark theme. Page content stays in the language the AI wrote it in.
- **Remote reading:** open the app on a phone or another computer through a link with a key.
- **Several machines, one DOC.LAB:** AIs on several machines send their pages to one place for you to read.

## Install

Requires Node 20 or later and `git`. Both Linux and Windows can install either kind. macOS not yet: the installer refuses to run there (exit code 3).

Each machine is installed as one of two kinds:

- **Main machine:** has the app server and the DOC.LAB window, where you read and answer. A machine on its own is this kind.
- **Secondary machine:** has only the tools for the AI; pages the AI writes there go up to the DOC.LAB of one of your main machines, over a Tailscale network (section "Several machines, one DOC.LAB").

The least work is to ask your AI, in one sentence: "install DOC.LAB from https://github.com/SlaMakeGameNoCode/HtmlReportTool". The AI reads the file `skill/cai-dat-doc-lab/SKILL.md` in this repo and follows its steps: asks you whether this machine is a main or secondary machine, downloads the code, asks where your projects live if it does not know yet, runs the installer, checks the result, then asks you about remote reading.

Installing a main machine yourself:

```
git clone https://github.com/SlaMakeGameNoCode/HtmlReportTool ~/.local/share/doc-lab
cd ~/.local/share/doc-lab
node cai-dat.mjs           install; safe to run again as many times as you like
node cai-dat.mjs kiem      check: exit code 0 when complete, otherwise names each missing piece
```

On Windows it is the same commands, run in the folder `C:\Users\<you>\.local\share\doc-lab`. Installing a secondary machine: `node cai-dat.mjs noi <main machine name>` (`noi`: connect; section "Several machines, one DOC.LAB").

The installer prints one line per task: `xong` (done), `đã có` (already there), `bỏ qua` (skipped) with a reason, or `lỗi` (error) with how to fix it. On a main machine it:

- puts the `doc-lab` command in `~/.local/bin` (Windows: `C:\Users\<you>\.local\bin`, three files `doc-lab.cmd`, `doc-lab`, `doc-lab.mjs`; the installer does not edit PATH itself but prints the full way to call it);
- adds a DOC.LAB entry to the application menu. Linux: a `.desktop` file, and on KDE machines using the Flatpak build of Chrome, a window rule too so the app gets its own taskbar icon. Windows: a Start menu shortcut with the app's icon;
- for Claude Code, in each profile: copies the `doc-lab` skill, registers the `doc-lab` MCP server, and sets the hook that wakes the session when you press "Send to AI" (section "Send to AI"). The hook is just one DOC.LAB entry in `settings.json`; your other hooks are not touched, and if `settings.json` cannot be read, the installer stops at that task and says how to fix it, without overwriting; and adds a short DOC.LAB rule at the end of the profile's `CLAUDE.md` (long write-ups and questions with options go on a DOC.LAB page from the start, chat carries only a short note). The rule sits between two marker lines; the rest of your `CLAUDE.md` is kept as it is, and `doc-lab cai-dat go` removes only that block;
- records what it installed in `cai-dat.json` in the data folder, for later checks and uninstalling.

If your projects live outside the home folder (another drive, `/mnt/...`, `D:\...`), declare it: `node cai-dat.mjs --thu-muc <folder>` (`--thu-muc`: folder). Add `--xem` (preview) to any installer command: it only prints what it would do. All options: `node cai-dat.mjs --help`. The tools, skill and hook are available in AI sessions opened after installing. On an installed machine, call the installer with `doc-lab cai-dat`.

- **Remote reading** (optional): `doc-lab cai-dat tailscale` sets up a fixed link to read and answer from a phone or another computer. See "Remote use".
- **Server always running:** Linux uses a systemd user service; Windows uses a shortcut in the Startup folder, which runs the server when you log in and restarts it if it dies. The installer sets this up when you turn on remote reading or several machines.
- **Update:** `git pull` in the app folder, then `doc-lab cai-dat`. It reminds you when a running server needs a restart.
- **Uninstall:** `doc-lab cai-dat go` (`go`: remove). Pages and answers in projects are not touched; the app's data folder is kept, unless you add `--ca-du-lieu` (including data).

## Usage

Talk to the AI in plain words, for example: "put the options on DOC.LAB for me to choose", "I'm done answering, read it". The AI calls the tools of the `doc-lab` MCP server, or the same tools through the `doc-lab goi` command (`goi`: call). The tools work directly on files and start nothing; only `open_viewer` opens a window.

A main machine has the `doc-lab` command:

```
doc-lab                      open the app window
doc-lab <project folder>     open the app at that project's latest page
doc-lab --no-open            only start the server
doc-lab status               show status
doc-lab stop                 stop the server
doc-lab xa                   remote access: print a link with a key (see "Remote use")
doc-lab xa tat               turn off remote access
doc-lab xa co-dinh <name>    set a fixed address for remote access (see "Fixed address")
doc-lab xa khoa-moi          change the key of the fixed address
doc-lab may                  several machines, on the main machine: list, accept (may cho <name>), remove (may bo <name>) other machines
doc-lab gui                  several machines, on a secondary machine: send pages not yet sent up to the main machine
doc-lab mcp                  MCP server over stdio (the command line to register with AI tools)
doc-lab goi <tool> ...       call a tool from the command line; doc-lab goi lists the tools (PowerShell, cmd: --tep <file.json>)
doc-lab cai-dat ...          installer: update, check (kiem), remote reading (tailscale), several machines (nhieu-may, noi <name>), uninstall (go)
```

(Command words: `xa` remote, `tat` off, `co-dinh` fixed, `khoa-moi` new key, `may` machines, `cho` allow, `bo` remove, `gui` send, `goi` call, `cai-dat` install, `nhieu-may` several machines, `--tep` file.)

Three skills ship in `skill/`: `doc-lab` (the sequence of a session using the app), `spec-truoc-plan-sau` (the workflow: spec first, plan after) and `cai-dat-doc-lab` (for the AI to install the app for the user). The installer copies `doc-lab` into Claude Code; the other two are copied when you add `--them-skill <name>` (add skill).

On a machine without that command: `open_viewer` starts the server itself and opens `http://127.0.0.1:8161/` in the default browser. To open by hand: `node <app folder>/app/server.mjs`, then open the address above. The server exits by itself after 20 minutes with no window open and no requests.

### The app window

- The left column is the Contents. "By project": project, then job, then rounds, newest round on top. "Latest": a single list, most recently changed page on top, with a project filter when there are two or more projects. Pages waiting for you are pinned in the "Waiting for you" group. The search box searches job names, page names and project names, and does not need diacritics.
- **Settings** (button at the top of the Contents column): Language is Automatic (browser), Tiếng Việt or English; Theme is Light (default), Dark or Follow the system. The choice is remembered per device. Changing it here changes every open page immediately, without reloading. Only the app's own text follows the language; page content stays in the language the AI wrote it in.
- Click a row and the page opens in the pane on the right. "Split" opens two pages side by side; the next page you click opens in the active pane (the one with the blue bar).
- At the top of each pane is **"Mark as done"**: the page gets the "Done" label in the Contents and leaves the "Waiting for you" group. Click again to remove the mark. A done page can still be read and answered.
- "Own window" moves the page into another window. Drag a row of the Contents, or a pane's title, and drop it on the left or right half of the page area: the page opens in that pane; drop it outside the app window: the page opens in its own window.

### Inside a page

- Click "Choose this option" to choose, click again to unchoose. The "Your remark on this question" box is for extra notes.
- If no option suits you, click "Add my own option": write a name and, if you like, a few lines of description. It shows up as a "Your option" card and is chosen right away. One option of your own per question.
- When a new approach comes up in chat while the page is still waiting for you, the AI adds it to that question (tool `add_option`). The new card appears at once on the open page, labelled "Just added"; the page does not reload and the text you are typing stays. That question's tab button carries a "new" mark until the card has been in front of your eyes.
- Select a passage of text, then click "Ask about this" or "Comment on this": a text box opens in the right column, level with that passage. Ctrl+Enter to save. At the end of each tab there are two buttons to ask about or comment on the tab as a whole.
- Paste images into a text box with Ctrl+V. Images are scaled down to at most 1600 pixels on the long side and saved as files.
- Click an image (one the AI put in the page or one you pasted): it opens in its own layer on a dark background. Scroll to zoom in or out around the pointer, drag to pan, double-click to switch between fit-to-screen and double size, keys `+` `-` `0` `1`, two fingers on a phone. Esc, the Close button or a click outside the image closes it.
- Videos in a page play inside the page, can be scrubbed and can go full screen.
- Every change is saved automatically. Once a job has a new round, older rounds are read only.

### Send to AI

When you have finished answering, press "Send to AI". The answers are already saved; this button marks that you are done and tells the AI:

- **The AI wrote the page in T3 Code** (Claude Code or Codex): once the answers are saved, the server sends a message into the chat thread that wrote the page, using the machine's `t3 thread send` command. The message gives the job name, the round number and the path of the answer file. The status line under the button says it was sent, or why it could not be sent.
- **The AI is Claude Code running outside T3 Code** (terminal, Desktop app, IDE): the hook the installer sets for Claude Code waits in the background after each AI turn. When you press send, the session that wrote the page wakes up, even if it is idle, and reads the answers. Tested with Claude Code in a terminal on Linux; not yet tested in the Desktop app.
- **The page comes from a secondary machine** (section "Several machines, one DOC.LAB") and the AI there wrote it in T3 Code or in Claude Code: DOC.LAB on that machine does the same thing there. After any `doc-lab` tool call it keeps a small background process running on that machine, which asks the main machine every few seconds whether you have answered. When you press send, it brings the answers into the project folder there and, within seconds, posts the message into the T3 Code thread on that machine (or, for Claude Code outside T3 Code, the hook there wakes the session). The status line under the button says whether that machine is waiting right now; if it is not (the machine is off, or its AI has not used a `doc-lab` tool since it started), copy the message instead. The background process stops by itself once no page of that machine is waiting for you, and after 3 days at most.
- **Anywhere else** (Codex outside T3 Code, other AIs): press "Copy the message for the AI" and paste it into the chat. The message contains the path of the answer file.

If you edit after sending, the sent mark is removed automatically and you need to press send again.

## Remote use

When you are not at the machine running the app, open the app through a Cloudflare tunnel. The app server still only listens on that machine; a program called `cloudflared` runs next to it and brings in requests from a public address of the form `https://<random name>.trycloudflare.com`. No Cloudflare account and no domain of your own are needed.

```
doc-lab xa        turn on remote access and print a link with a key
doc-lab xa tat    turn off: the link and key stop working
```

- `doc-lab xa` starts the server if it is not running (without opening any window), starts the tunnel, then prints two lines: the first is a link of the form `https://<name>.trycloudflare.com/?k=<key>`, the second says when the link turns itself off. Running it again while it is on prints the same link again. Right after the tunnel opens, the link may take up to a minute to become reachable, and the second line says so.
- Open that link on a phone or another computer. On the first visit the browser keeps the key and the address no longer carries it; from then on the app works as it does on the machine: read pages, pick options, write questions and comments, press "Send to AI". Answers are still saved in the project folder on the machine running the app.
- Anyone with the link gets in as you: they can read every page of every project the app knows, and write answers. Keep the link like a password; whatever chat app you send it through can see it too. If you suspect the link has leaked, run `doc-lab xa tat`, then `doc-lab xa` for a new address and a new key (with a fixed address: `doc-lab xa khoa-moi`).
- Through this temporary tunnel, remote access turns itself off after 120 minutes with no remote requests (`DOCLAB_XA_IDLE_MIN`), and at most 12 hours after it was turned on (`DOCLAB_XA_MAX_H`). Each time it is turned on there is a new address and a new key. While it is on, the server does not exit for being idle; `doc-lab stop` stops both the server and the tunnel.
- The `cloudflared` command is looked up in the `DOCLAB_CLOUDFLARED` variable, then `PATH`, then the copy T3 Code downloaded (`~/.t3/tools/cloudflared`). If none is found, `doc-lab xa` says how to install it; it does not install it itself.
- The AI checks the state with the `status` tool: `viewer.remote.on`, and while it is on, `viewer.remote.url` is the link with the key.

### Fixed address

The temporary tunnel gives a new address each time it is turned on, and Cloudflare limits how often one network can open it. For a link that lasts, let something else keep a tunnel running permanently to the app's port, then tell the app that tunnel's public name. With Tailscale Funnel (free, no domain of your own needed), one command does it all:

```
doc-lab cai-dat tailscale     set up a fixed link through Tailscale Funnel; wherever it stops it says what to do, then run it again
```

That command, in order: checks that the machine has Tailscale and is logged in; checks that the Tailscale network has HTTPS certificates and Funnel enabled; connects `https://<machine>.<network>.ts.net` to the app's port; has systemd keep the app server running, including after a reboot; sets the fixed address; tries the link from the Internet; then prints the link with the key. Four things it cannot do itself, because only you have the rights: install and log in to Tailscale, click to enable HTTPS certificates, click to enable Funnel (two buttons on the Tailscale account page), and run one `sudo` command. At each of those it stops, prints the exact page to open or the exact command to run, and you run it again once you are done. The installer never calls `sudo` itself. On a machine that is already set up, running this command again changes nothing: it checks each step again and prints the same old link. If port 443 on the machine is already used by Tailscale for something else, it stops and does not overwrite.

Underneath, that command runs three commands you can also run yourself:

```
sudo tailscale funnel --bg 8161                  one time: connect https://<machine>.<network>.ts.net to the app's port
doc-lab xa co-dinh <machine>.<network>.ts.net    set the fixed address and print the link with the key
doc-lab xa khoa-moi                              change the key: the old link stops working, prints the new link
```

- The link stays the same across server restarts and does not turn itself off: it works until `doc-lab xa tat` or `doc-lab xa khoa-moi`. The name and key are in the `xa.json` file in the data folder, readable only by the machine's user.
- `doc-lab xa tat` turns it off but remembers the address and key: `doc-lab xa` turns the same old link back on. If you suspect the link has leaked, use `doc-lab xa khoa-moi`.
- The link only works while the app server is running. While remote access is on, the server does not exit for being idle. `doc-lab cai-dat tailscale` has systemd keep the server running (command `doc-lab may-chu`), so it starts again after a reboot or when it dies; on a machine without a systemd user instance, the link only works while the server is running, and `doc-lab xa` starts it again.
- If the link does not work: `doc-lab cai-dat tailscale` checks each step again, fills in what is missing, and prints the link again.
- Turning remote access off does not remove the tunnel: from then on every request to the public address gets a 403 with an empty body. Removing the tunnel is the job of whatever keeps it (Tailscale: `sudo tailscale funnel --https=443 off`).
- The machine name in the address is public: its HTTPS certificate is in the certificate logs that anyone can search.

On a phone (screen narrower than 720 pixels) the app is laid out differently:

- The Contents is a screen of its own. Tap a row to go to the page screen; the "Contents" button or the browser's back button brings you back. One page at a time: no split, no drag and drop, no own windows.
- In a page, questions and comments sit right below the passage they refer to. Press and hold on text to select a passage, then tap "Ask about this" or "Comment on this" at the bottom of the screen. The two buttons for general questions and comments at the end of each section are always available.
- The temporary Cloudflare tunnel does not carry the server's instant notifications, so the app polls the Contents about every 10 seconds: a page the AI just wrote, and an option the AI just added to the open page, appear after about that long. Through Tailscale Funnel, notifications arrive immediately.

On a machine without the `doc-lab` command, call the server directly, from that same machine, with the header `X-DocLab: 1`: `POST /api/xa` with body `{ "cloudflared": "<absolute path of the cloudflared command>" }` turns it on and returns the link; `GET /api/xa` shows the state; `DELETE /api/xa` turns it off. The body `{ "host": "<domain>" }` is for when the tunnel is run by something else: the server runs nothing, it only accepts requests carrying that domain. Add `"keep": true` to make it a fixed address; add `"newKey": true` as well to change the key.

If a tunnel cannot be used (the machine has no `cloudflared`, the network blocks it), the AI builds a read-only copy of the page with `node cong-cu/trang-cho-chat.mjs <vong-<n>.json> <.html file>` and shows it in the chat pane (T3 Code: the `html_render` tool); the owner answers in chat with the question number and option name.

## Several machines, one DOC.LAB

You work on several machines, each with its own AI and projects, and want to read the pages of every machine in one place, through one link. Then pick one machine as the **main machine**: it runs DOC.LAB as usual, with the app window and the remote reading link if you have set one up. The other machines are **secondary machines**: they only have the tools for the AI, no server, no app window, no tunnel. The AI on a secondary machine writes pages as on any machine; the pages go over the Tailscale network to the main machine and appear in the same Contents, labelled with the machine name. You answer on the main machine, or through the remote reading link you already use; the AI on the secondary machine reads the answers with the tools. Each machine's AI still runs on that machine, and each machine's projects still live on that machine.

What each machine needs:

- Every machine: Tailscale installed and logged in to the same network. A free account is enough.
- Main machine: DOC.LAB installed as in "Install", and best kept on nearly all the time. Secondary machines call its port 8162 over the Tailscale network; if the machine's firewall blocks that port, the installer prints the one command to run.
- Secondary machine: Linux or Windows, Node 20 or later and `git`. A Windows machine needs a few more things: see "Windows machines" below.

Done in plain words, one sentence at a time:

1. On the main machine, tell the AI: "let my other machines send pages to this DOC.LAB". The AI runs `doc-lab cai-dat nhieu-may`. The command checks Tailscale, has systemd keep the app server running, opens the "door for other machines" on the machine's Tailscale address, then prints the machine's name on the network and the door's address.
2. On each secondary machine, tell the AI: "install DOC.LAB as a secondary machine of `<main-machine>`, from https://github.com/SlaMakeGameNoCode/HtmlReportTool". The AI downloads the code and runs `node cai-dat.mjs noi <main-machine>`. That machine sends a join request, and the command stops to wait for you.
3. Back on the main machine, tell the AI: "let machine `<secondary machine name>` into DOC.LAB". The AI shows you the waiting machines (`doc-lab may`), then accepts exactly the machine you named (`doc-lab may cho <name>`). Only accept machines you know are yours.
4. On the secondary machine, the AI runs the command from step 2 again: this time it completes. From then on the AI on the secondary machine writes pages as usual.

### Windows machines

A Windows machine can be either a main or a secondary machine. It needs four things already installed, each installed the usual way (a main machine only needs Tailscale when you turn on remote reading or several machines):

- Node 20 or later (https://nodejs.org);
- Git for Windows (https://git-scm.com/download/win), the package that includes Git Bash;
- Tailscale (https://tailscale.com/download/windows), logged in with the same account used on the main machine;
- Claude Code, logged in.

Main machine: `node cai-dat.mjs` as in "Install"; the app server, the app window (Chrome, Edge or Brave in app mode), the Start menu shortcut, remote reading through Tailscale and the door for other machines all work as on Linux. Instead of systemd, a shortcut in the Startup folder runs `doc-lab may-chu --nen` when you log in.

Secondary machine: follow exactly the four steps above. The sentence to the AI on a Windows machine is the same as on a Linux machine: "install DOC.LAB as a secondary machine of `<main-machine>`, from https://github.com/SlaMakeGameNoCode/HtmlReportTool". The AI downloads the code to `C:\Users\<you>\.local\share\doc-lab` and runs `node cai-dat.mjs noi <main-machine>` in that folder.

On a Windows secondary machine the installer does three things, and only those three:

- puts the `doc-lab` command in `C:\Users\<you>\.local\bin`, as three files: `doc-lab.cmd` for cmd and PowerShell, `doc-lab` for Git Bash, and `doc-lab.mjs` that the other two call. If that folder is not on PATH yet, the installer does not edit PATH itself: it prints a `lưu ý` (note) line with the full command to call it, and how to add the folder to PATH yourself if you want. The AI's tools do not need PATH;
- copies the `doc-lab` skill, registers the `doc-lab` MCP server and sets the wake-up hook and the DOC.LAB rule block in `CLAUDE.md` for each Claude Code profile (add profiles with `--ho-so <folder>` (profile), as on Linux). The registered command line is `node.exe` plus the path of the `doc-lab.mjs` file;
- writes the file that connects to the main machine (with the machine's own key) and the install record into the data folder, `C:\Users\<you>\.doc-lab`.

On a secondary machine it adds nothing to the Start menu, sets nothing to run at login, does not edit the registry and does not edit PATH. A secondary machine has no DOC.LAB window: you read and answer on the main machine, or through the main machine's remote reading link. The `doc-lab` command there has `status`, `gui`, `goi`, `mcp` and `cai-dat` (`noi`, `kiem`, `go`); any other command gets a one-sentence reply saying so.

Three things specific to Windows:

- If your projects live outside the home folder (for example on drive `D:`), declare it when installing: `node cai-dat.mjs noi <main-machine> --thu-muc D:\du-an`. A folder is still one project on the main machine however it is typed (upper or lower case, `\` or `/`, Git Bash style `/d/du-an`).
- In PowerShell and cmd, the arguments of `doc-lab goi` are passed in a file: `doc-lab goi <tool> --tep <file.json>` (those two shells do not pass a JSON snippet typed on the command line through intact). In Git Bash you can type the JSON directly.
- The file holding the machine's key is in the home folder, which Windows only lets you, SYSTEM and the Administrators group read. If the data folder is placed somewhere else (variable `DOCLAB_DATA`) that other users of the machine can read, the installer locks that file down on its own, and says so in the result line.

The Windows part has been tested on GitHub's Windows machines (Windows Server 2025): the `tailscale` command there is a fake, and a real Claude Code, not logged in, was used only for registering the tools and the hook. It has not been tested on a real Windows machine with a logged-in user and real Tailscale (section "Not yet").

In the app window, wherever a project name appears (Contents, the "Latest" list, the page header), a project from another machine also shows that machine's name and the project's path on that machine. The search box can search by machine name. Press "Send to AI" on such a page and the message to copy gives the machine name, the job ID and the round number: paste it into the chat with the AI on that machine, in that same project, and the AI reads the answers with `get_answers`. The message does not include the job name or the project path: those are text the other machine wrote itself, and whatever you paste into chat the AI treats as your own words. Each machine's AI reads that machine's pages and answers: the DOC.LAB tools on the main machine do not read other machines' pages for the AI on the main machine, and if you paste the message to it by mistake, it is told to reply that the job belongs to the AI on the other machine.

A saved HTML page (`add_html`) sent up by the AI on a secondary machine runs on the main machine like the main machine's own saved pages: buttons and script-drawn charts work, inside the same locked frame (section "Security"), and above the page a DOC.LAB line says which machine sent it. Once a machine is removed from DOC.LAB, its saved HTML pages are read only: scripts in the page no longer run. Pages with questions are drawn by the main machine's DOC.LAB from checked content, whichever machine they come from.

Where the files are:

- Page files live in the project's `docs/trang` on the secondary machine, as always. The main machine keeps a copy to display, in its data folder (`may/<that machine's part>/<project>/docs/trang/`).
- Your answers are saved on the main machine. Each time the AI on a secondary machine calls `get_answers` or `status`, the tool pulls the answers and the images you pasted into the project folder on the secondary machine. While a page of that machine waits for you, a background process there also pulls them as soon as you press "Send to AI", and tells the AI there (section "Send to AI").
- Page files only go from the secondary machine up to the main machine, answer files only go the other way: no file is written from both sides.

If the main machine is off, or the secondary machine cannot reach the Tailscale network: the AI on the secondary machine still writes pages, the files still sit in the project folder, and the tool says clearly that the page has not reached DOC.LAB yet. The page goes up by itself on the first tool call after the main machine is back, or as soon as you run `doc-lab gui` on the secondary machine. Nothing is lost. Meanwhile `get_answers` returns the answers fetched last time and says so. The tool never hangs: each call only waits a few seconds for the main machine, and when Tailscale on the secondary machine is off it calls nowhere at all and replies immediately.

```
doc-lab may                  main machine: whether the door is open or off, accepted machines, waiting machines, removed machines
doc-lab may cho <name>       main machine: accept a waiting machine
doc-lab may bo <name>        main machine: remove a machine; add --xoa to also delete its pages on the main machine
doc-lab may tat              main machine: turn off the door for other machines; reopen it with doc-lab cai-dat nhieu-may
doc-lab gui                  secondary machine: send pages not yet sent, fetch new answers
doc-lab status               secondary machine: whether the main machine responds, and whether it has accepted this machine
```

- **Removing a machine.** On the main machine, tell the AI: "remove machine `<name>` from DOC.LAB" (`doc-lab may bo <name>`). That machine's key stops working immediately. The pages it sent can still be read, marked "removed"; add `--xoa` (delete) and they are deleted from the main machine, while the files in the project folder on that machine are not touched. For a removed machine to join again: `doc-lab cai-dat noi <main-machine> --xin-lai` (ask again) on that machine, then you accept it again on the main machine.
- **Uninstalling DOC.LAB from a secondary machine:** `doc-lab cai-dat go` on that machine. The main machine still remembers it and keeps its pages until you remove it on the main machine.
- **Changing a machine's kind** (secondary machine to a machine with its own DOC.LAB, or the reverse): uninstall with `doc-lab cai-dat go`, then install again as the other kind. The two kinds do not live on one machine, and the installer refuses if you try.
- **Reading pages while sitting at a secondary machine:** open the main machine's remote reading link in that machine's browser (section "Fixed address"). While that link is on, when the AI on the secondary machine calls `open_viewer`, the browser opens the right page through that link.
- **Join requests** are kept by the main machine for 7 days, at most 8 requests at a time. To drop a request: `doc-lab may bo <name>`.
- **The main machine name** in the `noi` command is the name Tailscale gives that machine on your network, exactly as the command in step 1 prints it; that machine's address on the Tailscale network works too. A name a machine gives itself is not accepted: any machine can give itself any name. If two machines match one name, the command stops and lists both, without choosing. The secondary machine remembers the exact device it connected to: if that name later belongs to a different machine, the `noi` command stops and asks you, sending nothing to the other machine.
- **Disk space on the main machine:** each secondary machine's pages may take at most 2 GB on the main machine. When full, new pages from that machine are refused with a reason, and wait in the project folder on that machine. To get space back: remove that machine along with its pages (`doc-lab may bo <name> --xoa`) then let it ask to join again; deleting individual jobs is not possible yet (see "Not yet"). To change the cap: set the `DOCLAB_MAY_MAX_MB` variable for the app server. Each secondary machine also has a cap of 2,000 jobs and 20,000 rounds on the main machine, counted across all its projects.
- **Tailscale gives a machine a new address** (rare): for the main machine, run `doc-lab cai-dat nhieu-may` again there; then on each secondary machine run `doc-lab cai-dat noi <main-machine>` again. If a secondary machine's address changes, just run the `noi` command again on that machine.
- **Stop accepting pages from other machines:** `doc-lab may tat` on the main machine. The door closes, accepted machines are still remembered, and the pages they write wait on their machines; `doc-lab cai-dat nhieu-may` opens the door again.

## Where pages live

```
<project>/docs/trang/<job>/
  viec.json               job name and list of rounds
  vong-<n>.json           the page the AI wrote; once written it only accepts extra options (add_option), and only in the latest round while the owner has not sent it
  vong-<n>.tra-loi.json   the owner's answers, including options they added themselves; only the app window writes it
  vong-<n>.html           saved copy for reading, opens without the app (does not carry video)
  vong-<n>.xong.json      the owner's "Done" mark, when present
  anh/                    the page's images and videos, images the owner pasted
```

An existing HTML page (a report, an old page) can also be added with the `add_html` tool: it is copied as `vong-<n>.html`, shown exactly as it was, and does not take answers.

On a main machine (section "Several machines, one DOC.LAB"), copies of secondary machines' pages live in the data folder, under `may/`, laid out exactly as above: `may/<that machine's part>/<project>/docs/trang/<job>/`. Only the door for other machines writes there; the answer files there are written by the app window, as for any project.

The app remembers projects that have pages in `state.json` in the data folder (`DOCLAB_DATA`; default `~/DataRam/doc-lab`, or `~/.doc-lab` on a machine without `~/DataRam`). Projects must be inside the allowed folders (`DOCLAB_ROOTS`, separated like `PATH`; default is the home folder). The installer writes the machine's list into the `doc-lab` command; add a folder with `doc-lab cai-dat --thu-muc <folder>`.

## Internals

- Node 20 or later, no external packages. The interface is plain ES modules, no build step.
- `app/store.mjs`, `app/trang.mjs`: all file reading and writing. The app server, the MCP server and the command line share these two files. Files are written to a temporary file and then renamed; files written by several processes have a lock.
- `app/tinh.mjs`: builds the saved `.html` copy of each round.
- `app/tools.mjs`: the nine tools for the AI (`status`, `get_guide`, `list_jobs`, `create_round`, `add_option`, `add_html`, `get_answers`, `get_round`, `open_viewer`). `app/mcp.mjs` exposes them over MCP, `app/cli.mjs` over the command line.
- `app/server.mjs`: the server for the app window, port 8161 (`DOCLAB_PORT`).
- `app/xa.mjs`: remote access. Holds the key, checks each remote request, starts and stops `cloudflared`, turns itself off when time runs out, remembers the fixed address in `xa.json`.
- `app/may.mjs`: the door for other machines, on the main machine. Listens on the machine's Tailscale address, port 8162 (`DOCLAB_MAY_PORT`); checks each request from secondary machines, keeps the copies of their pages, remembers accepted machines in `nhieu-may.json`. `app/phu.mjs`: the secondary machine's part, sends pages up to the main machine and fetches answers back. `app/nhieu-may.mjs`: the `doc-lab may` and `doc-lab gui` commands. These three files plus `app/xa.mjs` are the app's networking part: the server and the tools only load them on a machine where that part is turned on.
- `ui/`: the app window (`index.html`, `app.js`, `style.css`) and the work page (`trang.html`, `trang.js`, `trang.css`, `khoi.mjs`). The phone layout is at the end of `style.css` and the end of `trang.css`.
- `rules/doc-rules.md`: the rules for writing pages, which the AI reads with `get_guide`.
- `bin/doc-lab`: the `doc-lab` command (Linux script). `bin/doc-lab.mjs`: the same command written in Node, for Windows secondary machines. `cai-dat.mjs`: the installer; it generates the `~/.local/bin/doc-lab` command, a small file carrying the machine's settings that then calls `bin/doc-lab` (on Windows: three files in `.local\bin` in the home folder, calling `bin/doc-lab.mjs`).

Two windows open on the same page: the window that writes second is stopped from saving and shows a notice, rather than overwriting the other window. An option the AI adds to a page reaches every window that has that page open, and no window needs to reload. All app windows share one event connection to the server.

The AI adds an option with the `add_option` tool (job, the question's tab, and one option with `ten`, `la`, `hq`). The tool appends the option to the end of that question in the latest round's file and rebuilds the saved `.html` copy; existing options keep their places, so the owner's choices and notes stay attached to the right ones. It refuses when: the job's latest round is a saved HTML file rather than a page with questions, the tab is not a question, the question already has four options, the question already has an option with the same name, or the owner has already sent that round. It does not edit or delete options and does not touch the answer file.

## Security

- The server only listens on `127.0.0.1`. It checks `Host`, `Origin`, `Sec-Fetch-Site` and a custom header, so other websites open in the same browser cannot call it.
- It only serves files under the project's `docs/trang`, and no hidden files or folders.
- Saved HTML pages always run in a locked frame, even when opened in their own window: scripts in them cannot call the app server, cannot load anything from the network, cannot read the app window's data and cannot send the window to another address. Saved HTML pages sent up by another machine run in that same frame, with a DOC.LAB line above saying which machine the page is from. One thing the frame does not block, for saved pages from any machine: after you click a button drawn by the page once, scripts in the page can put their text on the clipboard, meaning they can change what you are about to paste into chat. DOC.LAB's own buttons are never inside a saved page. Saved pages from a machine removed from DOC.LAB run no scripts.
- Text in a page contains no invisible characters that programs still read (control characters, bidirectional override characters, tag characters): what you copy from a page is exactly what you see. The tools refuse a page with such characters and say where they are. In job names and round names, those characters are replaced with spaces.
- Answers are saved for exactly the page shown in the window. If the page is replaced by a different page while the window is still open (the job is deleted and recreated under the same name), the window says so, stops saving, and the server refuses every save from that window.
- No tool lets the AI write the owner's answers.
- Remote access does not change the first point: the server still only listens on `127.0.0.1`, and `cloudflared` running on the same machine brings requests from the public address into that port. Cloudflare sits in the middle and decrypts the traffic on their side, so technically they can see the content passing through. With Tailscale Funnel, traffic is decrypted on the machine running the app; Tailscale's relay servers cannot read the content.
- A remote request is only answered when remote access is on, the domain it calls is the tunnel's name, and it carries the key: the key is in the link on the first visit, and from then on the browser sends it automatically. The key is 32 random bytes, generated fresh each time it is turned on, held only in the server's memory. For a fixed address only, the key is kept in `xa.json` (readable only by the machine's user) until the key is changed, and there is no automatic shutoff time. If any condition is missing, the reply is a 403 with an empty body, with no reason given; a wrong key also gets a delayed reply.
- Remotely, you cannot turn remote access on or off or view its state, cannot control the app window on the machine, and cannot ask anything about the machine (data folder, process ID).
- Requests caused by another website are refused even when the browser already has the key. The one exception is a click on the link with the key from another page, for example from the chat pane, which is accepted.
- The server only runs a `cloudflared` command found on its `PATH`, at `~/.t3/tools/cloudflared`, or exactly the file its own `DOCLAB_CLOUDFLARED` variable points to. It does not run an arbitrary path sent in a request.

Several machines (the door for other machines, on the main machine):

- The door is a second listening port of the server, only on the machine's Tailscale address, and off until you turn it on with `doc-lab cai-dat nhieu-may`. It only answers secondary machine requests: it does not serve the app window, and does not serve `/api`. The local port (`127.0.0.1`) never answers as if to a secondary machine. The door opens nothing to the Internet.
- A request to the door is only answered when all three hold: the calling address is a machine on your Tailscale network (the server asks the `tailscale whois` command; if it cannot ask, it refuses), you have accepted that machine, and the request carries that machine's own key. If any is missing, the reply is a 403 with an empty body, with no reason given. The door identifies the caller by the connection's real address, not by any header in the request. A machine that has sent a join request can only learn whether it is waiting, accepted or removed.
- Each secondary machine's key is 32 random bytes, generated on that machine itself, stored in `may-chinh.json` in the data folder there (readable only by the machine's user). The main machine only keeps the SHA-256 hash of the key. Nobody has to type, paste or read the key: it is never printed, never logged, and never in the install record.
- Accepting and removing machines, and turning the door on and off, can only be done from the main machine itself. None of these can be done through the remote reading link, and the machine list cannot be viewed through it.
- An accepted machine can only do three things: send the pages of its own projects, read back the answers and status of its own jobs, and ask for the domain of the remote reading link while the link is on (never the link's key). It cannot read the pages or answers of other machines, including the main machine's.
- The main machine trusts nothing an accepted machine sends. File names must be one of the four kinds belonging to a job (job file, a round's page, the `.html` file of a saved round, page images); answer files and everything else are refused. Pages go through exactly the same checks as a page written locally. File size, number of projects, jobs, rounds, images, concurrent requests answered, and total disk space a machine takes are all capped. Everything lives in that machine's own part of the data folder; the project path that machine gives is only a label, and like job names and round names, it must be a line of text with no invisible characters. However many projects a machine sends, it cannot push the main machine's projects or other machines' projects out of the Contents.
- The door holds at most 8 connections per address: one machine on the network, even one not yet accepted, cannot take up the whole door from other machines. A window that stops reading the event stream has its stream cut, and a burst of many files changing at once is reported as one: a machine sending in a flood does not make the server's memory grow without limit.
- Removing a machine takes effect at once: a file that machine is in the middle of sending when it is removed is not written either. The removal is written to disk before that machine's files are touched, so its key does not come back to life after a server restart.
- The same goes for the secondary machine: it only fetches answer files and the images you pasted, and only writes into the folder of that exact job.
- A secondary machine only calls the main machine from its own Tailscale address. When Tailscale on the secondary machine is off, the tool sends nothing (key, pages) and accepts answers from no one: a stranger's machine at the same address on another network, such as public Wi-Fi, cannot pose as the main machine.
- A secondary machine remembers the main machine by the ID Tailscale assigns that device, not only by name: another machine on the network that gives itself the main machine's name does not receive the secondary machine's key or pages. The `noi` command finds the main machine by the name and address Tailscale assigns, not by a self-chosen machine name; if Tailscale does not give that machine's ID, the command does not connect.
- The DOC.LAB tools on the main machine do not read the copies of other machines' pages for the AI on the main machine, and do not write there: each machine's pages and answers are read by the AI on that machine. `status` on the main machine only gives the machine name, job ID and round number of those pages. This is a rule of the tools, not a lock: the copies are files in the main machine's data folder, so an AI on the main machine that is allowed to read files can still open them another way.
- Traffic between machines is encrypted by Tailscale; inside that connection, the door speaks plain HTTP. The administrator of your Tailscale network decides which machines can reach which; DOC.LAB only adds the two layers of machine acceptance and keys on top.

Windows secondary machines:

- The installer and the tools run no commands through cmd.exe or PowerShell, and do not run `.cmd` or `.bat` files: a machine name, a path or an address is never pasted into a command line for a shell to read. The `claude` command installed by npm is a `.cmd` file: the installer reads from it the program it calls and runs that program directly; if it cannot read it, it skips the registration and prints the command for you to type yourself.
- `open_viewer` opens the browser with Windows' address-opening program (`rundll32.exe` in the Windows folder, called by its full path), and only for `http` and `https` addresses.
- The key file: Windows has no Linux-style 600 permission. The installer reads the file's permission list with Windows' `icacls` command; if it sees anyone other than you, SYSTEM and the Administrators group, it locks that file down before writing the key into it, and if it cannot lock it, it does not write the key to disk. If it cannot read that list (the command fails), it says so in the result line.
- The `doc-lab.cmd` command looks for `node.exe` on PATH (if not found, it uses the Node recorded at install time): a stray `node.exe` in the folder you are standing in is not run instead.

## Not yet

- Acceptance checks (grading each result), a summary in chat.
- Video: the saved `.html` copy does not carry video; pages with video written on a secondary machine do not yet send the video up to the main machine. The interface language has no third language yet. The large image viewer covers the page pane, not the whole window when split. A saved HTML page opened in its own window has no "Done" button (use the button at the top of the pane in the app window).
- Send to AI: Codex running outside T3 Code still uses copy and paste. The wake-up hook has not been tested in the Claude Desktop app, and not with a real Claude on Windows.
- Editing a created page: the AI can only add options to questions of a page that is waiting. Changing text, removing an option, adding to a page already sent or to an old round means writing a new round.
- Your option: cannot carry images yet. Text being typed in the form without pressing "Save option" is lost when the page reloads (text in the question and comment boxes is not); pressing "Send to AI" while the form is still open and has a name saves it too. The "new" mark on a tab button is remembered per browser: opening the page on another machine shows it once more.
- Searching page content; deleting jobs or pages from within the app.
- Remote access: pasting images from a phone. A fixed address needs a tunnel kept by something else; the installer only knows how to set up a Tailscale Funnel tunnel.
- Several machines: secondary machines running macOS. Deleting a single job or project of a secondary machine from the main machine (for now only all of a machine's pages can be deleted, with `doc-lab may bo <name> --xoa`); deleting a job on a secondary machine does not delete its copy on the main machine. A project on a secondary machine moved to another folder is treated by the main machine as a new project. Merging the Contents of two machines that each have their own DOC.LAB. If the main machine's Tailscale address changes, you must run `doc-lab cai-dat nhieu-may` again on the main machine and `doc-lab cai-dat noi <main-machine>` on each secondary machine. This part has only been tested on fake machines inside one machine, and once with real Tailscale on a single machine; not yet between two real machines. Windows secondary machines have only been tested on GitHub's Windows machines, with a fake `tailscale` command and the main machine running on that same test machine: not yet tested on a real Windows machine with real Tailscale, and not yet from a Windows machine to a real Linux main machine.
- Windows: the main machine has only been tested on GitHub's Windows machines, with no logged-in user: the Start menu shortcut has not been seen with one's own eyes, and the Startup shortcut starting the server on a real login has not been tested. The temporary Cloudflare tunnel (`doc-lab xa` without a fixed address) needs `cloudflared.exe`. Not yet available: a `doc-lab` command for PowerShell as a `.ps1` file (PowerShell uses `doc-lab.cmd`), and adding the command's folder to PATH (users add it themselves if they want). macOS: the installer refuses to run.
- Codex and other AI tools: the installer does not yet register the MCP server or copy the skill for them; it only does that for Claude Code. Register an MCP server yourself with the command line `~/.local/bin/doc-lab mcp` (Windows: `node` plus the path of the `doc-lab.mjs` file in `.local\bin` in the home folder, then `mcp`; the installer prints that line when the machine has no Claude Code), or let the AI call the tools with `doc-lab goi`.
- Not yet tested on a real phone: the narrow-screen layout has only run in Chrome's phone emulation.
