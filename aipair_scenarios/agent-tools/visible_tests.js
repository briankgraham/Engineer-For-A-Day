// Read-only: these are the tests you can see. A few extra edge cases run when you finish.
// Level 1: run the model's tool calls.
const { runAgent } = require("./agent");
// A fake model that replies with the given replies in order.
const script = (...replies) => { const seen = []; const model = async messages => { seen.push(JSON.parse(JSON.stringify(messages))); return replies[Math.min(seen.length, replies.length) - 1]; }; model.seen = seen; return model; };
const call = (id, name, args) => ({ id, name, args });
const results = messages => messages.filter(m => m.role === "tool");
const orders = { get_order: { params: { orderId: "string" }, readOnly: true, run: async ({ orderId }) => ({ orderId, total: 40 }) } };

test("level 1: runs a tool and hands the result back to the model", async () => {
  const model = script({ toolCalls: [call("c1", "get_order", { orderId: "A1" })] }, { text: "It was $40." });
  const out = await runAgent({ model, tools: orders, prompt: "How much was A1?" });
  eq(out.status, "done");
  eq(out.text, "It was $40.");
  eq(model.seen[1], [
    { role: "user", content: "How much was A1?" },
    { role: "assistant", toolCalls: [call("c1", "get_order", { orderId: "A1" })] },
    { role: "tool", callId: "c1", ok: true, content: { orderId: "A1", total: 40 } },
  ]);
});

test("level 1: calls run one at a time, in order", async () => {
  const log = [];
  const tools = {
    slow: { params: {}, run: async () => { log.push("slow start"); await flush(); await flush(); log.push("slow end"); return 1; } },
    fast: { params: {}, run: async () => { log.push("fast"); return 2; } },
  };
  const out = await runAgent({ model: script({ toolCalls: [call("c1", "slow", {}), call("c2", "fast", {})] }, { text: "ok" }), tools, prompt: "go" });
  eq(log, ["slow start", "slow end", "fast"]);
  eq(results(out.messages).map(m => m.callId), ["c1", "c2"]);
});

test("level 1: unknown tools and thrown errors are reported to the model", async () => {
  const tools = { boom: { params: {}, run: async () => { throw new Error("database is down"); } } };
  const out = await runAgent({ model: script({ toolCalls: [call("c1", "nope", {}), call("c2", "boom", {})] }, { text: "sorry" }), tools, prompt: "go" });
  eq(out.status, "done");
  eq(results(out.messages).map(m => m.ok), [false, false]);
  assert(results(out.messages)[1].content.includes("database is down"), "the error message is passed on");
});

test("level 1: a tool with bad arguments is not run", async () => {
  let ran = 0;
  const tools = { get_order: { params: { orderId: "string" }, run: async () => { ran++; } } };
  const out = await runAgent({ model: script({ toolCalls: [call("c1", "get_order", { orderId: 7 })] }, { text: "ok" }), tools, prompt: "go" });
  eq(ran, 0);
  eq(results(out.messages)[0].ok, false);
  assert(results(out.messages)[0].content.includes("orderId"), "says which argument is wrong");
});

test("level 1: a model that never stops is cut off after maxTurns", async () => {
  const model = script({ toolCalls: [call("c1", "get_order", { orderId: "A1" })] });
  const out = await runAgent({ model, tools: orders, prompt: "go", maxTurns: 3 });
  eq(out.status, "max_turns");
  eq(model.seen.length, 3);
  eq(results(out.messages).length, 3);
});
