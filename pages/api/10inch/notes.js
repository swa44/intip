const { requireAuth } = require("../../../lib/auth");
const { MAX_NOTES10, NOTES10_KEY, sanitizeNote10 } = require("../../../lib/teninch");
const { readJson, writeJson } = require("../../../lib/r2");

// 10인치 전용 메모 CRUD (로그인 필요). intip 메모(app/notes.json)와는 별개
export default async function handler(req, res) {
  if (!requireAuth(req, res)) return;

  const notes = await readJson(NOTES10_KEY, []);
  const list = Array.isArray(notes) ? notes : [];

  if (req.method === "GET") {
    return res.status(200).json({ notes: list });
  }

  if (req.method === "POST") {
    const input = req.body || {};
    if (!String(input.title || "").trim() && !String(input.body || "").trim()) {
      return res.status(400).json({ error: "제목이나 내용을 입력하세요." });
    }
    const idx = input.id ? list.findIndex((n) => n.id === input.id) : -1;
    if (input.id && idx < 0) return res.status(404).json({ error: "메모를 찾을 수 없어요." });
    if (idx < 0 && list.length >= MAX_NOTES10) {
      return res.status(400).json({ error: `메모는 최대 ${MAX_NOTES10}개까지예요.` });
    }
    const note = sanitizeNote10(input, idx >= 0 ? list[idx] : null);
    if (idx >= 0) list[idx] = note;
    else list.unshift(note);
    await writeJson(NOTES10_KEY, list);
    return res.status(200).json({ note });
  }

  if (req.method === "DELETE") {
    const id = String(req.query.id || "");
    if (!id) return res.status(400).json({ error: "Missing note id." });
    await writeJson(NOTES10_KEY, list.filter((n) => n.id !== id));
    return res.status(200).json({ ok: true });
  }

  res.setHeader("Allow", "GET, POST, DELETE");
  return res.status(405).json({ error: "Method Not Allowed" });
}
