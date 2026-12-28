import { disableInstrumentation, finalizeInstrumentationProviders, registerInstrumentationProvider, seedInstrumentationProviders, shutdownInstrumentationProviders } from "../_libs/eve.mjs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { dirname } from "node:path";
const __filename = fileURLToPath(import.meta.url);
dirname(__filename);
createRequire(import.meta.url);
var agent_runs_default = disableInstrumentation();
seedInstrumentationProviders();
await registerInstrumentationProvider({
	agentName: "web",
	slot: "agent-runs",
	value: agent_runs_default
});
finalizeInstrumentationProviders({ serviceName: "web" });
function installInstrumentationPlugin(nitroApp) {
	nitroApp?.hooks?.hook("close", async () => {
		await shutdownInstrumentationProviders();
	});
}
export { installInstrumentationPlugin };
