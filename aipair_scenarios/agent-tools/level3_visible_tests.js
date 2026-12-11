// Level 3: human approval for risky tools.
const { runAgent, resumeAgent } = require("./agent");
const script = (...replies) => { let n = 0; return async () => replies[Math.min(++n, replies.length) - 1]; };
const call = (id, name, args) => ({ id, name, args });
const results = messages => messages.filter(m => m.role === "tool");
const shop = log => ({
  lookup: { params: {}, readOnly: true, run: async () => { log.push("lookup"); return "order found"; } },
  refund: { params: { amount: "number" }, needsApproval: true, run: async ({ amount }) => { log.push("refund " + amount); return "refunded"; } },
  email: { params: {}, run: async () => { log.push("email"); return "sent"; } },
});
const turn = () => ({ toolCalls: [call("c1", "lookup", {}), call("c2", "refund", { amount: 40 }), call("c3", "email", {})] });

test("level 3: pauses before a risky call, after running the ones before it", async () => {
  const log = [];
  const out = await runAgent({ model: script(turn(), { text: "ok" }), tools: shop(log), prompt: "refund A1" });
  eq(out.status, "needs_approval");
  eq(out.call, call("c2", "refund", { amount: 40 }));
  eq(typeof out.state, "string");
  eq(log, ["lookup"]);
});

test("level 3: approving runs the call and the rest of the turn, once each", async () => {
  const log = [], model = script(turn(), { text: "all done" }), tools = shop(log);
  const paused = await runAgent({ model, tools, prompt: "refund A1" });
  const out = await resumeAgent({ model, tools, state: paused.state, approved: true });
  eq(out.status, "done");
  eq(log, ["lookup", "refund 40", "email"]);
  eq(results(out.messages).map(m => m.callId), ["c1", "c2", "c3"]);
});

test("level 3: denying skips the call and tells the model", async () => {
  const log = [], model = script(turn(), { text: "ok" }), tools = shop(log);
  const paused = await runAgent({ model, tools, prompt: "refund A1" });
  const out = await resumeAgent({ model, tools, state: paused.state, approved: false });
  eq(log, ["lookup", "email"]);
  eq(results(out.messages)[1].ok, false);
  assert(results(out.messages)[1].content.includes("denied"));
});

test("level 3: needsApproval can depend on the arguments", async () => {
  const log = [], tools = shop(log);
  tools.refund.needsApproval = args => args.amount > 100;
  const small = await runAgent({ model: script({ toolCalls: [call("c1", "refund", { amount: 20 })] }, { text: "ok" }), tools, prompt: "go" });
  eq(small.status, "done");
  const big = await runAgent({ model: script({ toolCalls: [call("c1", "refund", { amount: 500 })] }, { text: "ok" }), tools, prompt: "go" });
  eq(big.status, "needs_approval");
});
