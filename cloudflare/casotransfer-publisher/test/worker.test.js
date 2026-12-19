import assert from "node:assert/strict";
import { test } from "node:test";
import publisher from "../src/index.js";

const origin = "https://ignaciocarrillo.es";
const env = {
  ALLOWED_ORIGIN: origin,
  BRANCH: "main",
  GITHUB_TOKEN: "test-github-token",
  PUBLISH_PASSWORD: "test-publish-password",
  REPOSITORY_NAME: "Ignaciocarrillo.ic",
  REPOSITORY_OWNER: "ignaciocarrillofotos-max"
};

function requestWithForm(form) {
  return new Request("https://publisher.test", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.PUBLISH_PASSWORD}`,
      Origin: origin
    },
    body: form
  });
}

test("rejects requests without the publishing password", async () => {
  const response = await publisher.fetch(new Request("https://publisher.test", {
    method: "POST",
    headers: { Origin: origin }
  }), env);

  assert.equal(response.status, 401);
  assert.equal(response.headers.get("Access-Control-Allow-Origin"), origin);
});

test("rejects requests from an unconfigured origin", async () => {
  const response = await publisher.fetch(new Request("https://publisher.test", {
    method: "POST",
    headers: { Origin: "https://attacker.example" }
  }), env);

  assert.equal(response.status, 403);
});

test("allows CORS preflight only from the configured site", async () => {
  const allowed = await publisher.fetch(new Request("https://publisher.test", {
    method: "OPTIONS",
    headers: { Origin: origin }
  }), env);
  const denied = await publisher.fetch(new Request("https://publisher.test", {
    method: "OPTIONS",
    headers: { Origin: "https://attacker.example" }
  }), env);

  assert.equal(allowed.status, 204);
  assert.equal(allowed.headers.get("Access-Control-Allow-Methods"), "POST, OPTIONS");
  assert.equal(denied.status, 403);
});

test("publishes media and content together in one GitHub commit", async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (input, init = {}) => {
    const url = new URL(input);
    const body = init.body ? JSON.parse(init.body) : null;
    calls.push({ method: init.method || "GET", pathname: url.pathname, body });
    if (url.pathname.endsWith("/git/ref/heads/main")) {
      return Response.json({ object: { sha: "old-commit" } });
    }
    if (url.pathname.endsWith("/git/commits/old-commit")) {
      return Response.json({ tree: { sha: "old-tree" } });
    }
    if (url.pathname.endsWith("/git/blobs")) {
      return Response.json({ sha: `blob-${calls.filter((call) => call.pathname.endsWith("/git/blobs")).length}` });
    }
    if (url.pathname.endsWith("/git/trees")) {
      return Response.json({ sha: "new-tree" });
    }
    if (url.pathname.endsWith("/git/commits")) {
      return Response.json({ sha: "new-commit" });
    }
    if (url.pathname.endsWith("/git/refs/heads/main")) {
      return Response.json({ ref: "refs/heads/main" });
    }
    throw new Error(`Unexpected GitHub request: ${url.pathname}`);
  };

  try {
    const form = new FormData();
    form.append("content", JSON.stringify({
      branding: { name: "CasoTransfer", logoUrl: "", markUrl: "" },
      showcase: [{
        kind: "video",
        title: "Video de prueba",
        description: "Descripción",
        src: "ct-local:ct-video-123"
      }]
    }));
    form.append("media:ct-video-123", new Blob(["video"], { type: "video/mp4" }), "video.mp4");

    const response = await publisher.fetch(requestWithForm(form), env);
    const result = await response.json();
    const treeCall = calls.find((call) => call.pathname.endsWith("/git/trees"));
    const commitCall = calls.find((call) => call.pathname.endsWith("/git/commits") && call.method === "POST");
    const mediaBlobCall = calls.find((call) => call.pathname.endsWith("/git/blobs"));
    const publishedContentBlobCall = calls.filter((call) => call.pathname.endsWith("/git/blobs"))[1];

    assert.equal(response.status, 200);
    assert.equal(result.commit, "new-commit");
    assert.deepEqual(treeCall.body.tree.map((entry) => entry.path), [
      "assets/casotransfer-media/ct-video-123.mp4",
      "data/casotransfer-content.json"
    ]);
    assert.equal(Buffer.from(mediaBlobCall.body.content, "base64").toString(), "video");
    assert.match(publishedContentBlobCall.body.content, /"src": "assets\/casotransfer-media\/ct-video-123\.mp4"/);
    assert.deepEqual(commitCall.body.parents, ["old-commit"]);
    assert.equal(calls.filter((call) => call.pathname.endsWith("/git/commits") && call.method === "POST").length, 1);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("refuses to publish a content reference without its local file", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = () => {
    throw new Error("GitHub must not be called for invalid uploads");
  };

  try {
    const form = new FormData();
    form.append("content", JSON.stringify({
      branding: { name: "CasoTransfer" },
      showcase: [{ src: "ct-local:ct-video-missing" }]
    }));

    const response = await publisher.fetch(requestWithForm(form), env);
    assert.equal(response.status, 400);
    assert.match((await response.json()).error, /Falta un archivo local/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
