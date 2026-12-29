const LINK = /https?:\/\/[^\s<>"]+/u;

/** The link in what an app shared. Most put it in the text, after a few words of their own. */
export const sharedLink = (search: Record<string, string | string[] | undefined>) => {
  for (const shared of [search.url, search.text, search.title].flat()) {
    const link = LINK.exec(shared ?? "")?.[0];

    if (link !== undefined && URL.canParse(link)) {
      return link;
    }
  }

  return null;
};
