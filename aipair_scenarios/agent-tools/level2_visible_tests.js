// Level 2: retries that don't repeat side effects.
const { runAgent } = require("./agent");
const script = (...replies) => { let n = 0; return async () => replies[Math.min(++n, replies.length) - 1]; };
const call = (id, name, args) => ({ id, name, args });
const results = messages => messages.filter(m => m.role === "tool");
const timeout = () => Object.assign(new Error("timed out"), { retryable: true });
// A tool that times out `fails` times, then works. Records the key of every attempt.
const flaky = (fails, flags) => { const keys = []; return { keys, params: {}, ...flags, run: async (args, ctx) => { keys.push(ctx.idempotencyKey); if (keys.length <= fails) throw timeout(); return "ok"; } }; };
const once = (tools, waits = [], calls = [call("c1", "t", {})]) => runAgent({ model: script({ toolCalls: calls }, { text: "done" }), tools, prompt: "go", sleep: async ms => { waits.push(ms); } });

test("level 2: a read-only tool is retried with backoff", async () => {
  const t = flaky(2, { readOnly: true }), waits = [];
  const out = await once({ t }, waits);
  eq(results(out.messages)[0].ok, true);
  eq(t.keys.length, 3);
  eq(waits, [100, 200]);
});

test("level 2: gives up after 3 attempts", async () => {
  const t = flaky(99, { readOnly: true });
  const out = await once({ t });
  eq(t.keys.length, 3);
  eq(results(out.messages)[0].ok, false);
});

test("level 2: a tool that is not safe to repeat is tried once", async () => {
  const t = flaky(1, {});
  const out = await once({ t });
  eq(t.keys.length, 1);
  eq(results(out.messages)[0].ok, false);
  assert(results(out.messages)[0].content.includes("may have succeeded"), "warns the model");
});

test("level 2: every attempt of one call uses the same idempotency key", async () => {
  const t = flaky(2, { idempotent: true });
  await once({ t });
  eq(t.keys.length, 3);
  assert(typeof t.keys[0] === "string" && t.keys[0], "key is a non-empty string");
  eq(new Set(t.keys).size, 1);
});
