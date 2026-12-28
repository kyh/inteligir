interface PageHeaderProps {
  children: React.ReactNode;
}

export const PageHeader = ({ children }: PageHeaderProps) => (
  <header className="flex h-20 items-center justify-between md:h-24">
    <h1 className="text-display text-strong">{children}</h1>
  </header>
);
