// Optional peers drizzle can use, which the workspace holds for something else. Taking them would
// put a phone's or the vault server's native module behind the site's database.
const NOT_DRIZZLES = ["better-sqlite3", "expo-sqlite"];

export const hooks = {
  readPackage(manifest) {
    if (manifest.name === "drizzle-orm") {
      for (const peer of NOT_DRIZZLES) {
        delete manifest.peerDependencies?.[peer];
        delete manifest.peerDependenciesMeta?.[peer];
      }
    }

    return manifest;
  },
};
