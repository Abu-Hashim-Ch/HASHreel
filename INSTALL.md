# Install or update HASHreel with Claude Code

For Windows 10 or 11 (64-bit). You need Claude Code, signed in with your own
account. You do not need a GitHub account: this repository is public.
Paste this into Claude Code:

> Install HASHreel from github.com/Abu-Hashim-Ch/HASHreel by following its INSTALL.md

To update later: "Update HASHreel by following its INSTALL.md". Save your project
and close HASHreel first.

## Steps for Claude Code

Tell the user in simple words when they need to click something. Do not turn off
any Windows security setting, and never show a token.

1. When updating, ask the user to save and close HASHreel. Do not close it for them.
2. Download the latest release's installer and `SHA256SUMS.txt` into a new, empty
   folder (the installer is about 700 MB):

   ```powershell
   $dir = "<new empty folder>"
   $ProgressPreference = 'SilentlyContinue'
   $release = Invoke-RestMethod https://api.github.com/repos/Abu-Hashim-Ch/HASHreel/releases/latest
   $release.assets | Where-Object { $_.name -like 'HASHreel-Setup-*.exe' -or $_.name -eq 'SHA256SUMS.txt' } |
     ForEach-Object { Invoke-WebRequest $_.browser_download_url -OutFile (Join-Path $dir $_.name) -UseBasicParsing }
   ```

3. Compare the installer's SHA-256 (`Get-FileHash`) with `SHA256SUMS.txt`. If they
   differ, stop and do not run it.
4. Run the installer with `/S` (silent, for this Windows user only) and wait for it
   to finish. If you have a `run_in_terminal` tool, run it there. The installer is
   not code-signed: if Windows warns, the user decides and clicks. If the silent
   install fails, open the installer normally and let the user click through it.
5. Find `HASHreel.exe` through its Start menu shortcut, confirm it exists, open it.
6. Connect Claude Code (first install only). Ask the user to open
   **Settings > Agent connection > Claude Code** in HASHreel, turn agent access on,
   press **Copy the command** and paste it in the chat. Check that it only adds an
   MCP server named `hashreel` at a `127.0.0.1` address, then run it in PowerShell.
7. Check with `claude mcp get hashreel`, without showing the token. Then ask the
   user to restart Claude Code while HASHreel stays open.

## If it says "Failed to connect" or ECONNREFUSED

HASHreel is closed, or agent access is off. Open it, turn agent access on in the
top bar, then press Reconnect in Claude Code.
