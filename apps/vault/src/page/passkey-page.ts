// Browsers turn the server's options into a passkey request by themselves, so there is no library
// here and nothing to bundle.

const AUTH = "/api/auth";

const say = (form: HTMLFormElement, message: string) => {
  const line = form.querySelector("[data-problem]");

  if (line !== null) {
    line.textContent = message;
  }
};

const textAt = (value: unknown, key: string) => {
  const held: unknown =
    typeof value === "object" && value !== null ? Reflect.get(value, key) : undefined;

  return typeof held === "string" ? held : null;
};

const ask = async (path: string, init: RequestInit = {}) => {
  const response = await fetch(`${AUTH}${path}`, init);
  const answer: unknown = await response.json();

  if (!response.ok) {
    throw new Error(
      textAt(answer, "message") ??
        textAt(answer, "error_description") ??
        "That didn't work. Try again.",
    );
  }

  return answer;
};

const send = async (path: string, body: object) =>
  await ask(path, {
    body: JSON.stringify(body),
    headers: { "content-type": "application/json" },
    method: "POST",
  });

const isCreation = (value: unknown): value is PublicKeyCredentialCreationOptionsJSON =>
  textAt(value, "challenge") !== null;

const isRequest = (value: unknown): value is PublicKeyCredentialRequestOptionsJSON =>
  textAt(value, "challenge") !== null;

const responseOf = (credential: Credential | null) => {
  if (!(credential instanceof PublicKeyCredential)) {
    throw new TypeError("This browser made no passkey.");
  }

  return credential.toJSON();
};

/** The assistant's request, which the OAuth server signed into this page's address. */
const oauthQuery = () => {
  const query = window.location.search.slice(1);

  return new URLSearchParams(query).has("sig") ? { oauth_query: query } : {};
};

const signIn = async () => {
  const options = await ask("/passkey/generate-authenticate-options");

  if (!isRequest(options)) {
    throw new TypeError("The server's answer made no sense. Try again.");
  }

  const credential = await navigator.credentials.get({
    publicKey: PublicKeyCredential.parseRequestOptionsFromJSON(options),
  });

  const answer = await send("/passkey/verify-authentication", {
    response: responseOf(credential),
    ...oauthQuery(),
  });

  window.location.assign(textAt(answer, "url") ?? "/");
};

const register = async (form: HTMLFormElement) => {
  const code = new FormData(form).get("code");

  const options = await ask("/passkey/generate-register-options", {
    headers: typeof code === "string" ? { "x-setup-code": code } : {},
  });

  if (!isCreation(options)) {
    throw new TypeError("The server's answer made no sense. Try again.");
  }

  const credential = await navigator.credentials.create({
    publicKey: PublicKeyCredential.parseCreationOptionsFromJSON(options),
  });

  await send("/passkey/verify-registration", {
    createSession: typeof code === "string",
    response: responseOf(credential),
  });

  if (typeof code !== "string") {
    form.replaceChildren("Passkey added.");

    return;
  }

  window.location.assign("/");
};

const consent = async (form: HTMLFormElement, decision: string) => {
  const answer = await send("/oauth2/consent", {
    ...(decision === "allow"
      ? { accept: true, scope: new FormData(form).get("access") }
      : { accept: false }),
    ...oauthQuery(),
  });

  window.location.assign(textAt(answer, "url") ?? "/");
};

const run = async (form: HTMLFormElement, submitter: HTMLElement | null) => {
  switch (form.dataset.passkey) {
    case "consent": {
      await consent(form, submitter instanceof HTMLButtonElement ? submitter.value : "deny");
      break;
    }

    case "register": {
      await register(form);
      break;
    }

    default: {
      await signIn();
    }
  }
};

const sentenceOf = (error: unknown) => {
  if (error instanceof DOMException && error.name === "NotAllowedError") {
    return "Cancelled, or it took too long.";
  }

  if (error instanceof DOMException && error.name === "InvalidStateError") {
    return "This device already has a passkey for this server.";
  }

  return error instanceof Error ? error.message : "That didn't work. Try again.";
};

const submit = async (form: HTMLFormElement, submitter: HTMLElement | null) => {
  say(form, "");

  try {
    await run(form, submitter);
  } catch (error) {
    say(form, sentenceOf(error));
  }
};

for (const form of document.querySelectorAll<HTMLFormElement>("form[data-passkey]")) {
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    void submit(form, event.submitter);
  });
}
