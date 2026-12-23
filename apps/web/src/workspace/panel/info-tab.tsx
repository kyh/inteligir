import { KIND_LABELS } from "@repo/client/workspace-labels";
import { shownTitle } from "@repo/contract/files/file-name";
import type { Reading } from "@repo/contract/workspace/file-reading";
import type { PropertyValue } from "@repo/contract/workspace/workspace-file";
import { Button } from "@repo/ui/components/button";
import { Switch } from "@repo/ui/components/switch";
import { confirm } from "@repo/ui/lib/confirm";
import { cn } from "@repo/ui/lib/cn";
import { formatCount, plural } from "@repo/ui/lib/plural";
import { useIsMutating, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import {
  useWorkspaceQueries,
  useWorkspaceWrites,
  usePageWorkspace,
} from "../cloud/workspace-context.tsx";
import { WorkspaceAnswer } from "../cloud/needs-connection.tsx";
import { copyText } from "../copy-text.ts";
import { isUrlFile, readsFileText } from "../listing/file-labels.ts";
import { useWorkspaceCommands } from "../listing/workspace-commands-context.tsx";
import { folderPaths } from "@repo/client/folder-paths";
import { PropertiesPanel } from "@repo/views/properties/properties-panel";
import { RelatedTitlesProvider } from "@repo/views/properties/relation";

const NO_FOLDER = "No folder";

const DATE_TIME = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

const Row = ({
  label,
  control = false,
  children,
}: {
  label: string;
  control?: boolean;
  children: React.ReactNode;
}) => (
  <div
    className={cn(
      "grid grid-cols-[6rem_1fr] gap-3 py-1",
      control ? "items-center" : "items-baseline",
    )}
  >
    <dt className="truncate text-caption text-muted-foreground">{label}</dt>
    <dd className="m-0 min-w-0 flex-1 text-body break-words select-text">{children}</dd>
  </div>
);

const Related = ({ id }: { readonly id: string }) => {
  const commands = useWorkspaceCommands();
  const near = useQuery(useWorkspaceQueries().related(id)).data?.files ?? [];

  if (near.length === 0) {
    return null;
  }

  return (
    <section aria-label="Related" className="flex flex-col gap-1">
      <h3 className="m-0 text-caption text-muted-foreground">Related</h3>
      <ul className="m-0 flex list-none flex-col p-0">
        {near.map((row) => (
          <li key={row.id}>
            <Button
              variant="ghost"
              className="h-auto w-full justify-start py-1 text-left whitespace-normal"
              onClick={() => {
                commands.openFile(row.id);
              }}
            >
              {shownTitle(row.card.title)}
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
};

const Versions = ({ id }: { readonly id: string }) => {
  const queries = useWorkspaceQueries();
  const writes = useWorkspaceWrites();
  const queryClient = useQueryClient();
  const listed = queries.versions(id);
  const versions = useQuery(listed).data?.versions ?? [];
  const restore = useMutation(writes.restoreVersion());

  if (versions.length === 0) {
    return null;
  }

  return (
    <section aria-label="Versions" className="flex flex-col gap-1">
      <h3 className="m-0 text-caption text-muted-foreground">Versions</h3>
      <ul className="m-0 flex list-none flex-col p-0">
        {versions.map((version) => (
          <li key={version.savedAt} className="flex items-center justify-between gap-2 py-0.5">
            <span className="text-body">
              {DATE_TIME.format(version.savedAt)}
              <span className="text-caption text-muted-foreground">
                {" "}
                · {plural(version.words, "word")}
              </span>
            </span>
            <Button
              variant="ghost"
              size="compact"
              disabled={restore.isPending}
              aria-label={`Restore the version from ${DATE_TIME.format(version.savedAt)}`}
              onClick={() => {
                void (async () => {
                  if (await restoreAsked(version.savedAt)) {
                    restore.mutate(
                      { id, savedAt: version.savedAt },
                      {
                        onSuccess: () => {
                          void queryClient.invalidateQueries({ queryKey: listed.queryKey });
                        },
                      },
                    );
                  }
                })();
              }}
            >
              Restore
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
};

const publishedLink = (slug: string) => `${window.location.origin}/p/${slug}`;

const Publish = ({ id }: { readonly id: string }) => {
  const queries = useWorkspaceQueries();
  const writes = useWorkspaceWrites();
  const queryClient = useQueryClient();
  const held = queries.publication(id);
  const slug = useQuery(held).data?.slug ?? null;

  const settled = {
    onSuccess: (answer: { readonly slug: string | null }) => {
      queryClient.setQueryData(held.queryKey, answer);
    },
  };

  const publish = useMutation({ ...writes.publish(), ...settled });
  const unpublish = useMutation({ ...writes.unpublish(), ...settled });
  const busy = publish.isPending || unpublish.isPending;

  return (
    <section aria-label="Publish" className="flex flex-col gap-1.5">
      <h3 className="m-0 text-caption text-muted-foreground">Published to the web</h3>
      {slug === null ? (
        <Button
          variant="secondary"
          disabled={busy}
          onClick={() => {
            publish.mutate(
              { id, opId: crypto.randomUUID() },
              {
                onSuccess: (answer) => {
                  if (answer.slug !== null) {
                    void copyText(publishedLink(answer.slug), "Published. Link copied");
                  }
                },
              },
            );
          }}
        >
          Publish to the web
        </Button>
      ) : (
        <>
          <a
            href={publishedLink(slug)}
            target="_blank"
            rel="noreferrer"
            className="truncate text-body text-primary underline-offset-4 hover:underline"
          >
            {publishedLink(slug)}
          </a>
          <div className="flex gap-1.5">
            <Button
              variant="secondary"
              onClick={() => {
                void copyText(publishedLink(slug), "Link copied");
              }}
            >
              Copy link
            </Button>
            <Button
              variant="ghost"
              disabled={busy}
              onClick={() => {
                unpublish.mutate({ id, opId: crypto.randomUUID() });
              }}
            >
              Stop publishing
            </Button>
          </div>
          <p className="m-0 text-caption text-muted-foreground">
            Anyone with the link can read it, and everything inside it if it&apos;s a folder.
          </p>
        </>
      )}
    </section>
  );
};

const restoreAsked = async (savedAt: number) =>
  await confirm({
    body: "The note's text now is kept as a version too, so you can go back.",
    confirmLabel: "Restore",
    title: `Restore the version from ${DATE_TIME.format(savedAt)}?`,
  });

const ReadFailure = ({ reading }: { reading: Reading }) =>
  reading.state === "failed" ? (
    <p className="m-0 text-body text-muted-foreground">{reading.error}</p>
  ) : null;

const ParentName = ({ parentId }: { readonly parentId: string | null }) => {
  const queries = useWorkspaceQueries();
  const folders = useQuery(queries.scopes()).data?.folders ?? [];
  const paths = new Map(folderPaths(folders).map((row) => [row.id, row.label]));
  const held = parentId === null ? undefined : paths.get(parentId);
  const asked = parentId !== null && held === undefined;

  const read = useQuery({
    ...queries.file(parentId ?? ""),
    enabled: asked,
  });

  const parent = read.data;

  if (parentId === null) {
    return NO_FOLDER;
  }

  if (held !== undefined) {
    return held;
  }

  if (parent === undefined || parent.fields.deletedAt !== null) {
    return asked && parent === undefined && !read.isError ? "…" : NO_FOLDER;
  }

  const above = parent.fields.parentId === null ? undefined : paths.get(parent.fields.parentId);
  const title = parent.card.title === "" ? "Untitled" : parent.card.title;

  return above === undefined ? title : `${above} / ${title}`;
};

const propertyText = (value: PropertyValue) => {
  const words = z.string().safeParse(value);

  return words.success ? words.data : JSON.stringify(value);
};

export const InfoTab = ({ fileId }: { fileId: string }) => {
  const commands = useWorkspaceCommands();
  const queries = useWorkspaceQueries();
  const writes = useWorkspaceWrites();
  const pin = useMutation(writes.organize("That couldn't be pinned."));
  const writeFields = useMutation(writes.writeFields());
  const saveProperty = useMutation(writes.saveProperty());
  const defs = useQuery(queries.properties()).data?.properties ?? [];

  const targets = useQuery({
    ...queries.titles(),
    enabled: defs.some((def) => def.type === "relation"),
  }).data?.targets;

  const titles = new Map((targets ?? []).map((target) => [target.id, target.title] as const));
  const refresh = useMutation(writes.refresh());
  const { orpc } = usePageWorkspace().wire;
  const file = useQuery(queries.file(fileId));
  const refreshing = useIsMutating({ mutationKey: orpc.workspace.files.refresh.mutationKey() }) > 0;

  return (
    <WorkspaceAnswer
      query={file}
      failed="This file couldn't be read."
      missing="This file isn’t here."
    >
      {({ id, fields, card }) => (
        <div className="flex flex-col gap-3 p-3" data-info-file={fileId}>
          <dl className="m-0">
            <Row label="Kind">{KIND_LABELS[fields.kind]}</Row>
            {fields.url === null ? null : (
              <Row label="Address">
                <a
                  href={fields.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline"
                >
                  {fields.site ?? fields.url}
                </a>
              </Row>
            )}
            {fields.author === null ? null : <Row label="By">{fields.author}</Row>}
            <Row label="Saved">{DATE_TIME.format(fields.savedAt)}</Row>
            <Row label="Words">{formatCount(card.words)}</Row>
            <Row label="Folder">
              <span className="flex items-center gap-2">
                <ParentName parentId={fields.parentId} />
                <Button
                  variant="ghost"
                  onClick={() => {
                    commands.move({ ids: [id], kind: "ids" });
                  }}
                >
                  Move…
                </Button>
              </span>
            </Row>
            {fields.description === null ? null : (
              <Row label="About">
                <span className="select-text">{fields.description}</span>
              </Row>
            )}
            <Row label="Pinned" control>
              <span className="-ml-2.5 flex">
                <Switch
                  aria-label="Pinned"
                  checked={fields.pinnedAt !== null}
                  onCheckedChange={(pinned) => {
                    pin.mutate({ ids: [id], pinned });
                  }}
                />
              </span>
            </Row>
            {fields.deletedAt === null
              ? null
              : Object.entries(fields.properties).map(([key, value]) => (
                  <Row key={key} label={key}>
                    {value === undefined ? "" : propertyText(value)}
                  </Row>
                ))}
          </dl>
          {fields.deletedAt === null ? (
            <RelatedTitlesProvider titles={titles}>
              <PropertiesPanel
                key={id}
                properties={fields.properties}
                defs={defs}
                onWrite={(op) => {
                  writeFields.mutate({ fileId: id, opId: crypto.randomUUID(), ops: [op] });
                }}
                onMake={(property) => {
                  saveProperty.mutate({ name: property.name, opId: crypto.randomUUID(), property });
                }}
              />
            </RelatedTitlesProvider>
          ) : null}
          {isUrlFile(fields) ? (
            <div className="flex flex-col gap-1.5">
              <ReadFailure reading={fields.reading} />
              <Button
                variant="secondary"
                disabled={refreshing}
                onClick={() => {
                  refresh.mutate({ id });
                }}
              >
                Read the page again
              </Button>
            </div>
          ) : null}
          {readsFileText(fields) ? (
            <Button
              variant="secondary"
              disabled={refreshing}
              onClick={() => {
                refresh.mutate({ id });
              }}
            >
              Read the text again
            </Button>
          ) : null}
          {fields.deletedAt === null && (fields.kind === "md" || fields.kind === "folder") ? (
            <Versions id={id} />
          ) : null}
          {fields.deletedAt === null && fields.ownerId === null ? <Publish id={id} /> : null}
          {fields.deletedAt === null ? <Related id={id} /> : null}
        </div>
      )}
    </WorkspaceAnswer>
  );
};
