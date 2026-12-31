import { Brand } from "#/components/brand.tsx";

interface LegalPageProps {
  readonly parts: readonly {
    readonly heading: string;
    readonly paragraphs: readonly string[];
  }[];
  readonly summary: string;
  readonly title: string;
  readonly updated: string;
}

/** What the site tells the people who have an account on it. */
export const LegalPage = ({ parts, summary, title, updated }: LegalPageProps) => (
  <div className="p-2">
    <header>
      <Brand href="/" />
    </header>
    <main className="mx-auto flex max-w-xl flex-col gap-8 px-4 pt-10 pb-16">
      <header className="space-y-2">
        <h1 className="text-display text-strong">{title}</h1>
        <p className="text-muted-foreground text-pretty">{summary}</p>
        <p className="text-caption text-muted-foreground">Last changed {updated}</p>
      </header>
      {parts.map(({ heading, paragraphs }) => (
        <section key={heading} className="space-y-2">
          <h2 className="text-subtitle text-strong">{heading}</h2>
          {paragraphs.map((paragraph) => (
            <p key={paragraph} className="text-pretty">
              {paragraph}
            </p>
          ))}
        </section>
      ))}
    </main>
  </div>
);
