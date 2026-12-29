import { useId } from "react";

import { Panel, Row } from "#/components/panel.tsx";

interface ConnectionProps {
  action?: React.ReactNode;
  children?: React.ReactNode;
  detail: React.ReactNode;
  name: string;
}

/** One place bookmarks come from: what it is, what to press, and what setting it up takes. */
export const Connection = ({ action, children, detail, name }: ConnectionProps) => {
  const id = useId();

  return (
    <section aria-labelledby={id}>
      <Panel>
        <div className="flex flex-col gap-4">
          <Row label={<h3 id={id}>{name}</h3>} hint={detail} action={action} />
          {children}
        </div>
      </Panel>
    </section>
  );
};
