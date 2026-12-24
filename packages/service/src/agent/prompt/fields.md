# inteligir Fields

A file's fields are what the workspace knows about it beside its text: its title, folder and
pin, and for a saved file the facts its page gave. `read_file` answers them as data, never inside
the file's markdown, so a field is never something you type into the text.

## What You Change

| Field      | Change it with                                  | Contract                                              |
| ---------- | ----------------------------------------------- | ----------------------------------------------------- |
| `title`    | `organize_files` with `title`, one file at once | What the person sees on the card and in links         |
| `parentId` | `organize_files` with `parent` (id or path)     | An id names a folder; a path, folders made when new   |
| `pinned`   | `organize_files` with `pinned`                  | Keeps the file first; the person's choice, mostly     |
| Properties | `organize_files` with `properties`              | A name has one type everywhere: see `list_properties` |

A note's title is its own field: an H1 in its text is a heading, not the title, and renaming a
file rewrites nothing, since every link to it names it by id and shows its title as it is now.

Reuse the property names and values the workspace already has: `in-progress` next to twenty `active`
files splits the group in two. A new name is defined by the first value you set, so check
`list_properties` first.

A date's value is its day, `"2026-12-22"`, or for one that lasts, the days it starts and ends:
`{"start":"2026-12-22","end":"2026-12-24"}`. Either can carry a time, `"2026-12-22T09:30"`.

## What Is The Workspace's

`kind`, `url`, `savedAt`, and what the page read wrote (`site`, `author`, `published`,
`description`, `reading`) are the workspace's. They read like any field, but no call of yours
changes them: a saved link keeps the address it was saved at. Read its page again with
`refresh_file` when the person asks.

A file's `id` is its identity. Links point at it. Never invent
one, never copy one between files, and pass only ids an answer gave you.

## Before You Finish

- Every field you changed went through `organize_files`; none was restated in a file's text.
- No id you passed was invented.
