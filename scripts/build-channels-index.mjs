import fs from "node:fs";
import { writeChannelsIndex } from "./channels-index.mjs";

const rows = JSON.parse(fs.readFileSync("all-search-index.json", "utf8"));
const count = writeChannelsIndex(rows);
console.log(`Wrote ${count} channels to channels.json`);
