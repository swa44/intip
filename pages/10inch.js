const { isAuthenticated } = require("../lib/auth");

// 10인치 시계·메모 보드(JC8012P4A1C_I_W_Y): 보드에 띄울 메모 1개 + 글자 크기 + 초 표시
// (intip 일반 메모와 별개. 밝기·화면 방향은 보드 상단 버튼에서)
// 주의: 아래 HTML 은 JS 템플릿 문자열 — 스크립트 안에서 백슬래시 이스케이프·백틱·달러중괄호 쓰지 말 것
const HTML = `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow">
<title>10인치 대시보드</title>
<style>
  :root { --bg:#f6f4ef; --panel:#fff; --ink:#202124; --muted:#756f66; --line:#ded8cf; --accent:#11685c; --danger:#a13b24; --soft:#e7f2ee; }
  * { box-sizing: border-box; }
  body { margin:0; min-height:100dvh; background:var(--bg); color:var(--ink); font-family:-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Noto Sans KR",sans-serif; padding:16px 16px calc(24px + env(safe-area-inset-bottom)); }
  main { max-width:560px; margin:0 auto; display:grid; gap:14px; }
  .head { display:flex; align-items:center; justify-content:space-between; }
  h1 { font-size:20px; margin:0; }
  h2 { font-size:15px; margin:0 0 12px; }
  .head nav { display:flex; gap:8px; align-items:center; }
  .head a { color:var(--muted); font-size:14px; text-decoration:none; }
  .head a.go { color:var(--ink); font-weight:700; background:#fff; border:1px solid rgba(0,0,0,.1); border-radius:999px; padding:7px 12px; }
  .card { background:var(--panel); border:1px solid var(--line); border-radius:20px; padding:16px; box-shadow:0 18px 48px rgba(34,30,24,.08); }
  textarea { width:100%; min-height:200px; padding:12px; border:1px solid var(--line); border-radius:12px; font:inherit; font-size:16px; line-height:1.5; color:var(--ink); resize:vertical; }
  .btns { display:flex; gap:8px; margin-top:12px; }
  .save { flex:1; padding:14px; border:0; border-radius:14px; background:var(--accent); color:#fff; font:inherit; font-size:16px; font-weight:800; cursor:pointer; }
  .save:disabled { opacity:.5; }
  .ghost { padding:14px 16px; border:1px solid var(--line); border-radius:14px; background:#fff; font:inherit; font-size:15px; font-weight:700; color:var(--danger); cursor:pointer; }
  .msg { font-size:14px; margin-top:10px; min-height:20px; color:var(--muted); }
  .msg.err { color:var(--danger); }
  .slider { width:100%; height:32px; accent-color:var(--accent); cursor:pointer; }
  .ctrl { display:flex; gap:8px; align-items:center; margin-top:8px; }
  .ctrl button { width:48px; height:42px; border:1px solid var(--line); background:#fff; border-radius:10px; font-size:20px; font-weight:700; cursor:pointer; color:var(--ink); }
  .ctrl input { flex:1; height:42px; text-align:center; border:1px solid var(--line); border-radius:10px; font:inherit; font-size:16px; font-weight:700; color:var(--ink); }
  .ctrl span { color:var(--muted); font-weight:700; }
  .chk { display:flex; align-items:center; gap:10px; font-size:15px; cursor:pointer; }
  .chk input { width:18px; height:18px; accent-color:var(--accent); }
  .hint { font-size:13px; color:var(--muted); margin:0; }
</style>
</head>
<body>
<main>
  <div class="head">
    <h1>10인치 대시보드</h1>
    <nav><a class="go" href="/4inch">4인치</a><a href="/">intip</a></nav>
  </div>

  <section class="card">
    <h2>보드에 띄울 메모</h2>
    <textarea id="memo" maxlength="4000" placeholder="여기 쓴 내용이 보드에 그대로 크게 표시돼요"></textarea>
    <div class="btns">
      <button class="save" id="memoSave" type="button">보드에 띄우기</button>
      <button class="ghost" id="memoClear" type="button">비우기</button>
    </div>
    <div class="msg" id="memoMsg"></div>
  </section>

  <section class="card">
    <h2>메모 글자 크기</h2>
    <input class="slider" id="pxRange" type="range" min="18" max="48" step="1" value="26">
    <div class="ctrl">
      <button type="button" id="pxMinus" aria-label="글자 작게">-</button>
      <input id="pxNum" type="number" min="18" max="48" step="1" value="26">
      <span>px</span>
      <button type="button" id="pxPlus" aria-label="글자 크게">+</button>
    </div>
    <div class="msg" id="pxMsg"></div>
  </section>

  <section class="card">
    <label class="chk"><input type="checkbox" id="showSeconds"> 시계에 초(:SS) 표시</label>
    <div class="msg" id="secMsg"></div>
    <p class="hint">밝기와 화면 방향은 보드 화면 위쪽 <b>밝기·방향</b> 버튼에서 조절해요.</p>
  </section>
</main>
<script>
const $ = (id) => document.getElementById(id);
const memo = $("memo"), memoSave = $("memoSave"), memoClear = $("memoClear"), memoMsg = $("memoMsg");
const pxRange = $("pxRange"), pxNum = $("pxNum"), pxMsg = $("pxMsg");
const showSeconds = $("showSeconds"), secMsg = $("secMsg");
const REFLECT = " (보드에 약 20초 내 반영)";

function setMsg(el, text, err) {
  el.className = err ? "msg err" : "msg";
  el.textContent = text;
}

async function api(path, body) {
  const res = await fetch(path, body === undefined ? {} : {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || ("요청 실패 (" + res.status + ")"));
  return data;
}

async function saveMemo(text) {
  memoSave.disabled = true;
  setMsg(memoMsg, "저장 중...");
  try {
    await api("/api/10inch/memo", { text: text });
    memo.value = text;
    setMsg(memoMsg, (text.trim() ? "보드에 띄웠어요" : "보드를 비웠어요") + REFLECT);
  } catch (e) {
    setMsg(memoMsg, e.message, true);
  } finally {
    memoSave.disabled = false;
  }
}
memoSave.addEventListener("click", () => saveMemo(memo.value));
memoClear.addEventListener("click", () => {
  if (confirm("보드의 메모를 비울까요?")) saveMemo("");
});

let pxTimer = null;
function setPx(v, save) {
  const n = Math.max(18, Math.min(48, Math.round(Number(v) || 26)));
  pxRange.value = String(n);
  pxNum.value = String(n);
  if (!save) return;
  clearTimeout(pxTimer);
  setMsg(pxMsg, "저장 중...");
  pxTimer = setTimeout(async () => {
    try {
      await api("/api/10inch/settings", { memoPx: n });
      setMsg(pxMsg, n + "px 저장됨" + REFLECT);
    } catch (e) {
      setMsg(pxMsg, e.message, true);
    }
  }, 500);
}
pxRange.addEventListener("input", () => setPx(pxRange.value, false));
pxRange.addEventListener("change", () => setPx(pxRange.value, true));
pxNum.addEventListener("change", () => setPx(pxNum.value, true));
$("pxMinus").addEventListener("click", () => setPx(Number(pxNum.value) - 2, true));
$("pxPlus").addEventListener("click", () => setPx(Number(pxNum.value) + 2, true));

showSeconds.addEventListener("change", async () => {
  try {
    await api("/api/10inch/settings", { showSeconds: showSeconds.checked });
    setMsg(secMsg, "저장됨" + REFLECT);
  } catch (e) {
    setMsg(secMsg, e.message, true);
  }
});

(async () => {
  try {
    const [m, s] = await Promise.all([api("/api/10inch/memo"), api("/api/10inch/settings")]);
    memo.value = m.text || "";
    setPx(s.memoPx, false);
    showSeconds.checked = Boolean(s.showSeconds);
  } catch (e) {
    setMsg(memoMsg, e.message, true);
  }
})();
</script>
</body>
</html>`;

export async function getServerSideProps({ req, res }) {
  if (!isAuthenticated(req)) {
    return { redirect: { destination: "/", permanent: false } };
  }
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.end(HTML);
  return { props: {} };
}

export default function TenInchPage() {
  return null;
}
