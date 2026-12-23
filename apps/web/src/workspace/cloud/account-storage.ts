import { forgetHeadingFolds } from "@repo/editor/heading-folds";
import { forgetKeptDocs } from "@repo/editor/file/kept-docs";

import { accountPrefs } from "../prefs.ts";
import { forgetKeptWrites } from "./kept-writes.ts";
import { forgetUnsyncedNotes } from "./unsynced-notes.ts";

const startOver = (accountId: string | null) => {
  accountPrefs.setState({ ...accountPrefs.getInitialState(), accountId }, true);
  forgetHeadingFolds();
  forgetKeptWrites();
  forgetUnsyncedNotes();

  if (typeof indexedDB !== "undefined") {
    void forgetKeptDocs();
  }
};

export const forgetAccountStorage = () => {
  startOver(null);
};

export const claimAccountStorage = (accountId: string) => {
  if (accountPrefs.getState().accountId !== accountId) {
    startOver(accountId);
  }
};
