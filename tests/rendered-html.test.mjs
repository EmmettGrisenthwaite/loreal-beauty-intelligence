import assert from "node:assert/strict";
import test from "node:test";

const workerUrl = new URL("../dist/server/index.js", import.meta.url);

async function worker() {
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  return (await import(workerUrl.href)).default;
}

const env = {
  ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) },
};

const context = { waitUntil() {}, passThroughOnException() {} };

test("server-renders the complete Beauty Intelligence experience", async () => {
  const response = await (await worker()).fetch(new Request("http://localhost/", { headers: { accept: "text/html" } }), env, context);
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /Beauty Intelligence/);
  assert.match(html, /Your beauty,/);
  assert.match(html, /L&#x27;Oreal Product &amp; Routine Guide/);
  assert.doesNotMatch(html, /codex-preview|Your site is taking shape|react-loading-skeleton/);
});

test("chat endpoint returns scoped demo guidance without a secret", async () => {
  const response = await (await worker()).fetch(
    new Request("http://localhost/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ messages: [{ role: "user", content: "Build a dry skin routine" }] }),
    }),
    env,
    context,
  );
  assert.equal(response.status, 200);
  const data = await response.json();
  assert.equal(data.mode, "demo");
  assert.match(data.reply, /routine|cleanser|moisturizer/i);
});

test("chat endpoint politely refuses unrelated demo questions", async () => {
  const response = await (await worker()).fetch(
    new Request("http://localhost/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ messages: [{ role: "user", content: "Write code for a calculator" }] }),
    }),
    env,
    context,
  );
  assert.equal(response.status, 200);
  const data = await response.json();
  assert.match(data.reply, /specifically for L'Oreal beauty products/);
});
