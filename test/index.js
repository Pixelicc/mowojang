import { Client as MowojangClient, utils, validate } from "../dist/index.js";
import PackageJSON from "../package.json" with { type: "json" };
import { describe, it } from "node:test";
import { URL } from "node:url";
import * as assert from "node:assert";
import { AxiosError } from "axios";

const Mowojang = new MowojangClient();

describe("Version Attributes", function () {
  it("Instance version should match package.json version", function () {
    assert.strictEqual(Mowojang.version, PackageJSON.version);
  });
  it("Static version should match package.json version", function () {
    assert.strictEqual(MowojangClient.version, PackageJSON.version);
  });
});

describe("Utility Functions", { timeout: 1000 }, function () {
  describe("#dashUUID()", function () {
    it("Should add dashes to an UUIDv4 String", function () {
      assert.strictEqual(utils.dashUUID("14727faefbdc4aff848cd2713eb9939e"), "14727fae-fbdc-4aff-848c-d2713eb9939e");
    });
  });
  describe("#undashUUID()", function () {
    it("Should remove all dashes from an UUIDv4 String", function () {
      assert.strictEqual(utils.undashUUID("14727fae-fbdc-4aff-848c-d2713eb9939e"), "14727faefbdc4aff848cd2713eb9939e");
    });
  });
});

describe("Validator Functions", { timeout: 1000 }, function () {
  describe("#UUID()", function () {
    it("Should be true on an valid UUIDv4 String", function () {
      assert.ok(validate.UUID("14727fae-fbdc-4aff-848c-d2713eb9939e"));
    });
    it("Should be false on an invalid UUIDv4 String", function () {
      assert.ok(!validate.UUID("xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"));
    });
  });
  describe("#username()", function () {
    it("Should be true on an valid Minecraft Username", function () {
      assert.ok(validate.username("Pixelic"));
    });
    it("Should be true on an valid Minecraft Username with 2 characters when 'minimumLength' is set to 2", function () {
      assert.ok(validate.username("AB", 2));
    });
    it("Should be true on an valid Minecraft Username with 1 characters when 'minimumLength' is set to 1", function () {
      assert.ok(validate.username("8", 1));
    });
    it("Should be false on an invalid Minecraft Username", function () {
      assert.ok(!validate.username("Pixelic'sNameIsWayTooLongToBeAValidMinecraftUsername"));
    });
    it("Should be false on an invalid Minecraft Username when 'minimumLength' is set to 2", function () {
      assert.ok(!validate.username("Pixelic'sNameIsWayTooLongToBeAValidMinecraftUsername", 2));
    });
    it("Should be false on an invalid Minecraft Username when 'minimumLength' is set to 1", function () {
      assert.ok(!validate.username("Pixelic'sNameIsWayTooLongToBeAValidMinecraftUsername", 1));
    });
  });
  describe("#player()", function () {
    it("Should be true on an valid UUIDv4 String", function () {
      assert.ok(validate.player("14727fae-fbdc-4aff-848c-d2713eb9939e"));
    });
    it("Should be false on an invalid UUIDv4 String", function () {
      assert.ok(!validate.player("xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"));
    });
    it("Should be true on an valid Minecraft Username", function () {
      assert.ok(validate.player("Pixelic"));
    });
    it("Should be true on an valid Minecraft Username with 2 characters when 'minimumLength' is set to 2", function () {
      assert.ok(validate.player("AB", 2));
    });
    it("Should be true on an valid Minecraft Username with 1 characters when 'minimumLength' is set to 1", function () {
      assert.ok(validate.player("8", 1));
    });
    it("Should be false on an invalid Minecraft Username", function () {
      assert.ok(!validate.player("Pixelic'sNameIsWayTooLongToBeAValidMinecraftUsername"));
    });
    it("Should be false on an invalid Minecraft Username when 'minimumLength' is set to 2", function () {
      assert.ok(!validate.player("Pixelic'sNameIsWayTooLongToBeAValidMinecraftUsername", 2));
    });
    it("Should be false on an invalid Minecraft Username when 'minimumLength' is set to 1", function () {
      assert.ok(!validate.player("Pixelic'sNameIsWayTooLongToBeAValidMinecraftUsername", 1));
    });
  });
});

describe("Methods", { timeout: 60000 }, function () {
  describe("#getUUID", function () {
    it("Should convert an Minecraft Username to its UUIDv4 String", async function () {
      const UUID = await Mowojang.getUUID("Pixelic");
      assert.strictEqual(UUID, "14727faefbdc4aff848cd2713eb9939e");
    });
  });
  describe("#getUsername", function () {
    it("Should convert an UUIDv4 String to its Minecraft Username", async function () {
      const username = await Mowojang.getUsername("14727faefbdc4aff848cd2713eb9939e");
      assert.strictEqual(username, "Pixelic");
    });
  });
  describe("#getSkin", function () {
    it("Should return an Skin Object", async function () {
      const skin = await Mowojang.getSkin("Pixic");
      assert.strictEqual(
        skin.url,
        "http://textures.minecraft.net/texture/56dab0d218f41af5812c4b4692719ab3b2f28ef668338f0753336c79acb6b5fa",
      );
      assert.strictEqual(skin.hash, "56dab0d218f41af5812c4b4692719ab3b2f28ef668338f0753336c79acb6b5fa");
      assert.deepStrictEqual(skin.metadata, { slim: true });
    });
  });
  describe("#getSkinBuffer", function () {
    it("Should return a Skin Buffer", async function () {
      const skin = await Mowojang.getSkinBuffer("Pixic");
      assert.strictEqual(
        skin.toString("base64"),
        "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",
      );
    });
  });
  describe("#getCape", function () {
    it("Should return an Cape Object", async function () {
      const cape = await Mowojang.getCape("Pixic");
      assert.strictEqual(
        cape.url,
        "http://textures.minecraft.net/texture/2340c0e03dd24a11b15a8b33c2a7e9e32abb2051b2481d0ba7defd635ca7a933",
      );
      assert.strictEqual(cape.hash, "2340c0e03dd24a11b15a8b33c2a7e9e32abb2051b2481d0ba7defd635ca7a933");
    });
  });
  describe("#getCapeBuffer", function () {
    it("Should return a Cape Buffer", async function () {
      const cape = await Mowojang.getCapeBuffer("Pixic");
      assert.strictEqual(
        cape.toString("base64"),
        "iVBORw0KGgoAAAANSUhEUgAAAEAAAAAgCAYAAACinX6EAAACiElEQVR4XuWWT2oVQRjE3xGCCDG4MFF0EzSIGFBBEZTss8km4M6NJ/AE7gR3HsO1kHU2LvUIHsATjKlmaqjU149umh5BevHj9avpmf6q+ps/m1enPzZnr3cmsH9wmIXHP9y4NX3Zuz99v3OUBcfmOZtfD55V8eTp2+nw4Yt0/tX/HOEcME1TFzZq0o3XHNuGF7wNBuB6CTfSyhLAp/e7qRCAolgYwDE3WMILLsF18fvm5Dyha/t8N9JK2gEWffF5PwQAjcd1bgkvuASvr0DT8FcLgIuh1dUwxmx/naegwFyHuMEaNHyupfXoreJGWkmL0sjHm7cTP789TvA/DXKumsdDD3gIbq4GnKfdB1DHqgEwZRj9und3MU2o6U64+VwIbq4GmsyZXy0ANU/4WlONIbDl3TxgtwA3V0MuAO0+0jUAFK1m9X3sOubSKMceAHU3VwON4tdvQT6guwegOw4u7x1fC0DBXDeaCwC4uRrY6t6VvCZ00D0AmNYAfj86SriuxeCrz0OARt3N1cCdVvPalRquG2llCYBmsRADwJjmNQAa5acvd1/1+VrBZAma59qsiVBzI61cC4DtzwDYBdAYkJrkbrt5MBccDFYQnkVO1wB0h9n+f14+T7ALAMb/IgCuo3B9rceNtJIC4IURAM0TLoixB0DzPQPgmtoBuVvBjbSSAuCiLQFsewbM5wWDJTQArWO1DsD9VhsA5qpJfw12CmAJget6ENDdSCtB6MVsIBgsoQFoEKt1gAu9mAsNBksggOnd+RIAxmSYDrgyu4SgATCEIQLA+blb4L/pgPm1FQyWkA5YQvDd7/oh5MJoBGE0gjAaQRiNIIxGEEYjCKMRhNEIwmgEYTT+AksiJ9gdoefNAAAAAElFTkSuQmCC",
      );
    });
  });
  describe("#getProfiles", function () {
    it("Should return an Array of Player Objects", async function () {
      const players = await Mowojang.getProfiles(["Pixelic", "Pixic"]);
      assert.ok(Array.isArray(players.data));
      assert.ok(
        players.data[0].UUID === "14727faefbdc4aff848cd2713eb9939e" ||
          players.data[0].UUID === "03197f1eabd74794b8668f513db2d2f0",
      );
      assert.ok(players.data[0].username === "Pixelic" || players.data[0].username === "Pixic");
      assert.ok(
        players.data[1].UUID === "14727faefbdc4aff848cd2713eb9939e" ||
          players.data[1].UUID === "03197f1eabd74794b8668f513db2d2f0",
      );
      assert.ok(players.data[1].username === "Pixelic" || players.data[1].username === "Pixic");
    });
    it("Should not be validating an Player whilst validation is forced off", async function () {
      const players = await Mowojang.getProfiles(
        ["Pixelic'sNameIsWayTooLongToBeAValidMinecraftUsername", "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"],
        { validation: { enabled: false } },
      );
      assert.ok(Array.isArray(players.data));
      assert.strictEqual(players.data.length, 0);
    });
  });
  describe("#getProfile", function () {
    it("Should return an Player Object", async function () {
      const player = await Mowojang.getProfile("Pixelic");
      assert.strictEqual(player.data.UUID, "14727faefbdc4aff848cd2713eb9939e");
      assert.strictEqual(player.data.username, "Pixelic");
    });
    it("Should not be validating an Player whilst validation is forced off", async function () {
      const player = await Mowojang.getProfile("Pixelic'sNameIsWayTooLongToBeAValidMinecraftUsername", {
        validation: { enabled: false },
      });
      assert.strictEqual(player.error, "INVALID_PLAYER");
    });
  });
  describe("#getSessions", function () {
    it("Should return an Array of Player Session Objects", async function () {
      const playerSessions = await Mowojang.getSessions(["Pixic"]);
      assert.ok(Array.isArray(playerSessions.data));
      assert.strictEqual(playerSessions.data[0].UUID, "03197f1eabd74794b8668f513db2d2f0");
      assert.strictEqual(playerSessions.data[0].username, "Pixic");
      assert.strictEqual(
        playerSessions.data[0].skin.url,
        "http://textures.minecraft.net/texture/56dab0d218f41af5812c4b4692719ab3b2f28ef668338f0753336c79acb6b5fa",
      );
      assert.strictEqual(
        playerSessions.data[0].skin.hash,
        "56dab0d218f41af5812c4b4692719ab3b2f28ef668338f0753336c79acb6b5fa",
      );
      assert.ok(playerSessions.data[0].skin.metadata.slim);
      assert.strictEqual(
        playerSessions.data[0].cape.url,
        "http://textures.minecraft.net/texture/2340c0e03dd24a11b15a8b33c2a7e9e32abb2051b2481d0ba7defd635ca7a933",
      );
      assert.strictEqual(
        playerSessions.data[0].cape.hash,
        "2340c0e03dd24a11b15a8b33c2a7e9e32abb2051b2481d0ba7defd635ca7a933",
      );
      assert.ok(Array.isArray(playerSessions.data[0].actions));
    });
    it("Should not be validating an Player whilst validation is forced off", async function () {
      const sessions = await Mowojang.getSessions(
        ["Pixelic'sNameIsWayTooLongToBeAValidMinecraftUsername", "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"],
        { validation: { enabled: false } },
      );
      assert.ok(Array.isArray(sessions.data));
      assert.strictEqual(sessions.data.length, 0);
    });
  });
  describe("#getSession", function () {
    it("Should return an Player Session Object", async function () {
      const playerSession = await Mowojang.getSession("Pixic");
      assert.strictEqual(playerSession.data.UUID, "03197f1eabd74794b8668f513db2d2f0");
      assert.strictEqual(playerSession.data.username, "Pixic");
      assert.strictEqual(
        playerSession.data.skin.url,
        "http://textures.minecraft.net/texture/56dab0d218f41af5812c4b4692719ab3b2f28ef668338f0753336c79acb6b5fa",
      );
      assert.strictEqual(
        playerSession.data.skin.hash,
        "56dab0d218f41af5812c4b4692719ab3b2f28ef668338f0753336c79acb6b5fa",
      );
      assert.ok(playerSession.data.skin.metadata.slim);
      assert.strictEqual(
        playerSession.data.cape.url,
        "http://textures.minecraft.net/texture/2340c0e03dd24a11b15a8b33c2a7e9e32abb2051b2481d0ba7defd635ca7a933",
      );
      assert.strictEqual(
        playerSession.data.cape.hash,
        "2340c0e03dd24a11b15a8b33c2a7e9e32abb2051b2481d0ba7defd635ca7a933",
      );
      assert.ok(Array.isArray(playerSession.data.actions));
    });
    it("Should not be validating an Player whilst validation is forced off", async function () {
      const session = await Mowojang.getSession("Pixelic'sNameIsWayTooLongToBeAValidMinecraftUsername", {
        validation: { enabled: false },
      });
      assert.strictEqual(session.error, "INVALID_PLAYER");
    });
  });
});

describe("Cache Methods", { timeout: 1000 }, function () {
  describe("#cache.get", function () {
    it("Should return true for profile:username:pixelic", async function () {
      const result = await Mowojang.cache.has("profile:username:pixelic");
      assert.ok(result);
    });
    it("Should return true for profile:uuid:14727faefbdc4aff848cd2713eb9939e", async function () {
      const result = await Mowojang.cache.has("profile:uuid:14727faefbdc4aff848cd2713eb9939e");
      assert.ok(result);
    });
    it("Should return false for profile:username:null", async function () {
      const result = await Mowojang.cache.has("profile:username:null");
      assert.ok(!result);
    });
    it("Should return false for profile:username:00000000-0000-0000-0000-000000000000", async function () {
      const result = await Mowojang.cache.has("profile:username:00000000-0000-0000-0000-000000000000");
      assert.ok(!result);
    });
    it("Should share session cache between username and UUID lookups", async function () {
      assert.ok(await Mowojang.cache.has("session:uuid:03197f1eabd74794b8668f513db2d2f0"));
      assert.ok(await Mowojang.cache.has("session:username:pixic"));
    });
  });
});

describe("Batch Requests", function () {
  const profile = { id: "14727faefbdc4aff848cd2713eb9939e", name: "Pixelic" };

  it("Uses the bulk POST endpoint by default", async function () {
    const requests = [];
    const client = new MowojangClient();
    client.axios.defaults.adapter = async (config) => {
      requests.push({ method: config.method, url: config.url, data: config.data });
      return { config, status: 200, statusText: "OK", headers: {}, data: [profile] };
    };

    assert.deepStrictEqual(await client.getProfiles(["Pixelic"], { cache: false }), {
      data: [{ UUID: profile.id, username: profile.name }],
      error: null,
    });
    assert.strictEqual(requests.length, 1);
    assert.strictEqual(requests[0].method, "post");
    assert.strictEqual(requests[0].url, "https://mowojang.racon.rip");
    assert.deepStrictEqual(JSON.parse(requests[0].data), ["pixelic"]);
  });

  it("Uses individual requests when bulk requests are disabled", async function () {
    const requests = [];
    const client = new MowojangClient();
    client.axios.defaults.adapter = async (config) => {
      requests.push({ method: config.method, url: config.url });
      return { config, status: 200, statusText: "OK", headers: {}, data: profile };
    };

    assert.deepStrictEqual(await client.getProfiles(["Pixelic"], { cache: false, usePost: false }), {
      data: [{ UUID: profile.id, username: profile.name }],
      error: null,
    });
    assert.deepStrictEqual(requests, [{ method: "get", url: "https://mowojang.racon.rip/pixelic" }]);
  });
});

describe("Custom Mowojang-style baseURL", function () {
  it("Uses the custom Response for Username and UUID lookups", async function () {
    const requests = [];
    const client = new MowojangClient({ baseURL: "https://example.com/player/minecraft" });
    client.axios.defaults.adapter = async (config) => {
      requests.push(config.url);
      return {
        config,
        status: 200,
        statusText: "OK",
        headers: {},
        data: { id: "14727faefbdc4aff848cd2713eb9939e", name: "Pixelic", success: false },
      };
    };
    assert.strictEqual(await client.getUUID("Pixelic", { cache: false }), "14727faefbdc4aff848cd2713eb9939e");
    assert.strictEqual(await client.getUsername("14727faefbdc4aff848cd2713eb9939e", { cache: false }), "Pixelic");
    assert.strictEqual(
      (await client.getProfiles(["Pixelic"], { usePost: true, cache: false })).data[0].username,
      "Pixelic",
    );
    assert.deepStrictEqual(requests, [
      "https://example.com/player/minecraft/Pixelic",
      "https://example.com/player/minecraft/14727faefbdc4aff848cd2713eb9939e",
      "https://example.com/player/minecraft/pixelic",
    ]);
  });
});

describe("Fallback Providers", { timeout: 5000 }, function () {
  const providerHosts = {
    PlayerDB: "playerdb.co",
    "MC-API": "mc-api.io",
    Mojang: "api.mojang.com",
  };
  const providerResponses = {
    PlayerDB: {
      success: true,
      data: {
        player: {
          raw_id: "14727faefbdc4aff848cd2713eb9939e",
          username: "Pixelic",
          properties: [],
        },
      },
    },
    "MC-API": {
      uuid: "14727faefbdc4aff848cd2713eb9939e",
      name: "Pixelic",
    },
    Mojang: {
      id: "14727faefbdc4aff848cd2713eb9939e",
      name: "Pixelic",
    },
  };

  function createClient(requests, successfulProvider = "PlayerDB") {
    const client = new MowojangClient();
    client.axios.defaults.adapter = async (config) => {
      requests.push(config.url);
      const host = new URL(config.url).host;
      if (host === "mowojang.racon.rip") {
        throw new AxiosError("Mowojang unavailable", "ECONNREFUSED", config);
      }
      return {
        config,
        status: 200,
        statusText: "OK",
        headers: {},
        data: host === providerHosts[successfulProvider] ? providerResponses[successfulProvider] : {},
      };
    };
    return client;
  }

  describe("#getUUID", function () {
    it("Should use PlayerDB when Mowojang is unavailable", async function () {
      const requests = [];
      const client = createClient(requests);
      const UUID = await client.getUUID("Pixelic");
      assert.strictEqual(UUID, "14727faefbdc4aff848cd2713eb9939e");
      assert.deepStrictEqual(requests, [
        "https://mowojang.racon.rip/Pixelic",
        "https://playerdb.co/api/player/minecraft/Pixelic",
      ]);
    });
  });

  describe("#getUsername", function () {
    it("Should use PlayerDB when Mowojang is unavailable", async function () {
      const requests = [];
      const client = createClient(requests);
      const username = await client.getUsername("14727faefbdc4aff848cd2713eb9939e");
      assert.strictEqual(username, "Pixelic");
      assert.deepStrictEqual(requests, [
        "https://mowojang.racon.rip/14727faefbdc4aff848cd2713eb9939e",
        "https://playerdb.co/api/player/minecraft/14727faefbdc4aff848cd2713eb9939e",
      ]);
    });
  });

  it("Should use the existing fallback chain after the bulk requests and individual requests failed", async function () {
    const requests = [];
    const client = createClient(requests, "Mojang");
    assert.deepStrictEqual(await client.getProfiles(["Pixelic"]), {
      data: [{ UUID: "14727faefbdc4aff848cd2713eb9939e", username: "Pixelic" }],
      error: null,
    });
    assert.deepStrictEqual(requests, [
      "https://mowojang.racon.rip",
      "https://mowojang.racon.rip/pixelic",
      "https://playerdb.co/api/player/minecraft/pixelic",
      "https://mc-api.io/profile/pixelic/JAVA",
      "https://api.mojang.com/minecraft/profile/lookup/name/pixelic",
    ]);
  });

  describe("#MC-API", function () {
    it("Should use MC-API before Mojang when PlayerDB returns an invalid response", async function () {
      const requests = [];
      const client = createClient(requests, "MC-API");
      const UUID = await client.getUUID("Pixelic");
      assert.strictEqual(UUID, "14727faefbdc4aff848cd2713eb9939e");
      assert.deepStrictEqual(requests, [
        "https://mowojang.racon.rip/Pixelic",
        "https://playerdb.co/api/player/minecraft/Pixelic",
        "https://mc-api.io/profile/Pixelic/JAVA",
      ]);
    });
  });

  describe("#Mojang", function () {
    it("Should use Mojang after PlayerDB and MC-API return invalid responses", async function () {
      const requests = [];
      const client = createClient(requests, "Mojang");
      const UUID = await client.getUUID("Pixelic");
      assert.strictEqual(UUID, "14727faefbdc4aff848cd2713eb9939e");
      assert.deepStrictEqual(requests, [
        "https://mowojang.racon.rip/Pixelic",
        "https://playerdb.co/api/player/minecraft/Pixelic",
        "https://mc-api.io/profile/Pixelic/JAVA",
        "https://api.mojang.com/minecraft/profile/lookup/name/Pixelic",
      ]);
    });
  });
});
