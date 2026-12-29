interface AuthHeaderProps {
  title: React.ReactNode;
  description?: React.ReactNode;
}

export const AuthHeader = ({ title, description }: AuthHeaderProps) => (
  <div className="flex flex-col gap-1 text-center">
    <h1 className="text-title text-strong text-balance">{title}</h1>
    {description === undefined ? null : (
      <p className="text-muted-foreground text-balance">{description}</p>
    )}
  </div>
);
