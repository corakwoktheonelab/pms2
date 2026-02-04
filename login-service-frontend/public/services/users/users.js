// Users service demo (micro-frontend)
const LS_KEY = "theone_demo_users";

const el = (sel) => document.querySelector(sel);
const els = (sel) => Array.from(document.querySelectorAll(sel));

const tbody = el("#tbody");
const empty = el("#empty");

const q = el("#q");
const companyFilter = el("#companyFilter");

const btnAdd = el("#btnAdd");
const btnSeed = el("#btnSeed");
const btnClear = el("#btnClear");
const btnPing = el("#btnPing");

const modal = el("#modal");
const modalTitle = el("#modalTitle");
const btnClose = el("#btnClose");
const btnCancel = el("#btnCancel");
const btnDelete = el("#btnDelete");
const btnSave = el("#btnSave");

const fEmail = el("#fEmail");
const fCompany = el("#fCompany");
const fHash = el("#fHash");
const hintEmail = el("#hintEmail");

const authPill = el("#authPill");

let editingId = null;
let auth = null;

function sendToShell(action, payload) {
  window.parent?.postMessage(
    { type: "theone:shell", action, payload },
    "*"
  );
}

function toast(message) {
  sendToShell("toast", { message });
}

function loadUsers() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function saveUsers(users) {
  localStorage.setItem(LS_KEY, JSON.stringify(users));
}

function maskHash(h) {
  if (!h) return "";
  const s = String(h);
  if (s.length <= 10) return "••••••••••";
  return `${s.slice(0, 6)}••••••••${s.slice(-6)}`;
}

function uid() {
  return "U-" + Math.random().toString(16).slice(2, 10).toUpperCase();
}

function normalize(str) {
  return (str || "").trim();
}

function validateEmail(email) {
  const v = normalize(email);
  if (!v) return "Email 不能為空";
  // simple validation
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return "Email 格式不正確";
  return null;
}

function renderCompanyFilter(users) {
  const set = new Set(users.map(u => u.companyCode).filter(Boolean));
  const current = companyFilter.value;
  companyFilter.innerHTML = `<option value="">全部</option>` + Array.from(set).sort()
    .map(code => `<option value="${code}">${code}</option>`)
    .join("");
  if ([...set, ""].includes(current)) companyFilter.value = current;
}

function render() {
  const users = loadUsers();

  renderCompanyFilter(users);

  const keyword = normalize(q.value).toLowerCase();
  const company = companyFilter.value;

  const filtered = users.filter(u => {
    const hitCompany = company ? u.companyCode === company : true;
    if (!hitCompany) return false;

    if (!keyword) return true;
    const hay = `${u.email} ${u.companyCode} ${u.passwordHash}`.toLowerCase();
    return hay.includes(keyword);
  });

  tbody.innerHTML = filtered.map(u => `
    <tr data-id="${u.id}">
      <td>${u.email}</td>
      <td class="hash" title="${u.passwordHash || ""}">${maskHash(u.passwordHash)}</td>
      <td>${u.companyCode || ""}</td>
      <td class="right">
        <div class="rowBtns">
          <button class="smallBtn edit" data-act="edit">編輯</button>
          <button class="smallBtn del" data-act="del">刪除</button>
        </div>
      </td>
    </tr>
  `).join("");

  empty.style.display = users.length === 0 ? "block" : "none";

  // bind row actions
  els('tr[data-id] .smallBtn').forEach(btn => {
    btn.addEventListener("click", () => {
      const tr = btn.closest("tr");
      const id = tr?.dataset?.id;
      if (!id) return;

      const act = btn.dataset.act;
      if (act === "edit") openEdit(id);
      if (act === "del") deleteUser(id);
    });
  });
}

function openModal() {
  modal.classList.add("show");
  modal.setAttribute("aria-hidden", "false");
}
function closeModal() {
  modal.classList.remove("show");
  modal.setAttribute("aria-hidden", "true");
  editingId = null;
  btnDelete.style.display = "none";
  hintEmail.textContent = "";
  hintEmail.classList.remove("bad");
}

function openCreate() {
  editingId = null;
  modalTitle.textContent = "新增使用者";
  btnDelete.style.display = "none";

  fEmail.value = "";
  fCompany.value = "";
  fHash.value = "";

  openModal();
}

function openEdit(id) {
  const users = loadUsers();
  const u = users.find(x => x.id === id);
  if (!u) return;

  editingId = id;
  modalTitle.textContent = "編輯使用者";
  btnDelete.style.display = "inline-block";

  fEmail.value = u.email;
  fCompany.value = u.companyCode || "";
  fHash.value = u.passwordHash || "";

  openModal();
}

function upsertUser() {
  const users = loadUsers();

  const email = normalize(fEmail.value);
  const companyCode = normalize(fCompany.value);
  const passwordHash = normalize(fHash.value);

  // validation
  const emailErr = validateEmail(email);
  if (emailErr) {
    hintEmail.textContent = emailErr;
    hintEmail.classList.add("bad");
    fEmail.focus();
    return;
  }

  // email unique (global)
  const duplicate = users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.id !== editingId);
  if (duplicate) {
    hintEmail.textContent = "Email 已存在（Email 必須唯一）";
    hintEmail.classList.add("bad");
    fEmail.focus();
    return;
  }

  hintEmail.textContent = "";
  hintEmail.classList.remove("bad");

  if (!companyCode) {
    toast("⚠️ Company Code 建議必填（demo 先允許空）");
  }

  if (!passwordHash) {
    toast("⚠️ Password Hash 建議必填（demo 先允許空）");
  }

  if (!editingId) {
    const u = { id: uid(), email, passwordHash, companyCode, createdAt: Date.now() };
    users.unshift(u);
    saveUsers(users);
    toast("✅ 已新增使用者");
  } else {
    const idx = users.findIndex(x => x.id === editingId);
    if (idx >= 0) {
      users[idx] = { ...users[idx], email, passwordHash, companyCode, updatedAt: Date.now() };
      saveUsers(users);
      toast("✅ 已更新使用者");
    }
  }

  // inform shell: mark recent for this app
  sendToShell("recent:add", { appId: "users" });

  closeModal();
  render();
}

function deleteUser(id) {
  if (!confirm("確定刪除這位使用者？")) return;
  const users = loadUsers().filter(x => x.id !== id);
  saveUsers(users);
  toast("🗑️ 已刪除使用者");
  render();
}

function deleteEditing() {
  if (!editingId) return closeModal();
  deleteUser(editingId);
  closeModal();
}

// demo data
function seed() {
  const demo = [
    { id: uid(), email: "admin@theonelims.com", passwordHash: "$2b$10$Rk3K2....DEMO....9x", companyCode: "THEONE", createdAt: Date.now() },
    { id: uid(), email: "norton.yuen@theonelab.co", passwordHash: "$2b$10$N0rt0n....DEMO....7a", companyCode: "A-LAB", createdAt: Date.now() },
    { id: uid(), email: "qc.manager@lab-b.com", passwordHash: "$2b$10$QCm....DEMO....1c", companyCode: "B-LAB", createdAt: Date.now() },
    { id: uid(), email: "pm@lab-b.com", passwordHash: "$2b$10$PM....DEMO....6d", companyCode: "B-LAB", createdAt: Date.now() },
  ];
  saveUsers(demo);
  toast("✅ 已載入示範資料");
  render();
}

function clearAll() {
  if (!confirm("確定清空所有 demo users？")) return;
  localStorage.removeItem(LS_KEY);
  toast("已清空");
  render();
}

// Auth message from shell
window.addEventListener("message", (event) => {
  const msg = event.data;
  if (!msg || msg.type !== "theone:service") return;

  if (msg.action === "auth") {
    auth = msg.payload || null;
    if (auth?.token) {
      authPill.textContent = "Auth: token ✅";
    } else {
      authPill.textContent = "Auth: 未登入";
    }
  }
});

// bind
btnAdd.addEventListener("click", openCreate);
btnSeed.addEventListener("click", seed);
btnClear.addEventListener("click", clearAll);

btnPing.addEventListener("click", (e) => {
  e.preventDefault();
  toast("👋 Users service → OS: hello");
  sendToShell("recent:add", { appId: "users" });
});

btnClose.addEventListener("click", closeModal);
btnCancel.addEventListener("click", closeModal);
modal.addEventListener("click", (e) => {
  if (e.target === modal) closeModal();
});

btnSave.addEventListener("click", upsertUser);
btnDelete.addEventListener("click", deleteEditing);

q.addEventListener("input", render);
companyFilter.addEventListener("change", render);

// initial
render();
toast("Users service loaded ✅");
sendToShell("recent:add", { appId: "users" });



window.addEventListener("message", (event) => {
  const msg = event.data;
  if (!msg || msg.type !== "theone:service") return;

  if (msg.action === "auth") {
    window.__AUTH__ = msg.payload;
    console.log("Auth received:", window.__AUTH__);
  }
});
