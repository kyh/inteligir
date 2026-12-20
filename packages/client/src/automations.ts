import type { Automation } from "@repo/contract/workspace/automations";
import type { JsonValue } from "@repo/contract/workspace/canonical-json";
import { coerceValue } from "@repo/contract/workspace/properties";
import type { PropertyDef } from "@repo/contract/workspace/properties";
import { z } from "zod";

export interface AutomationDraft {
  readonly id: string | undefined;
  readonly name: string;
  readonly folderId: string | null;
  readonly property: string;
  readonly is: JsonValue | undefined;
  readonly setProperty: string;
  readonly setValue: JsonValue | undefined;
  readonly moreSets: Automation["set"];
  readonly moveTo: string | null;
  readonly paused: boolean;
}

export const BLANK_AUTOMATION: AutomationDraft = {
  folderId: null,
  id: undefined,
  is: undefined,
  moreSets: [],
  moveTo: null,
  name: "",
  paused: false,
  property: "",
  setProperty: "",
  setValue: undefined,
};

export const automationDraftOf = (rule: Automation) => {
  const [first, ...rest] = rule.set;

  const draft: AutomationDraft = {
    folderId: rule.folderId,
    id: rule.id,
    is: rule.when.is,
    moreSets: rest,
    moveTo: rule.moveTo,
    name: rule.name,
    paused: rule.paused,
    property: rule.when.property,
    setProperty: first?.property ?? "",
    setValue: first?.value,
  };

  return draft;
};

// Values typed in the editor are read-only JSON; the wire wants zod's own JSON type.
const wireJson = (value: JsonValue) => z.json().parse(value);

const setsOf = (draft: AutomationDraft) => {
  if (draft.setProperty === "") {
    return [...draft.moreSets];
  }

  const first =
    draft.setValue === undefined
      ? { property: draft.setProperty }
      : { property: draft.setProperty, value: wireJson(draft.setValue) };

  return [first, ...draft.moreSets];
};

export const automationOfDraft = (draft: AutomationDraft) => {
  const rule = {
    folderId: draft.folderId,
    moveTo: draft.moveTo,
    name: draft.name.trim(),
    paused: draft.paused,
    set: setsOf(draft),
    when:
      draft.is === undefined
        ? { property: draft.property }
        : { is: wireJson(draft.is), property: draft.property },
  };

  return draft.id === undefined ? rule : { ...rule, id: draft.id };
};

export const draftReady = (draft: AutomationDraft) =>
  draft.name.trim() !== "" &&
  draft.property !== "" &&
  (draft.setProperty !== "" || draft.moveTo !== null || draft.moreSets.length > 0);

const scalar = z.union([z.string(), z.number(), z.boolean()]);

export const shownValueText = (value: JsonValue | undefined) => {
  const one = scalar.safeParse(value);

  if (one.success) {
    return String(one.data);
  }

  const list = z.array(scalar).safeParse(value);

  return list.success ? list.data.map(String).join(", ") : "";
};

/** A value typed as text, read as the property's type; empty text is no value. */
export const valueFromText = (def: PropertyDef | undefined, text: string) => {
  const typed: JsonValue = def === undefined ? text : (coerceValue(def.type, text) ?? text);
  const value: JsonValue | undefined = text.trim() === "" ? undefined : typed;

  return value;
};

const shownValue = (value: JsonValue) => {
  if (value === true) {
    return "checked";
  }

  if (value === false) {
    return "unchecked";
  }

  return Array.isArray(value)
    ? value.map((entry) => JSON.stringify(entry)).join(", ")
    : JSON.stringify(value);
};

const quoted = (value: JsonValue) => {
  const text = z.string().safeParse(value);

  return text.success ? `“${text.data}”` : shownValue(value);
};

/** What an automation does, as one sentence: "When Status becomes “Done” in Tasks, …". */
export const automationSentence = (rule: Automation, folderTitle: (folderId: string) => string) => {
  const { is, property } = rule.when;

  const trigger =
    is === undefined ? `When ${property} changes` : `When ${property} becomes ${quoted(is)}`;

  const where = rule.folderId === null ? "" : ` in ${folderTitle(rule.folderId)}`;

  const steps = [
    ...rule.set.map(({ property: name, value }) =>
      value === undefined ? `clear ${name}` : `set ${name} to ${quoted(value)}`,
    ),
    ...(rule.moveTo === null ? [] : [`move it to ${folderTitle(rule.moveTo)}`]),
  ];

  return `${trigger}${where}, ${steps.join(" and ")}.`;
};
