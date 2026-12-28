import { Button } from "@repo/ui/components/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@repo/ui/components/field";
import { Input } from "@repo/ui/components/input";
import { useActionState, useEffect, useId, useState } from "react";
import { browser } from "wxt/browser";
import { z } from "zod";

import { keepConnection } from "#/lib/connection.ts";
import type { Connection } from "#/lib/connection.ts";
import { discardSave, heldSaves, keepSave, sendSoon } from "#/lib/save-queue.ts";
import type { Save } from "#/lib/save-queue.ts";
import { problemWith } from "#/lib/site.ts";

const formSchema = z.object({ key: z.string().trim(), site: z.string().trim() });

const originOf = (address: string) => {
  const url = URL.parse(/^https?:\/\//u.test(address) ? address : `https://${address}`);

  return url === null || url.hostname === "" ? null : url.origin;
};

const connect = async (site: string, key: string) => {
  // WARNING: asked before anything is awaited, while the browser still counts this as the person's click.
  const allowed = await browser.permissions.request({ origins: [`${site}/*`] });

  if (!allowed) {
    return "Allow the extension to reach your site, so it can save there.";
  }

  const problem = await problemWith({ key, site });

  if (problem === null) {
    await keepConnection({ key, site });
    await sendSoon();
  }

  return problem;
};

type Said =
  | { readonly kind: "nothing" }
  | { readonly kind: "connected"; readonly site: string }
  | { readonly kind: "problem"; readonly text: string };

const Connect = ({ connection }: { connection: Connection | null }) => {
  const siteId = useId();
  const keyId = useId();
  const hintId = useId();
  const [site, setSite] = useState(connection?.site ?? "");
  const [key, setKey] = useState(connection?.key ?? "");

  const [said, submit, pending] = useActionState<Said, FormData>(
    async (_before, form) => {
      const { key: givenKey, site: address } = formSchema.parse(Object.fromEntries(form));
      const origin = originOf(address);

      if (origin === null) {
        return { kind: "problem", text: "That isn't an address." };
      }

      try {
        const problem = await connect(origin, givenKey);

        return problem === null
          ? { kind: "connected", site: origin }
          : { kind: "problem", text: problem };
      } catch {
        return { kind: "problem", text: "That address can't be used. Sites start with https://." };
      }
    },
    connection === null ? { kind: "nothing" } : { kind: "connected", site: connection.site },
  );

  return (
    <form action={submit} className="space-y-6">
      <Field>
        <FieldLabel htmlFor={siteId}>Your site</FieldLabel>
        <Input
          id={siteId}
          name="site"
          onChange={(event) => {
            setSite(event.target.value);
          }}
          placeholder="https://your-site.vercel.app"
          required
          spellCheck={false}
          value={site}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor={keyId}>Save key</FieldLabel>
        <Input
          aria-describedby={hintId}
          autoComplete="off"
          id={keyId}
          name="key"
          onChange={(event) => {
            setKey(event.target.value);
          }}
          placeholder="save_…"
          required
          type="password"
          value={key}
        />
        <FieldDescription id={hintId}>
          Make one on your site&apos;s dashboard, under Bookmarks.
        </FieldDescription>
      </Field>
      <Button loading={pending} type="submit">
        Connect
      </Button>
      {!pending && said.kind === "problem" ? <FieldError>{said.text}</FieldError> : null}
      <output className="text-muted-foreground block text-sm">
        {!pending && said.kind === "connected" ? `Connected to ${new URL(said.site).host}` : null}
      </output>
    </form>
  );
};

const useHeld = (first: readonly Save[]) => {
  const [held, setHeld] = useState(first);

  useEffect(() => {
    const read = () => {
      void (async () => {
        setHeld(await heldSaves());
      })();
    };

    browser.storage.local.onChanged.addListener(read);

    return () => {
      browser.storage.local.onChanged.removeListener(read);
    };
  }, []);

  return held;
};

const retry = async (save: Save) => {
  await keepSave({ ...save, problem: null, refused: false });
  await sendSoon();
};

const HeldSave = ({ save }: { save: Save }) => {
  const name = save.title === "" ? save.url : save.title;

  return (
    <li className="flex items-center gap-2 py-3">
      <div className="min-w-0 flex-1">
        <p className="line-clamp-2 text-sm font-medium wrap-anywhere">{name}</p>
        <p className="text-muted-foreground text-sm">{save.problem ?? "Not sent yet"}</p>
      </div>
      <Button
        aria-label={`Try again: ${name}`}
        onClick={() => {
          void retry(save);
        }}
        size="sm"
        variant="outline"
      >
        Try again
      </Button>
      <Button
        aria-label={`Discard: ${name}`}
        onClick={() => {
          void discardSave(save.id);
        }}
        size="sm"
        variant="ghost"
      >
        Discard
      </Button>
    </li>
  );
};

interface OptionsProps {
  connection: Connection | null;
  held: readonly Save[];
}

export const Options = ({ connection, held: first }: OptionsProps) => {
  const held = useHeld(first);

  return (
    <div className="bg-background min-h-screen p-8">
      <main className="mx-auto max-w-lg space-y-8">
        <header>
          <h1 className="text-xl font-medium">Save pages to your vault</h1>
          <p className="text-muted-foreground text-sm">
            Click the toolbar button to save the page you&apos;re on, as you see it, signed in or
            not. Right-click a link to save it without opening it.
          </p>
        </header>
        <Connect connection={connection} />
        {held.length > 0 ? (
          <section>
            <h2 className="text-base font-medium">Waiting to be saved</h2>
            <ul className="divide-border divide-y">
              {held.map((save) => (
                <HeldSave key={save.id} save={save} />
              ))}
            </ul>
          </section>
        ) : null}
      </main>
    </div>
  );
};
