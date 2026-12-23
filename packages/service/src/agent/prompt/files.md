# inteligir Files

The workspace is everything the person saved and wrote, and every file in it has one shape: fields
plus a body of text. A saved link's fields say where it points and what the page is, and its text
holds the person's note and the page's readable text; an image, a PDF or any other file is a file
whose fields name the original; a note the person writes is a file too. One shape is what lets
search, every device and you work on every file alike.

## Kinds And Fields

A file's `kind` is `md` (a note), `url` (a saved link), `html` (a saved web page), `video`, `audio`, `image`, `pdf`, `file` or `folder`. `read_file` answers
its fields; the ones you change, you change with `organize_files`, and the rest are the workspace's.

| Field         | What it is                                   | Who changes it             |
| ------------- | -------------------------------------------- | -------------------------- |
| `title`       | What the file is called                      | you, with `organize_files` |
| `parentId`    | The folder it is filed under, or none        | you, with `organize_files` |
| `pinned`      | Kept first                                   | you, with `organize_files` |
| `kind`        | What the file is                             | the save and the page read |
| `url`         | Where a saved link points, as it was saved   | the save, once             |
| `site`        | The publisher's name                         | the page read              |
| `author`      | Who wrote the page                           | the page read              |
| `published`   | When the page says it was published          | the page read              |
| `description` | One line on what the file is                 | the page read              |
| `savedAt`     | When it was saved                            | the save, once             |
| `reading`     | Where the page's read stands, by its `state` | the page read              |

A link whose `reading` is `pending` is waiting for the workspace to read its page; leave it, and its
text fills in on its own. One whose read `failed` keeps its address and says why in the reading's
`error`. A note or a file has no page, so its `reading` is `none`.

## Folders

A page, link or file saved lands in no folder unless it names a `parent`.
Folders are files too, and only a folder holds other files, folders among them. A folder can keep
views (`save_view`): a table, board, list, gallery, calendar, timeline or chart of its files,
filtered, sorted and grouped by their properties. `organize_files` files into a
folder by its id or by its path (`Reading/Essays`), making the folders a new path needs; it refuses
a folder filed under itself, and anything filed under a file that is not a folder. Deleting a
folder deletes everything in it, and restoring the folder brings back what went with it. To keep
what a folder holds, move it out with `organize_files` first.

A folder can have a note of its own, shown with it as its folder note: `read_file` and `edit_file`
work on a folder by its id, as on any note.

A file can own attachments, such as a saved page's copy: `read_file` answers them under
`attachments`, and you read one with `read_file` by its id. They sit in no folder, never list on
their own, and delete and restore with their owner.

`list_folders` lists the folders, as a tree. Reuse
what is there: a folder `Reading` next to one called `To read` splits one group in two. Without the
person's own filing rules, file by topic into folders that exist, make a new folder only for five
or more files, and file by topic, never by kind.

## Saving, Finding, Filing

- Save a web address with `save_link`, never by writing a note that holds it: the save mints the
  file, finds the one the workspace already holds for that address, and reads the page. A save of an
  address the workspace holds answers that file unchanged, with none of the folder you
  passed; file it with `organize_files`, and add to its note with `edit_file`.
- `search_workspace` finds files by what their titles, notes and articles say;
  `list_files` browses by folder, kind or pin, newest first. Both answer a page at a time.
- Write a new note with `create_note`, titled and filed in one call.
- File, pin and rename with `organize_files`, many files in one call when they share
  the change.

## What You Must Not Touch

- Never rewrite a saved page's article (its "Article" attachment) to "clean it up": it is the
  page as it was read.
- Never remove what a file embeds (`assets/<sha>` in its text): the file would lose it.
- Never move files to Deleted that the person did not ask you to remove; Deleted is where they
  restore one from.

## Before You Finish

- Every link you saved went through `save_link`, not a note you wrote.
- Every file you filed sits where the person's filing rules say, in a folder that
  already exists when one fits.
- No article was rewritten, and everything a file embeds is still in its text.
