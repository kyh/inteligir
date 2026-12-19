import { Spinner } from "@repo/ui/components/spinner";
import { Suspense, use, useEffect, useState, useTransition } from "react";

import type { AskWorker, Status } from "#/messages.ts";

export interface WelcomeProps {
  ask: AskWorker;
  firstLook: Promise<Status | null>;
}

const SIGN_IN_COPY = "Sign in to Inteligir in this browser to save to your workspace.";
const SIGNED_IN_COPY = "Signing out of Inteligir in this browser signs this extension out too.";
const UNREADABLE_COPY = "Couldn't read whose workspace this is. Close this page and try again.";

const Looking = () => (
  <p className="flex items-center gap-2 text-subtitle text-muted-foreground">
    <Spinner />
    Looking for your workspace…
  </p>
);

const Account = ({ looked }: { looked: Promise<Status | null> }) => {
  const status = use(looked);

  if (status === null) {
    return (
      <p className="text-subtitle text-foreground" role="alert">
        {UNREADABLE_COPY}
      </p>
    );
  }

  if (status.account === null) {
    return (
      <div className="flex flex-col items-start gap-3">
        <p className="text-subtitle text-foreground">{SIGN_IN_COPY}</p>
        <a
          className="text-subtitle text-foreground underline"
          href={status.signInUrl}
          rel="noreferrer"
          target="_blank"
        >
          Sign in to Inteligir
        </a>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-start gap-3">
      <p className="text-subtitle text-foreground">{`Saving to ${status.account.email}'s workspace`}</p>
      <a
        className="text-subtitle text-foreground underline"
        href={status.account.workspaceUrl}
        rel="noreferrer"
        target="_blank"
      >
        Open your workspace
      </a>
      <p className="text-body text-muted-foreground">{SIGNED_IN_COPY}</p>
    </div>
  );
};

export const Welcome = ({ ask, firstLook }: WelcomeProps) => {
  const [looked, setLooked] = useState(firstLook);
  const [, startLooking] = useTransition();

  useEffect(() => {
    const again = () => {
      if (document.visibilityState === "visible") {
        startLooking(() => {
          setLooked(ask("status"));
        });
      }
    };

    document.addEventListener("visibilitychange", again);

    return () => {
      document.removeEventListener("visibilitychange", again);
    };
  }, [ask]);

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-4 bg-background p-8 text-foreground">
      <h1 className="text-display">Save to Inteligir</h1>
      <Suspense fallback={<Looking />}>
        <Account looked={looked} />
      </Suspense>
      <p className="text-body text-muted-foreground">
        Click the Inteligir button in the toolbar to save the page you&rsquo;re on, or right-click a
        page, a link or an image. The button and the right-click menu also take a screenshot of what
        shows, the whole page or an area you drag over (Alt+Shift+S). Before it saves, you pick a
        folder and a note, or turn that off in the popup to save straight to your workspace.
      </p>
    </main>
  );
};
