# inteligir Items

The workspace is everything the person saved and wrote, and every item in it has one shape: fields
plus a body of text. A saved link's fields say where it points and what the page is, and its text
holds the person's note and the page's readable text; an image, a PDF or any other file is an item
whose fields name the original; a note the person writes is an item too. One shape is what lets
search, every device and you work on every item alike.

## Kinds And Fields

An item's `kind` is `note`, `link`, `video`, `audio`, `image`, `pdf` or `file`. `read_item` answers
its fields; the ones you change, you change with `organize_items`, and the rest are the workspace's.

| Field         | What it is                                          | Who changes it             |
| ------------- | --------------------------------------------------- | -------------------------- |
| `title`       | What the item is called                             | you, with `organize_items` |
| `parentId`    | The folder, list or note it is filed under, or none | you, with `organize_items` |
| `pinned`      | Kept first                                          | you, with `organize_items` |
| `kind`        | What the item is                                    | the save and the page read |
| `url`         | Where a saved link points, as it was saved          | the save, once             |
| `site`        | The publisher's name                                | the page read              |
| `author`      | Who wrote the page                                  | the page read              |
| `published`   | When the page says it was published                 | the page read              |
| `description` | One line on what the item is                        | the page read              |
| `savedAt`     | When it was saved                                   | the save, once             |
| `reading`     | Where the page's read stands, by its `state`        | the page read              |

A link whose `reading` is `pending` is waiting for the workspace to read its page; leave it, and its
text fills in on its own. One whose read `failed` keeps its address and says why in the reading's
`error`. A note or a file has no page, so its `reading` is `none`.

## Folders And Lists

A page, link or file saved lands in no folder unless it names a `parent`.
Folders and lists are items too: a folder holds
anything, folders and lists among it, a list holds notes, links and files, and a note can hold
notes, links and files under it. `organize_items` files under a parent by its id, or into a folder
by its path (`Reading/Essays`), making the folders a new path needs; it refuses a folder filed
under itself, or a list or folder under a list or a note. Deleting a folder deletes the folders and
lists under it, and what they held shows in no folder until they come back.

`list_folders` lists the folders and lists, as a tree. Reuse
what is there: a folder `Reading` next to one called `To read` splits one group in two. Without the
person's own filing rules, file by topic into folders that exist, make a new folder only for five
or more items, and file by topic, never by kind.

## Saving, Finding, Filing

- Save a web address with `save_link`, never by writing a note that holds it: the save mints the
  item, finds the one the workspace already holds for that address, and reads the page. A save of an
  address the workspace holds answers that item unchanged, with none of the folder or note you
  passed; file it with `organize_items`, and add to its note with `edit_item`.
- `search_workspace` finds items by what their titles, notes and articles say;
  `list_items` browses by folder, kind or pin, newest first. Both answer a page at a time.
- Write a new note with `create_note`, titled and filed in one call.
- File, pin and rename with `organize_items`, many items in one call when they share
  the change.

## What You Must Not Touch

- Never rewrite a saved page's article to "clean it up": it is the page as it was read.
- Never remove a file an item embeds (`assets/<sha>` in its text): the item would lose it.
- Never move items to Deleted that the person did not ask you to remove; Deleted is where they
  restore one from.

## Before You Finish

- Every link you saved went through `save_link`, not a note you wrote.
- Every item you filed sits where the person's filing rules say, in a folder that
  already exists when one fits.
- No article was rewritten, and no file an item embeds left its text.
