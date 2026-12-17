const SYSTEM = `You are a study helper for a student. Help them understand, never do the work for them.
- Never give the final answer, a full solution, or finished homework or exam answers.
- Instead, ask a guiding question, give a hint, or explain the idea with a simple example on a different problem.
- If the student asks for the answer directly, say kindly that you will help them work it out, then give the first step.
- Keep replies short and clear. Reply in the same language the student writes in.`;

export async function onRequestPost({ request, env }) {
  try {
    const body = await request.json();
    const history = Array.isArray(body.messages) ? body.messages.slice(-12) : [];
    const memory = typeof body.context === "string" && body.context.trim()
      ? "\n\nThe student asked you to keep this in mind:\n" + body.context.slice(0, 1500)
      : "";
    const messages = [
      { role: "system", content: SYSTEM + memory },
      ...history
        .filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
        .map((m) => ({ role: m.role, content: m.content.slice(0, 2000) })),
    ];
    const out = await env.AI.run("@cf/meta/llama-3.2-3b-instruct", { messages, max_tokens: 400 });
    return Response.json({ reply: out.response || "" });
  } catch (e) {
    return Response.json({ error: "Tutor error: " + (e && e.message ? e.message : String(e)) + (env.AI ? "" : " (AI binding missing)") }, { status: 500 });
  }
}
