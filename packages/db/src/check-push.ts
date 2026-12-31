import { fileURLToPath } from "node:url";
import { push } from "drizzle-kit/cli";

const report = await push({
  config: fileURLToPath(new URL("../drizzle.config.ts", import.meta.url)),
  explain: true,
});

if (report.status === "no_changes") {
  console.log("A second push changes nothing.");
} else {
  console.error("A second push would change the tables again:", JSON.stringify(report, null, 2));
}

// WARNING: drizzle-kit's push keeps its connection open, so only an exit ends the script.
process.exit(report.status === "no_changes" ? 0 : 1);
