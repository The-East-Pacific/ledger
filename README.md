# The East Pacific — Ledger Archive

Raw Discord exports of **permanently archived** public channels, plus the search
index that powers the public website and the `/search-public` command.

Website: **https://ledger.theeastpacific.com/**

This repo is meant to be **self-serve** — you edit one file and run one workflow.
No coding needed.

## Archive a channel (step by step)

1. **Add the Ledger bot to the Discord server.** The bot must be a member of the
   server and have **View Channel** and **Read Message History** on every channel
   you want to archive, including threads and forum posts. The workflow exports with
   the bot token, so channels it cannot see fail with a 403.
2. **Get the channel ID.** In Discord: Settings → Advanced → enable **Developer Mode**,
   then right-click the channel → **Copy Channel ID**.
3. **Add a row to `channels.csv`.** On GitHub: open `channels.csv` → pencil (edit) →
   add a line → **Commit changes**.
   ```
   Server,Branch,Subbranch,ChannelID,Label,Frozen
   The East Pacific,community,main,123456789012345678,weekly-questions,
   ```
   | Column | Meaning |
   |---|---|
   | `Server` | Your label for the server. It does not need to match Discord's server name; it is only used for the workflow's optional `server` filter. |
   | `Branch` | Main branch: `executive`, `legislative`, `judicial`, `foreign-affairs`, `community`. |
   | `Subbranch` | Optional — use for old/archived servers (e.g. `archive`). Blank = `main`. |
   | `ChannelID` | The ID you copied. |
   | `Label` | A short name for you. |
   | `Frozen` | Leave **blank** — the workflow sets it to `yes` after a successful export. |
4. **Run the workflow.** **Actions → Archive Ledger → Run workflow → Run.**
   - **`term`** = the source server/group this batch came from (e.g. `main`). **Required.**
   - Optionally set `branch` or `server` to process only a slice.
5. **Done.** It exports the channel (including threads and forum posts), updates the
   index, and marks the row `Frozen=yes`. It appears on the website within a minute.

## List channels from your servers

To get a list of channels instead of finding each channel ID by hand:

1. Make sure the Ledger bot is in the server and can view the channels.
2. Go to **Actions → List Discord Channels → Run workflow → Run**.
3. Download the **discord-channel-lists** artifact. It contains one CSV per server plus `all-servers.csv`.
4. `Server`, `ChannelID`, and `Label` are prefilled. Fill in `Branch` and `Subbranch`, and use the extra `Category` and `Type` columns to help sort.
5. Copy the first six columns (`Server` through `Frozen`) into `channels.csv`.

Only text, announcement, forum, and media channels are listed. Categories, voice channels, and stage channels are omitted.

## About `Frozen`
These channels are perma-archived (no new posts), so after a clean export the row is
marked `Frozen=yes` and future runs skip it. To **re-export** a channel (e.g. the
first try failed), clear its `Frozen` value and run the workflow again.

## Troubleshooting
- **403 Forbidden** in the run log → the bot can't see that channel. Give the bot's
  role **View Channel** + **Read Message History** on it, then re-run.
- **404 Not Found** → the channel was deleted; it's skipped automatically.

## Searching
The website and `/search-public` support `from:`, `mentions:`, `in:`, `before:`,
`after:`, `during:`, `has:image|file|link|embed|video|sound|sticker`, `pinned:true`,
and `-` negation.

## Working with this repo (for editors)
- **Let the workflow do the committing** — it pushes the exports and index for you.
- If you edit files locally, **`git pull` first**, then edit. Both you and the
  workflow push here, so pulling avoids a rejected push.
