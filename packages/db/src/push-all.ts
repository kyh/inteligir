import { pushDatabases } from "./push-databases.ts";

await pushDatabases();

console.log("Pushed the schema to every database.");

// WARNING: drizzle-kit's push keeps its connections open, so only an exit ends the script.
process.exit(0);
