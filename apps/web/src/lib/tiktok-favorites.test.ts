import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { tiktokFavorites } from "./tiktok-favorites.ts";

const link = (id: number) => `https://www.tiktokv.com/share/video/70000${String(id)}/`;

describe("the favorites in a TikTok data file", () => {
  it("are the videos alone, wherever the list is and however its fields are written", () => {
    const old = {
      Activity: {
        "Favorite Sounds": { FavoriteSoundList: [{ Date: "2024-01-01 00:00:00", Link: link(1) }] },
        "Favorite Videos": { FavoriteVideoList: [{ Date: "2024-05-06 07:08:09", Link: link(2) }] },
        "Like List": { ItemFavoriteList: [{ date: "2024-01-01 00:00:00", link: link(3) }] },
      },
    };

    const recent = {
      "Likes and Favorites": {
        "Favorite Videos": { FavoriteVideoList: [{ date: "soon", link: link(4) }] },
      },
    };

    assert.deepStrictEqual(tiktokFavorites(JSON.stringify(old)), [
      { bookmarkedAt: "2024-05-06T07:08:09Z", url: link(2) },
    ]);
    assert.deepStrictEqual(tiktokFavorites(JSON.stringify(recent)), [
      { bookmarkedAt: null, url: link(4) },
    ]);
  });

  it("are none when the list is empty or leads elsewhere, and null in another kind of file", () => {
    const elsewhere = { "Favorite Videos": { List: [{ Date: "", Link: "https://a.example/" }] } };
    assert.deepStrictEqual(tiktokFavorites(JSON.stringify(elsewhere)), []);
    assert.deepStrictEqual(tiktokFavorites('{"Favorite Videos":{"FavoriteVideoList":null}}'), []);
    assert.strictEqual(tiktokFavorites("PK\u0003\u0004"), null);
  });
});
