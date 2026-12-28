import { serveCronSteps } from "../cron.ts";
import { env } from "../env.ts";
import { refreshVaults } from "./vault.ts";

export const serveVaultCron = async (request: Request) =>
  await serveCronSteps(request, env.CRON_SECRET, [{ name: "vaults", run: refreshVaults }]);
