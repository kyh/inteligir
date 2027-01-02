import { getAuth } from "@repo/service/auth/auth";

import "./workspace-folder.ts";

const [email] = process.argv.slice(2);

if (email === undefined) {
  throw new Error("Whose code? Pass an email: scripts/sign-in-code.ts ada@example.com");
}

const auth = await getAuth();

console.log(await auth.api.createVerificationOTP({ body: { email, type: "sign-in" } }));
