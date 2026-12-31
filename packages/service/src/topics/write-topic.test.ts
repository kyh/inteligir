import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";

import { createRouterClient } from "@orpc/server";

import { deferBackgroundWith } from "../background.ts";
import { env } from "../env.ts";
import { readNotes } from "../meaning/read-notes.ts";
import { personId } from "../test-support/auth-requests.test-utils.ts";
import { startFromEmptyDatabase } from "../test-support/db-suite.test-utils.ts";
import { startFakeModel } from "../test-support/fake-model.test-utils.ts";
import { createAccessKey } from "../vault/access-keys.ts";
import { deviceRouter } from "../vault/device-router.ts";
import { createNote, readNote } from "../vault/notes.ts";

describe("a topic page", () => {
  startFromEmptyDatabase();

  let model: Awaited<ReturnType<typeof startFakeModel>>;
  let owner = "";
  let key = "";
  const started: Promise<void>[] = [];

  const device = () =>
    createRouterClient(deviceRouter, {
      context: { headers: new Headers({ authorization: `Bearer ${key}` }) },
    });

  const write = async (topic: string, again = false) =>
    await device().topics.write({ again, topic });

  const finishReading = async () => {
    await Promise.all(started.splice(0));
    await readNotes(owner);
  };

  before(async () => {
    deferBackgroundWith((task) => {
      started.push(task());
    });
    model = await startFakeModel({ port: Number(new URL(env.AI_GATEWAY_STAND_IN ?? "").port) });
    owner = await personId();
    key = await createAccessKey(owner, "sync", "Laptop");

    await createNote(owner, "Garden/Loam", "Loam drains well.");
    await createNote(owner, "Kitchen/Bread", "Feed the sourdough daily.");
  });

  after(async () => {
    await Promise.all(started);
    await model.close();
  });

  it("is refused, and nothing sent, while search by meaning is off", async () => {
    await assert.rejects(write("Earth"), /Search by meaning is off/u);
    assert.deepStrictEqual(model.asked, []);
  });

  it("is written from the notes about it alone", async () => {
    await device().meaning.turn({ on: true });
    await finishReading();
    model.asked.length = 0;

    assert.deepStrictEqual(await write(" Earth: "), { path: "Topics/Earth.md", written: true });

    const [, prompt = ""] = model.asked;
    assert.match(prompt, /Loam drains well/u);
    assert.doesNotMatch(prompt, /sourdough/u);

    const { text } = await readNote(owner, "Topics/Earth.md", 0);
    assert.match(text, /^The first note says so\.\[\^1\]$/mu);
    assert.match(text, /^\[\^1\]: \[\[Garden\/Loam\|Loam\]\]$/mu);
  });

  it("is written again only when asked, and never from a topic page", async () => {
    await finishReading();
    model.asked.length = 0;
    assert.deepStrictEqual(await write("earth"), { path: "Topics/Earth.md", written: false });
    assert.deepStrictEqual(model.asked, []);

    assert.deepStrictEqual(await write("earth", true), { path: "Topics/Earth.md", written: true });
    assert.doesNotMatch(model.asked[1] ?? "", /first note says so/u);
  });

  it("isn't kept when no note is about it, or the model's answer is no use", async () => {
    await assert.rejects(write("Submarines"), /say too little about “Submarines”/u);
    await assert.rejects(write("???"), /Name the topic in words/u);

    model.writeNext("Loam drai");
    await assert.rejects(write("Loam"), /answer couldn't be used\. Try again in a minute/u);

    model.writeNext(JSON.stringify({ introduction: { sentences: [] }, sections: [] }));
    await assert.rejects(write("Loam"), /say too little/u);

    model.failWith(402);
    await assert.rejects(write("Loam"), /check its credits/u);
    model.failWith(null);

    await assert.rejects(readNote(owner, "Topics/Loam.md", 0), /There is no/u);
  });
});
