"use client";

import { useState } from "react";
import { refusalText } from "@repo/contract/client/orpc-error";
import { toast } from "@repo/ui/components/sonner";
import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { z } from "zod";

import { Panel, Row } from "#/components/panel.tsx";
import { Section } from "#/components/section.tsx";
import { useAppForm } from "#/lib/form.ts";
import { noteAddress, noteNames } from "#/lib/note-address.ts";
import { timeAgo } from "#/lib/time-ago.ts";
import { orpc } from "#/orpc/browser.ts";
import { throwPermanentError } from "#/orpc/throw-permanent-error.ts";
import { NoDevice } from "./no-device.tsx";
import { useOverview } from "./use-overview.ts";
import { Waiting } from "./waiting.tsx";

const SEARCH_MAX = 1000;

interface LineFormProps {
  button: string;
  isWaiting: boolean;
  label: string;
  onSubmit: (line: string) => void;
  mayBeEmpty?: boolean;
  placeholder: string;
}

const LineForm = ({
  button,
  isWaiting,
  label,
  mayBeEmpty = false,
  onSubmit,
  placeholder,
}: LineFormProps) => {
  const form = useAppForm({
    defaultValues: { line: "" },
    onSubmit: ({ value }) => {
      onSubmit(value.line.trim());
    },
    validators: {
      onSubmit: z.object({
        line: z
          .string()
          .trim()
          .min(mayBeEmpty ? 0 : 1, "Say what to call it")
          .max(SEARCH_MAX),
      }),
    },
  });

  return (
    <form
      className="flex flex-col gap-2 sm:flex-row sm:items-end"
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <form.AppField name="line">
        {(field) => <field.TextField label={label} placeholder={placeholder} autoComplete="off" />}
      </form.AppField>
      <form.AppForm>
        <form.SubmitButton variant="tertiary" loading={isWaiting}>
          {button}
        </form.SubmitButton>
      </form.AppForm>
    </form>
  );
};

const NoteRow = ({ hint, path }: { hint?: string; path: string }) => {
  const { folder, name } = noteNames(path);

  return (
    <Row
      label={
        <Link href={noteAddress(path)} className="underline-offset-4 hover:underline">
          {name}
        </Link>
      }
      hint={[folder, hint].filter((part) => part !== undefined && part !== "").join(" · ")}
    />
  );
};

const Found = ({ query }: { query: string }) => {
  const { data, error, isPending } = useQuery(
    orpc.vault.notes.search.queryOptions({ input: { query } }),
  );

  if (isPending) {
    return <Waiting>Searching</Waiting>;
  }

  if (data === undefined) {
    return <p role="alert">{refusalText(error, "The search broke. Try again.")}</p>;
  }

  return data.hits.length === 0 ? (
    <p className="text-muted-foreground">No note holds all of that.</p>
  ) : (
    <Panel>
      {data.hits.map(({ lines: [line], path }) => (
        <NoteRow key={path} hint={line} path={path} />
      ))}
    </Panel>
  );
};

const Recent = () => {
  const { data } = throwPermanentError(useSuspenseQuery(orpc.vault.notes.recent.queryOptions()));

  return data.total === 0 ? (
    <p className="text-muted-foreground">No notes yet.</p>
  ) : (
    <Panel>
      {data.notes.map(({ modified, path }) => (
        <NoteRow key={path} hint={timeAgo(new Date(modified))} path={path} />
      ))}
    </Panel>
  );
};

export const Notes = () => {
  const overview = useOverview();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [query, setQuery] = useState("");

  const create = useMutation(
    orpc.vault.notes.create.mutationOptions({
      onError: (error) => {
        toast.error(refusalText(error, "The note couldn’t be made. Try again."));
      },
      onSuccess: async ({ path }) => {
        await queryClient.invalidateQueries({ queryKey: orpc.vault.key() });
        router.push(noteAddress(path));
      },
    }),
  );

  return (
    <>
      <NoDevice keys={overview.keys} />
      <LineForm
        button="Search"
        isWaiting={false}
        label="Search your notes"
        mayBeEmpty
        onSubmit={setQuery}
        placeholder="e.g. tomatoes"
      />
      <Section title="New note">
        <Panel>
          <LineForm
            button="Create"
            isWaiting={create.isPending}
            label="Name, with its folder if it has one"
            onSubmit={(path) => {
              create.mutate({ path, text: "" });
            }}
            placeholder="e.g. Projects/Garden"
          />
        </Panel>
      </Section>
      <Section title={query === "" ? "Changed last" : "Found"}>
        {query === "" ? <Recent /> : <Found query={query} />}
      </Section>
    </>
  );
};
