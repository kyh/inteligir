"use client";

import dynamic from "next/dynamic";

/** The page is its answers from the server, so there is nothing to draw before the browser asks. */
export const VaultRoot = dynamic(async () => await import("./vault-page.tsx"), { ssr: false });
