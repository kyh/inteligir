import type { LibraryRule } from "@repo/contract/library/library-rules";
import { Button } from "@repo/ui/components/button";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight as ArrowIcon } from "@untitledui/icons";

import { useLibraryQueries } from "../cloud/library-context.tsx";
import { folderPaths } from "../library/folder-paths.ts";
import { useLibraryCommands } from "../library/library-commands-context.tsx";
import { Row, Section } from "./settings-chrome.tsx";

const RuleList = ({
  label,
  rules,
  folderLabel,
}: {
  label: string;
  rules: readonly LibraryRule[];
  folderLabel: (id: string) => string;
}) => {
  const commands = useLibraryCommands();

  if (rules.length === 0) {
    return null;
  }

  return (
    <ul className="m-0 flex w-full list-none flex-col p-0" aria-label={label}>
      {rules.map((rule) => {
        const from = rule.kind === "site" ? rule.site : folderLabel(rule.parentId);
        const to = rule.kind === "site" ? folderLabel(rule.parentId) : `#${rule.tag}`;

        return (
          <li key={rule.id} className="flex h-9 items-center gap-2">
            <span className="truncate">{from}</span>
            <ArrowIcon aria-label="goes to" size={14} className="shrink-0 text-muted-foreground" />
            <span className="truncate text-muted-foreground">{to}</span>
            <Button
              variant="ghost"
              className="ml-auto"
              aria-label={`Delete the rule ${from} to ${to}`}
              onClick={() => {
                commands.removeRule(rule.id);
              }}
            >
              Delete
            </Button>
          </li>
        );
      })}
    </ul>
  );
};

export const SortingSection = () => {
  const commands = useLibraryCommands();
  const scopes = useQuery(useLibraryQueries().scopes()).data;
  const rules = scopes?.rules ?? [];
  const labels = new Map(folderPaths(scopes?.containers ?? []).map((row) => [row.id, row.label]));
  const folderLabel = (id: string) => labels.get(id) ?? "A deleted folder";

  return (
    <Section id="sorting" title="Sorting">
      <Row
        label="Sites"
        description="A new save from a site goes straight to its folder, and still waits in the inbox."
        stacked
      >
        <div className="flex flex-col items-start gap-1">
          <RuleList
            label="Site rules"
            rules={rules.filter((rule) => rule.kind === "site")}
            folderLabel={folderLabel}
          />
          <Button
            variant="secondary"
            onClick={() => {
              commands.addSiteRule();
            }}
          >
            Add a site…
          </Button>
        </div>
      </Row>
      <Row
        label="Folder tags"
        description="Whatever lands in a folder, or in a folder inside it, gets its tag."
        stacked
      >
        <div className="flex flex-col items-start gap-1">
          <RuleList
            label="Folder tags"
            rules={rules.filter((rule) => rule.kind === "tag")}
            folderLabel={folderLabel}
          />
          <Button
            variant="secondary"
            onClick={() => {
              commands.addTagRule();
            }}
          >
            Add a folder tag…
          </Button>
        </div>
      </Row>
    </Section>
  );
};
