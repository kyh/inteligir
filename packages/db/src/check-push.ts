import { sitePlace, templatePlace } from "./database-places.ts";
import { checkPushed } from "./push-schema.ts";

await checkPushed(sitePlace().url, "site");

await checkPushed(templatePlace().url, "vault");

console.log("A second push changes nothing.");

// WARNING: drizzle-kit's push keeps its connections open, so only an exit ends the script.
process.exit(0);
