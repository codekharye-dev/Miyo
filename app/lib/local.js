// Kompüterdəki Ollama. Qoşulu deyilsə, siyahı boş qayıdır. Buluddakı modellər göstərilmir.
const HOST = "http://127.0.0.1:11434";
let running = null;
async function models() {
  try {
    const { models: list } = await (await fetch(`${HOST}/api/tags`, { signal: AbortSignal.timeout(1500) })).json();
    return list.filter((m) => !m.remote_host && !/cloud$/.test(m.name) && !/embed/.test(m.name)).map((m) => m.name);
  } catch { return []; }
}
const stop = () => { running?.abort(); running = null; };
async function run(model, prompt, schema) {
  stop();
  const turn = (running = new AbortController());
  try {
    const res = await fetch(`${HOST}/api/chat`, { method: "POST", signal: turn.signal, headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model, messages: [{ role: "user", content: prompt }], format: schema, stream: true, think: false, options: { temperature: 0.2, num_ctx: Math.min(32768, 4096 + Math.ceil(prompt.length / 2)) } }) });
    if (!res.ok) return { error: (await res.text()).slice(0, 200) };
    let text = "", rest = "";
    const read = new TextDecoder();
    for await (const part of res.body) {
      const lines = (rest + read.decode(part, { stream: true })).split("\n");
      rest = lines.pop();
      for (const l of lines) if (l.trim()) { const o = JSON.parse(l); if (o.error) return { error: o.error }; text += o.message?.content || ""; }
    }
    return { text };
  } catch (e) { return turn.signal.aborted ? { stopped: true } : { error: e.message }; }
}
module.exports = { models, run, stop };
