import { InputCopy } from "@repo/ui/components/ui/input-copy";

interface CopyFieldProps {
  description?: React.ReactNode;
  label: string;
  value: string;
}

/** Something to paste elsewhere, whole. */
export const CopyField = ({ description, label, value }: CopyFieldProps) => (
  <div className="space-y-1">
    <InputCopy
      className="max-sm:[&_.truncate]:wrap-anywhere max-sm:[&_.truncate]:whitespace-normal"
      label={label}
      value={value}
      variant="button"
    />
    {description === undefined ? null : (
      <p className="text-caption text-muted-foreground">{description}</p>
    )}
  </div>
);
