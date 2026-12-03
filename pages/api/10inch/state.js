const {
  SETTINGS_KEY,
  buildStatePayload,
  matchesEtag,
  requireDevice,
} = require("../../../lib/teninch");
const { NOTES_KEY, readJson } = require("../../../lib/r2");

// 10인치 보드 폴링 API: 고정 메모(pinned && !locked) + 설정 + ETag/304
export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method Not Allowed" });
  }
  if (!requireDevice(req, res)) return;

  const [notes, settings] = await Promise.all([
    readJson(NOTES_KEY, []),
    readJson(SETTINGS_KEY, {}),
  ]);

  const payload = buildStatePayload(notes, settings);
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("ETag", `"${payload.rev}"`);

  if (matchesEtag(req.headers["if-none-match"], payload.rev)) {
    return res.status(304).end();
  }

  res.setHeader("Content-Type", "application/json; charset=utf-8");
  return res.status(200).end(JSON.stringify(payload));
}
