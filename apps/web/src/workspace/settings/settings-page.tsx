import { Button } from "@repo/ui/components/button";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "@repo/ui/components/sidebar-menu";
import { useTheme } from "@repo/ui/lib/theme";
import type { Theme } from "@repo/ui/lib/theme-choice";
import {
  ArrowLeft as ArrowLeftIcon,
  Download01 as ImportIcon,
  Edit05 as EditorIcon,
  InfoCircle as AboutIcon,
  Palette as AppearanceIcon,
  Repeat01 as RoutinesIcon,
  Zap as AutomationsIcon,
  Stars02 as AgentIcon,
  Upload01 as ExportIcon,
  User01 as UserIcon,
} from "@untitledui/icons";
import { useState } from "react";

import { LICENSES_PATH } from "#/lib/site-config.ts";
import {
  EDITOR_FONTS,
  EDITOR_LEADINGS,
  EDITOR_MEASURES,
  EDITOR_SIZES,
} from "../appearance-options.ts";
import { workspaceGoes } from "../workspace-history.ts";
import { devicePrefs, usePref } from "../prefs.ts";
import { AccountSection } from "./account-section.tsx";
import { ExportSection } from "./export-section.tsx";
import { ImportSection } from "./import-section.tsx";
import { AutomationsSection } from "./automations-section.tsx";
import { RoutinesSection } from "./routines-section.tsx";
import { ChoiceRow, Row, Section } from "./settings-chrome.tsx";
import { SpellcheckRow } from "./spellcheck-row.tsx";
import { UpdatesRow } from "./updates-row.tsx";

const THEMES: readonly { value: Theme; label: string }[] = [
  { label: "System", value: "system" },
  { label: "Light", value: "light" },
  { label: "Dark", value: "dark" },
];

const NAV = [
  { icon: UserIcon, id: "account", label: "Account" },
  { icon: AgentIcon, id: "agent", label: "Agent" },
  { icon: RoutinesIcon, id: "routines", label: "Routines" },
  { icon: AutomationsIcon, id: "automations", label: "Automations" },
  { icon: ImportIcon, id: "import", label: "Import" },
  { icon: ExportIcon, id: "export", label: "Export" },
  { icon: AppearanceIcon, id: "appearance", label: "Appearance" },
  { icon: EditorIcon, id: "editor", label: "Editor" },
  { icon: AboutIcon, id: "about", label: "About" },
] as const;

type SectionId = (typeof NAV)[number]["id"];

const LANDS_WITHIN_PX = 96;

const sectionInView = (main: HTMLElement) => {
  const atEnd = main.scrollTop + main.clientHeight >= main.scrollHeight - 2;
  const top = main.getBoundingClientRect().top + LANDS_WITHIN_PX;
  let shown: SectionId = NAV[0].id;

  for (const entry of NAV) {
    const section = main.querySelector(`#${entry.id}`);

    if (atEnd || (section !== null && section.getBoundingClientRect().top <= top)) {
      shown = entry.id;
    }
  }

  return shown;
};

const AppearanceSection = () => {
  const { theme, setTheme } = useTheme();

  return (
    <Section id="appearance" title="Appearance">
      <Row label="Theme" description="System follows your device's light or dark setting.">
        <ChoiceRow label="Theme" options={THEMES} value={theme} onChange={setTheme} />
      </Row>
    </Section>
  );
};

const EditorSection = () => {
  const [appearance, setAppearance] = usePref(devicePrefs, "appearance");

  return (
    <Section id="editor" title="Editor">
      <Row label="Font">
        <ChoiceRow
          label="Editor font"
          options={EDITOR_FONTS}
          value={appearance.font}
          onChange={(font) => {
            setAppearance({ ...appearance, font });
          }}
        />
      </Row>
      <Row label="Text size">
        <ChoiceRow
          label="Text size"
          options={EDITOR_SIZES}
          value={appearance.size}
          onChange={(size) => {
            setAppearance({ ...appearance, size });
          }}
        />
      </Row>
      <Row label="Line height">
        <ChoiceRow
          label="Line height"
          options={EDITOR_LEADINGS}
          value={appearance.leading}
          onChange={(leading) => {
            setAppearance({ ...appearance, leading });
          }}
        />
      </Row>
      <Row label="Line width" description="How wide a note's text runs.">
        <ChoiceRow
          label="Measure"
          options={EDITOR_MEASURES}
          value={appearance.measure}
          onChange={(measure) => {
            setAppearance({ ...appearance, measure });
          }}
        />
      </Row>
      <SpellcheckRow />
    </Section>
  );
};

export const SettingsPage = () => {
  const [shown, setShown] = useState<SectionId>(NAV[0].id);

  return (
    <div className="flex h-full min-h-0">
      <nav
        className="flex w-52 shrink-0 flex-col gap-4 border-r border-border bg-hover p-2 max-sm:hidden"
        aria-label="Settings"
      >
        <Button
          variant="ghost"
          className="justify-start self-start"
          onClick={() => {
            workspaceGoes.closeSettings();
          }}
        >
          <ArrowLeftIcon />
          Workspace
        </Button>
        <SidebarMenu aria-label="Sections">
          {NAV.map((entry) => (
            <SidebarMenuItem key={entry.id}>
              <SidebarMenuButton
                icon={entry.icon}
                isActive={shown === entry.id}
                onClick={() => {
                  document.querySelector(`#${entry.id}`)?.scrollIntoView();
                }}
              >
                {entry.label}
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </nav>
      <main
        className="min-w-0 flex-1 overflow-y-auto"
        data-settings
        onScroll={(event) => {
          setShown(sectionInView(event.currentTarget));
        }}
      >
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-10 px-6 pt-10 pb-24 sm:px-10">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              className="-ml-2 sm:hidden"
              aria-label="Back to the workspace"
              onClick={() => {
                workspaceGoes.closeSettings();
              }}
            >
              <ArrowLeftIcon />
            </Button>
            <h1 className="m-0 text-display font-bold">Settings</h1>
          </div>
          <AccountSection />
          <RoutinesSection />
          <AutomationsSection />
          <ImportSection />
          <ExportSection />
          <AppearanceSection />
          <EditorSection />
          <Section id="about" title="About">
            <UpdatesRow />
            <Row label="Licenses">
              <a
                href={LICENSES_PATH}
                target="_blank"
                rel="noopener noreferrer"
                className="text-muted-foreground underline underline-offset-4 transition-colors duration-80 hover:text-foreground"
              >
                Open-source software Inteligir is built on
              </a>
            </Row>
          </Section>
        </div>
      </main>
    </div>
  );
};
