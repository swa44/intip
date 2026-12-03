const { SETTINGS_KEY, buildStatePayload, loadMemo, matchesEtag, requireDevice } = require("../../../lib/teninch");
const { readJson } = require("../../../lib/r2");

// 10인치 보드 폴링 API: /10inch 에서 설정한 메모 1개 + 설정(초 표시, 글자 크기) + ETag/304
export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method Not Allowed" });
  }
  if (!requireDevice(req, res)) return;

  const [memo, settings] = await Promise.all([loadMemo(), readJson(SETTINGS_KEY, {})]);
  const payload = buildStatePayload(memo, settings);
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("ETag", `"${payload.rev}"`);

  if (matchesEtag(req.headers["if-none-match"], payload.rev)) {
    return res.status(304).end();
  }

  res.setHeader("Content-Type", "application/json; charset=utf-8");
  return res.status(200).end(JSON.stringify(payload));
}
