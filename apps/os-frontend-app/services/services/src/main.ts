import { LABS, SERVICES, ALL_TAGS } from "./data";
import { getLabState, setLabState, applyDefaults } from "./storage";
import { el, renderLabList, renderTagOptions, renderActiveLabHeader, renderServiceTable, toast, setDirty } from "./ui";
import type { Lab, Subscription, Plan } from "./types";

let activeLabId: string | null = null;
let activeSubs: Subscription[] = [];
let originalSubs: Subscription[] = [];
let dirty = false;

function setActiveLab(labId: string){
  activeLabId = labId;

  const lab = LABS.find(l => l.id === labId) ?? null;
  renderActiveLabHeader(lab);

  const state = getLabState(labId);
  activeSubs = structuredClone(state.subscriptions);
  originalSubs = structuredClone(state.subscriptions);

  dirty = false;
  setDirty(false);

  renderAll();
}

function markDirty(nextSubs: Subscription[]){
  activeSubs = nextSubs;

  dirty = JSON.stringify(activeSubs) !== JSON.stringify(originalSubs);
  setDirty(dirty);

  renderAllServiceTable();
}

function renderAll(){
  // labs
  const list = el<HTMLDivElement>("labList");
  const q = el<HTMLInputElement>("labSearch").value.trim().toLowerCase();
  const tag = el<HTMLSelectElement>("labFilterTag").value;

  const labs = LABS.filter(l=>{
    const hit = `${l.name} ${l.companyCode}`.toLowerCase().includes(q);
    const tagOk = (tag === "all") || l.tags.includes(tag);
    return hit && tagOk;
  });

  renderLabList(list, labs, activeLabId, setActiveLab);

  renderAllServiceTable();
}

function renderAllServiceTable(){
  const host = el<HTMLDivElement>("serviceTable");
  const lab = activeLabId ? (LABS.find(l=>l.id===activeLabId) ?? null) : null;
  const filter = el<HTMLInputElement>("serviceSearch").value;

  if (!lab) {
    host.innerHTML = `<div style="padding:18px; color:rgba(27,31,42,.65); font-weight:800;">
      請先選擇一間實驗室。
    </div>`;
    return;
  }

  renderServiceTable(host, SERVICES, activeSubs, filter, markDirty);
}

function wire(){
  renderTagOptions(el<HTMLSelectElement>("labFilterTag"), ALL_TAGS);

  // defaults date init
  const today = new Date();
  const y = today.getFullYear();
  const m = String(today.getMonth()+1).padStart(2,"0");
  const d = String(today.getDate()).padStart(2,"0");
  el<HTMLInputElement>("defaultStart").value = `${y}-${m}-${d}`;

  // list filters
  el<HTMLInputElement>("labSearch").addEventListener("input", renderAll);
  el<HTMLSelectElement>("labFilterTag").addEventListener("change", renderAll);

  // service search
  el<HTMLInputElement>("serviceSearch").addEventListener("input", renderAllServiceTable);

  // reset/save
  el<HTMLButtonElement>("btnReset").addEventListener("click", ()=>{
    if (!activeLabId) return toast("請先選擇實驗室", "err");
    activeSubs = structuredClone(originalSubs);
    dirty = false; setDirty(false);
    renderAllServiceTable();
    toast("已還原尚未儲存變更");
  });

  el<HTMLButtonElement>("btnSave").addEventListener("click", ()=>{
    if (!activeLabId) return toast("請先選擇實驗室", "err");
    setLabState(activeLabId, activeSubs);
    originalSubs = structuredClone(activeSubs);
    dirty = false; setDirty(false);
    toast("已儲存訂閱設定 ✅", "ok");
  });

  // quick actions
  el<HTMLButtonElement>("btnEnableAllCore").addEventListener("click", ()=>{
    if (!activeLabId) return toast("請先選擇實驗室", "err");
    const core = new Set(["pms","quotation","samples","equipment"]);
    markDirty(activeSubs.map(s => core.has(s.serviceId) ? ({...s, enabled:true}) : s));
    toast("已啟用核心套件");
  });

  el<HTMLButtonElement>("btnDisableAll").addEventListener("click", ()=>{
    if (!activeLabId) return toast("請先選擇實驗室", "err");
    markDirty(activeSubs.map(s => ({...s, enabled:false})));
    toast("已全部停用", "ok");
  });

  // apply defaults to all enabled services (optional UX)
  const applyDefaultToEnabled = ()=>{
    if (!activeLabId) return toast("請先選擇實驗室", "err");
    const plan = el<HTMLSelectElement>("defaultPlan").value as Plan;
    const seats = Math.max(1, Number(el<HTMLInputElement>("defaultSeats").value || 10));
    const start = el<HTMLInputElement>("defaultStart").value || undefined;
    const end = el<HTMLInputElement>("defaultEnd").value || undefined;

    const next = applyDefaults(activeSubs, plan, seats, start, end)
      .map(s => s.enabled ? s : s); // keep disabled as-is (still gets default values; you can change if you want)
    markDirty(next);
    toast("已套用預設值（Plan/Seats/日期）");
  };

  el<HTMLSelectElement>("defaultPlan").addEventListener("change", applyDefaultToEnabled);
  el<HTMLInputElement>("defaultSeats").addEventListener("change", applyDefaultToEnabled);
  el<HTMLInputElement>("defaultStart").addEventListener("change", applyDefaultToEnabled);
  el<HTMLInputElement>("defaultEnd").addEventListener("change", applyDefaultToEnabled);

  // global search & cmd+k focus
  el<HTMLInputElement>("globalSearch").addEventListener("input", ()=>{
    const v = el<HTMLInputElement>("globalSearch").value;
    el<HTMLInputElement>("labSearch").value = v;
    el<HTMLInputElement>("serviceSearch").value = v;
    renderAll();
  });

  window.addEventListener("keydown", (e)=>{
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      el<HTMLInputElement>("globalSearch").focus();
    }
  });

  // initial
  renderActiveLabHeader(null);
  renderAll();
  setActiveLab(LABS[0].id);
}

wire();
