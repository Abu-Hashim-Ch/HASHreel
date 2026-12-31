# Install or update HASHreel with Claude Code

For teammates on Windows 10 or 11 (64-bit). You need a GitHub account that has
been invited to this repository, and Claude Code signed in with your own account.
Paste this into Claude Code:

> Install HASHreel from github.com/Abu-Hashim-Ch/HASHreel by following its INSTALL.md

This repository is private, so Claude can read it only once GitHub's `gh` program
is signed in on your PC. The first time, paste this instead:

> Install the GitHub CLI with winget (GitHub.cli) if I don't have it, and help me
> sign in with "gh auth login --web". Then read INSTALL.md from the private repo
> Abu-Hashim-Ch/HASHreel using gh, and follow it to install HASHreel.

To update later: "Update HASHreel by following its INSTALL.md". Save your project
and close HASHreel first.

## Steps for Claude Code

Tell the user in simple words when they need to click something. Do not turn off
any Windows security setting, and never show a token.

1. Check that `gh auth status` shows a signed-in account and that
   `gh repo view Abu-Hashim-Ch/HASHreel` works. If it does not, the user has to
   sign in, or accept the invitation at https://github.com/notifications.
2. When updating, ask the user to save and close HASHreel. Do not close it for them.
3. Download the latest release into a new, empty folder:

   ```powershell
   gh release download --repo Abu-Hashim-Ch/HASHreel --pattern "HASHreel-Setup-*.exe" --pattern "SHA256SUMS.txt" --dir "<new empty folder>"
   ```

4. Compare the installer's SHA-256 (`Get-FileHash`) with `SHA256SUMS.txt`. If they
   differ, stop and do not run it.
5. Run the installer with `/S` (silent, for this Windows user only) and wait for it
   to finish. If you have a `run_in_terminal` tool, run it there. The installer is
   not code-signed: if Windows warns, the user decides and clicks. If the silent
   install fails, open the installer normally and let the user click through it.
6. Find `HASHreel.exe` through its Start menu shortcut, confirm it exists, open it.
7. Connect Claude Code (first install only). Ask the user to open
   **Settings > Agent connection > Claude Code** in HASHreel, turn agent access on,
   press **Copy the command** and paste it in the chat. Check that it only adds an
   MCP server named `hashreel` at a `127.0.0.1` address, then run it in PowerShell.
8. Check with `claude mcp get hashreel`, without showing the token. Then ask the
   user to restart Claude Code while HASHreel stays open.

## If it says "Failed to connect" or ECONNREFUSED

HASHreel is closed, or agent access is off. Open it, turn agent access on in the
top bar, then press Reconnect in Claude Code.
