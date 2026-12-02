import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  isAddressLiteral,
  isLoopbackName,
  isPrivateUseName,
  namesPrivateSpace,
} from "./host-names.ts";

describe(isLoopbackName.name, () => {
  it("names localhost and every name under it, in any case and with a trailing dot", () => {
    for (const name of ["localhost", "LOCALHOST", "localhost.", "a.localhost", "x.y.Localhost"]) {
      assert.strictEqual(isLoopbackName(name), true, name);
    }

    for (const name of ["localhost.com", "mylocalhost", "example.com"]) {
      assert.strictEqual(isLoopbackName(name), false, name);
    }
  });
});

describe(isPrivateUseName.name, () => {
  it("names one label and the suffixes a home or an office keeps", () => {
    for (const name of ["nas", "wiki.", "printer.local", "box.home.arpa", "git.corp", "a.lan"]) {
      assert.strictEqual(isPrivateUseName(name), true, name);
    }

    for (const name of ["example.com", "local.example.com", "lan.example"]) {
      assert.strictEqual(isPrivateUseName(name), false, name);
    }
  });
});

describe(isAddressLiteral.name, () => {
  it("reads every spelling of an address from the host URL writes", () => {
    for (const url of [
      "http://93.184.216.34/",
      "http://192.168.1/",
      "http://2130706433/",
      "http://0x7f.0.0.1/",
      "http://127.0.0.1./",
      "http://[::1]/",
      "http://[::ffff:10.0.0.1]/",
      "http://[2606:4700:4700::1111]/",
    ]) {
      assert.strictEqual(isAddressLiteral(new URL(url).hostname), true, url);
    }
  });

  it("leaves a name that holds numbers a name", () => {
    for (const url of ["https://172.16.example/", "https://1e3/", "https://127.0.0.1.example/"]) {
      assert.strictEqual(isAddressLiteral(new URL(url).hostname), false, url);
    }
  });
});

describe(namesPrivateSpace.name, () => {
  it("reads a private place from the address's spelling alone", () => {
    for (const url of [
      "http://localhost:8080/a",
      "http://nas/photo.jpg",
      "http://printer.local/status",
      "http://192.168.1.1/admin.png",
      "http://192.168.1/x.png",
      "http://0xc0.0xa8.1.1/x.png",
      "http://8.8.8.8/x.png",
      "http://[::1]/x",
      "not a url",
    ]) {
      assert.strictEqual(namesPrivateSpace(url), true, url);
    }
  });

  it("leaves a public name public", () => {
    for (const url of ["https://cdn.example.com/cover.jpg", "https://i.ytimg.com/vi/x/hq.jpg"]) {
      assert.strictEqual(namesPrivateSpace(url), false, url);
    }
  });
});
