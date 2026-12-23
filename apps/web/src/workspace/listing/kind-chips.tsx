import { CHIP_ORDER, KIND_CHIP_LABELS } from "@repo/client/workspace-labels";
import type { FileKind } from "@repo/contract/files/file-kind";
import { isFileKind } from "@repo/contract/files/file-kind";
import { ToggleChip, ToggleGroup } from "@repo/ui/components/toggle-group";

const presentKinds = (counts: Readonly<Partial<Record<FileKind, number>>> | undefined) =>
  CHIP_ORDER.filter((kind) => (counts?.[kind] ?? 0) > 0);

export interface KindChipsProps {
  counts: Readonly<Partial<Record<FileKind, number>>> | undefined;
  kind: FileKind | null;
  onKindChange: (kind: FileKind | null) => void;
}

export const KindChips = ({ counts, kind, onKindChange }: KindChipsProps) => {
  const kinds = presentKinds(counts);
  const offered = kind !== null && !kinds.includes(kind) ? [...kinds, kind] : kinds;

  if (offered.length < 2) {
    return null;
  }

  return (
    <div className="flex shrink-0 items-center gap-1 px-4 pt-3">
      <ToggleGroup<string>
        aria-label="Kind"
        value={kind === null ? [] : [kind]}
        onValueChange={([picked]) => {
          onKindChange(picked !== undefined && isFileKind(picked) ? picked : null);
        }}
      >
        {offered.map((option) => (
          <ToggleChip key={option} value={option}>
            {KIND_CHIP_LABELS[option]}
            <span className="text-caption opacity-70 tabular-nums">{counts?.[option] ?? 0}</span>
          </ToggleChip>
        ))}
      </ToggleGroup>
    </div>
  );
};
