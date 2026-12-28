type Search = Record<string, string | string[] | undefined>;

/** The signed request an assistant's connect carries from page to page, or null where there is none. */
export const oauthQueryOf = (search: Search) => {
  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(search)) {
    for (const each of [value ?? []].flat()) {
      params.append(key, each);
    }
  }

  return params.has("sig") ? params.toString() : null;
};
