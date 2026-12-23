# Privacy Policy

Effective as of December 23, 2026.

To view previous versions of this Privacy Policy, see its [history on
GitHub](https://github.com/kyh/inteligir/commits/main/docs/privacy.md).

**California Notice at Collection/State Privacy Rights Notice**: See the [State
privacy rights notice](#state-privacy-rights-notice) section below for important
information about your rights under applicable state privacy laws.

Kaiyu Hsu ("**Inteligir**," "**we**," "**us**" or "**our**") provides Inteligir,
a workspace of everything you save and write, kept in your account in our cloud
and shown by a Mac app, an iPhone app, a browser tab and a browser extension,
with a built-in AI agent that files and edits it with you. This Privacy Policy
describes how Inteligir processes personal information that we collect through
our digital or online properties or services that link to this Privacy Policy
(including, as applicable, our website at inteligir.com, our Mac app, our iPhone
app and our browser extension) and the other activities described in this
Privacy Policy (collectively, the "**Service**").

**Notice to European users**: Please see the [Notice to European
users](#notice-to-european-users) section below for additional information for
individuals located in the European Economic Area or United Kingdom (which we
refer to as "**Europe**", and "**European**" should be understood accordingly).

**Index**

- [Personal information we collect](#personal-information-we-collect)
- [Tracking & Other Technologies](#tracking--other-technologies)
- [How we use your personal information](#how-we-use-your-personal-information)
- [Retention](#retention)
- [How we share your personal
  information](#how-we-share-your-personal-information)
- [Your choices](#your-choices)
- [Other sites and services](#other-sites-and-services)
- [Security](#security)
- [International data transfer](#international-data-transfer)
- [Children](#children)
- [Changes to this Privacy Policy](#changes-to-this-privacy-policy)
- [How to contact us](#how-to-contact-us)
- [State privacy rights notice](#state-privacy-rights-notice)
- [Notice to European users](#notice-to-european-users)
- [Every address the app talks to](#every-address-the-app-talks-to)

## Personal information we collect

Your workspace, the notes you write and the links, pages and files you save, is
your account's, kept by our cloud: the part of the Service we run at
inteligir.com, on Vercel, with its database on Supabase. An account is required.
Each device you sign in on reads your workspace from our cloud, sends what you
change there and asks our cloud what your other devices changed. Your
conversations with the built-in agent are kept with your workspace, so every
device you sign in on shows them; what the agent reads to answer you goes to
Anthropic, which makes the model, and the agent searches the web and reads web
pages without asking you first. AI models made by OpenAI, Anthropic and Google
also read what you save, so that search can find it, until you turn AI reading
off; the agent has a switch of its own. A file or folder you publish can be read
by anyone who has its link (see [How we share your personal
information](#how-we-share-your-personal-information)).

**Information you provide to us.** Personal information you may provide to us
through the Service or otherwise includes:

- **Contact data**, such as your name and email address, which you give us when
  you create an account or write to us.
- **Profile data**, such as the email address you establish an account on the
  Service with, the invite code you redeemed, and the devices you sign in.
  Specifically:
  - **Account data**: your name, your email and the invite code you redeemed
    with your email beside it, kept by Better Auth, the sign-in software our
    cloud runs. There is no password: each sign-in, and deleting the account,
    asks for a six-digit code we email you through Resend. Our cloud keeps the
    code until it is used, three wrong tries, or five minutes pass.
  - **Claude sign-in**: if you sign in with your Claude account instead, Claude
    tells us your email address, your name and an identifier that is the same
    each time you sign in to us and different for each service you sign in to.
    We keep the identifier with your account to recognize you next time, along
    with the tokens Claude gives us for that sign-in. It signs in only an account
    that already uses that email.
  - **Sessions**: one per device you sign in, browser, Mac app and iPhone alike,
    holding a random token our cloud keeps to recognize that device, the IP
    address and user agent it signed in from (by which Settings › Account names
    it, such as Chrome on Mac) and when it was created, last used and expires. A
    sign-in lasts 60 days from its last use; an account keeps at most 20, a
    further sign-in ending the one used longest ago. The browser extension uses
    its browser's session.
- **Communications data** based on our exchanges with you, including when you
  contact us by email, open an issue on GitHub, or send us feedback through
  Apple's TestFlight while you test the iPhone app.
- **User-generated content and input data**, such as your notes, attachments,
  saved links, their text and covers, what you ask the agent and other content or
  information that you generate, transmit, or otherwise make available on the
  Service, as well as associated metadata. Metadata includes information on how,
  when, where and by whom a piece of content was collected and how that content
  has been formatted or edited. Metadata also includes information that users
  can add or can have added to their content, such as keywords, geographical or
  location information, and other similar data. Specifically:
  - Every change a device of yours makes to files and folders goes to your
    workspace in our cloud. A note saves a second after you stop typing in it,
    and every 5 seconds while you keep typing, as the changes our cloud doesn't
    have yet, which it merges with those of your other devices, the agent and
    any assistant you connected. Your other devices are told that your workspace
    changed, never what changed, and then ask our cloud for it.
  - A note keeps its earlier text, so you can go back to it: one version at most
    for every ten minutes of editing, the newest 100.
  - For seven days after a turn of the built-in agent ends, so Undo can take it
    back, your workspace keeps what that turn changed in each file's fields, the
    text of each note it edited as it stood before the turn's first edit there,
    and the reading of a link it saved, named for its conversation and turn,
    until you undo it. What you, an assistant or an import change is not kept
    for Undo.
  - Your workspace is reachable only with a sign-in to your own account and holds
    about 1 GB of files and notes' text. A full workspace still opens, downloads
    and lets you edit what it holds, but takes no new notes or files, and says
    so. A note holds about 1 MB; past that it stops saving until you shorten
    it, and says so. A file over 100 MB is never kept. We can read your workspace
    (see [Security](#security)).
- **Other data** not specifically listed here, which we will use as described in
  this Privacy Policy or as otherwise disclosed at the time of collection.

**Third-party sources.** We may combine personal information we receive from you
with personal information falling within one of the categories identified above
that we obtain from other sources, such as:

- **Service providers** that provide services on our behalf or help us operate
  the Service or our business, such as Apple, which, when you test the iPhone
  app through TestFlight, shares with us under its own terms the crash reports,
  feedback and screenshots you choose to send.
- **Anthropic**, when you sign in with your Claude account: your email address,
  your name and an identifier for your Claude account.

**Automatic data collection.** We and our service providers may automatically
log information about you, your computer or mobile device, and your interaction
over time with the Service, our communications and other online services, such
as:

- **Device data**, such as your IP address and your browser's user agent.
  Specifically:
  - **Each session** keeps the IP address and user agent it signed in from (see
    Sessions, above).
  - **Your IP address, to stop code guessing: the one record not tied to
    your account.** Before you sign in, your address is all our cloud knows of
    you, so it counts attempts per address (an IPv6 address shortened to its
    first 64 bits) to create an account, redeem an invite, sign in or use any
    other sign-in page but the session check, and for an assistant to register
    itself to connect. Each count holds the address, what it counts, a number
    and a time. Once you are signed in, counts are kept the same way under what
    the request carries, never an address: attempts to delete the account, and
    your devices' calls and file reads, under the session; the files your
    workspace takes in, under your account; and an assistant's calls, under the
    access you gave it.
  - **The app's version.** The phone app and the browser extension name
    themselves and their version on each request, so our cloud can refuse a
    version too old to work with it rather than answer it wrongly. Our cloud
    keeps no record of it.
  - **The Mac app's update check, to GitHub.** The Mac app asks GitHub's release
    feed whether a newer version exists each time its window opens your workspace
    and when you choose Check for updates in Settings › About; it downloads one
    only when you choose Download, and installs it when you choose Restart to
    update. GitHub sees your IP address, nothing about your workspace or your
    account.
  - **The phone's update check, to Expo.** Each time the phone app starts, it
    asks Expo's update service for newer app code, downloads it in the
    background and runs it from the next start. Expo sees your IP address, the
    app's build and a random id the app keeps for that install, nothing about
    your workspace or your account.
- **Online activity data**, limited to **a log of each request, kept by
  Vercel.** Vercel logs each request our cloud answers, the pages of our website
  included, such as the address asked for, the answer's status and the time, for
  us to diagnose failures with. An address holds nothing you wrote but what you
  put into your workspace's address yourself, such as a folder or the words
  after `find=`, and the name of a file you open or download in a browser tab or
  the Mac app, since the apps send what you write in a request's body; a file's
  address holds a fingerprint of its contents, which identifies that exact file.
  The address of a page you published holds its secret link, so the log shows
  when a published page was opened. Our cloud's error lines give that address or
  the name of what failed, with the opening of the error's message, which can
  quote what it was given.

For more information concerning our automatic collection of data, please see the
[Tracking & Other Technologies](#tracking--other-technologies) section below.

**Data about others.** Your workspace may hold personal information about other
people, and our cloud holds your workspace. Please do not share someone else's
personal information with us through the Service unless you have their
permission to do so.

## Tracking & Other Technologies

**Cookies and other technologies.** Some of our automatic data collection is
facilitated by cookies and other technologies. The Service uses only these:

- **Essential.** Our website sets one first-party cookie, Better Auth's session
  cookie, when you sign in or create an account there. It keeps you signed in
  for 60 days, renewed each day you use it, and signs in your workspace in a
  browser tab and the Mac app's window, which keeps it in the app's own web
  storage on your Mac. The iPhone app keeps a session cookie of its own in the
  iPhone's Keychain, for that iPhone alone and only while it is unlocked, and
  sends it only to our cloud. The browser extension keeps no cookie of its own:
  with the `cookies` permission for www.inteligir.com alone, it reads your
  browser's www.inteligir.com session cookie and sends it with each save.
- **Functionality / performance.** Our website keeps your choice of light or
  dark theme in your browser's local storage and never sends it to us; your
  workspace in a browser tab keeps its settings and layout there too, and the
  apps keep theirs on your device. The tab and the Mac app keep your account's
  id beside them, so what one account was viewing never opens for the next.
- **Analytics, advertising and social media.** We do not use analytics,
  advertising or social media cookies, or any similar technology, on our website
  or in the apps.

The apps also hold to these:

- **No telemetry.** The apps and the extension send none.
- **Nothing a file points at on the web loads when you open it**, on the Mac,
  the phone or in a browser tab: an image or embed at a web address is not
  fetched, so nobody learns you opened it. A link opens in your browser only
  when you follow it.
- **Saving a link: from our cloud, to that site.** A link that reaches your
  workspace without its page (pasted or saved on the Mac, in a browser tab or on
  the phone, saved by an assistant you connected or by the built-in agent,
  imported, refreshed, or sent by the browser extension as an address) is
  fetched once by our cloud, from Vercel's servers, for its title, site,
  description, readable text and the cover image it names. For YouTube, Vimeo,
  X, TikTok, Spotify and SoundCloud our cloud asks that site's own oEmbed
  address (with X's `dnt=true`), for any other page the oEmbed address the page
  names, and fetches the picture that answer names; for a YouTube video it may
  fetch the video's still picture from YouTube; for a link imported from
  Raindrop, the cover Raindrop recorded. Each request carries no cookies,
  sign-in or referrer, names inteligir in a Safari-compatible user agent with
  English as its language, and shows the site our cloud's address, never yours.
  Our cloud fetches only web addresses on their standard ports, by name: never
  an address written as numbers, and never a name that points into a private
  network, whether you saved it or a page redirected there. The page's text and
  cover picture land in your workspace; our cloud keeps no copy of the page
  itself.
- **The browser extension.** The Inteligir extension for Chrome, Arc, Brave,
  Edge and Vivaldi reads the page you are on only when you open it from the
  toolbar or its keyboard shortcut, or choose Save from the right-click menu. It
  acts signed in as the account you are signed in to on inteligir.com in that
  browser.
  - **Before you press Save**, while the card that asks for a folder is open, it
    sends the page's title, address and opening text to our cloud to suggest a
    folder, even if you then close the card without saving. Our cloud keeps none
    of it. While the built-in agent is on, an Anthropic model picks the folder
    (see [Chat and other artificial
    intelligence](#tracking--other-technologies), below). You can turn off the
    card in the extension's popup. Opening the extension then saves the page at
    once, with no suggestion first.
  - **When you save a page**, it reads the page as shown (its address, title and
    HTML without its scripts) and sends its text, the facts the page gives about
    itself and its cover picture, which it fetches from your browser without
    your cookies, to your workspace.
  - **It also tries to keep a full copy of a page you save for the first time**,
    as you saw it: its words, pictures, fonts and styles, in one file attached
    to the saved link. If you were signed in to the site, the copy holds what
    the site showed you, such as your name, your messages or your account's
    details. Your browser fetches the pictures, fonts and styles the copy needs
    from the sites they come from, as it does when you visit the page. Scripts,
    embedded frames, sound and video are left out. A page that is too large or
    too slow to copy is saved without one. You can delete the copy from the
    link.
  - **A screenshot** you take with it, of what shows, the whole page or an area,
    is uploaded as a picture of what was on the page, anything you had typed
    there included.

  Signing out there, or signing that browser out from Settings › Account, signs
  the extension out too. Beside the saves described below, it keeps only the
  account's email and a SHA-256 fingerprint of that sign-in's session cookie,
  which is not the cookie and signs nobody in, in its storage. Nothing you typed
  into the page goes with a page you save, in its text or its full copy: form
  fields, choices the page filled in for you and every box you type into, such
  as an email you are writing, are emptied first. A link or picture saved from
  the right-click menu, and a page the extension cannot read (the Web Store, a
  PDF, a page too large to read or send, or one with no text), go as an address,
  the page with its title, for our cloud to read as above. A page with no web
  address, such as the browser's own pages, is never saved: the extension says
  so and sends nothing. A picture a page drew itself is uploaded as a file of
  its own. A page or link you save is kept in the extension's browser storage
  before it is sent, as its address and title with the email of the account it
  was saved for, two ids our cloud knows it by and the time you saved it, and is
  removed once your workspace takes it. One made offline or signed out waits
  there and is sent, for our cloud to read, once you are online and signed in as
  that account. One your workspace refuses, a full workspace for one, stays
  there with the sentence your workspace refused it in, listed in the popup
  while you are signed in as that account, until you choose Try again or Let it
  go. One for an account that was deleted is dropped.

- **Sharing from your iPhone.** Sharing a page or a link to Inteligir saves its
  address, with the title the sharing app gave it and the words you shared,
  into your workspace; the phone fetches nothing from the site, and our cloud then
  reads the page as above, so a page only your own network reaches is not read.
  A link inside shared text is saved the same way, the words around it its note;
  other text is saved as you shared it.
- **Importing.** The file you import (a Raindrop CSV, a zip of notes, or a
  single Markdown, CSV or web page file) is read on your device, in the window
  you import from; only the files it holds and the files they name go to your
  workspace. Each imported link is then read as above.
- **Exporting.** Settings › Export writes every file in your workspace, with the
  files it holds, as a zip of Markdown files on your device, in the window you
  export from. It reads only your own workspace, signed in as you, and sends
  nothing anywhere: in Chrome and other Chromium browsers the zip is written
  straight into the file you choose, and in Safari, Firefox and the Mac app it
  is put together in the window's memory and saved to your downloads. We keep
  no copy of it.
- **Reminders.** A reminder you put on a date in a note is shown by your own
  device: the phone hands its text and the note's title to iOS, which shows it
  at its time, on the lock screen too if you let it, and a browser tab or the
  Mac app shows it while open. No notification passes through our cloud, Apple's
  or anyone else's.
- **Your voice.** Neither the Mac app nor the phone app ever opens the
  microphone. Dictation is your operating system's own (on a Mac, press fn
  twice; on the phone, the keyboard's microphone key) and types into the app
  like a keyboard; where that audio goes is Apple's to say, under its own
  settings and terms.
- **A phone photo.** The phone opens the camera only when you take a photo to
  add to your workspace, and receives from your photo library only the photo you
  pick. Only a copy reaches your workspace: at most 2048 pixels on its long side,
  saved again as a JPEG, or a PNG if it was one, named for when you added it,
  without its location or any other camera details. A picture you paste into a
  note's text is not saved again: it reaches your workspace as the file you
  pasted, with whatever details it carries.
- **The Mac app shows your workspace from our website**, keeping each file you
  opened in its web cache as a browser does; signing out empties that cache, in
  the app or the browser, and the page's settings stay. The app keeps no log.

**Chat and other artificial intelligence ("AI") technologies**, such as
Anthropic's Claude, which our cloud runs to operate the built-in agent you can
ask to read, file, draft and edit your workspace through the Service, the models
that read what you save for search and to fill properties in, and the assistant
you connect yourself, such as Claude or ChatGPT. Specifically:

- **The built-in agent runs in our cloud, on our account with Anthropic, not
  yours**: no device of yours talks to Anthropic, and you sign nothing in. What
  you ask it, the files you were looking at or selected, and what it reads of
  your workspace and the web to answer go to Anthropic through Vercel's AI
  Gateway (see [How we share your personal
  information](#how-we-share-your-personal-information)).
- **The built-in agent searches the web and reads web pages without asking you
  first**, when what you ask reaches past your workspace. The words it searches
  for go to Anthropic, which runs the search through the search providers it
  names among its subprocessors and hands back what it found. A
  page it reads is fetched by our cloud, from Vercel's servers: only an
  `https://` address on the public internet, never one inside a private
  network, whether the agent named it or a page redirected there, with no
  cookies, sign-in or referrer, showing the site our cloud's address, never
  yours, and the whole address the agent wrote. Each search and page read shows
  among the conversation's steps, with the opening of what it found. The agent
  writes those words and addresses itself, so what it reads can steer them (see
  [Security](#security)).
- **A routine** is a request you leave for the built-in agent to carry out at
  times you set. It runs then with nobody asking, and reads, sends and changes
  what it would if you had just asked.
- **AI models read what you save, so search can find it.** This happens on its
  own for every file, soon after you save or change it, while **AI reading** is
  on, as it is until you turn it off (see [Your choices](#your-choices)). It has
  its own switch, apart from the built-in agent's:
  - the first 8,000 characters of each file's text, a note's included, go to an
    OpenAI model, which answers with numbers standing for what the text is
    about. Our cloud keeps the numbers beside the file, to find files by meaning
    and show related ones. The words you search for go to the same model;
  - a picture goes to an Anthropic model, which writes out the words in it;
  - a recording, or a video you add as a file, up to 25 MB, goes to an OpenAI
    model, which writes out what is said in it;
  - for a YouTube link you save, the video's address goes to a Google model,
    which writes out what is said in it.

  Your workspace keeps the words with the file. A PDF's text is read by our own
  code, with no AI model.

- **Properties that fill themselves.** When you set a property to fill itself,
  each new or changed file it covers that has no value for it yet goes to an
  Anthropic model: its title, its address and up to 8,000 characters of text,
  with what you asked for. The text is the file's own first, then that of files
  attached to it, such as a saved page's article. It stops while the built-in
  agent is off.
- **Suggesting a folder in the browser extension.** While the extension's save
  card is open, the title, address and first 6,000 characters of what you are
  about to save go to an Anthropic model, with the names of your folders and
  your filing rules. It stops while the built-in agent is off.
- **An assistant you connect** on our consent page reads and changes your
  workspace through our cloud, and what it reads goes to its provider under the
  provider's own terms with you, as part of your conversation there.

For information concerning your choices with respect to the use of tracking
technologies, see the [Your choices](#your-choices) section below.

## How we use your personal information

We may use your personal information for the following purposes or as otherwise
described at the time of collection:

**Service delivery and operations.** We may use your personal information to:

- provide the Service;
- enable security features of the Service;
- establish and maintain your user profile on the Service;
- communicate with you about the Service, including by sending Service-related
  announcements, updates, security alerts, and support and administrative
  messages; and
- provide support for the Service, and respond to your requests, questions and
  feedback.

**Service personalization**, which may include using your personal information
to remember your selections and preferences as you navigate webpages.

**Compliance and protection.** We may use your personal information to:

- comply with applicable laws, lawful requests, and legal process, such as to
  respond to subpoenas, investigations or requests from government authorities;
- protect our, your or others' rights, privacy, safety or property (including by
  making and defending legal claims);
- audit our internal processes for compliance with legal and contractual
  requirements or our internal policies;
- enforce the terms and conditions that govern the Service; and
- prevent, identify, investigate and deter fraudulent, harmful, unauthorized,
  unethical or illegal activity, including cyberattacks and identity theft.

**Data sharing in the context of corporate events.** We may share certain
personal information in the context of actual or prospective corporate events.
For more information, see [How we share your personal
information](#how-we-share-your-personal-information), below.

**To create aggregated, de-identified and/or anonymized data.** We may create
aggregated, de-identified and/or anonymized data from your personal information
and other individuals whose personal information we collect. We make personal
information into de-identified and/or anonymized data by removing information
that makes the data identifiable to you and we will not attempt to reidentify
any such data. We may use this aggregated, de-identified and/or anonymized data
and share it with third parties for our lawful business purposes, including
analyzing and improving the Service and promoting our business.

**Further uses.** In some cases, we may use your personal information for
further uses, in which case we will ask for your consent to use your personal
information for those further purposes if they are not compatible with the
initial purpose for which information was collected.

## Retention

We generally retain personal information to fulfill the purposes for which we
collected it, including for the purposes of satisfying any legal, accounting, or
reporting requirements, establishing or defending legal claims, or for fraud
prevention purposes. To determine the appropriate retention period for personal
information, we may consider factors such as the amount, nature, and sensitivity
of the personal information, the potential risk of harm from unauthorized use or
disclosure of your personal information, the purposes for which we process your
personal information and whether we can achieve those purposes through other
means, and the applicable legal requirements.

When we no longer require the personal information we have collected about you,
we may either delete it, anonymize it, or isolate it from further processing.

Specifically, in our cloud:

- **Files** stay until deleted for good or the account is deleted. Deleting a
  file moves it to Deleted, and a folder goes there with everything in it;
  Delete forever removes its text, its earlier versions, what search kept of it
  and what Undo kept of it at once, and each of its files a day after no other
  file, and nothing Undo can still bring back, names it. Emptying Deleted, or
  Delete forever over more files than the window has shown, does the same in one
  request.
- **A note's earlier versions** stay with it until it is deleted for good, or
  until 100 newer ones replace them.
- **A published link** works until you stop publishing the file or folder,
  delete it for good or delete the account. It stops while the file is in
  Deleted, and works again if you restore it. Stopping deletes the link for
  good: publishing again makes a new one. A copy that a reader or their browser
  kept is beyond our reach.
- **What Undo keeps** of a turn of the built-in agent, a note's earlier text
  included, stays seven days after the turn ends, or until you undo it, which
  deletes it at once, and is deleted within about a day after that.
- **A conversation with the built-in agent**, its messages and its steps, is
  kept in our database until you delete it or the account.
- **The built-in agent's session of a conversation**, on Vercel, holds what the
  conversation carries (your messages, what the agent read, searched for and
  wrote, and any summary of its earlier part) while it lasts: until you delete
  the conversation, until seven days pass without a turn, or until your first
  message once the session is seven days old, which the conversation takes up
  in a new session. As a session ends, the agent asks Vercel to delete what it
  carried, and Vercel deletes what remains of it within 96 days; Vercel keeps a
  record of each of its runs (their ids, times, statuses, step names and
  attributes), without what was said, for up to a year. Deleting the account ends every session at once, and one our
  cloud can't reach then at a later try, made every 15 minutes.
- **What the built-in agent spent**, each turn, model call and web search with
  its cost, the conversation's id and the time, is kept 35 days, to hold your
  account to its daily allowance; deleting a conversation leaves it, and
  deleting the account deletes it.
- **A session** is deleted when that device signs out, when another device signs
  it out from Settings › Account, when the 20-session limit ends it, and, once it has lapsed 60 days after its last use, the next time it
  is presented; the rest go with the account.
- **Throttling counts** are keyed on an address, a session, an account or an
  assistant's access and filed under none of them, so deleting the account,
  ending a session or removing an assistant does not find them. A count over an
  hour old is deleted the next time a request to our sign-in service, from
  anyone, starts a fresh count; nothing clears them on a timer.
- **A sign-in code** is deleted when used, after three wrong tries, or when a
  new one is sent. An unused one stops working after five minutes and is
  deleted the next time anyone tries it; deleting the account does not look for
  it, and once the account is gone it signs nothing in.
- **An assistant you connected** keeps its access until you Disconnect it in
  Settings › Account › Connected assistants, which ends it at once, or until 30
  days after it last renewed it, which it does while it keeps using it: removing
  the connector in the assistant stops its requests, and its access lapses at
  those 30 days. Deleting the account ends every assistant's access at once. What an assistant registered (its name and
  addresses, never yours) is filed under no account, so deleting the account
  leaves it; it is deleted within the hour once a day has passed since it
  registered or was last disconnected and no account has it connected.
- **Vercel's request log** keeps each entry for up to 30 days. Its AI Gateway
  keeps nothing we send a model, or that a model answers, past the request, and
  its record of each request for the time Vercel sets, the providers each was
  routed to for 30 days.
- **Anthropic** deletes what the built-in agent sends it, and what it answers,
  within 30 days, and uses none of it to train its models; a request it flags
  under its usage policy it can keep for up to two years.
- **OpenAI** can keep what our cloud sends it, and what it answers, for up to 30
  days to watch for abuse, or longer where a law requires it, and uses none of
  it to train its models. **Google**'s model gets the YouTube address of a video
  you save and nothing else of yours. If the video is unlisted, that address is
  the link that opens it.

**Your phone.** Signed in, the phone keeps what it last read of your workspace,
so that still shows with no connection: the files, folders and conversations it
showed, a small picture for each card, and a picture, PDF or other file once you
open it. A page or text you share to Inteligir waits on the phone until your
workspace takes it; one the workspace refuses stays on the phone and says so.
With no connection you can still make notes and type in them, and move, rename,
delete and set properties on files: what you change waits on the phone and goes
to your workspace once you are back online. Typing in a note goes the next time
you open that note online. Adding a photo or a file needs a connection, and says
so.

It all lives in the app's own storage, out of the phone's iCloud backup: a phone
restored from a backup reads your workspace again, and a share it had not sent is
gone. The files you opened sit in the app's cache, which iOS may clear and never
backs up. The phone's sign-in is kept in the iPhone's Keychain for that iPhone
alone, so a backup restored onto another phone does not carry it, and the new
phone signs in again as a device of its own.

- **Signing out** on the phone erases all of it, the reminders handed to iOS
  included, and tells our cloud to end the phone's session. It asks first when
  shares, typing or changes haven't reached our cloud yet. A phone that signs out offline forgets its sign-in
  all the same; sign it out from Settings › Account on the Mac or at
  inteligir.com/workspace to end that session too.
- **Signing the phone out from another device**, or **deleting the account**,
  erases the same, without asking, the next time the phone opens or reaches our
  cloud and is refused. Until then it keeps what it holds.

**Your browser and the Mac app.** So that your typing outlives a lost connection
or a closed window, your workspace keeps the text of each note you opened there,
and each change still waiting for a connection, in that browser's or the app's
own storage. A change still waiting after 30 days can be dropped. Signing out
erases both, asking first when typing or changes haven't reached our cloud yet,
and so does the next time our cloud refuses that sign-in. Until
then, anyone who can use that browser or Mac as you can read them.

## How we share your personal information

We may share your personal information with the following parties (or as
otherwise described in this Privacy Policy, in other applicable notices, or at
the time of collection).

**Service providers.** Third parties that provide services on our behalf or help
us operate the Service or our business (such as hosting, information technology
and email delivery). Specifically:

- **Vercel** runs our cloud and our website, its code in Vercel's region in the
  eastern United States:
  - its servers answer every request, read the links and pages described above
    and keep the request log described above;
  - its Blob storage holds your files, under your account's own prefix, and
    takes each file's bytes straight from your device;
  - its Workflow service runs the built-in agent's session of each
    conversation, as [Retention](#retention) says;
  - its AI Gateway passes each request our cloud makes of an AI model to the
    company that runs that model, and keeps a record of each: the model, its
    tokens and searches, what it cost, and, for the built-in agent, the id of
    the agent's session it came from.
- **Supabase** runs our database, in the eastern United States: your account,
  sessions, the invite you redeemed, an unused sign-in code, the throttling
  counts, each assistant you connected (what it registered, with its name and
  the addresses it gave; its access, filed under your account with what you let
  it do; and its tokens, kept only as hashes), your workspace, its notes'
  earlier versions and what Undo keeps, what search keeps of each file, the
  links you published, each link waiting for our cloud to read it, your
  routines, your conversations with the built-in agent and what the agent spent.
  Its Realtime service also tells your devices that your workspace changed: each
  device keeps a connection open to it, so it sees that device's IP address, a
  secret name standing for your account, and a number that goes up with each
  change, never what changed.
- **Resend** delivers your sign-in codes.
- **The companies that run AI models for us**: Anthropic, OpenAI and Google.
  [Chat and other artificial intelligence](#tracking--other-technologies) says
  what each receives and when. Requests other than the built-in agent's own
  can also be answered by a copy of the same model that Amazon, Google or
  Microsoft hosts, whichever Vercel's AI Gateway picks, and that company then
  handles the request under its own terms.
- **Anthropic** answers the built-in agent for us, on our account, not yours.
  What you ask it, what you were looking at, everything it reads of your
  workspace to answer you (files, their text and folders), and the pages
  and search results it reads go to Anthropic in each request it makes, through
  Vercel's AI Gateway, under Anthropic's terms with us, each with a fingerprint
  of your account's id, not the id itself. Anthropic also runs the agent's web
  searches. When a conversation grows long, the agent asks Anthropic to
  summarize its earlier part, and sends the summary in place of what it
  summarizes.
- **GitHub** hosts the Mac app's releases and its update feed, and the issues
  you open there.
- **Expo** answers the iPhone app's update check.
- **Apple** delivers the iPhone app through TestFlight.
- **The email services** that receive and forward the email you send us.

**Third parties designated by you.** We may share your personal information with
third parties where you have instructed us or provided your consent to do so,
from our cloud:

- **Your workspace, to an assistant you connect.** When you allow Claude, ChatGPT
  or another assistant on our consent page, which names the assistant as it
  named itself and where its access is sent, our cloud answers its requests from
  your workspace: what it searches for and reads (files, their text and folders)
  goes to that assistant's provider under the provider's own terms, as
  part of your conversation there. What it writes lands in your workspace as a
  change named for it, which you can ask it to change back, and one you allowed
  only to read can change nothing. [Retention](#retention) says how its access
  ends.

- **What you publish, to anyone who has its link.** Publishing a note, file or
  folder gives it a secret link that anyone can open without signing in, however
  they came by it. It shows the file as it is now, so what you change later
  shows there too: its title, its text, its original file and its web address if
  it has one, with whatever location or camera details a picture carries.
  Pictures and files placed in a note's text show with it, and anyone with the
  link can open them. Files attached beside it, such as the full copy of a saved
  page, don't show. Publishing a folder publishes everything in it, and
  everything you put in it later. We ask search engines not to list these pages,
  and the link is not passed on to sites a reader goes to from them. A reader's
  request is logged as any other request is; we set no cookie for them. A
  picture in a note that sits at a web address loads from that site, which then
  sees the reader's IP address. The built-in agent, and an assistant you allowed
  to make changes, can publish too. We tell the built-in agent to ask you first.

**Professional advisors.** Professional advisors, such as lawyers, auditors,
bankers and insurers, in the course of the professional services that they
render to us.

**Authorities and others.** Law enforcement, government authorities, and private
parties, as we believe in good faith to be necessary or appropriate for the
Compliance and protection purposes described above.

**Business transferees.** We may disclose personal information in the context of
actual or prospective business transactions (_e.g.,_ investments in Inteligir,
financing of Inteligir, or the sale, transfer or merger of all or part of
Inteligir or its assets). For example, we may need to share certain personal
information with prospective counterparties and their advisers. We may also
disclose your personal information to an acquirer, successor, or assignee of
Inteligir as part of any merger, acquisition, sale of assets, or similar
transaction, and/or in the event of an insolvency, bankruptcy, or receivership
in which personal information is transferred to one or more third parties as one
of our business assets.

## Your choices

In this section, we describe the rights and choices available to all users.
Users who are located in certain U.S. states and Europe can find additional
information about their rights below.

**Access or update your information.** If you have registered for an account
with us through the Service, you may review and update certain account
information by logging into the account. Settings › Account, in the Mac app or
in your workspace at inteligir.com/workspace, shows the account it is signed in to
and every device signed in to it, named from the browser or app it signed in
with, with when each was last used. To change anything else, such as your name or email address,
contact us. Settings › Export saves a copy of your whole workspace on your
device, as Markdown files and the files your files hold, which Settings ›
Import, or any app that reads Markdown, can read back.

**Privacy settings.** Signing a device out of your account (Settings › Account)
ends its access, and on the phone deletes what it kept of your workspace.
Turning off Settings › Agent › Built-in agent stops its running turns and starts
no more, routines included, and stops filling properties and suggesting folders,
so nothing more of your workspace goes to Anthropic or the web through those
until you turn it on again. Turning off AI reading, in Settings › Agent or the
phone's workspace menu, stops the models that read what you save for search:
from then on no file's text, picture, recording or video address, and no words
you search for, go to them. Search then matches words only. What they wrote
before stays in your workspace, and turning it on again sends them what they
passed over. To send nothing of your workspace to an AI model, turn both off and
disconnect any assistant you connected. Stop publishing, in a file's Info panel
or its More menu on the phone, takes its link down at once.

**Cookies and other technologies.** Most browsers let you remove or reject
cookies, and clear what a website keeps in web storage, in their settings. If
you block our website's session cookie, you cannot sign in to its account pages
or your workspace there, and the browser extension, which uses that cookie, is
signed out with it; the Mac app and the iPhone app keep their own. If you clear
our website's web storage, it forgets your theme and follows your device's, and
your workspace in a browser tab forgets its settings and layout, the notes it
kept for when you are offline, and any change still waiting for a connection.

**Do Not Track.** Some Internet browsers may be configured to send "Do Not
Track" signals to the online services that you visit. We currently do not
respond to "Do Not Track" signals because the Service does not track you across
other websites.

**Declining to provide information.** We need to collect personal information to
provide certain services. If you do not provide the information we identify as
required or mandatory, we may not be able to provide those services. The
Service needs an account: your workspace is your account's.

**Delete your content or close your account.** You can choose to delete certain
content through your account: deleting a file moves it to Deleted, a folder with
everything in it, and emptying Deleted or Delete forever removes it, with its
earlier versions and what Undo kept of it (see [Retention](#retention)).
Deleting a conversation with the built-in agent deletes it from our database and
every device and ends the agent's session of it, stopping it if it is still
running; what its turns spent and what Undo keeps of them lapse as
[Retention](#retention) says.

To delete everything our cloud holds for you, delete your account: Settings ›
Account › Delete account…, on any Mac or browser tab signed in to it. It
emails you a code and asks for it, and our cloud checks it before it deletes
anything, so a device's sign-in alone cannot end the account; if you lost your Mac, sign in
on any other and delete from there. The device you delete from is signed out,
and every other device is refused at its next request. You can also ask us to
close your account by writing to kai@kyh.io from the account's email address.

Deleting the account first removes your email from the invite you redeemed,
which stays used. It then deletes, at once, your account, your sessions,
everything in your workspace (every file, its text, its earlier versions, its
published link and what Undo keeps), your conversations with the built-in agent
and what it spent, and every assistant's access with its tokens. If any step
fails, the account stays and you can delete it again. Then it ends the agent's
session of each conversation, at once or at a later try, keeping only the
session's, the conversation's and the account's ids until it has. Your files go
from our file store within a day after, a batch at a time, and nothing can read
them once the account is gone. Each of your devices erases its copy the next
time our cloud refuses it. The throttling counts, an unused sign-in code, what
an assistant registered and Vercel's request log lapse as
[Retention](#retention) says.

## Other sites and services

The Service may contain links to websites, mobile applications, and other online
services operated by third parties. In addition, our content may be integrated
into web pages or other online services that are not associated with us. These
links and integrations are not an endorsement of, or representation that we are
affiliated with, any third party. We do not control websites, mobile
applications or online services operated by third parties, and we are not
responsible for their actions. We encourage you to read the privacy policies of
the other websites, mobile applications and online services you use.

## Security

We employ technical, organizational and physical safeguards designed to protect
the personal information we collect. However, security risk is inherent in all
internet and information technologies and we cannot guarantee the security of
your personal information.

What our cloud keeps for your account is filed under your account in storage
every account shares: database rows that name your account, your files under
your account's own prefix, and the agent's session of each conversation. A few
things are not filed that way: the throttling counts, an unused sign-in code,
what an assistant registered, and Vercel's records of each request, of each
call the built-in agent makes and of each run of its sessions. Each session is a random token our cloud keeps as it is,
to recognize that device; and the apps talk to our cloud over HTTPS. Supabase
encrypts the database and its backups, and Vercel Blob your files, at rest,
with AES-256.

These are the edges of that protection, stated plainly:

- **We can read what our cloud holds.** There is no end-to-end encryption.
  Don't keep in your workspace what you wouldn't store in a hosted notes app.
- **What the built-in agent reads can steer it.** It searches and reads the web
  without asking you first, so a saved page, a search result or a page it reads
  can tell it to fetch an address that carries words from your workspace to
  whoever runs that site, or to publish a file.
- **A published link is the only lock on what it opens.** Anyone it is passed on
  to can read the page until you stop publishing.
- **A page you save with the browser extension is kept as you saw it**, so a
  page only you can see, such as a bank statement or a message, is in your
  workspace from then on.
- **A lost phone holds what it last read of your workspace**, behind its
  passcode. Signing it out from Settings › Account erases that the next time it
  goes online; a phone that never does keeps it.
- **Deleting a file does not delete it at once**: it waits in Deleted, and what
  Undo keeps of its changes stays seven days, unless you delete it for good or
  delete the account first.
- **An image or file you paste, drop or save is kept as the file it was**, on
  every device, with any location or camera details it carries; only a photo the
  phone's photo button adds is saved again without them.
- **A device signed out from Settings › Account stops at its next request**, but
  signing it out cannot reach a response already on its way, such as a
  conversation it is following, for up to five minutes.
- **Signing out on a device ends its session only if our cloud hears it.** A
  browser tab or the Mac waits for a connection to sign out; the phone goes on
  without one. A session no sign-out reached stays listed, and works for
  whoever holds it, until another device signs it out from Settings › Account,
  the 20-session limit retires it or it lapses 60 days after its last use. The
  browser extension has no sign-out of its own: signing out of inteligir.com in
  that browser signs it out.

## International data transfer

We are based in the United States and may use service providers that operate in
other countries. Your personal information may be transferred to the United
States or other locations where privacy laws may not be as protective as those
in your state, province, or country.

Users in Europe should read the important information provided below about
transfer of personal information outside of Europe.

## Children

The Service is not intended for use by anyone under 18 years of age. If you are
a parent or guardian of a child from whom you believe we have collected personal
information in a manner prohibited by law, please contact us. If we learn that
we have collected personal information through the Service from a child without
the consent of the child's parent or guardian as required by law, we will comply
with applicable legal requirements to delete the information.

## Changes to this Privacy Policy

We reserve the right to modify this Privacy Policy at any time. If we make
material changes to this Privacy Policy, we will notify you by updating the date
of this Privacy Policy and posting it on the Service or other appropriate means.
Any modifications to this Privacy Policy will be effective upon our posting the
modified version (or as otherwise indicated at the time of posting). In all
cases, your use of the Service after the effective date of any modified Privacy
Policy indicates your acknowledging that the modified Privacy Policy applies to
your interactions with the Service and our business.

## How to contact us

If you have questions about our practices or if you would like to exercise any
privacy related right that may be available to you, please contact us via one of
the methods listed below.

- **Email**: kai@kyh.io

For a question that involves no personal information, such as a bug report, you
can also open an issue on [GitHub](https://github.com/kyh/inteligir/issues).
Issues are public, so please leave the contents of your workspace out of them.

## State privacy rights notice

Except as otherwise provided, this section applies to residents of U.S. states
to the extent they have privacy laws applicable to us that grant their residents
the rights described below (collectively the "**State Privacy Laws**").

This section describes how we collect, use, and share Personal Information of
residents of these states and the rights these users may have with respect to
their Personal Information. Please note that not all rights listed below may be
afforded to all users and that if you are not a resident of one of these states
listed above, you may not be able to exercise these rights. In addition, **we
may not be able to process your request if you do not provide us with sufficient
detail to allow us to confirm your identity or understand and respond to it. To
confirm your identity, we will ask you to send your request from, or confirm it
from, the email address associated with your account.**

For purposes of this section, the term "**Personal Information**" has the
meaning given to "personal data", "personal information" or other similar terms
and "**Sensitive Personal Information**" has the meaning given to "sensitive
personal information," "sensitive data", or other similar terms in the State
Privacy Laws, except that in neither case does such term include information
exempted from the scope of the State Privacy Laws.

**Your privacy rights.** The State Privacy Laws may provide residents with some
or all of the rights listed below. However, these rights are not absolute and
some State Privacy Laws do not provide these rights to their residents.
Therefore, we may decline your request in certain cases as permitted by law.

- **Information.** You can request the following information about how we have
  collected and used your Personal Information:
  - The categories of Personal Information that we have collected.
  - The categories of sources from which we collected Personal Information.
  - The business or commercial purpose for collecting and/or selling Personal
    Information.
  - The categories of third parties with which we share Personal Information.
  - The categories of Personal Information that we sold or disclosed for a
    business purpose.
  - The categories of third parties to whom the Personal Information was sold or
    disclosed for a business purpose.
- **Access.** You can request a copy of the Personal Information that we have
  collected about you.
- **Appeal.** You can appeal our denial of any request validly submitted.
- **Correction.** You can ask us to correct inaccurate Personal Information that
  we have collected about you.
- **Deletion.** You can ask us to delete the Personal Information that we have
  collected from you.
- **Opt-out.**
  - **Opt-out of certain processing for targeted advertising purposes.** We do
    not process your personal information for targeted advertising purposes.
  - **Opt-out of or appeal profiling/automated decision making.** We do not use
    your Personal Information to engage in profiling or to perform automated
    decision-making that results in significant financial impacts, significant
    impacts on housing, education, employment, health care, or criminal justice,
    or similarly significant impacts.
  - **Opt-out of other sales of personal data.** We do not sell your Personal
    Information within the meaning of State Privacy Laws.
- **Consumers under 16.** We do not have actual knowledge that we collect, sell
  or share the personal information of consumers under 16 years of age.
- **Sensitive Personal Information.** While we process certain categories of
  Sensitive Personal Information as described in this Privacy Policy, such as
  the login credentials for your account, we do not process Sensitive Personal
  Information for the purpose of inferring characteristics about consumers under
  the CCPA.
- **Nondiscrimination.** You are entitled to exercise the rights described above
  free from discrimination as prohibited by the State Privacy Laws.

**Exercising your right to opt-out of the "sale" or "sharing" of your Personal
Information.** We do not sell your Personal Information or "share" it for
cross-context behavioral advertising, as the State Privacy Laws define those
terms, so there is nothing to opt out of. If that ever changes, we will update
this Privacy Policy first, offer a way to opt out, and honor Global Privacy
Control ("GPC") signals as valid opt-out requests, as required by applicable
law.

**Exercising other state privacy rights.** You may submit requests to exercise
any of the other state privacy rights listed above via email to kai@kyh.io.

**Verification of Identity; Authorized agents.** We may need to verify your
identity in order to process your information, access, appeal, correction, or
deletion requests and reserve the right to confirm your residency. To verify
your identity, we may require government identification, a declaration under
penalty of perjury, or other information, where permitted by law.

Under some State Privacy Laws, you may enable an authorized agent to make a
request on your behalf. However, we may need to verify your authorized agent's
identity and authority to act on your behalf. We may require a copy of a valid
power of attorney given to your authorized agent pursuant to applicable law. If
you have not provided your agent with such a power of attorney, we may ask you
to take additional steps permitted by law to verify that your request is
authorized, such as by providing your agent with written and signed permission
to exercise your State Privacy Laws rights on your behalf, the information we
request to verify your identity, and confirmation that you have given the
authorized agent permission to submit the request.

**Information practices.** The following describes our practices currently and
during the past 12 months:

- **Sources and purposes.** We collect all categories of personal information
  from the sources and use them for the business/commercial purposes described
  above in the Privacy Policy.
- **Retention.** The criteria for deciding how long to retain personal
  information is generally based on whether such period is sufficient to fulfill
  the purposes for which we collected it as described in this notice, including
  complying with our legal obligations.
- **Deidentification.** We do not attempt to reidentify deidentified information
  derived from personal information, except for the purpose of testing whether
  our deidentification processes comply with applicable law.

**Personal information that we collect, use and disclose.** We have summarized
the Personal Information we collect, the purposes for which we collect it and
the third parties to whom we may disclose it by reference below to both the
categories defined in the "[Personal information we
collect](#personal-information-we-collect)" section of this Privacy Policy above
and the categories of Personal Information specified in the CCPA (Cal. Civ. Code
§1798.140). This chart describes our practices currently and during the 12
months preceding the effective date of this Privacy Policy. Information you
voluntarily provide to us, such as in free-form webforms, may contain other
categories of personal information not described below.

| Personal Information ("PI") we collect | CCPA statutory category                                                                                                                            | Purposes                                                                                                    | Categories of third parties to whom we "disclose" PI for a business purpose                                             | Categories of third parties to whom we "sell" or "share" PI |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| Contact data                           | Identifiers; California Customer Records                                                                                                           | Service delivery and operations; Compliance and protection; Data sharing in the context of corporate events | Service providers; Professional advisors; Authorities and others; Business transferees                                  | None                                                        |
| Profile data                           | Identifiers; California Customer Records; Sensitive personal information (your account's login credentials)                                        | Service delivery and operations; Compliance and protection; Data sharing in the context of corporate events | Service providers; Professional advisors; Authorities and others; Business transferees                                  | None                                                        |
| Communications data                    | Identifiers; California Customer Records; Audio, electronic, visual or similar information (screenshots you send)                                  | Service delivery and operations; Compliance and protection; Data sharing in the context of corporate events | Service providers; Professional advisors; Authorities and others; Business transferees                                  | None                                                        |
| User-generated content and input data  | Any category the content you create holds, such as Identifiers and Audio, electronic, visual or similar information (photos and other attachments) | Service delivery and operations; Compliance and protection; Data sharing in the context of corporate events | Service providers; Third parties designated by you; Professional advisors; Authorities and others; Business transferees | None                                                        |
| Data from service providers            | Identifiers; Internet or other electronic network activity information; Audio, electronic, visual or similar information (screenshots you send)    | Service delivery and operations; Compliance and protection                                                  | Service providers; Professional advisors; Authorities and others; Business transferees                                  | None                                                        |
| Device data                            | Identifiers; Internet or other electronic network activity information                                                                             | Service delivery and operations; Service personalization; Compliance and protection                         | Service providers; Professional advisors; Authorities and others; Business transferees                                  | None                                                        |
| Online activity data                   | Internet or other electronic network activity information                                                                                          | Service delivery and operations; Compliance and protection                                                  | Service providers; Professional advisors; Authorities and others; Business transferees                                  | None                                                        |

**Additional information for California residents.**

**Shine the light law.** Under California's Shine the Light law (California
Civil Code Section 1798.83), California residents may ask companies with whom
they have formed a business relationship primarily for personal, family or
household purposes to provide the names of third parties to which they have
disclosed certain personal information (as defined under the Shine the Light
law) during the preceding calendar year for their own direct marketing purposes,
and the categories of personal information disclosed. We do not disclose
personal information to third parties for their own direct marketing purposes.
You may send us requests for this information to kai@kyh.io. In your request,
you must include the statement "Shine the Light Request," and provide your first
and last name and mailing address and certify that you are a California
resident. We reserve the right to require additional information to confirm your
identity and California residency. Please note that we will not accept requests
via telephone, mail, or facsimile, and we are not responsible for notices that
are not labeled or sent properly, or that do not have complete information.

**Additional information for Nevada residents.** Nevada residents have the right
to opt-out of the sale of certain personal information for monetary
consideration. While we do not currently engage in such sales, if you are a
Nevada resident and would like to make a request to opt out of any potential
future sales, please email kai@kyh.io.

**Contact Us.** If you have questions or concerns about our privacy policies or
information practices, please contact us using the contact details set forth in
the [How to contact us](#how-to-contact-us) section above.

## Notice to European users

### General

**Where this Notice to European users applies.** The information provided in
this "Notice to European users" section applies only to individuals in the
United Kingdom and the European Economic Area (i.e., "Europe" as defined at the
top of this Privacy Policy).

**Personal information.** References to "personal information" in this Privacy
Policy should be understood to include a reference to "personal data" (as
defined in the GDPR) - i.e., information about individuals from which they are
either directly identified or can be identified.

**Controller.** Kaiyu Hsu, who provides Inteligir, is the controller in respect
of the processing of your personal information covered by this Privacy Policy
for purposes of European data protection legislation (i.e., the EU GDPR and the
so-called 'UK GDPR' (as and where applicable, the "**GDPR**")). See the '[How to
contact us](#how-to-contact-us)' section above for our contact details.

### Our legal bases for processing

In respect of each of the purposes for which we use your personal information,
the GDPR requires us to ensure that we have a "legal basis" for that use.

Our legal bases for processing your personal information described in this
Privacy Policy are listed below.

- Where we need to perform a contract, we are about to enter into or have
  entered into with you ("**Contractual Necessity**").
- Where it is necessary for our legitimate interests and your interests and
  fundamental rights do not override those interests ("**Legitimate
  Interests**"). More detail about the specific legitimate interests pursued in
  respect of each Purpose we use your personal information for is set out in the
  table below.
- Where we need to comply with a legal or regulatory obligation ("**Compliance
  with Law**").
- Where we have your specific consent to carry out the processing for the
  Purpose in question ("**Consent**").

We have set out below, in a table format, the legal bases we rely on in respect
of the relevant Purposes for which we use your personal information - for more
information on these Purposes and the data types involved, see '[How we use your
personal information](#how-we-use-your-personal-information)'.

| Purpose                                                    | Categories of personal information involved                                                                                      | Legal basis                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Service delivery and operations                            | Contact data; Profile data; Communications data; User-generated content and input data; Data from service providers; Device data | Contractual Necessity.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Security                                                   | Contact data; Profile data; Device data; Online activity data                                                                    | Compliance with Law. Legitimate Interests. We have a legitimate interest in ensuring the ongoing security and proper operation of our Service and associated IT services, systems, and networks.                                                                                                                                                                                                                                                                                                                |
| Service personalization                                    | Device data                                                                                                                      | Legitimate Interests. We have a legitimate interest in providing you with a good service, which is personalised to you and that remembers your selections and preferences.                                                                                                                                                                                                                                                                                                                                      |
| Compliance and protection                                  | Any and all data types relevant in the circumstances                                                                             | Compliance with Law. Legitimate Interests. Where Compliance with Law is not applicable, we and any relevant third parties have a legitimate interest in participating in, supporting, and following legal process and requests, including through co-operation with authorities. We and any relevant third parties may also have a legitimate interest of ensuring the protection, maintenance, and enforcement of our and their rights, property, and/or safety.                                               |
| Data sharing in the context of corporate events            | Any and all data types relevant in the circumstances                                                                             | Legitimate Interests. We and any relevant third parties have a legitimate interest in providing information to relevant third parties who are involved in an actual or prospective corporate event (including to enable them to investigate - and, where relevant, to continue to operate - all or relevant part(s) of our operations). However, we would always look to take steps to minimize the amount and sensitivity of any personal information shared in these contexts where possible and appropriate. |
| To create aggregated, de-identified and/or anonymized data | Any and all data types relevant in the circumstances                                                                             | Legitimate Interests. We have legitimate interest, and believe it is also in your interests, that we are able to take steps to ensure that our Services operate as intended.                                                                                                                                                                                                                                                                                                                                    |
| Further uses                                               | Any and all data types relevant in the circumstances                                                                             | The original legal basis relied upon, if the relevant further use is compatible with the initial purpose for which the Personal Information was collected. Consent, if the relevant further use is not compatible with the initial purpose for which the personal information was collected.                                                                                                                                                                                                                    |

### Retention

We retain personal information for as long as necessary to fulfil the purposes
for which we collected it, including for the purposes of satisfying any legal,
accounting, or reporting requirements, establishing or defending legal claims,
or for Compliance and protection purposes.

To determine the appropriate retention period for personal information, we
consider the amount, nature, and sensitivity of the personal information, the
potential risk of harm from unauthorized use or disclosure of your personal
information, the purposes for which we process your personal information and
whether we can achieve those purposes through other means, and the applicable
legal requirements.

When we no longer require the personal information we have collected about you,
we will either delete or anonymize it or, if this is not possible (for example,
because your personal information has been stored in backup archives), then we
will securely store your personal information and isolate it from any further
processing until deletion is possible. If we anonymize your personal information
(so that it can no longer be associated with you), we may use this information
indefinitely without further notice to you.

### Other info

**No sensitive personal information.** We do not ask you for any sensitive
personal information (e.g., social security numbers, information related to
racial or ethnic origin, political opinions, religion or other beliefs, health,
biometrics or genetic characteristics, criminal background or trade union
membership). Your workspace and conversations are yours to write, and if you choose
to include sensitive personal information in content you create and sync through
the Service, you consent to our processing it in accordance with this Privacy
Policy solely to provide the Service to you. If you do not consent, do not
include it in what you sync.

**No Automated Decision-Making and Profiling.** As part of the Service, we do
not engage in automated decision-making and/or profiling, which produces legal
or similarly significant effects.

### Your rights

**General.** European data protection laws give you certain rights regarding
your personal information. If you are located in Europe, you may ask us to take
the following actions in relation to your personal information that we hold:

- **Access.** Provide you with information about our processing of your personal
  information and give you access to your personal information.
- **Correct.** Update or correct inaccuracies in your personal information.
- **Delete.** Delete your personal information where there is no good reason for
  us continuing to process it - you also have the right to ask us to delete or
  remove your personal information where you have exercised your right to object
  to processing (see below).
- **Transfer.** Transfer a machine-readable copy of your personal information to
  you or a third party of your choice.
- **Restrict.** Restrict the processing of your personal information, for
  example if you want us to establish its accuracy or the reason for processing
  it.
- **Object.** Object to our processing of your personal information where we are
  relying on Legitimate Interests - you also have the right to object where we
  are processing your personal information for direct marketing purposes.
- **Withdraw Consent.** When we use your personal information based on your
  consent, you have the right to withdraw that consent at any time.

**Exercising These Rights.** You may submit these requests by email to
kai@kyh.io. We may request specific information from you to help us confirm your
identity and process your request. Whether or not we are required to fulfill any
request you make will depend on a number of factors (e.g., why and how we are
processing your personal information), if we reject any request you may make
(whether in whole or in part) we will let you know our grounds for doing so at
the time, subject to any legal restrictions.

**Your Right to Lodge a Complaint with your Supervisory Authority.** In addition
to your rights outlined above, if you are not satisfied with our response to a
request you make, or how we process your personal information, you can make a
complaint to the data protection regulator in your habitual place of residence.

- For users in the European Economic Area - the contact information for the data
  protection regulator in your place of residence can be found here:
  https://www.edpb.europa.eu/about-edpb/our-members_en
- For users in the UK - the contact information for the UK data protection
  regulator is below: The Information Commissioner's Office, Water Lane,
  Wycliffe House, Wilmslow – Cheshire SK9 5AF, Tel. +44 303 123 1113, Website:
  https://ico.org.uk/make-a-complaint/

### Data Processing outside Europe

We are based in the U.S. and many of our service providers, advisers or other
recipients of data are also based in the U.S. This means that, if you use the
Service, your personal information will necessarily be accessed and processed in
the U.S. It may also be provided to recipients in other countries outside
Europe.

It is important to note that the U.S. is not the subject of a general 'adequacy
decision' under the GDPR – the EU-U.S. Data Privacy Framework and its UK
Extension cover only organizations certified under them, and we are not
certified. Basically, this means that the U.S. legal regime is not considered by
relevant European bodies to provide an adequate level of protection for personal
information transferred to us, which is equivalent to that provided by relevant
European laws.

Where we share your personal information with third parties who are based
outside Europe, we try to ensure a similar degree of protection is afforded to
it by making sure one of the following mechanisms is implemented:

- **Transfers to territories with an adequacy decision.** We may transfer your
  personal information to countries or territories whose laws have been deemed
  to provide an adequate level of protection for personal information by the
  European Commission or UK Government (as and where applicable) (from time to
  time).
- **Transfers to territories without an adequacy decision.** We may transfer
  your personal information to countries or territories whose laws have not been
  deemed to provide such an adequate level of protection (e.g., the U.S., see
  above). However, in these cases:
  - we may use specific appropriate safeguards, which are designed to give
    personal information effectively the same protection it has in Europe - for
    example, standard-form contracts approved by relevant authorities for this
    purpose; or
  - in limited circumstances, we may rely on an exception, or 'derogation',
    which permits us to transfer your personal information to such country
    despite the absence of an 'adequacy decision' or 'appropriate safeguards' -
    for example, reliance on your explicit consent to that transfer.

You may contact us if you want further information on the specific mechanism
used by us when transferring your personal information out of Europe. You may
have the right to receive a copy of the appropriate safeguards under which your
personal information is transferred by contacting us at kai@kyh.io.

## Every address the app talks to

Every call the Mac app, the phone, the browser extension, your workspace in a
browser tab and our website's account pages make goes to one origin,
`https://www.inteligir.com`, over HTTPS, but for a file's bytes on their way in,
and is one of these:

- **Signing in and out, sessions and sign-in codes**, which Better Auth
  answers, and **creating an account**, which an invite code admits.
- **Reading and changing your workspace and your account** (your devices, your
  connected assistants, the built-in agent, deleting the account), each one
  request, its contents in its body and never its address, made with your
  device's session. A window or app asks what changed when Supabase tells it
  your workspace did (see below), every minute while in front, and when you come
  back to it.
- **A conversation with the built-in agent, followed** as one response that
  carries the agent's work as it happens and ends within five minutes, when the
  device asks again from where it left off.
- **Your files**, each read back by a fingerprint of its contents, never its
  name, and sent once: our cloud names an upload address at Vercel's Blob
  storage (`https://vercel.com/api/blob/`), good for an hour and for that
  file's size and type alone, holding your account's id and the file's
  fingerprint; the device sends the bytes there with no cookie or sign-in, and
  a file whose contents do not match its fingerprint is not kept.

The apps call nothing else there. A page you published is read from there too,
at an address under `/p/`, by whoever opens its link. Everything else the app
reaches is someone else's: **Vercel's Blob storage** for a file's bytes, as
above, **Supabase's Realtime service**, over one open connection from each
window or app that shows your workspace, to hear that it changed, **GitHub's
release feed** and **Expo's update service**, for the update checks described
above, and **the sites you save**, from our cloud for a link your workspace
holds unread (with the covers they name, the cover a Raindrop import recorded,
and the oEmbed addresses above) and from the browser the extension runs in for
the cover picture of a page it saves and what its full copy holds. From our
cloud, too, the built-in agent's searches go to Anthropic and its page reads to
the sites it reads, and what AI models read goes to **Vercel's AI Gateway**,
which passes it on as [How we share your personal
information](#how-we-share-your-personal-information) says.

---

This template was prepared and made publicly available by General Legal, PC
("General Legal"). It is provided for general reference purposes only and does
not constitute, and should not be construed as, legal advice, or an endorsement
or review of any particular transaction in which it is used. Use of this
template does not create an attorney-client relationship with General Legal.
General Legal has not reviewed, and takes no position on, any modifications made
to this document or the deal terms it is used to document.
