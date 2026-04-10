import type { Lab, Service, Subscription, Plan } from "./types";

export function el<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing element #${id}`);
  return node as T;
}

export function toast(msg: string, type: "ok" | "err" = "ok") {
  const host = el<HTMLDivElement>("toastHost");
  const t = document.createElement("div");
  t.className = `toast ${type}`;
  t.textContent = msg;
  host.appendChild(t);
  setTimeout(()=> t.remove(), 2600);
}

export function setDirty(isDirty: boolean) {
  const dot = el<HTMLSpanElement>("dirtyDot");
  dot.classList.toggle("on", isDirty);
}

export function renderLabList(
  host: HTMLElement,
  labs: Lab[],
  activeLabId: string | null,
  onPick: (labId: string)=>void
) {
  host.innerHTML = "";
  labs.forEach(lab => {
    const row = document.createElement("div");
    row.className = "labItem" + (lab.id === activeLabId ? " active" : "");
    row.innerHTML = `
      <div>
        <div class="labName">${escapeHtml(lab.name)}</div>
        <div class="labMeta">${escapeHtml(lab.companyCode)} · ${(lab.region ?? "—")}</div>
      </div>
      <div class="tag">${escapeHtml(lab.tags[0] ?? "Lab")}</div>
    `;
    row.addEventListener("click", ()=> onPick(lab.id));
    host.appendChild(row);
  });
}

export function renderTagOptions(select: HTMLSelectElement, tags: string[]) {
  // keep first option
  const keep = select.querySelector("option[value='all']");
  select.innerHTML = "";
  if (keep) select.appendChild(keep);
  tags.forEach(tag=>{
    const o = document.createElement("option");
    o.value = tag;
    o.textContent = tag;
    select.appendChild(o);
  });
}

export function renderActiveLabHeader(lab: Lab | null) {
  const badge = el<HTMLSpanElement>("activeLabBadge");
  const meta  = el<HTMLDivElement>("activeLabMeta");

  if (!lab) {
    badge.textContent = "未選擇實驗室";
    badge.classList.add("muted");
    meta.textContent = "請先由左邊選擇一間實驗室。";
    return;
  }

  badge.textContent = `${lab.companyCode}`;
  badge.classList.remove("muted");
  meta.textContent = `${lab.name} · tags: ${lab.tags.join(", ")}`;
}

export function renderServiceTable(
  host: HTMLElement,
  services: Service[],
  subs: Subscription[],
  filterText: string,
  onChange: (next: Subscription[])=>void
) {
  const map = new Map(subs.map(s => [s.serviceId, s]));
  const q = filterText.trim().toLowerCase();

  const rows = services.filter(s=>{
    if (!q) return true;
    const t = `${s.id} ${s.nameZh} ${s.nameEn} ${s.description}`.toLowerCase();
    return t.includes(q);
  });

  host.innerHTML = "";
  rows.forEach(svc=>{
    const sub = map.get(svc.id)!;

    const row = document.createElement("div");
    row.className = "svcRow";
    row.innerHTML = `
      <div class="svcIcon">${svc.icon ? `<img src="${svc.icon}" alt="${escapeHtml(svc.nameEn)}" />` : "◼︎"}</div>
      <div>
        <div class="svcName">${escapeHtml(svc.nameZh)}</div>
        <div class="svcDesc">${escapeHtml(svc.description)}</div>
      </div>
      <div class="svcDesc">${escapeHtml(svc.nameEn)} · <b>${escapeHtml(svc.category)}</b></div>

      <div class="toggle">
        <div class="switch ${sub.enabled ? "on" : ""}" data-svc="${svc.id}" title="啟用/停用"></div>
        <span class="svcDesc">${sub.enabled ? "Enabled" : "Disabled"}</span>
      </div>

      <select class="smallInput" data-plan="${svc.id}" ${sub.enabled ? "" : "disabled"}>
        ${planOpt("basic", sub.plan)}
        ${planOpt("pro", sub.plan)}
        ${planOpt("ent", sub.plan)}
      </select>

      <input class="smallInput" data-seats="${svc.id}" type="number" min="1" value="${sub.seats}" ${sub.enabled ? "" : "disabled"} />

      <div style="display:flex; gap:8px; align-items:center;">
        <input class="smallInput" data-start="${svc.id}" type="date" value="${sub.start ?? ""}" ${sub.enabled ? "" : "disabled"} />
        <input class="smallInput" data-end="${svc.id}" type="date" value="${sub.end ?? ""}" ${sub.enabled ? "" : "disabled"} />
      </div>
    `;

    // events
    row.querySelector<HTMLDivElement>(".switch")!.addEventListener("click", ()=>{
      const next = subs.map(x => x.serviceId === svc.id ? ({...x, enabled: !x.enabled}) : x);
      onChange(next);
    });

    row.querySelector<HTMLSelectElement>(`[data-plan="${svc.id}"]`)!.addEventListener("change", (e)=>{
      const value = (e.target as HTMLSelectElement).value as Plan;
      const next = subs.map(x => x.serviceId === svc.id ? ({...x, plan: value}) : x);
      onChange(next);
    });

    row.querySelector<HTMLInputElement>(`[data-seats="${svc.id}"]`)!.addEventListener("input", (e)=>{
      const n = Math.max(1, Number((e.target as HTMLInputElement).value || 1));
      const next = subs.map(x => x.serviceId === svc.id ? ({...x, seats: n}) : x);
      onChange(next);
    });

    row.querySelector<HTMLInputElement>(`[data-start="${svc.id}"]`)!.addEventListener("change", (e)=>{
      const v = (e.target as HTMLInputElement).value || undefined;
      const next = subs.map(x => x.serviceId === svc.id ? ({...x, start: v}) : x);
      onChange(next);
    });

    row.querySelector<HTMLInputElement>(`[data-end="${svc.id}"]`)!.addEventListener("change", (e)=>{
      const v = (e.target as HTMLInputElement).value || undefined;
      const next = subs.map(x => x.serviceId === svc.id ? ({...x, end: v}) : x);
      onChange(next);
    });

    host.appendChild(row);
  });
}

function planOpt(p: Plan, current: Plan){
  const label = p === "basic" ? "Basic" : p === "pro" ? "Pro" : "Enterprise";
  const sel = p === current ? "selected" : "";
  return `<option value="${p}" ${sel}>${label}</option>`;
}

function escapeHtml(s: string){
  return s.replace(/[&<>"']/g, c => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  }[c]!));
}
