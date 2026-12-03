const { requireAuth } = require("../../../lib/auth");
const {
  SETTINGS_KEY,
  buildStatePayload,
  normalizeSettings,
} = require("../../../lib/teninch");
const { NOTES_KEY, readJson, writeJson } = require("../../../lib/r2");

// 로그인 사용자용 10인치 보드 설정 & 고정 메모 미리보기
export default async function handler(req, res) {
  if (!requireAuth(req, res)) return;

  if (req.method === "GET") {
    const [notes, rawSettings] = await Promise.all([
      readJson(NOTES_KEY, []),
      readJson(SETTINGS_KEY, {}),
    ]);
    const state = buildStatePayload(notes, rawSettings);
    return res.status(200).json(state);
  }

  if (req.method === "POST") {
    const current = normalizeSettings(await readJson(SETTINGS_KEY, {}));
    const input = req.body || {};
    const next = normalizeSettings({
      brightness: input.brightness ?? current.brightness,
      nightDim: input.nightDim ?? current.nightDim,
      showSeconds: input.showSeconds ?? current.showSeconds,
      maxNotes: input.maxNotes ?? current.maxNotes,
      orientation: input.orientation ?? current.orientation,
    });
    await writeJson(SETTINGS_KEY, next);
    return res.status(200).json({ ok: true, settings: next });
  }

  res.setHeader("Allow", "GET, POST");
  return res.status(405).json({ error: "Method Not Allowed" });
}
