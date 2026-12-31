import type { Metadata } from "next";

import { siteConfig } from "#/lib/site-config.ts";
import { LegalPage } from "../_components/legal-page.tsx";

export const metadata: Metadata = {
  title: "Terms",
};

const PARTS = [
  {
    heading: "Your account",
    paragraphs: [
      "You need to be 16 or older. Keep your email account and your keys safe: whoever has them can reach your notes. You are responsible for what is done with them and by the agents you let in.",
    ],
  },
  {
    heading: "Your notes",
    paragraphs: [
      "They stay yours. You let this site store, copy and send them only as far as it takes to run the service for you.",
      "Keep only what you have the right to keep. Pages, posts and videos you save belong to the people who made them, so your copies are for yourself.",
    ],
  },
  {
    heading: "Keep a copy of your own",
    paragraphs: [
      "The service is new, and syncing can go wrong. Your vault on your devices is the original, and this site is not a backup of it. Back it up yourself.",
    ],
  },
  {
    heading: "Limits",
    paragraphs: [
      "An account holds 1 GB. Don't use the service to break the law, to attack or overload it or anybody else, to get at other people's accounts, or to host files for others.",
      "An account that does may be closed. Where that's possible you'll be told first.",
    ],
  },
  {
    heading: "No promises",
    paragraphs: [
      `The service is free and comes as it is, without warranties of any kind. It may change or stop. If it stops, you'll get an email at least 30 days before. As far as the law allows, ${siteConfig.operator} is not liable for lost notes or for other losses from using it. Nothing here limits rights the law gives you that can't be given up.`,
    ],
  },
  {
    heading: "Leaving",
    paragraphs: ["Delete your account on the Vault page whenever you like."],
  },
  {
    heading: "Changes and questions",
    paragraphs: [
      `If these terms change in a way that matters to you, you'll get an email before they do. Questions go to ${siteConfig.contact}.`,
    ],
  },
] as const;

const Page = () => (
  <LegalPage
    parts={PARTS}
    summary={`What you agree to when you have an account here. ${siteConfig.operator} runs this site.`}
    title="Terms"
    updated="December 29, 2026"
  />
);

export default Page;
