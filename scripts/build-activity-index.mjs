import fs from "node:fs";
import { writeActivityIndex } from "./activity-index.mjs";

const rows = JSON.parse(fs.readFileSync("all-search-index.json", "utf8"));
const count = writeActivityIndex(rows);
console.log(`Wrote ${count} months to activity.json`);
