import { requireNativeModule } from "expo";

interface WebDatabasesModule {
  removeWebDatabases: () => Promise<void>;
}

/** Removes every note the editor's web view keeps in IndexedDB. */
export const removeWebDatabases = async () => {
  await requireNativeModule<WebDatabasesModule>("WebDatabases").removeWebDatabases();
};
