const { requireAuth } = require("../../../lib/auth");
const { MEMO_KEY, cleanMemoText, loadMemo } = require("../../../lib/teninch");
const { writeJson } = require("../../../lib/r2");

// 보드에 띄울 메모 1개 (로그인 필요). 저장하면 이전 내용은 덮어씀, 빈 내용 = 보드 비우기
export default async function handler(req, res) {
  if (!requireAuth(req, res)) return;

  if (req.method === "GET") {
    return res.status(200).json(await loadMemo());
  }

  if (req.method === "POST") {
    const memo = { text: cleanMemoText((req.body || {}).text), updatedAt: new Date().toISOString() };
    await writeJson(MEMO_KEY, memo);
    return res.status(200).json(memo);
  }

  res.setHeader("Allow", "GET, POST");
  return res.status(405).json({ error: "Method Not Allowed" });
}
