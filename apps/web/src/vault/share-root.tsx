"use client";

import dynamic from "next/dynamic";

/** Its calls go to the page's own origin, which only the browser knows. */
export const ShareRoot = dynamic(async () => await import("./share-page.tsx"), { ssr: false });
