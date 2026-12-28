import { Button } from "@repo/ui/components/button";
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

/** The site's origin, whichever of its addresses was pasted. */
const originOf = (address: string) => {
  const url = URL.parse(/^https?:\/\//u.test(address) ? address : `https://${address}`);

  return url === null || url.hostname === "" ? null : url.origin;
};

const connect = async (site: string, key: string) => {
  // First, while the browser still counts this as the person's click.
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
    <form action={submit} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1.5 text-body" htmlFor={siteId}>
        Your site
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
      </label>
      <label className="flex flex-col gap-1.5 text-body" htmlFor={keyId}>
        Save key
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
      </label>
      <p className="-mt-1.5 text-caption text-muted-foreground" id={hintId}>
        Make one on your site, under Saving bookmarks.
      </p>
      <div className="flex items-center gap-3">
        <Button disabled={pending} type="submit">
          {pending ? "Connecting…" : "Connect"}
        </Button>
        <p aria-live="polite" className="min-w-0 flex-1 text-body text-muted-foreground">
          {!pending && said.kind === "connected" && `Connected to ${new URL(said.site).host}`}
          {!pending && said.kind === "problem" && (
            <span className="text-foreground">{said.text}</span>
          )}
        </p>
      </div>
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
    <li className="flex items-center gap-2 py-2">
      <div className="min-w-0 flex-1">
        <p className="line-clamp-2 text-body [overflow-wrap:anywhere]">{name}</p>
        <p className="text-caption text-muted-foreground">{save.problem ?? "Sending"}</p>
      </div>
      <Button
        aria-label={`Try again: ${name}`}
        onClick={() => {
          void retry(save);
        }}
        size="compact"
        variant="tertiary"
      >
        Try again
      </Button>
      <Button
        aria-label={`Discard: ${name}`}
        onClick={() => {
          void discardSave(save.id);
        }}
        size="compact"
        variant="ghost"
      >
        Discard
      </Button>
    </li>
  );
};

export const Options = ({
  connection,
  held: first,
}: {
  connection: Connection | null;
  held: readonly Save[];
}) => {
  const held = useHeld(first);

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col gap-6 bg-background px-6 py-16 text-foreground">
      <header className="flex flex-col gap-2">
        <h1 className="text-display">Save pages</h1>
        <p className="text-body text-muted-foreground">
          Click the toolbar button to save the page you&rsquo;re on, as you see it, signed in or
          not. Right-click a link to save it without opening it.
        </p>
      </header>
      <Connect connection={connection} />
      {held.length > 0 && (
        <section className="flex flex-col gap-1">
          <h2 className="text-subtitle">Waiting to be saved</h2>
          <ul className="divide-y divide-border">
            {held.map((save) => (
              <HeldSave key={save.id} save={save} />
            ))}
          </ul>
        </section>
      )}
    </main>
  );
};
