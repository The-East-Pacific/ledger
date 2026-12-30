import fs from "node:fs";
import path from "node:path";

const API = (process.env.DISCORD_API || "https://discord.com/api/v10").replace(/\/+$/, "");
const TOKEN = process.env.BOT_TOKEN;
const OUT_DIR = "channel-lists";
const ALL_FILE = "all-servers.csv";
const CSV_HEADER = ["Server", "Branch", "Subbranch", "ChannelID", "Label", "Frozen", "Category", "Type"];

const CHANNEL_TYPES = new Map([
  [0, "Text"],
  [5, "Announcement"],
  [15, "Forum"],
  [16, "Media"],
]);

if (!TOKEN) {
  console.error("BOT_TOKEN is required.");
  process.exit(1);
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function discord(endpoint) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const res = await fetch(API + endpoint, {
      headers: {
        Authorization: `Bot ${TOKEN}`,
        "User-Agent": "TEP-Ledger-Channel-Lister/1.0",
      },
    });
    if (res.status === 429) {
      const data = await res.json().catch(() => ({}));
      const waitMs = Math.max(250, (Number(data.retry_after) || 1) * 1000);
      await sleep(waitMs);
      continue;
    }
    if (!res.ok) throw new Error(`${endpoint} returned HTTP ${res.status}`);
    return res.json();
  }
  throw new Error(`${endpoint} was rate limited repeatedly`);
}

function clean(value) {
  return String(value ?? "")
    .replace(/[\r\n]+/g, " ")
    .replace(/,/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function slug(value) {
  const result = clean(value)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return result || "server";
}

function csvCell(value) {
  const text = String(value ?? "");
  if (/[",\r\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

function csvLine(cells) {
  return cells.map(csvCell).join(",");
}

function serverRows(guild, channels) {
  const categories = channels.filter((c) => c.type === 4).sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
  const categoryById = new Map(categories.map((c) => [c.id, c]));
  const categoryRank = new Map(categories.map((c, idx) => [c.id, idx]));

  const usable = channels
    .filter((c) => CHANNEL_TYPES.has(c.type))
    .map((c) => {
      const category = c.parent_id ? categoryById.get(c.parent_id) : null;
      return {
        channel: c,
        categoryName: category ? clean(category.name) : "Uncategorized",
        categoryRank: category ? categoryRank.get(category.id) : Number.MAX_SAFE_INTEGER,
      };
    })
    .sort((a, b) =>
      a.categoryRank - b.categoryRank ||
      (a.channel.position ?? 0) - (b.channel.position ?? 0) ||
      a.channel.name.localeCompare(b.channel.name)
    );

  return usable.map(({ channel, categoryName }) => [
    clean(guild.name || guild.id),
    "",
    "",
    String(channel.id),
    clean(channel.name),
    "",
    categoryName,
    CHANNEL_TYPES.get(channel.type),
  ]);
}

async function main() {
  const guilds = (await discord("/users/@me/guilds"))
    .slice()
    .sort((a, b) => (a.name || "").localeCompare(b.name || ""));

  if (guilds.length === 0) throw new Error("The bot is not in any Discord servers.");

  fs.rmSync(OUT_DIR, { recursive: true, force: true });
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const allRows = [];
  const summary = [];
  const usedSlugs = new Map();
  const failures = [];

  for (const guild of guilds) {
    const guildName = clean(guild.name || `Server ${guild.id}`);
    try {
      const channels = await discord(`/guilds/${guild.id}/channels`);
      const rows = serverRows(guild, channels);
      allRows.push(...rows);

      let fileSlug = slug(guildName);
      const count = usedSlugs.get(fileSlug) || 0;
      usedSlugs.set(fileSlug, count + 1);
      if (count > 0) fileSlug = `${fileSlug}-${String(guild.id).slice(-4)}`;

      const contents = [csvLine(CSV_HEADER), ...rows.map(csvLine)].join("\n") + "\n";
      fs.writeFileSync(path.join(OUT_DIR, `${fileSlug}.csv`), contents, "utf8");
      summary.push({ name: guildName, channels: rows.length, file: `${fileSlug}.csv` });
      console.log(`${guildName}: ${rows.length} channel(s)`);
    } catch (err) {
      failures.push({ name: guildName, error: err.message });
      console.error(`${guildName}: ${err.message}`);
    }
  }

  allRows.sort((a, b) => a[0].localeCompare(b[0]) || a[6].localeCompare(b[6]) || a[4].localeCompare(b[4]));
  fs.writeFileSync(
    path.join(OUT_DIR, ALL_FILE),
    [csvLine(CSV_HEADER), ...allRows.map(csvLine)].join("\n") + "\n",
    "utf8"
  );

  fs.writeFileSync(
    path.join(OUT_DIR, "README.txt"),
    [
      "Discord channel lists for Ledger",
      "",
      "Columns: " + CSV_HEADER.join(","),
      "",
      "Server, ChannelID, and Label are prefilled from Discord.",
      "Branch, Subbranch, and Frozen are blank for you to fill in.",
      "Category and Type are extra columns to help you sort channels.",
      "",
      "To add rows to channels.csv:",
      "1. Fill Branch and Subbranch for the channels you want to archive.",
      "2. Copy the first six columns (Server through Frozen) into channels.csv.",
      "3. Set Frozen blank so the archive workflow exports the channel.",
      "",
      "Included channel types: Text, Announcement, Forum, Media.",
      "Categories, voice channels, and stage channels are not listed.",
      "The bot must have View Channel and Read Message History to export a channel.",
      "",
    ].join("\n"),
    "utf8"
  );

  if (process.env.GITHUB_STEP_SUMMARY) {
    const lines = [
      "## Discord channel lists",
      "",
      "Download the **discord-channel-lists** artifact for the per-server CSV files and `all-servers.csv`.",
      "",
      "| Server | Channels | File |",
      "|---|---:|---|",
      ...summary.map((s) => `| ${s.name.replace(/\|/g, "\\|")} | ${s.channels} | ${s.file} |`),
      "",
    ];
    if (failures.length) {
      lines.push("### Failed servers", "");
      lines.push(...failures.map((f) => `- ${f.name}: ${f.error}`));
      lines.push("");
    }
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, lines.join("\n"));
  }

  console.log(`Wrote ${summary.length} server list(s) and ${allRows.length} total channel(s) to ${OUT_DIR}/`);
  if (failures.length) {
    console.warn(`${failures.length} server(s) failed; see log above.`);
  }
}

main().catch((err) => {
  console.error(`Failed to list channels: ${err.message}`);
  process.exit(1);
});
