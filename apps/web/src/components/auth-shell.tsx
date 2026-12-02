import Link from "next/link";

import { Input } from "@repo/ui/components/input";

import { siteConfig } from "#/lib/site-config.ts";

export const AuthShell = ({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer: React.ReactNode;
}) => (
  <main className="flex min-h-dvh w-full items-start justify-center px-6 pt-[18svh] pb-16">
    <div className="w-full max-w-sm">
      <Link href="/" className="mb-10 block text-center text-subtitle font-semibold">
        {siteConfig.name}
      </Link>
      <h1 className="text-center text-title font-semibold">{title}</h1>
      <p className="mt-1 mb-6 text-center text-body text-muted-foreground">{subtitle}</p>
      {children}
      <div className="mt-6 text-center text-body text-muted-foreground">{footer}</div>
    </div>
  </main>
);

export const AuthField = ({
  id,
  label,
  hint,
  ...input
}: { id: string; label: string; hint?: string } & React.ComponentProps<"input">) => (
  <div className="grid gap-1.5">
    <label htmlFor={id} className="text-body text-muted-foreground select-none">
      {label}
    </label>
    <Input id={id} {...input} />
    {hint === undefined ? null : <p className="text-caption text-muted-foreground">{hint}</p>}
  </div>
);

export const AuthError = ({ message }: { message: string | null }) => {
  if (message === null) {
    return null;
  }

  return (
    <p role="alert" className="text-body text-destructive">
      {message}
    </p>
  );
};
