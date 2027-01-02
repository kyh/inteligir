import type { Metadata } from "next";

import { siteConfig } from "#/lib/site-config.ts";
import { LegalPage } from "../_components/legal-page.tsx";

export const metadata: Metadata = {
  title: "Privacy",
};

const PARTS = [
  {
    heading: "What is kept",
    paragraphs: [
      "Your email address, which is how you sign in, and the username you picked.",
      "The notes the plugin sends from your vault, their names, and the pages you save with their images. Pictures, PDFs and other attachments too, from each device where syncing them is on in the plugin's settings.",
      "The names you give your devices, agents and keys, and when each was last used.",
      "If you connect X, your app's keys and its sign-in, encrypted, and the bookmarks found there. If you connect Raindrop, the same with its token. If you bring in TikTok favorites, the links of the videos.",
      "What came in through your plugins and webhooks, what your workflows did with it, and the notes as they were before, for 30 days.",
      "If you turn on search by meaning, what this site worked out about each note's subject. Turning it off deletes that.",
      "For each browser signed in, its IP address and what kind of browser it is.",
    ],
  },
  {
    heading: "What it is used for",
    paragraphs: [
      "Running the service for you: keeping your devices and this copy the same, letting in the agents you choose, saving pages, and running the workflows you set up. It is not sold, not used for ads and not used to train AI. There is no analytics on this site, and its only cookies keep you signed in.",
    ],
  },
  {
    heading: "Who can read it",
    paragraphs: [
      "An agent you let in can read your notes, and change them unless you let it only read. What it reads goes to whoever runs that agent, under their terms. You can disconnect it at any time.",
      "Your notes are in a database of their own, apart from everybody else's. They are not end-to-end encrypted, because agents could not work in them if they were. Whoever runs this site is able to read them, and does so only when you ask for help with something that needs it, or when the law requires it.",
      "Three companies handle data for this site: Vercel runs it, Turso keeps its databases, and Resend emails the sign-in codes.",
      "A fourth, OpenAI, gets the names and text of your notes, and what you search for, while you have search by meaning on. It is off until you turn it on in the plugin's settings. They go there through Vercel, under terms that they aren't used to train AI.",
      "A fifth, Anthropic, gets the topic, and the names and parts of the notes nearest to it, each time you have a topic page written. While a workflow of yours that asks Claude is on, it also gets what came in and the notes that workflow reads, in the folders you chose. They go there the same way, under the same terms.",
      "When this site saves a page or checks a link for you, the site it asks sees a request from this server, not from you.",
    ],
  },
  {
    heading: "Keeping and deleting",
    paragraphs: [
      "Your data is kept while you have an account. Delete it yourself on the Vault page: the copy of your notes alone, once there is one, or your account with everything in it. It is gone from the site at once, and from the databases' backups within 30 days. The notes on your devices are never touched by that.",
      "Your notes stay in your own vault as ordinary files, so there is nothing to export.",
    ],
  },
  {
    heading: "Your rights",
    paragraphs: [
      `Depending on where you live, you may ask to see, correct or delete what is kept about you, or object to how it is used. Write to ${siteConfig.contact}. The service is not for children under 16.`,
    ],
  },
  {
    heading: "Changes",
    paragraphs: [
      "If this page changes in a way that matters to you, you'll get an email before it does.",
    ],
  },
] as const;

const Page = () => (
  <LegalPage
    parts={PARTS}
    summary={`What ${siteConfig.name} keeps about you when you have an account here, and who can read it. ${siteConfig.operator} runs this site.`}
    title="Privacy"
    updated="January 1, 2027"
  />
);

export default Page;
