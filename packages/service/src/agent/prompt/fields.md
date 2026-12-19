# inteligir Fields

A file's fields are what the workspace knows about it beside its text: its title, folder and
pin, and for a saved file the facts its page gave. `read_file` answers them as data, never inside
the file's markdown, so a field is never something you type into the text.

## What You Change

| Field      | Change it with                                  | Contract                                                          |
| ---------- | ----------------------------------------------- | ----------------------------------------------------------------- |
| `title`    | `organize_files` with `title`, one file at once | What the person sees on the card and in links                     |
| `parentId` | `organize_files` with `parent` (id or path)     | An id names a folder, list or note; a path, folders made when new |
| `pinned`   | `organize_files` with `pinned`                  | Keeps the file first; the person's choice, mostly                 |

A note's title is its own field: an H1 in its text is a heading, not the title, and renaming an
file rewrites nothing, since every link to it names it by id and shows its title as it is now.

Reuse the values the workspace already uses instead of inventing a parallel vocabulary; a value
`in-progress` next to twenty `active` files just splits the group in two.

## What Is The Workspace's

`kind`, `url`, `savedAt`, and what the page read wrote (`site`, `author`, `published`,
`description`, `reading`) are the workspace's. They read like any field, but no call of yours
changes them: a saved link keeps the address it was saved at, and reading its page again
is the person's to ask for.

A file's `id` is its identity. Links point at it. Never invent
one, never copy one between files, and pass only ids an answer gave you.

`properties`, when a file has them, are the person's own and imported values. Leave them as they
are; nothing you call changes them.

## Before You Finish

- Every field you changed went through `organize_files`; none was restated in a file's text.
- No id you passed was invented.
