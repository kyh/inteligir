import { connection } from "next/server";

import "#/styles/globals.css";

export const instant = false;

const VaultLayout = async ({ children }: LayoutProps<"/vault">) => {
  await connection();

  return await children;
};

export default VaultLayout;
