import { createHash, generateKeyPairSync, randomBytes, sign } from "node:crypto";

import { z } from "zod";

const jwkSchema = z.object({ x: z.string(), y: z.string() });

const sha256 = (data: Buffer | string) => createHash("sha256").update(data).digest();

/** CBOR for the few shapes a passkey's registration holds. */
const bytes = (data: Buffer) =>
  Buffer.concat([
    data.length < 256
      ? Buffer.from([0x58, data.length])
      : Buffer.from([0x59, Math.floor(data.length / 256), data.length % 256]),
    data,
  ]);

const text = (value: string) =>
  Buffer.concat([Buffer.from([0x60 + value.length]), Buffer.from(value)]);

const PRESENT_AND_VERIFIED = 0x05;
const HOLDS_KEY = 0x40;

/** A passkey kept in memory, answering a server's challenges as a phone or a laptop does. */
export const createAuthenticator = (origin: string) => {
  const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
  const { x, y } = jwkSchema.parse(publicKey.export({ format: "jwk" }));
  const id = randomBytes(16);

  const coseKey = Buffer.concat([
    Buffer.from([0xa5, 0x01, 0x02, 0x03, 0x26, 0x20, 0x01, 0x21]),
    bytes(Buffer.from(x, "base64url")),
    Buffer.from([0x22]),
    bytes(Buffer.from(y, "base64url")),
  ]);

  const authenticatorData = (flags: number, rest = Buffer.alloc(0)) =>
    Buffer.concat([sha256(new URL(origin).hostname), Buffer.from([flags, 0, 0, 0, 0]), rest]);

  const clientData = (type: string, challenge: string) =>
    Buffer.from(JSON.stringify({ challenge, crossOrigin: false, origin, type }));

  const credential = (response: Record<string, string>) => ({
    clientExtensionResults: {},
    id: id.toString("base64url"),
    rawId: id.toString("base64url"),
    response,
    type: "public-key",
  });

  return {
    create(challenge: string) {
      const held = Buffer.concat([Buffer.alloc(16), Buffer.from([0, id.length]), id, coseKey]);

      const attestation = Buffer.concat([
        Buffer.from([0xa3]),
        text("fmt"),
        text("none"),
        text("attStmt"),
        Buffer.from([0xa0]),
        text("authData"),
        bytes(authenticatorData(PRESENT_AND_VERIFIED + HOLDS_KEY, held)),
      ]);

      return credential({
        attestationObject: attestation.toString("base64url"),
        clientDataJSON: clientData("webauthn.create", challenge).toString("base64url"),
      });
    },

    get(challenge: string) {
      const data = authenticatorData(PRESENT_AND_VERIFIED);
      const client = clientData("webauthn.get", challenge);
      const signature = sign("sha256", Buffer.concat([data, sha256(client)]), privateKey);

      return credential({
        authenticatorData: data.toString("base64url"),
        clientDataJSON: client.toString("base64url"),
        signature: signature.toString("base64url"),
      });
    },
  };
};
