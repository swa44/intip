const { isAuthenticated } = require("../lib/auth");

// 10인치 시계·고정 메모 보드(JC8012P4A1C_I_W_Y) 설정 & 고정 메모 미리보기
const HTML = `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow">
<title>10인치 대시보드</title>
<style>
  :root { --bg:#f6f4ef; --panel:#fff; --ink:#202124; --muted:#756f66; --line:#ded8cf; --accent:#11685c; --accent-dark:#0c5147; --danger:#a13b24; --soft:#e7f2ee; }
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
  label.f { display:block; font-size:13px; color:var(--muted); font-weight:700; margin:14px 0 6px; }
  label.f:first-of-type { margin-top:0; }
  .bri-wrap { display:grid; gap:10px; }
  .bri-slider { width:100%; height:32px; accent-color:var(--accent); cursor:pointer; }
  .bri-controls { display:flex; gap:8px; align-items:center; }
  .bri-controls button { width:44px; height:40px; border:1px solid var(--line); background:#fff; border-radius:10px; font-size:20px; font-weight:700; cursor:pointer; color:var(--ink); }
  .bri-controls input[type=number] { flex:1; height:40px; text-align:center; border:1px solid var(--line); border-radius:10px; font:inherit; font-size:16px; font-weight:700; color:var(--ink); }
  .bri-controls span { color:var(--muted); font-weight:700; min-width:20px; }
  .row { display:grid; grid-template-columns:1fr 1fr; gap:10px; }
  select { width:100%; padding:10px 12px; border:1px solid var(--line); border-radius:12px; font:inherit; font-size:15px; background:#fff; color:var(--ink); }
  .checks { display:grid; gap:10px; margin-top:14px; }
  .chk { display:flex; align-items:center; gap:10px; font-size:15px; cursor:pointer; }
  .chk input { width:18px; height:18px; accent-color:var(--accent); }
  .save { width:100%; margin-top:16px; padding:14px; border:0; border-radius:14px; background:var(--accent); color:#fff; font:inherit; font-size:16px; font-weight:800; cursor:pointer; }
  .save:disabled { opacity:.5; }
  .msg { font-size:14px; margin-top:10px; min-height:20px; color:var(--muted); }
  .msg.err { color:var(--danger); }
  .notes { display:grid; gap:10px; list-style:none; margin:0; padding:0; }
  .notes li { border:1px solid var(--line); border-radius:14px; padding:12px 14px; background:#fcfbf8; }
  .notes .top { display:flex; justify-content:space-between; gap:8px; align-items:baseline; margin-bottom:4px; }
  .notes b { font-size:15px; }
  .notes small { color:var(--muted); font-size:12px; flex:none; }
  .notes p { margin:0; font-size:14px; color:#45423d; white-space:pre-line; display:-webkit-box; -webkit-line-clamp:3; -webkit-box-orient:vertical; overflow:hidden; }
  .empty { color:var(--muted); font-size:14px; margin:0; }
</style>
</head>
<body>
<main>
  <div class="head">
    <h1>10인치 대시보드</h1>
    <nav><a class="go" href="/4inch">4인치</a><a href="/">intip</a></nav>
  </div>

  <section class="card">
    <h2>화면 설정</h2>
    <label class="f" for="briRange">밝기</label>
    <div class="bri-wrap">
      <input class="bri-slider" id="briRange" type="range" min="5" max="100" step="1" value="60">
      <div class="bri-controls">
        <button type="button" id="briMinus" aria-label="밝기 감소">-</button>
        <input id="briNum" type="number" min="5" max="100" step="1" value="60">
        <span>%</span>
        <button type="button" id="briPlus" aria-label="밝기 증가">+</button>
      </div>
    </div>

    <div class="row">
      <div>
        <label class="f" for="maxNotes">표시할 고정 메모 수</label>
        <select id="maxNotes">
          <option value="4">최대 4개</option>
          <option value="6">최대 6개</option>
          <option value="8" selected>최대 8개</option>
          <option value="12">최대 12개</option>
          <option value="20">최대 20개</option>
        </select>
      </div>
      <div>
        <label class="f" for="orientation">화면 방향</label>
        <select id="orientation">
          <option value="landscape" selected>가로 (1280×800)</option>
          <option value="portrait">세로 (800×1280)</option>
        </select>
      </div>
    </div>

    <div class="checks">
      <label class="chk"><input type="checkbox" id="nightDim" checked> 야간 자동 저밝기 (23:00~07:00)</label>
      <label class="chk"><input type="checkbox" id="showSeconds"> 시계 초(:SS) 표시</label>
    </div>

    <button class="save" id="save" type="button">설정 저장</button>
    <div class="msg" id="status"></div>
  </section>

  <section class="card">
    <h2>보드에 표시되는 고정 메모 (<span id="noteCount">0</span>)</h2>
    <ul class="notes" id="noteList"></ul>
    <p class="empty" id="noteEmpty" hidden>intip에서 잠기지 않은 메모를 고정(📌)하면 보드에 자동으로 표시됩니다.</p>
  </section>
</main>
<script>
const briRange = document.getElementById("briRange");
const briNum = document.getElementById("briNum");
const briMinus = document.getElementById("briMinus");
const briPlus = document.getElementById("briPlus");
const maxNotes = document.getElementById("maxNotes");
const orientationEl = document.getElementById("orientation");
const nightDim = document.getElementById("nightDim");
const showSeconds = document.getElementById("showSeconds");
const saveBtn = document.getElementById("save");
const statusEl = document.getElementById("status");
const noteCount = document.getElementById("noteCount");
const noteList = document.getElementById("noteList");
const noteEmpty = document.getElementById("noteEmpty");

function setBri(v) {
  const n = Math.max(5, Math.min(100, Math.round(Number(v) || 60)));
  briRange.value = String(n);
  briNum.value = String(n);
}
briRange.addEventListener("input", () => setBri(briRange.value));
briNum.addEventListener("change", () => setBri(briNum.value));
briMinus.addEventListener("click", () => setBri(Number(briNum.value) - 5));
briPlus.addEventListener("click", () => setBri(Number(briNum.value) + 5));

function renderNotes(notes) {
  noteCount.textContent = String(notes.length);
  noteList.innerHTML = "";
  noteEmpty.hidden = notes.length > 0;
  for (const n of notes) {
    const li = document.createElement("li");
    const top = document.createElement("div");
    top.className = "top";
    const b = document.createElement("b");
    b.textContent = n.title || "Untitled";
    const s = document.createElement("small");
    s.textContent = n.date || "";
    top.append(b, s);
    const p = document.createElement("p");
    p.textContent = n.body || "(내용 없음)";
    li.append(top, p);
    noteList.appendChild(li);
  }
}

async function load() {
  const res = await fetch("/api/10inch/settings");
  if (!res.ok) throw new Error("불러오기 실패 (" + res.status + ")");
  const data = await res.json();
  setBri(data.brightness);
  maxNotes.value = String(data.maxNotes || 8);
  orientationEl.value = data.orientation === "portrait" ? "portrait" : "landscape";
  nightDim.checked = Boolean(data.nightDim);
  showSeconds.checked = Boolean(data.showSeconds);
  renderNotes(data.notes || []);
}

saveBtn.addEventListener("click", async () => {
  saveBtn.disabled = true;
  statusEl.className = "msg";
  statusEl.textContent = "저장 중...";
  try {
    const res = await fetch("/api/10inch/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        brightness: Number(briNum.value),
        maxNotes: Number(maxNotes.value),
        orientation: orientationEl.value,
        nightDim: nightDim.checked,
        showSeconds: showSeconds.checked,
      }),
    });
    if (!res.ok) throw new Error("저장 실패 (" + res.status + ")");
    statusEl.textContent = "저장 완료 (보드에 15~30초 내 자동 반영)";
    await load();
  } catch (e) {
    statusEl.className = "msg err";
    statusEl.textContent = e.message;
  } finally {
    saveBtn.disabled = false;
  }
});

load().catch((e) => {
  statusEl.className = "msg err";
  statusEl.textContent = e.message;
});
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
