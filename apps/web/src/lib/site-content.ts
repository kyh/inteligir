import { CONNECTOR_PATH } from "@repo/contract/connector";
import { EXTENSION_STORE_URL } from "@repo/contract/extension/extension-identity";
import { WORKSPACE_PAGE_PATH } from "@repo/contract/workspace-page";
import { LEGAL_DOCS } from "#/lib/legal-docs.ts";
import { PAGES } from "#/lib/page-meta.ts";
import { LICENSES_PATH, siteConfig } from "#/lib/site-config.ts";

const { contact, downloadUrl, github, name, url } = siteConfig;
const workspaceUrl = `${url}${WORKSPACE_PAGE_PATH}`;

export const homeMarkdown = `# ${name}: ${PAGES.home.title}

${name} is a personal workspace for the notes you write, the plans you make and the pages you save
from the web. It's laid out like the folders and files on your computer, with markdown underneath
every note, and you can export all of it at any time. Your Mac, your iPhone and a browser all show
it, and a built-in AI agent files and edits it with you when you ask.

## Write

Start a note and shape it with blocks: headings, to-dos, toggles, tables, callouts, columns, tabs,
charts, formulas and diagrams. Link one note to another, or to anything you saved. Underneath, every
note is markdown, so what you write reads the same in any other app.

## Plan

Put a project or a trip in a folder, and give its files the properties you need, such as a status,
a date or a price. Then see the folder as a table, a board, a list, a gallery, a calendar, a
timeline or a chart, and drag a card from To do to Done. A smart folder does the same for files from
anywhere in your workspace that fit the rules you set.

## Save from the web

- **From your browser.** [The ${name} extension](${EXTENSION_STORE_URL}) for Chrome, Arc, Brave and
  Edge saves the page you're on with one click, or a link or an image from the right-click menu.
- **From the window.** Paste a link, or drag links and files onto the app. Any file up to 100 MB is
  kept as it is.
- **From your iPhone.** Share a page or a link to ${name} from any app. It's saved at once and our
  cloud reads the page; shared offline, it waits on your iPhone until you're back online.

A saved page opens beside its readable article, with room for your own notes on it; a picture, a PDF
or a video opens in its own viewer. Saving is instant and free: the extension reads the page you
save from it when it can, and our cloud reads every other link.

## Folders and files

Everything you write and save is a file, and folders keep your files in one tree in the sidebar. The agent files
things for you when you ask, following filing rules you write in your own words, and the browser
extension suggests a folder as you save.

## The agent is built in

The agent runs in our cloud on Anthropic's Claude, on our account, so you need no plan and we never
ask for an API key. It searches, reads, writes and reorganizes your workspace when you ask, and
each answer that changed something can be undone. Each account gets a free daily allowance. What
the agent reads to answer you goes to Anthropic. What it deletes waits in Deleted, and Undo under
each answer takes its changes back for seven days.

Some work can run without asking. A rule moves a file or sets a property when another property
changes, a property can fill itself from what a file says, and a routine has the agent work on a
schedule.

Your own Claude or ChatGPT can reach the same workspace through the connector, once you allow it.

## On every device

Your workspace is kept in your account in our cloud, and the Mac app, the iPhone app and
[your workspace](${workspaceUrl}) in a browser each show it whenever you're online. What changes on one
device shows on the others in about a second. What you write, move, rename or delete with no
connection is kept on the device and saves once you're back, and your iPhone keeps what you last
opened, so it still shows.

## Bring it in, take it out

Import a zip of notes with its folders, a single Markdown, CSV or web page file, or a Raindrop
backup, whose collections become folders and whose tags become a property. Export the workspace at
any time: every file as a markdown file in its folders, with its properties and attachments, in a
zip that imports back as the same files. To share something, publish a file or a folder as a
read-only web page with a secret link.

## An account is required

Your first 1 GB is free. Creating an account takes an invite code while ${name} is
shared with a small invited group. The Mac app runs on Macs with Apple silicon.

- [Download for Mac](${downloadUrl})
- [Open your workspace](${workspaceUrl})
- [About ${name}](${url}/about)
- [Contact](${url}/contact)
- [Privacy](${url}/privacy)
- [Terms](${url}/terms)
- [Open-source licenses](${url}${LICENSES_PATH})
`;

export const aboutMarkdown = `# About ${name}

${name} is a personal workspace for notes, plans and what you save from the web. It is made for
people who think for a living: writers, researchers, analysts, operators and founders. The idea is
to keep what you write and what you read in one place, organized like the folders and files you
already know, with an AI agent that works in it the way a thoughtful collaborator would, in the
open, with every change it makes reversible.

## What makes it different

- **Files with properties.** Everything is a file, and folders hold files. Give files a status, a date or any
  property you like, and see a folder as a table, a board, a calendar or a chart.
- **Yours to take out.** Every note is markdown underneath, and Export the workspace writes every
  file as a markdown file in its folders, which Import reads back as the same files.
- **Saving is part of writing.** A saved page is a file beside your notes, readable as its
  article and linkable from any note. Saving is instant and free: the extension reads the page you
  save from it when it can, and our cloud reads it otherwise.
- **The agent is built in.** It runs in our cloud on our account with Anthropic, so you need no plan
  and we never ask for an API key. What it reads to answer you goes to Anthropic. Your own Claude or
  ChatGPT can reach the same workspace through the connector.
- **On every device.** Your Mac, your iPhone and a browser all show the same workspace, with no sync
  to set up; your iPhone keeps what you last opened, to read with no connection.
- **An account is required, and its first 1 GB is free.** A single file can be up to 100 MB.

## Who makes it

${name} is an independent, open-source project by Kaiyu Hsu, released under the MIT license. The
source code, the release notes and the issue tracker all live on
[GitHub](${github}). It is currently shared with a small invited group while it matures.

Your workspace is encrypted at rest but not end to end, so we can read what our cloud holds. The
[privacy policy](${url}/privacy) says exactly what each device sends and what our cloud keeps. For
anything else, [get in touch](${url}/contact).
`;

export const contactMarkdown = `# Contact ${name}

${name} is an independent project by Kaiyu Hsu. Here is how to reach him.

## Email

Write to [${contact.email}](mailto:${contact.email}) for anything: questions about the app, an
invite, feedback, a privacy request, or deleting your account and its
data.

## GitHub

Bugs and feature requests are best filed as
[issues on GitHub](${github}/issues), where you can also follow what is being worked on and read
the source. Please leave the contents of your workspace out of a public issue.

## Elsewhere

Updates are posted on X as [${siteConfig.twitter}](${siteConfig.twitterUrl}).

## Before you write

- **Can't sign in?** The sign-in page emails you a code; check your spam folder, or send a new one.
- **Want to remove your data?** Deleting your account from the app's settings deletes what the
  cloud holds for it; the [privacy policy](${url}/privacy) explains exactly what that covers.
`;

export const llmsTxt = (appUrl: string) => `# ${name}

> ${name} is a personal workspace for notes, plans and saved pages, laid out as folders and files.
> Notes are built from rich blocks with markdown underneath; links, articles, images, PDFs and other
> files sit beside them. Files hold typed properties, and a folder shows as a table, board, list,
> gallery, calendar, timeline or chart. It is kept in the person's account and shown on their Mac,
> their iPhone and in a browser, with a built-in AI agent that files, summarizes and edits it with
> them.

An account is required, and its first 1 GB is free; creating one takes an invite code. The workspace
is kept in the account, in ${name}'s cloud. A browser tab at ${workspaceUrl}, the Mac app's window on
it and the iPhone app show it. Notes, moves, renames and deletions made with no connection are kept
on the device and saved once it's back, and the iPhone keeps what it last read. ${name} saves from
Chrome, Arc, Brave and Edge through its browser extension, by pasting or dragging onto the window,
and from the iPhone share sheet, and keeps any file up to 100 MB. The extension reads the page it
saves when it can, and ${name}'s cloud reads it otherwise. The agent runs in that cloud on
Anthropic's Claude, on ${name}'s account, within a free daily allowance. A person's own Claude or
ChatGPT can reach the same workspace through the connector at ${appUrl}${CONNECTOR_PATH}. It imports
zips of notes, single Markdown, CSV or web page files, and Raindrop backups, and exports everything
as markdown. A file or folder can be published as a read-only web page. It is open source (MIT), and
shared with a small invited group; the Mac app is for Apple silicon.

## When to use ${name}

- A person wants one place for notes, plans and saved pages, with folders, properties, tables,
  boards and calendars, markdown underneath, and links between notes.
- A person wants to replace a bookmark manager like Raindrop or Pocket and a notes app with one
  workspace on every device they use.
- A person wants an AI agent to file, summarize or answer questions from what they saved and
  wrote, with every agent edit recorded and reversible.
- A person wants that agent built in, with no plan to buy and no API key to manage.
- A person uses Claude or ChatGPT and wants it to search, read and change what they saved.

## When not to use ${name}

- The person wants an app on Windows, Linux, Android or an Intel Mac: there the workspace is a browser
  tab that needs a connection.
- The person needs what they keep encrypted end to end: ${name} can read what its cloud holds.
- The person saves from Safari or Firefox on the Mac: the extension is for Chromium browsers.
- Several people need to edit the same workspace: each account is one person's.

## Pages

- [Home](${url}/): what ${name} is and how it works
- [About](${url}/about): principles and who makes it
- [Contact](${url}/contact): email and GitHub
- [Privacy Policy](${url}/privacy): exactly what each device sends and what the cloud keeps
- [Terms of Use](${url}/terms): the terms for using the site and the apps

## Optional

- [Download](${downloadUrl}): the signed macOS build
- [Your workspace](${workspaceUrl}): the workspace in a browser tab, after signing in
- [Source code](${github}): the open-source code
- [Sitemap](${url}/sitemap.xml)
`;

export const notFoundMarkdown = (path: string) => `# Page not found

Nothing is served at \`${path}\` on ${url}.

- [Home](${url}/)
- [llms.txt](${url}/llms.txt): a summary of ${name} for agents
- [Sitemap](${url}/sitemap.xml): every page on this site
`;

const PAGE_MARKDOWN: ReadonlyMap<string, string> = new Map([
  [PAGES.home.path, homeMarkdown],
  [PAGES.about.path, aboutMarkdown],
  [PAGES.contact.path, contactMarkdown],
  [PAGES.privacy.path, LEGAL_DOCS.privacy],
  [PAGES.terms.path, LEGAL_DOCS.terms],
]);

export const pageMarkdown = (path: string) => PAGE_MARKDOWN.get(path);

export const SITEMAP_PATHS = [
  PAGES.home,
  PAGES.about,
  PAGES.contact,
  PAGES.privacy,
  PAGES.terms,
].map((page) => page.path);
