// Hidden level 2 cases
const { runAgent } = require("./agent");
const script = (...replies) => { let n = 0; return async () => replies[Math.min(++n, replies.length) - 1]; };
const call = (id, name, args) => ({ id, name, args });
const results = messages => messages.filter(m => m.role === "tool");
const keysTool = keys => ({ params: {}, idempotent: true, run: async (a, ctx) => { keys.push(ctx.idempotencyKey); return 1; } });

test("level 2: two identical calls get different keys", async () => {
  const keys = [];
  await runAgent({ model: script({ toolCalls: [call("c1", "t", {}), call("c2", "t", {})] }, { text: "ok" }), tools: { t: keysTool(keys) }, prompt: "go" });
  eq(new Set(keys).size, 2);
});

test("level 2: separate runs never share a key", async () => {
  const keys = [], tools = { t: keysTool(keys) };
  for (let i = 0; i < 2; i++) await runAgent({ model: script({ toolCalls: [call("c1", "t", {})] }, { text: "ok" }), tools, prompt: "go" });
  eq(new Set(keys).size, 2);
});

test("level 2: a call id reused on a later turn gets a new key", async () => {
  const keys = [];
  await runAgent({ model: script({ toolCalls: [call("c1", "t", {})] }, { toolCalls: [call("c1", "t", {})] }, { text: "ok" }), tools: { t: keysTool(keys) }, prompt: "go" });
  eq(new Set(keys).size, 2);
});

test("level 2: an error that is not retryable is not retried", async () => {
  let n = 0;
  const tools = { t: { params: {}, readOnly: true, run: async () => { n++; throw new Error("no such order"); } } };
  const out = await runAgent({ model: script({ toolCalls: [call("c1", "t", {})] }, { text: "ok" }), tools, prompt: "go", sleep: async () => {} });
  eq(n, 1);
  assert(!results(out.messages)[0].content.includes("may have succeeded"), "a definite failure carries no warning");
});
