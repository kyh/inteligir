const TEMPLATES_FOLDER = "Templates";

interface Place {
  readonly id: string;
  readonly parentId: string | null;
  readonly title: string;
}

/** The files in the top-level Templates folder, the ones New from a template offers. */
export const templatesOf = (titles: {
  readonly folders: readonly Place[];
  readonly targets: readonly Place[];
}) => {
  const folder = titles.folders.find(
    ({ parentId, title }) =>
      parentId === null && title.trim().toLowerCase() === TEMPLATES_FOLDER.toLowerCase(),
  );

  return folder === undefined
    ? []
    : titles.targets
        .filter(({ parentId }) => parentId === folder.id)
        .toSorted((one, other) => one.title.localeCompare(other.title));
};
