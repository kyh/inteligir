import { useId } from "react";

interface AccessListProps {
  children: React.ReactNode;
  label: string;
}

/** Who may reach the vault, one row each. */
export const AccessList = ({ children, label }: AccessListProps) => {
  const id = useId();

  return (
    <div className="space-y-2">
      <h3 id={id} className="text-subtitle text-strong">
        {label}
      </h3>
      <ul aria-labelledby={id} className="divide-y rounded-xl border">
        {children}
      </ul>
    </div>
  );
};

interface AccessRowProps {
  children: React.ReactNode;
  detail: string;
  name: string;
}

export const AccessRow = ({ children, detail, name }: AccessRowProps) => (
  <li className="flex items-center justify-between gap-4 px-3 py-2">
    <div className="min-w-0">
      <p className="wrap-anywhere">{name}</p>
      <p className="text-caption text-muted-foreground">{detail}</p>
    </div>
    {children}
  </li>
);
