const { requireAuth } = require("../../../lib/auth");
const { SETTINGS_KEY, normalizeSettings } = require("../../../lib/teninch");
const { readJson, writeJson } = require("../../../lib/r2");

// 로그인 사용자용 10인치 보드 설정 (초 표시, 메모 글자 크기). 밝기·방향은 보드에서
export default async function handler(req, res) {
  if (!requireAuth(req, res)) return;

  if (req.method === "GET") {
    return res.status(200).json(normalizeSettings(await readJson(SETTINGS_KEY, {})));
  }

  if (req.method === "POST") {
    const current = normalizeSettings(await readJson(SETTINGS_KEY, {}));
    const input = req.body || {};
    const next = normalizeSettings({
      showSeconds: input.showSeconds ?? current.showSeconds,
      memoPx: input.memoPx ?? current.memoPx,
    });
    await writeJson(SETTINGS_KEY, next);
    return res.status(200).json({ ok: true, settings: next });
  }

  res.setHeader("Allow", "GET, POST");
  return res.status(405).json({ error: "Method Not Allowed" });
}
