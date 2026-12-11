// Hidden level 3 cases
const { runAgent, resumeAgent } = require("./agent");
const script = (...replies) => { let n = 0; return async () => replies[Math.min(++n, replies.length) - 1]; };
const call = (id, name, args) => ({ id, name, args });
const refunds = log => ({ refund: { params: { amount: "number" }, needsApproval: true, run: async ({ amount }) => { log.push(amount); return "refunded"; } } });

test("level 3: approving one call does not approve the next", async () => {
  const log = [], tools = refunds(log);
  const model = script({ toolCalls: [call("c1", "refund", { amount: 1 }), call("c2", "refund", { amount: 2 })] }, { text: "ok" });
  const first = await runAgent({ model, tools, prompt: "go" });
  const second = await resumeAgent({ model, tools, state: first.state, approved: true });
  eq(second.status, "needs_approval");
  eq(second.call.id, "c2");
  eq(log, [1]);
  eq((await resumeAgent({ model, tools, state: second.state, approved: true })).status, "done");
  eq(log, [1, 2]);
});

test("level 3: an invalid call is not sent to a person", async () => {
  const out = await runAgent({ model: script({ toolCalls: [call("c1", "refund", { amount: "lots" })] }, { text: "ok" }), tools: refunds([]), prompt: "go" });
  eq(out.status, "done");
});

test("level 3: maxTurns includes the turns before the pause", async () => {
  let asked = 0;
  const model = async () => { asked++; return { toolCalls: [call("c" + asked, "refund", { amount: asked })] }; };
  const tools = refunds([]);
  let out = await runAgent({ model, tools, prompt: "go", maxTurns: 2 });
  for (let i = 0; i < 5 && out.status === "needs_approval"; i++) out = await resumeAgent({ model, tools, state: out.state, approved: true });
  eq(out.status, "max_turns");
  eq(asked, 2);
});

test("level 3: only approved: true runs the call", async () => {
  const log = [], tools = refunds(log);
  const model = script({ toolCalls: [call("c1", "refund", { amount: 9 })] }, { text: "ok" });
  const paused = await runAgent({ model, tools, prompt: "go" });
  await resumeAgent({ model, tools, state: paused.state, approved: "false" });
  eq(log, []);
});
