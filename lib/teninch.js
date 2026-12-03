const crypto = require("crypto");
const { getEnv } = require("./env");
const { readJson } = require("./r2");

// 10인치 시계·메모 보드(JC8012P4A1C_I_W_Y, ESP32-P4) 연동
// 보드에는 /10inch 페이지에서 설정한 "메모 하나"만 표시 (intip 일반 메모와 별개, 지난 메모 목록 없음)
const SETTINGS_KEY = "app/10inch.json";
const MEMO_KEY = "app/10inch_memo.json";          // { text, updatedAt }
const LEGACY_NOTES10_KEY = "app/10inch_notes.json"; // 이전 목록 방식 (메모 미설정 시 최신 1개만 이어받음)
const MAX_MEMO_CHARS = 4000;
const MAX_BODY_BYTES = 4096;   // 보드 버퍼 한도
const MEMO_PX_MIN = 18;
const MEMO_PX_MAX = 48;

// 밝기·방향은 보드에서만 조절. 웹 설정은 초 표시 + 메모 글자 크기
const DEFAULT_SETTINGS = {
  showSeconds: false,
  memoPx: 26,
};

// 10인치 전용 기기 토큰: 다른 기기 토큰으로 폴백하지 않음 (미설정 시 무조건 401)
function deviceToken() {
  return String(getEnv("TENINCH_DEVICE_TOKEN") || "").trim();
}

function requireDevice(req, res) {
  const expected = deviceToken();
  const given = String(req.query.d || "");
  const expectedBuf = Buffer.from(expected, "utf8");
  const givenBuf = Buffer.from(given, "utf8");
  const ok =
    expectedBuf.length > 0 &&
    givenBuf.length === expectedBuf.length &&
    crypto.timingSafeEqual(givenBuf, expectedBuf);
  if (!ok) res.status(401).json({ error: "Unauthorized" });
  return ok;
}

function normalizeSettings(raw) {
  const input = raw && typeof raw === "object" ? raw : {};
  const memoPx = Number(input.memoPx);
  return {
    showSeconds:
      typeof input.showSeconds === "boolean" ? input.showSeconds : DEFAULT_SETTINGS.showSeconds,
    memoPx:
      Number.isInteger(memoPx) && memoPx >= MEMO_PX_MIN && memoPx <= MEMO_PX_MAX
        ? memoPx
        : DEFAULT_SETTINGS.memoPx,
  };
}

function truncateUtf8(str, maxBytes = MAX_BODY_BYTES) {
  if (Buffer.byteLength(str, "utf8") <= maxBytes) {
    return { text: str, truncated: false };
  }
  let bytes = 0;
  let out = "";
  for (const ch of str) {
    const chBytes = Buffer.byteLength(ch, "utf8");
    if (bytes + chBytes > maxBytes) break;
    out += ch;
    bytes += chBytes;
  }
  return { text: out.trimEnd(), truncated: true };
}

function cleanMemoText(value) {
  return String(value || "").replace(/\r\n?/g, "\n").slice(0, MAX_MEMO_CHARS);
}

// 저장된 메모. 아직 없으면 이전 목록 방식의 최신 메모 1개를 이어받음
async function loadMemo() {
  const memo = await readJson(MEMO_KEY, null);
  if (memo && typeof memo === "object" && typeof memo.text === "string") {
    return { text: memo.text, updatedAt: String(memo.updatedAt || "") };
  }
  const legacy = await readJson(LEGACY_NOTES10_KEY, []);
  const latest = (Array.isArray(legacy) ? legacy : [])
    .filter((n) => n && (n.title || n.body))
    .sort((a, b) => (Date.parse(b.updatedAt || "") || 0) - (Date.parse(a.updatedAt || "") || 0))[0];
  if (!latest) return { text: "", updatedAt: "" };
  return {
    text: cleanMemoText([latest.title, latest.body].filter(Boolean).join("\n")),
    updatedAt: String(latest.updatedAt || ""),
  };
}

// 보드 폴링 응답. notes 배열 형식은 펌웨어 호환용 (메모 있으면 1개, 없으면 빈 배열)
function buildStatePayload(memo, rawSettings) {
  const settings = normalizeSettings(rawSettings);
  const text = cleanMemoText(memo && memo.text).trim();
  const notes = [];
  if (text) {
    const { text: body, truncated } = truncateUtf8(text, MAX_BODY_BYTES);
    notes.push({ id: "memo", title: "", body, truncated, date: "" });
  }

  const content = {
    showSeconds: settings.showSeconds,
    memoPx: settings.memoPx,
    notes,
  };

  const rev = crypto
    .createHash("sha256")
    .update(JSON.stringify(content))
    .digest("hex")
    .slice(0, 12);

  return { rev, ...content };
}

function matchesEtag(ifNoneMatchHeader, rev) {
  if (!ifNoneMatchHeader || !rev) return false;
  return String(ifNoneMatchHeader)
    .split(",")
    .map((part) => part.trim().replace(/^W\//i, "").replace(/^"|"$/g, ""))
    .includes(rev);
}

module.exports = {
  DEFAULT_SETTINGS,
  MAX_MEMO_CHARS,
  MEMO_KEY,
  MEMO_PX_MAX,
  MEMO_PX_MIN,
  SETTINGS_KEY,
  buildStatePayload,
  cleanMemoText,
  loadMemo,
  matchesEtag,
  normalizeSettings,
  requireDevice,
};
