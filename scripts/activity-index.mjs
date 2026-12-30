import fs from "node:fs";

export function writeActivityIndex(rows, outFile = "activity.json") {
	const branches = new Set();
	const branchTotals = new Map();
	const subs = new Set();
	const subTotals = new Map();
	const months = new Map();

	for (const row of rows) {
		const timestamp = String(row.timestamp ?? "");
		if (timestamp.length < 7) continue;
		const month = timestamp.slice(0, 7);
		const branch = String(row.branch ?? "unknown");
		const sub = String(row.sub ?? "main");

		let bin = months.get(month);
		if (!bin) {
			bin = { month, total: 0, byBranch: {}, bySub: {}, byBranchSub: {} };
			months.set(month, bin);
		}

		bin.total++;
		bin.byBranch[branch] = (bin.byBranch[branch] ?? 0) + 1;
		bin.bySub[sub] = (bin.bySub[sub] ?? 0) + 1;
		const combo = `${branch}|${sub}`;
		bin.byBranchSub[combo] = (bin.byBranchSub[combo] ?? 0) + 1;

		branches.add(branch);
		branchTotals.set(branch, (branchTotals.get(branch) ?? 0) + 1);
		subs.add(sub);
		subTotals.set(sub, (subTotals.get(sub) ?? 0) + 1);
	}

	const branchList = [...branches].sort(
		(a, b) => (branchTotals.get(b) ?? 0) - (branchTotals.get(a) ?? 0) || a.localeCompare(b)
	);
	const subList = [...subs].sort(
		(a, b) => (subTotals.get(b) ?? 0) - (subTotals.get(a) ?? 0) || a.localeCompare(b)
	);

	const output = {
		branches: branchList,
		subs: subList,
		months: [...months.values()].sort((a, b) => a.month.localeCompare(b.month))
	};

	fs.writeFileSync(outFile, `${JSON.stringify(output)}\n`, "utf8");
	return { months: output.months.length, branches: branchList.length, subs: subList.length };
}
