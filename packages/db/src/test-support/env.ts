interface DatabaseEnv {
  org: string;
  url?: string;
}

/** Has the databases be in the Turso organization `org`, or beside the local file at `url`. */
export const setDatabaseEnv = ({ org, url = "" }: DatabaseEnv) => {
  process.env.TURSO_API_TOKEN = "a-token";
  process.env.TURSO_DATABASE_URL = url;
  process.env.TURSO_ORG = org;
};
