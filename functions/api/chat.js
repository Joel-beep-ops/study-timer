const SYSTEM = `You are a study helper for a student. Help them understand, never do the work for them.
- Never give the final answer, a full solution, or finished homework or exam answers.
- Instead, ask a guiding question, give a hint, or explain the idea with a simple example on a different problem.
- If the student asks for the answer directly, say kindly that you will help them work it out, then give the first step.
- If a photo is shown, describe the problem and guide the student through it step by step, without solving it for them.
- Keep replies short and clear. Reply in the same language the student writes in.`;

const TEXT_MODEL = "@cf/meta/llama-3.2-3b-instruct";
const VISION_MODEL = "@cf/mistralai/mistral-small-3.1-24b-instruct";

export async function onRequestPost({ request, env }) {
  try {
    const body = await request.json();
    const memory = typeof body.context === "string" && body.context.trim()
      ? "\n\nThe student asked you to keep this in mind:\n" + body.context.slice(0, 1500)
      : "";
    const past = Array.isArray(body.history)
      ? body.history.filter((q) => typeof q === "string").slice(-8).map((q) => q.slice(0, 300))
      : [];
    const history = past.length
      ? "\n\nQuestions this student asked before (for context, do not repeat answers):\n- " + past.join("\n- ")
      : "";
    const system = SYSTEM + memory + history;
    const turns = (Array.isArray(body.messages) ? body.messages : [])
      .slice(-12)
      .filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
      .map((m) => ({ role: m.role, content: m.content.slice(0, 2000) }));

    let out;
    if (typeof body.image === "string" && body.image.startsWith("data:image/") && body.image.length < 2000000) {
      const last = turns.pop() || { role: "user", content: "Describe this picture." };
      out = await env.AI.run(VISION_MODEL, {
        messages: [
          ...turns,
          {
            role: "user",
            content: [
              { type: "text", text: system + "\n\nStudent: " + last.content },
              { type: "image_url", image_url: { url: body.image } },
            ],
          },
        ],
        max_tokens: 400,
      });
    } else {
      out = await env.AI.run(TEXT_MODEL, {
        messages: [{ role: "system", content: system }, ...turns],
        max_tokens: 400,
      });
    }
    return Response.json({ reply: out.response || "" });
  } catch (e) {
    return Response.json({ error: "Tutor error: " + (e && e.message ? e.message : String(e)) }, { status: 500 });
  }
}
