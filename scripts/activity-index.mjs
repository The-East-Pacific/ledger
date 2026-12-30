import fs from "node:fs";

export function writeActivityIndex(rows, outFile = "activity.json") {
	const branches = new Set();
	const branchTotals = new Map();
	const months = new Map();

	for (const row of rows) {
		const timestamp = String(row.timestamp ?? "");
		if (timestamp.length < 7) continue;
		const month = timestamp.slice(0, 7);
		const branch = String(row.branch ?? "unknown");

		let bin = months.get(month);
		if (!bin) {
			bin = { month, total: 0, byBranch: {} };
			months.set(month, bin);
		}

		bin.total++;
		bin.byBranch[branch] = (bin.byBranch[branch] ?? 0) + 1;
		branches.add(branch);
		branchTotals.set(branch, (branchTotals.get(branch) ?? 0) + 1);
	}

	const branchList = [...branches].sort(
		(a, b) => (branchTotals.get(b) ?? 0) - (branchTotals.get(a) ?? 0) || a.localeCompare(b)
	);
	const output = {
		branches: branchList,
		months: [...months.values()].sort((a, b) => a.month.localeCompare(b.month))
	};

	fs.writeFileSync(outFile, `${JSON.stringify(output)}\n`, "utf8");
	return output.months.length;
}
