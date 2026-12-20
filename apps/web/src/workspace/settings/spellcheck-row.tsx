import { Switch } from "@repo/ui/components/switch";
import { devicePrefs, usePref } from "../prefs.ts";
import { Row } from "./settings-chrome.tsx";

export const SpellcheckRow = () => {
  const [enabled, setEnabled] = usePref(devicePrefs, "spellcheck");

  return (
    <Row label="Spell check" description="Underlines misspellings as you write.">
      <span className="-mr-2.5 flex">
        <Switch aria-label="Spell check" checked={enabled} onCheckedChange={setEnabled} />
      </span>
    </Row>
  );
};
