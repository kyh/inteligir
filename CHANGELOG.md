# Changelog

What changed in Inteligir (the Mac app, the iPhone app, the browser extension and inteligir.com), newest first. The top section becomes the next release's notes on GitHub, word for word; earlier releases' notes are on their release pages.

## Unreleased

### Added

- **Claude can read and change your Obsidian vault.** Where the deployment sets `VAULT_ENABLED`, open `/vault` on the web, sign in to Obsidian there and choose a vault: Inteligir keeps a synced copy, and Claude reaches it through its own connector from the web or a phone, with your computers off. It starts read-only until you turn on two-way sync. Earlier versions are kept, and copied to a private GitHub repository if you set one. It needs an Obsidian Sync subscription, and the deployment's database needs the new `vault` and `vault_save_key` tables.

### Changed

- **Give a date an end.** Press a date in a table or the Info panel, on the web, Mac and iPhone, and set its Start and End: it saves when you press Enter or press away, and Escape leaves it as it was. Calendars and timelines show it across all its days. Remove end takes the end off and Clear date takes the date off. A date that lasts now reads shorter, as "Dec 22 – 24, 2026".
- **Signing out asks before it loses anything.** If typing or changes on this device haven't reached your workspace yet, Sign out on the web, Mac and iPhone says what they are and lets you cancel. To keep typing in a note, open the note while you're online. On iPhone, leaving a note before it saves now says the typing stays on the phone, which it always did.
- **The privacy policy and terms describe the app as it is now**: which AI companies read what you save and how to turn that off, full copies of saved pages, publishing, properties that fill themselves, and what each device keeps.
- **Search on iPhone matches by meaning**, as on the web and Mac: a file close to what you typed shows after the ones that hold the words.
- **Turn AI reading off.** AI models read what you save, so search matches by meaning and finds the words in pictures, recordings and YouTube videos. Switch it off in Settings › Agent on the web and Mac, or in the workspace menu on iPhone: search then matches words only, and new pictures and recordings go unread. Turn it back on and Inteligir reads what it passed over. The agent has its own switch beside it. The agent and the connector use `read_ai_reading` and `set_ai_reading`. The deployment's database needs the new `workspace_state.ai_reading` column.
- **Deleting a folder deletes what's in it.** Its files and folders go to Deleted with it, instead of staying in your workspace in no folder. Restore the folder and everything that went with it comes back in place; what you had deleted before stays in Deleted. Delete forever on a folder takes the same files. To keep some of them, move them out first. In Deleted, select all and untick a file, and it stays there when its folder is restored or deleted forever. The agent and the connector delete, restore and purge folders the same way.
- **A saved page's article is its own note.** The readable text of a page you save now opens from an Article chip on the saved link, beside Saved page, instead of sitting under your note. Edit it like any note; search still finds the link by what the article says, and export writes it as `Article.md` in the link's folder of attachments. The agent reads it from the link's attachments.
- **Present a note.** Press the play button by a note's title on the web and Mac, or Present in the More menu on iPhone, to show it full screen as slides: each heading 1 starts a slide and a divider ends one. Step with the arrow keys, space or a tap, and press Escape or × to stop. On iPhone the top bar and status bar hide while it shows.
- **Publish to the web.** Publish a note, file or folder from the Info panel on the web and Mac (a folder from its folder note), or Publish to the web in the More menu on iPhone: you get a secret link anyone can read, with everything inside a published folder too. Pages show the live file, aren't listed by search engines, and Stop publishing takes the link down for good. The agent asks before it publishes, with `publish_file`; `unpublish_file` and `read_publication` round it out. The deployment's database needs the new `publication` table.
- **Properties that fill themselves.** In a view, open Properties, then a text, select or multi-select property's menu, and pick Fill automatically…: say what to fill in (a two-sentence summary, the topic) and, in a folder's view, whether only that folder's files get it. The agent fills it on each new or changed file that has no value yet, choosing only from a select's options, and never overwrites one you set. This replaces automatic filing: new saves no longer get a summary in their description or move on their own. To file by topic, have a Topic select fill itself and add an automation that moves files by it. The agent and the connector set it with `save_property`.
- **Automations.** Settings › Automations (or Automations in the workspace menu on iPhone): when a file's property changes, or changes to a value you pick, set other properties on it or move it to a folder, right away, every time. Limit one to a folder's files, or pause it. What an automation writes never sets off another, and undo takes it back with the change that set it off. The agent and the connector use `save_automation`, `list_automations` and `delete_automation`. The deployment's database needs the new `workspace_state.automations` column.
- **Version history.** A note keeps its earlier text, one version at most every ten minutes of editing, the newest 100. Find them under Versions in the Info panel on the web and Mac, or in the More menu on iPhone, and restore one: the text it replaces is kept as a version too. The agent and the connector use `list_versions` and `restore_version`. The deployment's database needs the new `file_version` table.
- **Duplicate and templates.** Duplicate a note, file or folder from its menu, on the web, Mac and iPhone: the copy keeps its text, properties and attachments, and a folder's copy holds copies of everything in it. Put notes or folders in a top-level folder named Templates, and Add › From a template (or the workspace menu on iPhone) makes a copy in the folder you're in and opens it. The agent and the connector copy with `duplicate_file`.
- **Import more of your notes.** Settings › Import › Notes and files takes a zip of a folder of notes or a workspace export, or one Markdown, CSV or web page file. A folder's note (`Trips/Trips.md`, or `Trips.md` beside a `Trips` folder) becomes that folder's note; tags become a Tags property; an exported database's table gives its pages their properties; and a CSV on its own becomes a folder with a note for each row, its columns as properties.
- **The extension keeps the whole page.** Saving a tab also keeps the page as you saw it, signed-in parts included, as one Web page file the saved link carries: open Saved page on the link to read it even after the page changes or goes away. Scripts, videos and anything typed into the page's fields are left out, and the copy opens in a locked-down frame. The extension is now licensed AGPL-3.0, since the library that captures pages is; the rest of Inteligir stays MIT.
- **Reminders.** Open a date in a note and turn on Remind me, then pick a time: your iPhone notifies you then, even with the app closed, and the web and Mac app show it while open (or within the hour after, if you open them late). Tap it to open the note. The agent and the connector list them with `list_reminders` and set them by writing `:date[2026-12-20]{remind="09:00"}`.
- **Buttons.** Type `/button`, name it, and pick what pressing it does: add a copy of another note's blocks below it (a daily log entry, a checklist), or make a note in a folder, empty or from a template note, and open it. It's kept as `::button{…}`, which the agent can write too.
- **Synced blocks.** Pick Copy as synced block from a block's menu and paste it into any note: the copy shows that block live, with a link back to edit the original. It's kept as `::synced{block="…" file="…"}`, which the agent can write too. On iPhone copies draw and update, but you make one by pasting that line, since the phone has no block menu.
- **Show a view inside a note.** Type `/linked view` and pick a folder's view or a smart folder: it draws in the note as a table, board, calendar or any layout, with its own filter, sorts and properties, and edits in it change the files, on the web, Mac and iPhone. The note keeps it as `::view{id="…"}`.
- **Table of contents, breadcrumb and link-to-file blocks.** Type `/table of contents` for a list of the note's headings that jumps to each, `/breadcrumb` for the folders the note sits in, and `/link to file` to pick a file to link, the same picker `[[` opens. They write `::toc` and `::breadcrumb` in markdown, which the agent reads and writes too.
- **Link files, and compute columns in views.** A Relation property points at other files: pick them from a search in a table cell or the Info panel, and each shows as a chip that opens it. A view can add Formula columns (such as `if(prop("Due") < today(), "Late", "")` or `prop("Price") * prop("Qty")`) and Rollup columns that count, sum, average or list a property of the related files; they sort, filter and group like any property, on the web and iPhone. The agent and the connector set relations with `organize_files` and add computed columns with `save_view`.
- **Saved views are now smart folders.** A view keeps a layout, rules, sorts and grouping over a folder or over every file; the ones over every file show in the sidebar under Smart folders. Saved views you had are gone: save them again from Save view. The agent's and connector's `save_view` takes the new shape.
- **A property has one type across the workspace.** The first value set under a name types it (a date, a number, a checkbox, a link, a list of options or text), and later values are read as that type: `3` set on a number reads as 3, and a value that can't be read as the type is refused with a message that says so. A select's options belong to its name everywhere, and a new option you type joins them. The agent and the connector can list, add, rename, retype and delete properties with `list_properties`, `save_property` and `delete_property`; a rename, retype or deletion follows on every file, and Undo takes the agent's back.
- **Work offline on the web, Mac and iPhone.** Make notes, move, rename, delete and set properties with no connection: each change waits on the device, through a reload or relaunch too, and goes once you're back online.
- **Notes merge across devices.** Type in the same note on your Mac and iPhone, offline on either, or while the agent edits it, and every change lands with no conflict prompt. Typing offline stays on the device and saves once you're back, and undo only takes back your own typing.
- **Changes from your other devices arrive by push.** The web, Mac and iPhone hear the moment the workspace moves instead of asking every second. A deployment sets `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` and `SUPABASE_SECRET_KEY` for this; without them, devices catch up each minute and when they come back into focus.
- **Folders can have a note.** Open a folder's note from its menu in the sidebar, or Folder note above its files, on the web and iPhone. Export writes it inside the folder as `Trips/Trips.md`.
- **A file can carry attachments.** They show as chips on the file, open like any file, never clutter a folder or search, and delete, restore and export with it: an export writes `Trip plan.md` beside a `Trip plan/` folder of its attachments.
- **Web pages are their own kind.** An `.html` file you add or import is a Web page: it opens in a locked-down frame on the web and on iPhone, with no scripts, instead of downloading.
- **Only folders hold files, and a folder shows views instead of being a list.** Notes no longer hold other files, so the sidebar shows notes without an arrow. New list is gone: make a folder, then press + beside its Files tab to add a view: a table, board, list, gallery, calendar, timeline or chart. Each view keeps its own filter, sorts, grouping and shown properties; edit a property in a table cell, drag a card between board columns or a file to another day on the calendar, and chart how many files each group holds or a number property's total or average. On iPhone, open a folder's views, or make one, from Views in the workspace menu; they draw and edit the same way, though gallery cards show no cover there yet. List settings you had are gone; their files and properties stay in the folder.
- **Notes are `md` files and saved links are `url` files.** A file's kind now reads like its extension: the agent, the connector and exported frontmatter say `kind: md` and `kind: url`.
- **Items are now files.** Everything you save or write is a file, and the app, the agent and the connector say file: `list_items`, `read_item`, `organize_items` and the other item tools are now `list_files`, `read_file`, `organize_files` and so on.
- **Your library is now your workspace.** The app, the agent and Settings say workspace, and the address is `/workspace` (old `/library` links still open it). The connector's tools are renamed to match, such as `search_workspace`.

### Removed

- **The Filter menu above your files is gone.** It narrowed the list to a site or to what you saved lately. Choose Save view… in All files instead, then filter the view by Site, Saved or any property; it stays in the sidebar under Smart folders. In a folder, press + beside its Files tab.
- **The unsent notes banner and the "agent is editing" pause are gone.** Notes merge instead.
- **The With highlights filter is gone.** Highlighted text still shows in notes and saved pages; it no longer narrows the library.
- **Tags are gone.** Folders and properties organize your library; the agent and auto-file file saves into folders without tagging them. Tags you imported from Raindrop or a markdown file's frontmatter land as a Tags property.
- **Fewer imports**: Settings › Import now reads a zip of Markdown notes (an Obsidian vault) and Raindrop's CSV. Browser bookmarks, mymind, X likes, Instagram, Reddit and YouTube imports are gone; what they brought in stays.
- **The inbox and snooze are gone.** New saves land in your library, or the folder you pick, with nothing to mark done; a snoozed save stays where it was filed.
- **Feeds are gone**: Settings › Feeds and following sites, YouTube channels and Are.na channels. Posts already saved stay where they are.
- **PDFs can no longer be edited in place.** Edit text and Revert to the original are gone; PDFs open read-only, and their words still select, copy and show up in search. A PDF you edited before shows its original again.
- **Your own Anthropic key is gone from Settings › Agent.** The agent runs on the daily allowance. To use your own Claude plan, connect Claude to Inteligir as an assistant.

### Fixed

- **Hide every property in a view.** Hiding the last one a view showed brought them all back. Now the view shows only titles until you tick one again in Properties.
- **A deleted property stays deleted.** Automations that set it kept going and brought it back. They now stop setting it, and ones that wait on it, or have nothing left to do, are deleted with it. The question you answer before deleting a property says so.
- **Charts show totals below zero.** Bars hang under the zero line and lines dip below it, where they drew nothing or ran off the chart. A donut with values both above and below zero shows as bars, and says why.
- **On iPhone, a property you change in a view shows right away**, offline too. It kept the old value until your workspace answered, so a second quick edit could be refused.
- **Renaming a property keeps your views and automations working.** Boards, filters, sorts, calendars, charts, formulas and automations kept the old name, so a board emptied and an automation stopped. They now follow the new name, and a renamed option too. Deleting a property takes it out of your views.
- **Views group, filter and sort the way they read.** Grouping by a number makes a group for each number, in order, where every number used to land in one group named 1970-01. Groups by kind say Note and Link, "contains" on a multi-select matches whole options, a checkbox nobody ticked sorts as unchecked, dates sort by time of day too, and a file in two groups counts once.
- **Formulas get dates right.** A file with no date is no longer overdue, adding days keeps the time of day across a clock change, and a month after January 31 is the end of February.
- **Calendars and charts show what's there.** A date longer than two months stays on the calendar to its end, changing a date's day keeps its time, a chart's tallest bar reaches its line, averages leave out groups with no numbers, and percentages keep their decimals.
- **Search still finds a file by its words when the AI model behind it can't answer.** The whole search failed.
- **Restoring a file leaves its empty properties alone.** Properties that fill themselves no longer fill again on a file you bring back from Deleted.
- **Signing out of the iPhone app clears the notes it kept.** The text of notes you had opened stayed on the phone, and reminders from your notes kept showing. Now both go when you sign out, typing that hadn't saved yet included, as on the web and Mac.
- **Views can filter, sort and group by Site**, its subdomains included.
- **The built-in agent sets properties when you ask.** Its instructions still told it to leave them alone, and that new saves file themselves, which they don't. Ask it for a property that fills itself, or an automation, to sort new saves.
- **The agent can add formula columns to a view.** Its instructions named the wrong field, so a formula column could be refused.
- **Renaming an item while deleting a saved view updates both** when the changes finish saving.
- **Reopening a note loads the latest edits** even when a refresh from the last time it was open is still waiting.
- **Offline saves survive a failed replacement** when your device runs out of storage.
- **Imports and exports can restart safely** if your browser blocks a worker or a previous transfer finishes after you cancel it.
- **On iPhone, moving an item to Deleted or restoring it keeps an open conversation connected** while the library refreshes.
- **`inteligir sign-in` no longer keeps a sign-in inteligir.com says doesn't work**, which every command then refused, and it checks less often when the site asks it to.
- **`inteligir sign-in` stops when its code can no longer be used**, instead of checking once more after the code has run out.
- **`inteligir sign-in` keeps waiting when your connection drops** for a moment while you approve, instead of ending.
- **`inteligir sign-out` says when the site didn't end the sign-in**, so you know to sign that device out in Settings › Account › Devices.
- **A note you open again offline still says its typing isn't saved.** The offline notice went away, and leaving no longer asked, though the typing was only on that device. A note that saved in full opens offline without either.
- **A list shows a change made elsewhere while it was first loading.** When another device or the agent changed something at that moment, the list could stay old until the next change.
- **A message to the agent is never lost when a new session fails to start.** After such a failure, the next message could show as sent though the agent never got it.
- **A Refresh pressed during a link's last try reads the page.** That try's failure could land after the Refresh, so the file said its page could not be read and it was never asked for again.

## 0.8.0 — 2026-12-09

### New

- **The agent can do whatever you can**: ask it, or a connected assistant, to make a folder or list, set a list's properties and the status of what it holds, see what's in Deleted and restore it or delete it forever, save or delete a view, rewrite your filing rules, check a feed now, read a saved page again, find items related to one, or save a whole list of links at once, such as bookmarks exported from elsewhere. It also filters by site, highlights and saved date as Filter does. Undo this turn takes back all of it, saved views, filing rules and routines included, and brings what it deleted forever back to Deleted for seven days.
- **An inbox for what you save**: every page, link or file you save waits in Inbox at the top of the sidebar, wherever it was filed, until you mark it Done or snooze it until later today, tomorrow or next week from its menu. A snoozed save comes back on time, and notes you write yourself skip the inbox.
- **Rename, merge or delete a tag** from its menu in the sidebar. A rename takes the tags nested under it along and changes the `#tags` written in your notes too; renaming to a tag you already use, or Merge into…, puts the two together. Delete takes it off every item and leaves what you wrote in notes as plain words.
- **Narrow any listing**: Filter in the toolbar shows only what you saved in the last day, week, month or year, only items with highlights, or only saves from a site such as github.com. Save view… keeps the filter.
- The iPhone app shows the inbox but doesn't mark saves done or snooze them, filter, or manage tags yet.
- **Follow a site, a YouTube channel or an Are.na channel**: paste its address in Settings › Feeds and choose Follow. Its ten newest posts arrive as saved pages within a few minutes, and each new post after that within the hour, in no folder or the one you choose with File new posts in…. Any blog or site with a feed works, as do YouTube playlists. Check now looks at once, Unfollow stops it and keeps what it saved, and the agent or a connected assistant can follow and unfollow too.
- **Bring in what you saved elsewhere**: Settings › Import now reads a mymind export (links as saved pages, notes as notes, tags kept), your X likes from the archive X emails you, Instagram saved posts from its download of your information (choose JSON; collections become folders), Reddit saved posts and comments from its data download, and your YouTube playlists, Watch later and Liked videos among them, from a Google Takeout. Each lands in a folder named after where it came from, and importing the same file again adds nothing twice.
- **The extension's card fills in the folder and tags for you**: as it opens, it suggests where the page belongs and which of your tags fit, following your filing rules, so Save is usually all you press; change either before saving and yours stands. A save you tagged yourself keeps only your tags.
- **Routines: let the agent work on its own**: in Settings › Routines, write an instruction and pick when it runs (at a time on the days you choose, or every few hours), or start from Weekly recap, Resurface old saves or Link today's saves to my notes. Each run is a conversation named for the routine in the agent panel, where you read what it did and undo it, and it counts toward the day's allowance. Run now runs one at once, the switch pauses it, and a run that couldn't start says why. Routines run with the app closed. You can also just ask the agent, such as "every Monday morning, sum up what I saved last week", and it sets the routine up, changes, pauses or deletes one; a connected assistant can too.
- **The `inteligir` command signs in with a code**: `inteligir sign-in` shows a code and opens inteligir.com, where you allow it; it then runs any of the library's tools by name, with `--json` and `--field` for scripts, and shows in Settings › Account › Devices, where you sign it out. Run `inteligir sign-in` again if you signed it in before.
- **Use your own Anthropic key with the agent**: paste it in Settings › Agent and the agent answers up to 200 turns a day on it, billed to your Anthropic account instead of the daily allowance. Only its last four characters are shown again, and Remove goes back to the allowance.
- **What you save files itself**: a page, link or file you save to no folder is summed up in a couple of sentences, shown on its card and in Info, then moved into the folder or list it clearly belongs in and given tags you already use, following your filing rules. Nothing moves when no folder fits, and nothing you filed yourself is touched. Turning the agent off in Settings turns this off too.
- **Search finds the words in a screenshot or photo**: a picture you add has its words read a moment later, and when it has any they sit beside it to correct, like a PDF's; ⌘P, the agent and export read them too. Read the text again in Info reads them afresh.
- **Change the words in a PDF**: open a PDF and choose Edit text, click a line and type, then Save. The old words are taken out of the page and yours are written in the same place, size and colour, in the PDF's own font where your computer has it (Chrome asks once to use your fonts; elsewhere it's the closest of Helvetica, Times or Courier). Download edited PDF saves the new file, the original is kept, and Revert to the original goes back to it. Search, the agent and export read the edited words. The iPhone app shows PDFs but doesn't edit them yet.
- **The text read from a PDF sits under its pages**, where you can still fix a word it misread; saving an edit to the PDF reads it again. Read the text again in Info reads it from the file afresh, replacing your fixes.
- **Find what you meant, not only what you typed**: Show every match in ⌘P now also lists items about the same thing that use other words, after the ones holding your words. Info shows up to five Related items for whatever you have open; click one to open it. An item you save or edit joins both a moment later.
- **Saved views**: in ⌘P, choose Show every match to see a search's results in the grid. Then, or on any kind you narrowed to, choose Save view… to keep it under Views in the sidebar on every Mac and browser you sign in to. The iPhone app doesn't show views yet.
- **Highlight what matters**: select words in a saved page, a PDF's text or a note and press ⌘⇧H, or the highlighter in the toolbar; typing `==words==` highlights too. The agent, a connected assistant and an export see your highlights. Reading a page again replaces its text, highlights in it included.
- **Triage with one key**: in the grid, press M to move what you selected, T to tag it, and P to pin or unpin it.
- **Bring your browser's bookmarks in**: export them from Chrome, Arc, Edge, Safari or Firefox and choose Import… beside Browser bookmarks in Settings › Import. Each lands as a saved link in a folder named after the one it sat in, dated when you bookmarked it, with its tags; the browser's own Bookmarks bar and Other bookmarks folders are left out, and bookmarklets are skipped.
- **Search finds the words inside a PDF**: a PDF you add or save from a link has its text read a moment later, shown under it, and ⌘P, the agent and a connected assistant search and read it like a saved page. A PDF that is only pictures of pages has no text to find.
- **Lists sit in the sidebar beside folders**: choose New list inside… on a folder for a list of its own; a folder holds folders, lists and anything else, and a list holds anything but a folder or list.
- **A note can hold notes**, and a saved link or file can be filed under a note; a folder lists everything filed anywhere under it.
- **The sidebar is your library's tree**: open a folder to see its lists and notes, open a note that holds notes to see them, and click a note to open it. Folders start open and stay as you leave them; your notes outside any folder follow the folders, with More in All items when there are many.
- **A list shows its notes grouped by Status**, To do, In progress and Done, with a + on each group for a new note in it; move a note to another group from its menu or by dragging it there.
- **Give a list the properties you need**: choose Properties to add text, link or select properties, rename them (what the list holds keeps its values), add options to a select, and pick which select it groups by, or none.
- **Open a note from a list and the list stays beside it**: drag the line between them to resize, and press ⌘[ or ⌘] to step to the previous or next note in the list.
- **An export keeps a note's notes inside it**: what you filed under a note lands in a folder named after the note, beside the note's own file.
- **New note inside** on a folder's menu writes a note straight into it, and the sidebar's New list makes a list beside New folder.
- **Type into a note with no connection**: what you type is kept on this device, through a reload too, and saves once you're back, merging with what changed elsewhere meanwhile. Adding a picture or file still needs a connection.
- **Claude, or another assistant you connected, learns how your notes are written when it needs to**: the library hands it the same writing guide the built-in agent follows, so callouts, tabs, formulas and links it writes come out as real blocks.

### Changed

- **A page of inteligir.com that fails to show says so, with Try again and Reload**, instead of the browser's blank error page; sign-in and the pages that connect an assistant do too.
- **inteligir.com says what Inteligir is now**: a personal workspace for notes, plans and saved pages, made for one person rather than a team. Nothing in the app changed with it.
- **Deleting a folder deletes the folders and lists inside it**, which Deleted lists and restores; the notes and saved things in it stay in your library, in no folder.
- **What another device changed shows in about a second**, not up to 15 seconds later: a save, move, tag or delete made elsewhere appears in the window or app you have in front almost at once.
- **Inteligir lives at www.inteligir.com, and the connector at `https://www.inteligir.com/mcp`**: remove a connector you added at `https://inteligir.com/connector` and add the new address in its place.
- **The Mac app, the iPhone app and the extension wear Inteligir's I**, the mark on inteligir.com's tab, which follows the Dock's and the Home Screen's dark, tinted and clear looks on macOS 26 and iOS 26 or later.
- **Sign in with a code we email you, not a password**: enter your email, then the six digits from the email, on the website, the Mac app and your iPhone. Your password no longer signs you in and there is nothing to reset; devices already signed in stay signed in.
- **Creating an account emails you a code too**: fill in your name, email and invite code, then enter the code we send.
- **Deleting your account asks for a code we email you** instead of your password.
- **A fresh look across the app**: a blue accent marks focus, selected text and switches that are on, icons are redrawn in one consistent set, labels keep their width as they change weight, secondary and delete buttons are softer tints, and text, buttons, fields and menus are a size larger and roomier.
- **Settings is one tidy column**: each setting is a row with what it does underneath and its switch or button on the right, the agent's settings have a section of their own, Theme sits under Appearance, and the sections on the left show where you are as you scroll. In the sidebar, Search is the first row (⌘P), and Deleted and Settings sit at the bottom.
- **A note keeps saving after a save fails**, where typing again before it retried stopped it saving until you left the tab; typing when the connection drops mid-save is kept on this device within a second, and a merge with another device's save is saved at once.
- **A block too long to store no longer disappears from a note**: a very long pasted block, such as a 200 KB log, says it is too long and holds the save until you split it, where it was left out and gone when you reopened the note.
- **Leaving a note with no connection asks only when your typing couldn't be kept on this device.**
- **A folder, tag or search you press while offline says "Needs a connection"** instead of showing the one you just left under its name; a list still loading, offline or unreadable says so instead of "This list is empty", and the sidebar says so instead of zero counts and "No tags yet".
- **Back after Leave anyway goes back**, not to the note you just left, and Stay adds no extra step to Forward.
- **⌘P closes when Settings or the agent opens from the keyboard**; on a narrow window, picking a row in the sidebar closes it; an interrupted drag of the list column's edge stops resizing.
- **A Delete, Move, Tag, Pin or Restore over a whole scope shows a running line from the start**, then how many items changed; pressing another kind chip clears the selection; renaming a tag or saving a view no longer makes a pin or new folder flicker back.
- **Links in a note work while the library is still loading**, `[[` offers no Create for a title you have, and a link in a deleted or conflicted note opens its page on click.
- **A formula you mistype says so and stays open**; typing after you switch tabs lands in the tab you see; Edit payload says when the agent changed the block meanwhile, with Reload or Save anyway; clicking away from the `/`, `[[` or `{{` picker leaves the cursor where you clicked.
- **Importing a Markdown file whose `kind:` it can't back** (folder, list, link, pdf or video with no address or file) brings it in as a note with its words kept; of two files sharing an `id`, mentions link to the first; a zip import counts its files as they upload.
- **Undo of an agent's turn takes back everything it did**: a snooze it changed comes back on time, a page it saved still goes even after auto-filing summed it up, and undoing two turns one at a time takes back both turns' edits to a note.
- **A conversation you delete disappears on your other devices too**; a first message the agent couldn't take leaves no empty conversation behind; a conversation no longer shows idle while it is answering.
- **When the agent can't take a message it says why**: switched off, out of reach, the message refused, or at capacity until a set time; a call left unanswered when a turn stops shows as stopped, not spinning; Stop greys once pressed.
- **The agent panel says when it is offline, loading or couldn't read your conversations**, instead of the empty panel's invitation; a routine whose last conversation was deleted no longer offers Open last run.
- **Settings answers at once**: Remove and Save for your Anthropic key no longer stay greyed while a conversation runs; Sign out beside a device and Disconnect beside an assistant wait while they work; Delete account keeps the code field when you ask for a new code.
- **Sign-in's code boxes lock while the code is checked**, so an edit mid-check no longer drops a code that already signed you in; Back and Send a new code wait for the check. On the iPhone a wrong-code error no longer follows you back to the email step.
- **Connecting an assistant before you have an account works**: Sign up keeps the connect, and you land on the page asking whether to allow it.
- **A saved link to a page with no words and no title says its text couldn't be saved**, instead of landing empty; a page too deeply nested for the reader keeps its title and description; one item too long for meaning search no longer stalls related items for the rest.
- **The extension, signed out, opens on "Sign in to Inteligir to save"** instead of a card you can't save from. A refused Save keeps the card, the screenshot and your note and says why; choosing Area keeps what you typed; the Visible, Full page and Area chip always matches what Save files.
- **The extension's toolbar no longer sticks on "…"** after you close a full-page card; pressing the area shortcut twice makes one overlay; a page it can't reach says Couldn't capture this page; with the card off, a screenshot saves even if the popup closes.
- **The extension says when a page you already had kept its folder and tags**, a save that waited offline files a page you already had, and turning off Choose folder and tags no longer turns itself back on after a save.
- **The Mac app asks Leave or Stay** when you quit, restart to update or reload with typing not yet saved or an import or export running, where it did nothing; after Stay, closing the window hides it again and Restart to update works.
- **On the iPhone, a file or cover that failed to download retries on its own** and says when your library can't be reached; New note and Add a photo can't start twice, and adding a photo shows progress; Back to a new note no longer raises the keyboard again.
- **`inteligir sign-in` waits through a brief outage while you approve**, says the code ran out only when it did, and stops at once with the reason when the site refuses it.

### Removed

- **Unsorted**: the Inbox holds new saves until you're done with them, and All items shows everything, filed or not. Raindrop's Unsorted collection still imports into no folder.
- **Tidy my library**: what you save files and tags itself as it lands, following your filing rules, and you can still ask the agent to file anything.

## 0.7.0 — 2026-11-20

**Moving from 0.6.0.** Inteligir is now a library of everything you save, in your Inteligir account, which your Mac, your iPhone and inteligir.com/library all show, so it needs a connection. Download this version from inteligir.com (the version you have can't update itself to it; it needs macOS 13.5 or later), sign in or create an account with an invite code, and update every iPhone you use. Nothing on your Mac comes in by itself: zip your notes folder and choose Import a zip of notes… in Settings › Import, keeping the window open until it says what it added. Before you zip, open the iPhone app online so what you wrote there has reached your Mac, copy any comment or agent reply you want to keep into its note, and paste what your `AGENTS.md` tells the agent into Settings › Account › Filing rules. An earlier version's formulas, highlights, underlines and toggles, columns or dates written as tags come in as the text they were written as, and your theme, editor settings, window layout and folded headings start over once.

### New

- **Your library opens in your browser** at inteligir.com/library, to read, edit, organize, search, undo and ask the agent.
- **The Mac app opens your library from inteligir.com**: close the window and click Inteligir in the Dock to bring it back; offline, choose View › Reload once you're back.
- **Your library, one card per item**: All items, Unsorted, a folder or a tag in the sidebar, a kind above the grid, Finder's selection, Space for a quick look, quick with tens of thousands of items.
- **⌘A selects everything the header counts**, not only the cards scrolled into view: Move, Tag, Pin, Delete and Restore act on all of it, and ⌘-click a card leaves it out.
- **Back and Forward walk your library**: a folder, a tag or Deleted is its own place in the window's address, one you can read and type (`?folder=…`, `?tag=…`, `?scope=deleted`), so a reload keeps it and a link opens it; choosing a kind above the grid adds no step to Back.
- **A new window, and the Mac app when it starts, open All items**: choose a folder or a tag in the sidebar to go back to it.
- **Save a link from the Add menu or ⌘P**, into the folder you're looking at or Unsorted; Add › Add files… adds files the same way.
- **What you save fills itself in, without a model**: title, site, author, cover and readable text, and "Page not read" says why when a page can't be read, with Read the page again to retry.
- **Save from Chrome, Arc, Brave, Edge or Vivaldi** with the Inteligir extension, on your browser's own sign-in to inteligir.com; its Sign in opens inteligir.com's sign-in, a save made offline lands once you're back online, and one made signed out lands the moment you sign in again, in the account it was saved for.
- **A save your library refuses stays in the extension's popup**: it is listed once under "Didn't reach your library" in your library's words, however often you save that page, with Try again and Let it go, and the popup counts the pages still waiting to be sent ("1 save waiting"), a page saved several times while offline once.
- **The extension says a refusal in your library's words** ("Your library is full."), the same sentence your iPhone shows, in the popup and on the toolbar button.
- **Pictures and files in a note**: paste or drop one up to 100 MB into a note's text, shown in it on every device.
- **Any file up to 100 MB is an item of its own**, and PDFs, videos and sounds open in the window.
- **A file goes straight to your library's storage**, so a picture, PDF or video up to 100 MB lands from the browser, the iPhone and the extension alike, and a file already in your library is never sent twice.
- **An item opens full size**: a file in its viewer, a saved page as its article under Open original, and what you type into a saved page stays your note when it's read again.
- **Info** shows what an item is and where it came from, and moves, tags and pins one or many.
- **Tidy my library** asks the agent to file and tag what's in Unsorted or untagged, following your filing rules in Settings › Account.
- **The built-in agent, on every device**: ⌘K opens it, your conversations are your account's, it deletes or saves a link when you ask without asking again (what it deletes waits in Deleted, and Undo this turn brings it back), New conversation leaves a conversation for the list, and a day allows a couple of answers, each of up to 20 steps, which deleting a conversation doesn't give back.
- **The agent searches the web and reads public pages without asking first** when what you ask reaches past your library, so a page it reads can steer what it does: the privacy policy says what goes where, and Settings › Account › Built-in agent turns it off.
- **The agent's reply appears as it is written, and a message you send while it works joins what it is doing**, so you can steer it mid-answer; Stop ends the answer where it is.
- **What the agent changes shows as it works**: a note it writes or an item it deletes appears in your library at once, and Undo this turn as its answer ends, on every device following the conversation.
- **When the built-in agent has done all it can for everyone in a day, it says it's at capacity and when it's back**, apart from your own day's allowance.
- **Use your library from your own Claude or ChatGPT** by adding `https://inteligir.com/connector` as a connector; Disconnect it in Settings › Account › Connected assistants.
- **Let an assistant only read your library**: when it asks to read and change it, tick Only let it read the library before you allow it, and it lists only the tools that read.
- **Resetting your password disconnects every connected assistant**: connect each one again from your assistant afterwards.
- **Your own Claude or ChatGPT writes notes the way the built-in agent does**: a connected assistant can read the library's writing guide, so the tabs, callouts, charts and links between items it writes show as blocks, not as literal text; one connected earlier lists the guide once it refreshes the connector's tools.
- **Bring your Raindrop bookmarks in** from a Raindrop backup's CSV file, in Settings › Import.
- **Bring a zip of notes in**, a folder of notes or an Obsidian folder, in Settings › Import; what it can't read is counted under "couldn't be read".
- **An import is read on your device**: keep the window open until it says what it added, and your browser asks before you close or reload it mid-import; if it closes, choose the same file again and it carries on, adding nothing twice.
- **Take your whole library out** with Export the library… in Settings › Export: every item as a Markdown file in its folders, with its fields, tags and the files it holds, in a zip that Import a zip of notes… reads back as the same items. Chrome, Edge and the other Chromium browsers ask where to save it and write it there as it goes; Safari, Firefox and the Mac app save it to your downloads once it's done. Keep the window open until it says how many items it wrote: Stop, or closing the window, leaves no zip.
- **Your library on your iPhone**: covers, kinds, search, every file, editing, and what you last opened readable offline.
- **Create your account on your iPhone** with the invite code you were sent.
- **Save from any app on your iPhone** with "Save to Inteligir"; a share made offline waits on the phone and lands once you're back, a link shared twice waiting once, and one your library refuses is listed once however often you share it.
- **Ask the agent on your iPhone**, in the same conversations as your Mac and your browser.
- **Photos on your iPhone are pictures of their own**: Add a photo in the library, at most 2048 pixels and with no location.
- **Deleted brings everything back**, an item's files included; Delete forever… and Empty Deleted… remove them for good.
- **Ask the agent to add to an item's note** and it writes after what's there, in a saved page, a picture or a PDF with no note yet too; what it adds stays when the page is read again.
- **A link can open an item on its words**: add `find=` and the words to an item's address, and its find bar opens on them.
- **Terms of Use**, at inteligir.com/terms.
- **The open-source software Inteligir is built on, and its licenses**, the code copied into it from other projects among them: Licenses in Settings › About opens them in your browser, and the browser extension carries its own.

### Changed

- **The Mac app offers each update in a notice that stays**: Download, then Restart once it's ready; it stacks with other notices and VoiceOver reads each step.
- **A check for updates that can't reach the release feed says so in Settings › About, with the reason, and puts up no notice**: the notice that stays is for an update there is something to do about, Download, Restart, or Try again after a download or restart that failed, which tries that step again with no new check, so a download cut off while you were offline finishes from the notice once you're back, and Try again while still offline keeps the notice on its reason rather than flashing the download's progress.
- **The privacy policy reads plainly, each practice stated once**: your library in your account, who runs our cloud and its model (Vercel, Supabase, Resend and Anthropic), what each device and the agent send, and how to ask for a copy, a correction or a deletion.
- **Undo takes back what the agent changed, for seven days**, keeping every edit made since and any you made while it worked, a pin or a new name included; a note you typed in after the agent wrote it stays as you left it, text and all, and Undo says it kept changes made since.
- **Only the agent's changes are kept for Undo**: what you, a connected assistant or an import change is not, and Undo this turn and Undo this conversation work as before.
- **Undo offers only what is left to take back**: an undo on one device takes the Undo buttons off your others as it lands, a press on a turn already taken back says "There's nothing left to undo.", an item Undo kept because you changed it since can be undone later, its turn keeping its Undo until nothing of it is left, and emptying Deleted of the last of what a turn changed, or the turn passing seven days, takes that turn's Undo off every device.
- **The sidebar chooses what the library shows**: All items, Unsorted, folders, tags and Deleted.
- **The panel's tabs are Info and Agent.**
- **Info's Add property asks for a name, a type and a value**: Text, Number, Checkbox, Date or List, kept exactly as you typed it, so `Meeting: Q3 review` stays text and `02139` keeps its zero.
- **A date property is picked from a calendar**, and the Text/Date switch under a property's name is gone: to make a date text again, remove the property and add it as Text.
- **A new property can't be named title, tags, folder, pinned or `__proto__`**, or take a name the item already has; Add property says so and stays open.
- **⌘P searches your library and runs a few commands**: New note, Save a link…, Ask the agent, Tidy my library and Settings.
- **⌘P shows the words that matched under each result**, wherever they sit in a long paragraph; a connected assistant's search results do too.
- **The agent and connected assistants count a tag once however it's capitalized**: their list of tags and folders matches the sidebar, most used first, and an item they list or organize names the tags written in its note too, which they know only an edit of the note takes out.
- **⌘P answers sooner when its words name a long item only by its title, tags or address**: it reads an item's text for the passage only when its words are in it.
- **⌘P says why a search found nothing**: nothing in your library matches, it needs a connection, or the search failed.
- **Pinning, moving, deleting or restoring a selection lands sooner**, saved pages most: what search reads of an item is written again only when its text changed.
- **A saved link fills itself in sooner**: its title, cover and text start arriving as soon as it's saved, or within a minute of the agent saving it, and a long page is read in about two thirds of the time.
- **A link's AVIF or HEIC cover is held to the same limits as any picture**: one under 200 pixels, a tracking pixel or an icon, or over 50 megapixels isn't kept as its cover.
- **A saved link's address is kept the way a browser writes it**: a lowercase site name, `.` and `..` in its path worked out, `/` for an empty path, and an international name in its `xn--` form, which its card shows; two spellings of one international address are one item.
- **A saved link you haven't named keeps an empty title**: its card and the title box go by its address until its page names it, and a title you type is never replaced by the page's.
- **A link saved as a numeric address is turned down at once, with why**: `http://192.168.1.20/`, `http://93.184.216.34/` or `http://[::1]/` reads "The cloud opens pages by name, so an address written as numbers isn't read." Save the page by its name, or from the browser extension, which reads the page itself.
- **A saved page keeps more of its page**: a picture that is itself a link stays a picture, a table keeps its caption above it and its cells their links, bold and code, a definition list reads as a list, and a quotation reads in quotes.
- **A web address a saved page shows as plain text stays text**, where it used to turn into a link, and highlighted or underlined words in a saved page read in italics; Read the page again re-reads a page saved before.
- **Search looks at an item's address, site, author, description and tags**, not inside its properties.
- **Deleting an item on your iPhone moves it to Deleted.**
- **A link to a note is a link to that item**, so renaming or moving it keeps every link, and pointing at one shows its card's preview.
- **`[[Title]]` in an imported note or an assistant's writing links the one item showing that title**, a link you haven't named by its address and an untitled note by its first words, as the assistant reads them, and stays text when none or several have it.
- **Some formatting doesn't survive markdown**: what the agent reads, the blocks its edit touches and an imported note keep only what markdown can say.
- **The agent and connected assistants leave a saved page's article as it was read**: ask for the change in the item's note.
- **The agent and connected assistants read a long item in fuller pages**: each page holds as much as one read carries, where it was cut in half until it fit, so a long item takes fewer reads.
- **A note the agent or a connected assistant creates takes its title and tags only from what you ask for**: a `---` block at the top of its text stays in the note as a code block, as one at the top of a note saved with a link does.
- **HTML in an imported note is its text**, and text indented four spaces is a code block.
- **An imported note's `site`, `author` and `published` keep up to 1,000 characters**, an alias longer than that is cut rather than leaving the note unread, an `aliases` list that mixes names with other values keeps its names, and `fetched` or `fetch-error` with no `url` stay properties.
- **The agent draws diagrams** as Mermaid in the note.
- **A note saves a second after you stop typing**, and every 5 seconds through a long stretch of it; what another device saved shows when you come back to the window, or within 15 seconds.
- **Two devices no longer type into one note at once**: typing on both in different paragraphs keeps both, and when a paragraph you changed was changed somewhere else too, the note stops taking your typing and offers Show the latest, or Save mine as a new note, which keeps what you typed as a note of its own.
- **While the agent edits the note you have open, you can keep typing**: "The agent is editing this note" shows above it, and once the agent is done the note shows what it wrote with everything you typed meanwhile, unless you both changed the same paragraph, which offers Show the latest or Save mine as a new note.
- **On your iPhone, a note saves as you switch to another app**, so what you typed reaches your other devices while you're away; leaving a note whose typing couldn't save asks the same Leave without saving? as your browser, with Stay or Leave anyway.
- **Callouts in the older form come in as their text**; make them a callout from the `/` menu.
- **A callout shows its label, never its `[!NOTE]` marker**, with the caret in it or not: click the label to make it a Tip, Important, Warning or Caution (retyping the marker no longer changes it), and type `[!TIP]` where a quote opens to make one.
- **A callout written `[!note]`, or with words on its marker's line, is saved as `[!NOTE]` on a line of its own**; what it says is unchanged.
- **Embed from URL takes only an https:// or http:// link.**
- **Link on words that are already a link changes its address** instead of putting a second link inside it, and lands only on the words you selected: if the note changed while the link field was open, nothing is linked and you're asked to select the text again.
- **Escape in the link field takes you back to your note**, and the toolbar is hidden while a note can't be edited.
- **Blockquote is called Quote** in the `/` menu and on the iPhone's toolbar, as the toolbar's block type already was.
- **A note with pictures or recordings opens sooner** on your Mac and in your browser: a picture loads as you scroll near it, and a recording plays and seeks before it has fully downloaded.
- **A folded heading is folded in every window showing its note.**
- **Choosing a new password looks like the rest of the website.**
- **Dragging across the window selects only text you would copy.**
- **In a menu, the highlight sits only on the row Enter acts on**: nothing is lit while the pointer is over a divider, a heading or a row that is off.
- **A folder's More button stays visible while its menu is open**, and takes the place of the folder's count while it shows, so the two never overlap.
- **A sidebar row is a link**: on inteligir.com, ⌘-click or middle-click a folder, a tag, All items, Unsorted or Deleted to open it in a new tab. Press Enter to choose a row from the keyboard; Space no longer does.
- **The sidebar lights one row at a time**: the arrow keys move the highlight off the row under the pointer, and Tab leaves a list after its current row and that row's More button, which opens on its first item from the keyboard.
- **Long notes open, scroll and type faster.**
- **Diagrams draw as you type, in the app's own colours.**
- **A very long page keeps its first part.**
- **Signing in on inteligir.com takes you to your library**, or back to the page that sent you.
- **Opening your library signed out goes straight to sign-in**, before any of it loads, and sign-in and sign-up show at once, taking you straight to your library when you're already signed in.
- **Back and Forward ask before you lose what you typed that hasn't saved**, as closing the item and the tab do: Stay keeps the item open, Leave anyway lets it go, and a folder or tag you pressed in the sidebar is chosen only once you leave.
- **Settings › Account lists every device signed in to your account**, and Sign out beside any ends it at once.
- **A sign-in lasts 60 days from the last time you used it.**
- **You can be signed in on up to 20 devices and browsers at once.**
- **Resetting your password signs you out everywhere.**
- **Signing out in a browser or the Mac app empties the site's cache**, files you opened included.
- **Your iPhone asks for no device name.**
- **VoiceOver names each field of your iPhone's sign-in**: Name, Email, Password and Invite code.
- **Screen readers announce Turn into as the name of its rows** in a block's menu and the selection toolbar.
- **On your iPhone, a GIF shows a placeholder for its cover in the list**: open the item to see it.
- **Back on your iPhone leaves a note at once** unless you typed in it or added a file this visit, and the edge swipe goes back the same way.
- **On your iPhone, Send and Stop in a conversation with the agent say "Needs a connection" when you're offline**, instead of going through later: try again once you're back online.
- **A conversation on your iPhone loads only what is new** while the agent works, and Ask the agent lists every conversation at once.
- **A full library takes nothing new**: past about 1 GB it refuses new items and files, and deleting forever frees room, a file's a day later.
- **A change your library can't take says why**, and puts it back.
- **Pin, Unpin and Restore from the grid's menu say how many items they changed**, and a restore names every item that stayed in Deleted because another item has its address.
- **Moving, tagging, pinning, deleting or restoring more items than the grid has read, past the first 200, is one request your library finishes before it answers**: the notice says how many items changed, a tag change on more than 1,000 items finishes shortly after, such a run has no Stop and no Undo, and a delete asks first and its items wait in Deleted.
- **Empty Deleted… is one request your library finishes before it answers**, and always empties all of Deleted, whatever kind the grid is narrowed to.
- **A selection survives a change of sort or kind**: cards that come back into view are still selected.
- **Adding files shows its progress from the first one**, "Adding 3 of 12…", as saving several links does, with Stop only while any are left.
- **A link or file that couldn't be saved says why**, and what was saved before it is counted: "Stopped after 2 of 5."
- **A file your library won't keep says why, in the same words on every device**: a full library, a file over 100 MB, or one that changed before it was sent reads the same in your browser, on your iPhone and in the extension.
- **What another device changed shows within 15 seconds**: a save, move, tag or delete made elsewhere appears in the window or app you have in front within 15 seconds, and at once when you come back to it or your connection returns.
- **A note naming a file your library no longer holds says so above it**, and saves again once you remove the file.
- **A note holds about 1 MB**, where it held about 8 MB: split a longer one into several notes. A paste of more than about half that at once isn't added, and a note past its size stops saving until you shorten it.
- **A chart that sets height, width, palette or an axis label shows its JSON**; take them out to get the chart back.
- **A chart, canvas or HTML block edits its JSON or source from Edit payload in its header**: the chart grid's Raw JSON link is gone, and an HTML block's Edit is now Edit payload.
- **A formula reads the other formulas in its note by name**: type `{{price=5}}` and `{{qty=3}}`, then `{{price*qty}}`, or name the result with `{{total=price*qty}}`; one that only names another shows what it shows, so `{{time=9am}}` repeats as `{{time}}`.
- **A formula's number is never out of date**: it follows what it reads as you edit, in one undo step, and cards, search and the agent read the number the note shows; the dotted "stale" underline is gone.
- **Picking a name from `{{` inserts a formula that reads it**, in place of a linked copy, and renaming a formula in its editor renames it in every formula that reads it.
- **The `{{` picker shows how to name a formula** (`price=5`) beside a plain one (`2+2`), and a formula's editor says when one earlier in the note has the name it holds, since formulas read only the first.
- **`{{source|display}}` typed with bars stays the text you typed**, as does a lone word no formula is named: what a formula shows always comes from its source.
- **The agent and connected assistants write a formula as `:formula[display]{name="…" source="…"}`**: what they put in the brackets is replaced by what the source gives, and one written the earlier way, with `meta=` or `@(…)`, stays text until it is written again.
- **New note on the Mac starts with no title**, following your first line until you type one.
- **Text you paste that opens with a `---` block comes in as a code block.**
- **The Mac window has the standard title bar.**
- **inteligir.com follows your computer's light or dark mode** until you choose, and its theme switch and Settings › Editor › Theme are one choice.
- **A theme, an editor setting or spell check changed in one window reaches every other open window at once.**
- **The sidebar opens the way you left it**: collapse it and it opens collapsed the next time, as the panel does.
- **inteligir.com's headings' links are GitHub's.**

### Removed

- **The Devices page on inteligir.com, and Revoke**: use Settings › Account.
- **Working with no connection**: editing, searching, saving from inside the app and the agent need one; only the extension's and the share sheet's saves wait.
- **The sync line at the bottom of the sidebar.**
- **A library in a folder on your Mac**, with Open Vault…, the Files list and the choice of where pasted pictures go.
- **Settings › Connectors and Settings › Advanced**, with syncing to a server of your own and the log.
- **Actions**: the agent's conversations are in the panel's Agent tab.
- **Let my phone ask this Mac.**
- **The capture box on iPhone**: type into Save a link or a thought instead.
- **Raw editing**: every note opens with rich editing.
- **Share with agent, Copy link and Export in a note's ⋯ menu**: ask with ⌘K, and copy a note's text to take it elsewhere.
- **History**: Undo this turn, ⌘Z and Deleted take changes back.
- **Comments**: quote the passage in the note with your words under it.
- **Related and unlinked mentions**: search for a note's name instead.
- **Problems** in ⌘P.
- **Search and replace across the library**: ask the agent, or ⌥⌘F within one note.
- **Embedding another note**: `![[Note]]` comes in as a link.
- **A formula that reads a value in another note**: it now shows its own text, so put the value in the note that uses it.
- **Renaming a tag everywhere**: ask the agent.
- **Daily notes and templates**: ask the agent to start a note from one, or choose Date from the `/` menu.
- **Go to heading**: click a heading in the note's outline.
- **⌘T no longer moves to the title.**
- **⌥⌘0 and ⇧⌘0 no longer turn a line into text**: choose Turn into › Text from the block's menu.
- **The Keyboard shortcuts page and What's new**: each release's notes are on GitHub.
- **Run on an HTML block**: an HTML block shows its preview with its scripts off.
- **Check for Updates… in the Inteligir menu**: choose Check for updates in Settings › About, which also says when you're up to date.
- **The extension's Connect page**: the extension finds inteligir.com by itself, so sign in there and it saves to that account.
- **The `inteligir` command and `npx inteligir serve`**: use the connector.

### Fixed

- **The cursor stays where you just put it when the agent's edit or a save from another device lands in the note you have open**, where pressing End a moment before it landed could leave what you typed next where the cursor had been.
- **A list inside a list item stays nested after a paragraph of that item** when the note saves, in a quote, a toggle, a tab or a column too, where it moved out to the outer list and took the items after it along.
- **A tag you take out and put back in another spelling shows where it stood the moment you change it**, as your library keeps it, instead of at the end of the item's tags until your library answers.
- **A picture inside a link, such as a badge, comes in as the picture** in an imported note, a paste or what an assistant writes, where it came in as an empty link; a link that held only pictures is those pictures, without the link.
- **Editing a property in Info keeps its row where it was**, a text property of several lines is edited as its lines instead of being saved back on one, and an empty List property says Empty, not Add tag.
- **Add property closes as Info moves to another item**, so what you typed in it can't land on the wrong one, and its name stops at 1,000 characters as you type.
- **A change that doesn't go through puts back only its own items**: a pin, move, tag, delete, property or folder change you made just after it is no longer undone with it on screen until your library is read again.
- **A pin, move, tag or delete you make just after another stays on screen while the first one goes through**, instead of blinking off until it goes through too.
- **Undo this turn takes back a turn that changed more than 100 items in steps**, so a note you save or an item you move meanwhile goes through instead of waiting on it or failing as busy.
- **A pin, move, tag or delete stays on screen while it goes through when another device's change arrives meanwhile**, which then shows once yours has gone through, instead of blinking yours off.
- **inteligir.com's home page opens in a browser that can't draw 3D graphics**, without its spinning shape, where it showed an error in place of the whole page.
- **A search hit in ⌘P fits its row**: its title and the passage under it sit inside the highlight instead of spilling into the next hit.
- **A switch you drag across springs back when the change doesn't go through**, instead of resting on the wrong side, and the built-in agent's stays where you let it go while it switches.
- **A switch you flick the moment you press it switches**, where a quick flick from on to off went back unless you held it first.
- **The menu key opens a card's menu with its first item lit**, as a menu's button opened from the keyboard does, where it opened with nothing lit.
- **⌘A, Delete and a selected card's menu wait for the folder, tag, Deleted or kind you just chose to show its own items**, so a confirm never counts the grid you left.
- **A folder, tag or Deleted you just chose shows none of the kinds, the count or the "empty" of the one you left** while its own items are on their way, and a message to the agent sent then names no selection counted over a kind you just left.
- **Empty Deleted… stays offered while the grid is narrowed to a kind Deleted holds none of.**
- **A confirm and a notice count as the header does**: "Delete 8,512 items?", not "8512".
- **Leaving a note in your browser while its save is stuck asks within 5 seconds** whether to leave without saving, as your iPhone does, instead of Back or another item doing nothing until the connection answers.
- **A note nested deeper than an item holds is refused as that, not as too large**: the agent, a connected assistant and a link saved with a note are told to nest its lists and quotes fewer levels deep, instead of shortening it.
- **A PDF opened in your library shows the name you added it with**, and its viewer's download, or saving a picture or recording from its item, keeps that name instead of a string of letters and numbers.
- **On your iPhone, the sign-in form stays above the keyboard**, and Return moves to the next field, then signs in or creates the account.
- **A conversation with the agent on your iPhone opens on its newest message and keeps the reply in view as it's written**: scroll up to read back without it moving, and sending a message or scrolling back to the end follows it again.
- **Deleting an account with many files goes through the first time**: its files go from our cloud within a day after, a batch at a time.
- **Deleting your account ends the built-in agent's session of each conversation at once.**
- **What an assistant registered is forgotten a day after it registered or you last disconnected it, once no account has it connected**: one you disconnect connects again that day as it is; after that, if connecting it fails, remove the connector in your assistant and add it again.
- **An import of a folder of more than about a thousand files goes on to its end**, where it stopped partway, and choosing the same file again sends up none of the files your library already has; when you ask more of your library in a minute than it takes, the window, the apps and the extension wait the moment out rather than saying it can't be reached, as they do when you add files faster than it takes them or your library is busy with another change.
- **An import of notes written in Chinese, Japanese, Korean or emoji no longer stops partway**: a note too long to be one item is counted under "couldn't be read" and the rest come in.
- **inteligir.com's pages hold still as they load**: the text no longer jumps when the font arrives, the library's title bar stands before its items do, and a sign-in error no longer moves the form.
- **Password changed says what happened**: every device and browser that was signed in is signed out.
- **Enter at the start of a saved page's paragraph keeps your new line yours**: Read the page again no longer deletes it or repeats the paragraph.
- **PDFs preview in Chrome, Arc, Brave and Edge**, where they showed an empty box and a Download button.
- **A callout from the / menu takes what you type**, under its Note label, instead of the line above, and shows no raw `[!NOTE]`.
- **The / menu's Callout row names the callouts it makes**: Note, Tip, Important, Warning and Caution.
- **Turning a quote or callout into another block keeps each of its paragraphs**, where they ran together on one line; with the caret in one, Turn into names it, and Quote or Callout changes it instead of putting a second quote inside.
- **Enter on a link pasted into ⌘P saves it**, ahead of any items its words match.
- **Sign in stays busy until your library opens**, and Back no longer returns to the form you just sent.
- **The agent's reply stays on screen as it lands**: its text no longer blinks at the end of each message, and the conversation follows the reply as it is written until you scroll up.
- **A finished step in the agent's work no longer draws an empty bar**, and only a failed step opens to say why.
- **A message typed to the agent stays when you switch the panel to Info and back**, and Send stays held while a message is on its way, after switching the tab and back too.
- **A conversation that hits something it can't read ends with an error** instead of showing the agent working for good; start a new conversation to carry on.
- **The agent's edit of one line leaves the rest of the note as it was**: an underline or a picture's size beside a list that holds a code block or a picture is no longer dropped.
- **The agent reads a long item a part at a time**, so a long saved page with a picture in a list can be read.
- **A note that opens with a callout is titled and found by its words**, not `[!NOTE]`.
- **An item no longer shows twice in your iPhone's library** when the library changed as you scrolled.
- **On your iPhone, a date, link, equation, formula or callout label inside columns or tabs no longer opens an editor or menu that couldn't save.**
- **Every page prints light, even in the dark theme**: the site, the extension's pages and the phone's editor page, and the library's window no longer turns light behind the print dialog.
- **Underlined text stays underlined**, though an agent's edit to its paragraph writes it plain.
- **Tabs work inside toggles, columns, callouts, quotes and lists**, and end or start with any block.
- **Typing `md` in the `[[` picker matches titles alone.**
- **Typing `]]` after a title two items share leaves the words as text**, as `[[Title]]` in an assistant's writing or an import does, instead of linking one of them.
- **A `#tag` in a note longer than 1,000 characters stays text**, with no chip and no place in the sidebar, as a tag added in Info can be no longer.
- **An equation keeps the text on its `$$` line.**
- **An empty bullet keeps the list nested under it.**
- **A table cell keeps its second line and its bars.**
- **A link keeps its address through an import and an agent's edit**, punctuation at its end included.
- **A note that can't take edits can't be changed through its blocks either**: offline, full or in Deleted, a chart, canvas, HTML block, tab, table or formula takes no edit, and their editing buttons stay hidden until it can.
- **An item brought back from Deleted opens editable again**, by Undo, by Undo this turn after the agent deleted it, or by an import, instead of staying read-only under "This item is in Deleted".
- **A page saved or read just as its note first opens is saved** instead of failing.
- **A large file dropped or pasted in your browser or the Mac app leaves the window answering** while it gets ready to send, where the window froze first.
- **A file pasted or dropped into a note just as a change made elsewhere redraws it says it couldn't be added**, instead of vanishing; paste or drop it again.
- **Adding back a file you removed from your library a day ago lands the first time**, where adding it, pasting it into a note or importing a note holding it could fail with "isn't in your library anymore".
- **A file added while the library clears out another lands the first time**: an upload, a saved page's cover or an imported note's picture is no longer sent again or dropped because a different file was being removed just then.
- **Importing a zip of notes no longer stops on a note whose frontmatter names a YAML anchor that isn't there**: that note comes in with the block as text, as any block that isn't YAML does, and a long `title` or `site` line is cut between characters, never through an emoji.
- **An imported note whose frontmatter holds a date before 1970, a tag or key longer than 1,000 characters, or more aliases or tags than an item holds comes in** rather than counting under "couldn't be read": a `saved` before 1970 is the day you import, a `fetched` before 1970 and the tags and aliases the item can't hold stay properties, and what properties can't hold, such as a key that long, stays in a YAML block at the top of the note.
- **An imported note's `id` or `saved` that can't be read, and a key named `__proto__`, stay in the YAML block at the top of the note**, where they were dropped with no trace, and a property whose value names a `__proto__` key keeps it as written.
- **A folded heading stays folded when you rename it**, and a fold no longer jumps to another heading with the same words.
- **Leaving a note with the `/`, `[[` or `{{` menu open no longer leaves its character behind** in the note on your other devices.
- **A note waiting for a connection shows its outline beside its text** on your Mac and in your browser, as an open note does.
- **Enter in an open item's title keeps the cursor in the field**, and a title changed on another device no longer replaces the one you're typing.
- **A delete that stops partway still offers Undo**, which brings back the items that went to Deleted.
- **A dialog opened over another opens empty**: New folder, Rename folder, Save a link, Tag and Move to no longer carry what was typed in the first, and only one shows at a time.
- **The panel opens in a window narrower than 768px**: ⌘K, `]` and the open item's Info button open it as a sheet.
- **A heading picked in a note's outline, or a find match, comes into view at once when your system asks for reduced motion**, instead of gliding there.
- **A link field or Turn into menu open as a note stops taking edits closes**, offline or while the agent works in it, instead of coming back when the note takes edits again.
- **A link whose words changed under the open field keeps the address you typed** on your Mac and in your browser, as on your iPhone: select the words again and choose Link to apply it.
