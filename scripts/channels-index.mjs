import fs from "node:fs";

export function writeChannelsIndex(rows, outFile = "channels.json") {
	const channels = new Map();

	for (const row of rows) {
		const name = String(row.channel ?? "").trim();
		if (!name) continue;

		let entry = channels.get(name);
		if (!entry) {
			entry = {
				channel: name,
				messages: 0,
				branches: new Set(),
				earliest: "",
				latest: ""
			};
			channels.set(name, entry);
		}

		entry.messages++;
		if (row.branch) entry.branches.add(String(row.branch));
		const timestamp = String(row.timestamp ?? "");
		if (timestamp) {
			if (!entry.earliest || timestamp < entry.earliest) entry.earliest = timestamp;
			if (!entry.latest || timestamp > entry.latest) entry.latest = timestamp;
		}
	}

	const output = [...channels.values()]
		.map((entry) => ({
			channel: entry.channel,
			messages: entry.messages,
			branches: [...entry.branches].sort(),
			earliest: entry.earliest.slice(0, 10),
			latest: entry.latest.slice(0, 10)
		}))
		.sort((a, b) => b.messages - a.messages || a.channel.localeCompare(b.channel));

	fs.writeFileSync(outFile, `${JSON.stringify(output, null, 2)}\n`, "utf8");
	return output.length;
}
