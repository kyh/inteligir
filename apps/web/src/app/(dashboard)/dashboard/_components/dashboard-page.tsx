import { Suspense } from "react";

import { SignedIn } from "./signed-in.tsx";
import type { SignedInProps } from "./signed-in.tsx";
import { Waiting } from "./waiting.tsx";

interface DashboardPageProps extends SignedInProps {
  description: string;
  title: string;
}

/** A page of the dashboard: its title, then what only somebody signed in sees. */
export const DashboardPage = ({ description, title, ...signedIn }: DashboardPageProps) => (
  <div className="mx-auto flex w-full max-w-xl flex-col gap-10 px-6 pt-6 pb-16 md:pt-10">
    <header className="space-y-2">
      <h1 className="text-display text-strong">{title}</h1>
      <p className="text-muted-foreground text-pretty">{description}</p>
    </header>
    <Suspense fallback={<Waiting>Opening</Waiting>}>
      <SignedIn {...signedIn} />
    </Suspense>
  </div>
);
