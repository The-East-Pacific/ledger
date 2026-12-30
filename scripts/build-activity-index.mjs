import fs from "node:fs";
import { writeActivityIndex } from "./activity-index.mjs";

const rows = JSON.parse(fs.readFileSync("all-search-index.json", "utf8"));
const counts = writeActivityIndex(rows);
console.log(
	`Wrote ${counts.months} months, ${counts.branches} branches and ${counts.subs} sources to activity.json`
);
