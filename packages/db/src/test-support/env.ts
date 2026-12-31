/** Has the site's own database be at `url`, in the Turso organization `org`. */
export const setDatabaseEnv = (url: string, org: string) => {
  process.env.TURSO_DATABASE_URL = url;
  process.env.TURSO_ORG = org;
};
