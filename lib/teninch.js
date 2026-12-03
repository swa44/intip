const crypto = require("crypto");
const { getEnv } = require("./env");

// 10인치 시계·고정 메모 보드(JC8012P4A1C_I_W_Y, ESP32-P4) 연동
const SETTINGS_KEY = "app/10inch.json";
// 10인치 전용 메모 (intip 메모와 별개 저장소). 10인치 페이지에서 쓰고 보드에 표시
const NOTES10_KEY = "app/10inch_notes.json";
const MAX_NOTES10 = 50;
const MAX_TITLE_CHARS = 120;
const MAX_BODY_CHARS = 4000;
const MAX_BODY_BYTES = 4096;
// 보드 펌웨어 title 버퍼(160B, 널 포함) 안에 들어가도록 "바이트" 기준으로 자름 (한글 1자 = 3B)
const MAX_TITLE_BYTES = 150;

// 밝기는 보드에서만 수동 조절 (서버 설정 없음)
const DEFAULT_SETTINGS = {
  showSeconds: false,
  maxNotes: 8,
  orientation: "landscape",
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
  const maxNotes = Number(input.maxNotes);
  return {
    showSeconds:
      typeof input.showSeconds === "boolean"
        ? input.showSeconds
        : DEFAULT_SETTINGS.showSeconds,
    maxNotes:
      Number.isInteger(maxNotes) && maxNotes >= 1 && maxNotes <= 20
        ? maxNotes
        : DEFAULT_SETTINGS.maxNotes,
    orientation: input.orientation === "portrait" ? "portrait" : "landscape",
  };
}

// body 는 원래 순수 텍스트(HTML 은 bodyHtml 에 따로 있음)이고 보드 LVGL 은 HTML 을 해석하지 않으므로
// 태그 제거를 하지 않음 — "<공지>", "a < b" 같은 일반 글이 지워지는 것 방지
function cleanPlainText(value) {
  return String(value || "")
    .replace(/\r\n?/g, "\n")
    .trim();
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

function formatKstMmDd(iso) {
  const ms = Date.parse(iso || "");
  if (!Number.isFinite(ms)) return "";
  const kst = new Date(ms + 9 * 60 * 60 * 1000);
  const mm = String(kst.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(kst.getUTCDate()).padStart(2, "0");
  return `${mm}/${dd}`;
}

function buildStatePayload(allNotes, rawSettings) {
  const settings = normalizeSettings(rawSettings);
  const list = Array.isArray(allNotes) ? allNotes : [];

  const pinned = list
    .filter((note) => note && (note.title || note.body))
    .sort((a, b) => (Date.parse(b.updatedAt || b.createdAt || "") || 0) - (Date.parse(a.updatedAt || a.createdAt || "") || 0))
    .slice(0, settings.maxNotes)
    .map((note) => {
      const title = truncateUtf8(
        cleanPlainText(note.title || "Untitled").replace(/\s*\n\s*/g, " "),
        MAX_TITLE_BYTES,
      ).text;
      const plainBody = cleanPlainText(note.body || "");
      const { text: body, truncated } = truncateUtf8(plainBody, MAX_BODY_BYTES);
      const updatedAt = String(note.updatedAt || note.createdAt || "");
      return {
        id: String(note.id || ""),
        title,
        body,
        truncated,
        date: formatKstMmDd(updatedAt),
        updatedAt,
      };
    });

  const content = {
    showSeconds: settings.showSeconds,
    maxNotes: settings.maxNotes,
    orientation: settings.orientation,
    notes: pinned,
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

// 10인치 전용 메모 입력 정리 (저장 전)
function sanitizeNote10(input, existing) {
  const now = new Date().toISOString();
  return {
    id: existing ? existing.id : crypto.randomUUID(),
    title: String(input.title || "").replace(/\s*\n\s*/g, " ").trim().slice(0, MAX_TITLE_CHARS),
    body: String(input.body || "").replace(/\r\n?/g, "\n").slice(0, MAX_BODY_CHARS),
    createdAt: existing ? existing.createdAt : now,
    updatedAt: now,
  };
}

module.exports = {
  MAX_BODY_CHARS,
  MAX_NOTES10,
  MAX_TITLE_CHARS,
  NOTES10_KEY,
  sanitizeNote10,
  DEFAULT_SETTINGS,
  MAX_BODY_BYTES,
  SETTINGS_KEY,
  buildStatePayload,
  matchesEtag,
  normalizeSettings,
  requireDevice,
};
