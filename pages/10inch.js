const { isAuthenticated } = require("../lib/auth");

// 10인치 시계·메모 보드(JC8012P4A1C_I_W_Y): 전용 메모 작성 + 화면 설정 (intip 메모와 별개)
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
  .hint { font-size:13px; color:var(--muted); margin:0 0 14px; }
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
  .in { width:100%; padding:11px 12px; border:1px solid var(--line); border-radius:12px; font:inherit; font-size:16px; color:var(--ink); background:#fff; }
  textarea.in { min-height:140px; resize:vertical; line-height:1.5; }
  .form-btns { display:flex; gap:8px; margin-top:12px; }
  .form-btns .save { margin-top:0; flex:1; }
  .ghost { padding:14px 16px; border:1px solid var(--line); border-radius:14px; background:#fff; font:inherit; font-size:15px; font-weight:700; color:var(--ink); cursor:pointer; }
  .notes .acts { display:flex; gap:6px; margin-top:8px; }
  .notes .acts button { padding:6px 12px; border:1px solid var(--line); border-radius:10px; background:#fff; font:inherit; font-size:13px; font-weight:700; cursor:pointer; color:var(--ink); }
  .notes .acts button.del { color:var(--danger); }
  .notes li.off { opacity:.55; }
  .tag { display:inline-block; font-size:11px; font-weight:800; color:var(--accent); background:var(--soft); border-radius:999px; padding:2px 8px; margin-left:6px; vertical-align:middle; }
</style>
</head>
<body>
<main>
  <div class="head">
    <h1>10인치 대시보드</h1>
    <nav><a class="go" href="/4inch">4인치</a><a href="/">intip</a></nav>
  </div>

  <section class="card">
    <h2 id="formTitle">보드에 띄울 메모 쓰기</h2>
    <input class="in" id="noteTitle" maxlength="120" placeholder="제목">
    <label class="f" for="noteBody">내용</label>
    <textarea class="in" id="noteBody" maxlength="4000" placeholder="보드에 표시할 내용"></textarea>
    <div class="form-btns">
      <button class="save" id="noteSave" type="button">보드에 띄우기</button>
      <button class="ghost" id="noteCancel" type="button" hidden>취소</button>
    </div>
    <div class="msg" id="noteMsg"></div>
  </section>

  <section class="card">
    <h2>10인치 메모 (<span id="noteCount">0</span>)</h2>
    <ul class="notes" id="noteList"></ul>
    <p class="empty" id="noteEmpty" hidden>아직 메모가 없어요. 위에서 쓰면 보드에 바로 표시됩니다 (약 20초).</p>
  </section>

  <section class="card">
    <h2>화면 설정</h2>
    <p class="hint">밝기는 보드 화면 상단의 <b>밝기</b> 버튼에서 직접 조절합니다 (자동 조절 없음).</p>

    <div class="row">
      <div>
        <label class="f" for="maxNotes">보드에 표시할 메모 수 (최신순)</label>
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
      <label class="chk"><input type="checkbox" id="showSeconds"> 시계 초(:SS) 표시</label>
    </div>

    <button class="save" id="save" type="button">설정 저장</button>
    <div class="msg" id="status"></div>
  </section>

</main>
<script>
const maxNotes = document.getElementById("maxNotes");
const orientationEl = document.getElementById("orientation");
const showSeconds = document.getElementById("showSeconds");
const saveBtn = document.getElementById("save");
const statusEl = document.getElementById("status");
const noteCount = document.getElementById("noteCount");
const noteList = document.getElementById("noteList");
const noteEmpty = document.getElementById("noteEmpty");

const noteTitle = document.getElementById("noteTitle");
const noteBody = document.getElementById("noteBody");
const noteSave = document.getElementById("noteSave");
const noteCancel = document.getElementById("noteCancel");
const noteMsg = document.getElementById("noteMsg");
const formTitle = document.getElementById("formTitle");
let editingId = null;
let notesCache = [];

function fmtDate(iso) {
  const d = new Date(iso);
  if (isNaN(d)) return "";
  return (d.getMonth() + 1) + "/" + d.getDate() + " " + String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
}

function renderNotes(notes) {
  notesCache = notes;
  const shown = Number(maxNotes.value) || 8;
  const sorted = [...notes].sort((a, b) => Date.parse(b.updatedAt || 0) - Date.parse(a.updatedAt || 0));
  noteCount.textContent = String(notes.length);
  noteList.innerHTML = "";
  noteEmpty.hidden = notes.length > 0;
  sorted.forEach((n, i) => {
    const li = document.createElement("li");
    if (i >= shown) li.className = "off";
    const top = document.createElement("div");
    top.className = "top";
    const b = document.createElement("b");
    b.textContent = n.title || "(제목 없음)";
    if (i < shown) {
      const tag = document.createElement("span");
      tag.className = "tag";
      tag.textContent = "보드 표시";
      b.appendChild(tag);
    }
    const sm = document.createElement("small");
    sm.textContent = fmtDate(n.updatedAt);
    top.append(b, sm);
    const p = document.createElement("p");
    p.textContent = n.body || "(내용 없음)";
    const acts = document.createElement("div");
    acts.className = "acts";
    const ed = document.createElement("button");
    ed.type = "button";
    ed.textContent = "수정";
    ed.addEventListener("click", () => startEdit(n));
    const del = document.createElement("button");
    del.type = "button";
    del.className = "del";
    del.textContent = "삭제";
    del.addEventListener("click", () => removeNote(n));
    acts.append(ed, del);
    li.append(top, p, acts);
    noteList.appendChild(li);
  });
}

function resetForm() {
  editingId = null;
  noteTitle.value = "";
  noteBody.value = "";
  formTitle.textContent = "보드에 띄울 메모 쓰기";
  noteSave.textContent = "보드에 띄우기";
  noteCancel.hidden = true;
}

function startEdit(n) {
  editingId = n.id;
  noteTitle.value = n.title || "";
  noteBody.value = n.body || "";
  formTitle.textContent = "메모 수정";
  noteSave.textContent = "수정 저장";
  noteCancel.hidden = false;
  noteMsg.className = "msg";
  noteMsg.textContent = "";
  window.scrollTo({ top: 0, behavior: "smooth" });
  noteTitle.focus();
}

async function loadNotes() {
  const res = await fetch("/api/10inch/notes");
  if (!res.ok) throw new Error("메모 불러오기 실패 (" + res.status + ")");
  const data = await res.json();
  renderNotes(data.notes || []);
}

async function removeNote(n) {
  if (!confirm("'" + (n.title || "제목 없음") + "' 메모를 삭제할까요? 보드에서도 사라집니다.")) return;
  const res = await fetch("/api/10inch/notes?id=" + encodeURIComponent(n.id), { method: "DELETE" });
  if (!res.ok) { alert("삭제 실패 (" + res.status + ")"); return; }
  if (editingId === n.id) resetForm();
  await loadNotes();
}

noteCancel.addEventListener("click", resetForm);
maxNotes.addEventListener("change", () => renderNotes(notesCache));
noteSave.addEventListener("click", async () => {
  noteMsg.className = "msg";
  if (!noteTitle.value.trim() && !noteBody.value.trim()) {
    noteMsg.className = "msg err";
    noteMsg.textContent = "제목이나 내용을 입력하세요.";
    return;
  }
  noteSave.disabled = true;
  noteMsg.textContent = "저장 중...";
  try {
    const res = await fetch("/api/10inch/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: editingId || undefined, title: noteTitle.value, body: noteBody.value }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "저장 실패 (" + res.status + ")");
    noteMsg.textContent = editingId ? "수정 완료 (보드에 약 20초 내 반영)" : "저장 완료 (보드에 약 20초 내 표시)";
    resetForm();
    await loadNotes();
  } catch (e) {
    noteMsg.className = "msg err";
    noteMsg.textContent = e.message;
  } finally {
    noteSave.disabled = false;
  }
});

async function load() {
  const res = await fetch("/api/10inch/settings");
  if (!res.ok) throw new Error("불러오기 실패 (" + res.status + ")");
  const data = await res.json();
  maxNotes.value = String(data.maxNotes || 8);
  orientationEl.value = data.orientation === "portrait" ? "portrait" : "landscape";
  showSeconds.checked = Boolean(data.showSeconds);
  await loadNotes();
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
        maxNotes: Number(maxNotes.value),
        orientation: orientationEl.value,
        showSeconds: showSeconds.checked,
      }),
    });
    if (!res.ok) throw new Error("저장 실패 (" + res.status + ")");
    statusEl.textContent = "저장 완료 (보드에 약 20초 내 반영)";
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
