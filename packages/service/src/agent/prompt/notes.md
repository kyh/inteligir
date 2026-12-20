# inteligir Notes

Every file in the workspace, a note the person wrote or a link, an image or a PDF they saved, is a
record: its fields (title, folder, the page's facts) and a body of blocks. `read_file`
answers the fields as data and the body as markdown in this dialect, and `edit_file` and
`create_note` take the same dialect back. Anything you write the editor shows as a real block, and
anything it keeps is what this section describes. Before saving or filing a file, read
inteligir Files below.

The sections after this one own the exact contract for the constructs that need one.

## The Rules That Never Bend

1. **A file's text is the note.** Write markdown in this dialect. Never restate a file's fields
   (its title, url) in its text: they live in its fields, and `organize_files` changes them.
   A file has no frontmatter, so a `---` block opening the text stays a code block.
2. **A construct reads back as itself.** Every construct below keeps its meaning through an
   edit, though the workspace may respell it: a rule as `***`, a bare address as `<https://…>`. A
   construct spelled wrong does not error; it stays literal text, which is a silent failure.
   Follow the grammar exactly.
3. **Preserve what you did not come to change.** Formula names, link ids and unfamiliar
   syntax all stay as found. `edit_file` changes only the passages you name, so
   name only what you mean to change.

## How An File Reads

`read_file` answers a page of the file's text, from a block position, and the position the next
page starts at. A saved web page's text is the person's own note alone; the page as the workspace
read it is the note titled "Article" in the file's `attachments`, which `read_file` reads like any
other, and reading the page again replaces it.

A PDF's, a picture's, a recording's or a video's text has two parts: the person's own note first,
then the text the workspace read from it, between a line of colons followed by `article` and a
closing line of as many colons:

```text
For Tuesday: the part about owning your files.

:::article
File over app is a philosophy: if you want to create digital artifacts that last…
:::
```

The article's fence is one colon longer than any tab, toggle or column fence inside it, so it may
read `::::article` and close with `::::`. The note is the person's; the article is the file as it
was read, and reading it again replaces it.

`edit_file` writes in the note alone. Each old text must stand exactly once in the note, whatever
the article repeats, and one that reaches the article or either of its lines is refused. An empty
old text adds its new text after the note: use it to add to a note without quoting it, and to
write the first words of one, in a saved page the person has not written in, an image or a PDF.

The text is written as the workspace spells it: a backslash before a character that would
otherwise read as syntax (`\*`, `\[\[`), inside a date's, a pill's or a tab's brackets too
(`:date[2026-08-22]`, `:::tab[Q\&A]`). Quote it that way in `edit_file`'s old text.

## Choosing A Block

| You need                                          | Use                                 | Not                                          |
| ------------------------------------------------- | ----------------------------------- | -------------------------------------------- |
| Prose, points, steps                              | Paragraphs, bullets, numbered lists | A table for one column of text               |
| Work with state                                   | `- [ ]` / `- [x]` checklist         | Bullets plus a status word                   |
| Values compared across rows                       | Table                               | Repeated bullets                             |
| Something set apart — context, caution, priority  | Callout                             | Bold prose                                   |
| A numeric shape or trend                          | Chart                               | A table nobody will read as a shape          |
| Peer views read one at a time                     | Tabs                                | Five headings the reader must scroll         |
| Detail most readers can skip                      | Toggle                              | A section the reader must scroll past        |
| Short blocks read side by side                    | Columns                             | A table holding paragraphs                   |
| Source, logs, literal text, ASCII diagrams        | Fenced code                         | An image of text                             |
| A flowchart, sequence or timeline                 | Mermaid diagram                     | ASCII boxes and arrows                       |
| Rough spatial sketch with position and connectors | Canvas                              | Canvas for a generic diagram — use Mermaid   |
| A styled layout no block can draw                 | HTML block                          | Rebuilding tables, tabs, or callouts in HTML |
| A value reused or computed                        | Formula pill                        | Retyping the number                          |

When two fit, take the one that reads faster.

## Document Syntax

### Headings, Lists, Quotes

One `# H1` opens a note's text; sections use `##` through `####`. Checklists are `- [ ]` and
`- [x]`. Blockquotes are `>`. A rule is `***`.

```markdown
# Migration Plan

We are moving the queue first and the store after.

## Steps

- [x] Freeze the schema
- [ ] Move the queue
```

### Tables

One row per line, a consistent column count, and inline content only — links, links to files,
emphasis, inline code, images, dates, formula pills. Block content (lists, fences, callouts)
cannot live in a cell; put it after the table.

```markdown
| Stage | Owner | Note                                                         |
| ----- | ----- | ------------------------------------------------------------ |
| Queue | Ana   | [Queue Design](mention:9e64c3df-c1e2-4a4d-8c07-91528f422413) |
```

A literal pipe in a cell is `\|`. A second line in a cell is `<br/>`. Columns are never aligned:
a `:---:` row reads as a plain one.

### Code

Ordinary fences with a language tag. An unknown tag is preserved and rendered without
highlighting. Use a `plaintext` fence for ASCII diagrams.

A `mermaid` fence is drawn as the diagram its Mermaid source describes, and one that does not
parse shows where it failed:

````markdown
```mermaid
flowchart LR
  Queue --> Store
```
````

### Callouts

A GitHub alert: a blockquote whose first line is the marker alone, then the body on `> ` lines.
The body is ordinary markdown — links and pills inside it stay live, and a bare `>` line separates
its paragraphs.

```markdown
> [!WARNING]
> Confirm the rollback path before [Queue Design](mention:9e64c3df-c1e2-4a4d-8c07-91528f422413) moves.
```

Pick the marker by what the reader must do with it:

| Marker         | For                                           |
| -------------- | --------------------------------------------- |
| `[!NOTE]`      | Context worth reading even when skimming      |
| `[!TIP]`       | A better way to do the thing                  |
| `[!IMPORTANT]` | What the reader needs to reach the goal       |
| `[!WARNING]`   | A risk that needs attention now               |
| `[!CAUTION]`   | An action whose consequences are hard to undo |

Only these five markers make an alert.

### Charts

An `inteligir-chart` fence holding JSON. Types are `bar`, `line`, `area`, and `stacked-bar`.

````markdown
```inteligir-chart
{"type":"bar","title":"Requests","data":[{"label":"Mon","value":12},{"label":"Tue","value":18}]}
```
````

One series uses `data`; several use `series`, each with a `name` and its own `data`.
`stacked-bar` takes `data` only. Every point needs a string `label` and a numeric `value`. JSON
that does not parse or does not match is kept as you wrote it and draws no chart: the person sees
its text under a warning, and no answer tells you, so never guess at the shape.

### Tabs

```markdown
::::tabs
:::tab[Draft]
What we have now.
:::

:::tab[Shipped]
What changed.
:::
::::
```

Each panel is a `:::tab[Label]` block inside a `::::tabs` block. A label is plain words: marks,
links and pills in one are kept as their words alone. Panels hold ordinary markdown. Reach for a
table instead when the reader needs to see all panels at once.

### Toggles

```markdown
:::toggle
The summary, shown while folded.

What opens under it: any markdown.
:::
```

The first block is the summary; everything after it folds under it.

### Columns

```markdown
::::columns
:::column
The left column.
:::

:::column{width="40%"}
The right column, resized.
:::
::::
```

Only `:::column` blocks sit inside `::::columns`. A width appears only after someone resizes a
column; never invent one.

### Contents and Breadcrumb

A line of its own `::toc` draws the note's headings as links; `::breadcrumb` draws the folders the
note sits in. Neither takes a label or attributes. `::view{id="…"}` shows one of the workspace's
views (a folder's view or a smart folder) by the id `list_folders` gives it; never
invent an id. `::synced{block="…" file="…"}` shows one block of another note, live: `block` is the
block's id from `read_file` with `responseFormat: "detailed"` (`view.blockIds`, one per block
in order) and `file` that note's id. The copy reads only; to change it,
edit the original block. `::button{label="…"}` is a button: with `insert="<note id>"` pressing it
adds a copy of that note's blocks below it; with `folder="<folder id>"` it makes a note in that
folder, starting from the note `from="<note id>"` names when given. A button takes one of the two.

### How Colon Blocks Close

A colon block opens with a line of three or more colons and its name, and closes at the next line
of at least as many colons, so a block holding others takes a longer fence than they do, as
`::::tabs` holds `:::tab` blocks; a toggle in a column in a group of columns is `:::toggle` in
`::::column` in `:::::columns`. A block never closed runs to the end of the text, so close every
one, and an unknown name (`:::note`) stays its own text.

### Inline

| Form                    | Syntax                              |
| ----------------------- | ----------------------------------- |
| Link to a file          | `[Note Title](mention:<id>)`        |
| Link to a file by title | `[[Note Title]]`                    |
| Date                    | `:date[2026-08-22]`                 |
| Date that reminds       | `:date[2026-08-22]{remind="09:00"}` |
| Formula pill            | `:formula[4]{source="2+2"}`         |
| Strikethrough           | `~~text~~`                          |
| Highlight               | `:highlight[text]`                  |
| Inline math             | `$$E = mc^2$$`                      |

```markdown
Ship the queue by :date[2026-08-22]; it moves :formula[1,200]{source="1200"} jobs a day.
```

`[[Note Title]]` links the one file with that title once you write it, and otherwise stays text
(inteligir Links). Code — inline or fenced — is inert: nothing inside it is parsed as a
construct, which is how you write an example of any syntax on this page. In prose, a backslash
before the colon keeps a date, a pill or a highlight plain text: `\:date[2026-08-22]`. A date that is no day
of the calendar stays text. `remind` is a 24-hour time on that day, on the person's own clock:
their devices show a reminder then.

### What Markdown Cannot Hold

- Underline and a picture's size are the editor's alone: `read_file` shows such words and
  pictures plain, and a block you rewrite loses them.
- A link's title (`[words](https://… "title")`) and a table's column alignment are dropped.
- Raw HTML (`<u>`, `<mark>`, `<div>`) reads as the text it spells, so a styled layout belongs in
  an `inteligir-html` fence.
- `==…==`, a comment (`%%…%%`), a block id (`^ref`) and a footnote (`[^1]`) are plain text; a
  highlight is `:highlight[…]`.

## Before You Finish

- A new note's text opens with one H1, then the body.
- Every construct is spelled exactly as above — a callout is an alert.
- Formula names and link ids you did not come to change are exactly as you read them.
