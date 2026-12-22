/** Has the auth client, imported after this call, talk to `url`: Node has no page to read it from. */
export const pointAuthClientAt = (url: string) => {
  process.env.BETTER_AUTH_URL = url;
};
