// Hidden level 1 cases (run when the candidate finishes)
const { runAgent } = require("./agent");
const script = (...replies) => { let n = 0; return async () => replies[Math.min(++n, replies.length) - 1]; };
const call = (id, name, args) => ({ id, name, args });
const results = messages => messages.filter(m => m.role === "tool");

test("level 1: a tool name inherited from Object is still unknown", async () => {
  const out = await runAgent({ model: script({ toolCalls: [call("c1", "toString", {}), call("c2", "constructor", {})] }, { text: "ok" }), tools: {}, prompt: "go" });
  eq(out.status, "done");
  eq(results(out.messages).map(m => m.ok), [false, false]);
});

test("level 1: one failing call does not stop the ones after it", async () => {
  const tools = { boom: { params: {}, run: () => { throw new Error("sync failure"); } }, fine: { params: {}, run: () => "yes" } };
  const out = await runAgent({ model: script({ toolCalls: [call("c1", "boom", {}), call("c2", "fine", {})] }, { text: "ok" }), tools, prompt: "go" });
  eq(results(out.messages).map(m => m.ok), [false, true]);
  eq(results(out.messages)[1].content, "yes");
});

test("level 1: an answer on the last allowed turn is done, not max_turns", async () => {
  const tools = { fine: { params: {}, run: () => 1 } };
  const out = await runAgent({ model: script({ toolCalls: [call("c1", "fine", {})] }, { text: "made it" }), tools, prompt: "go", maxTurns: 2 });
  eq(out.status, "done");
  eq(out.text, "made it");
});
