import { Button } from "@repo/ui/components/button";

import { Row } from "#/components/section.tsx";
import { copyText } from "#/lib/copy-text.ts";

/** Something to paste elsewhere, whole. */
export const AddressRow = ({
  description,
  label,
  primary = false,
  value,
}: {
  description?: React.ReactNode;
  label: string;
  /** The next thing to do on the page. */
  primary?: boolean;
  value: string;
}) => (
  <Row label={label} description={description} stacked>
    <div className="flex items-center gap-2">
      <code className="min-w-0 flex-1 rounded-lg bg-hover px-3 py-2 text-caption [overflow-wrap:anywhere] select-all">
        {value}
      </code>
      <Button
        variant={primary ? "primary" : "secondary"}
        aria-label={`Copy: ${label}`}
        onClick={() => {
          void copyText(value);
        }}
      >
        Copy
      </Button>
    </div>
  </Row>
);
