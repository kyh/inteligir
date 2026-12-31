import { getAuth } from "./auth.ts";

const [email] = process.argv.slice(2);

if (email === undefined) {
  throw new Error("Whose code? pnpm sign-in-code ada@example.com");
}

const auth = await getAuth();

console.log(await auth.api.createVerificationOTP({ body: { email, type: "sign-in" } }));
