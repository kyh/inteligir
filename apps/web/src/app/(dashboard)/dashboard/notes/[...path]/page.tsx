import { Suspense } from "react";
import type { Metadata } from "next";

import { noteAddress } from "#/lib/note-address.ts";
import { orpc, prefetch } from "#/orpc/server.tsx";
import { Note } from "../../_components/note.tsx";
import { SignedIn } from "../../_components/signed-in.tsx";
import { Waiting } from "../../_components/waiting.tsx";

export const metadata: Metadata = { title: "Note" };

type NotePageProps = PageProps<"/dashboard/notes/[...path]">;

const SignedInNote = async ({ params }: Pick<NotePageProps, "params">) => {
  const segments = await params;
  const path = segments.path.map(decodeURIComponent).join("/");

  return (
    <SignedIn
      path={noteAddress(path)}
      prepare={() => {
        prefetch(orpc.vault.notes.read.queryOptions({ input: { path } }));
      }}
    >
      <Note key={path} path={path} />
    </SignedIn>
  );
};

const Page = ({ params }: NotePageProps) => (
  <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-6 pt-6 pb-16 md:pt-10">
    <Suspense fallback={<Waiting>Opening</Waiting>}>
      <SignedInNote params={params} />
    </Suspense>
  </div>
);

export default Page;
