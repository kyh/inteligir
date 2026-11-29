import { clientBuildValue } from "@repo/contract/client-build";

import product from "../../../package.json" with { type: "json" };

export const VERSION = product.version;

const SYSTEMS: Readonly<Partial<Record<NodeJS.Platform, string>>> = {
  darwin: "Macintosh",
  linux: "Linux",
  win32: "Windows",
};

export const userAgentOf = (platform: NodeJS.Platform) =>
  `inteligir-command/${VERSION} (${SYSTEMS[platform] ?? platform})`;

export const BUILD = clientBuildValue({ platform: "command", version: VERSION });
