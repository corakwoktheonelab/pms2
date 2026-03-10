import type { LabState, Subscription, Plan } from "./types";
import { SERVICES } from "./data";

const KEY = "theone:subs:v1";

type Store = Record<string, LabState>;

function loadStore(): Store {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Store;
  } catch {
    return {};
  }
}

function saveStore(store: Store) {
  localStorage.setItem(KEY, JSON.stringify(store));
}

export function getLabState(labId: string): LabState {
  const store = loadStore();
  const existing = store[labId];
  if (existing) return existing;

  // default: all services disabled, but with sensible defaults
  const subs: Subscription[] = SERVICES.map(s => ({
    serviceId: s.id,
    enabled: false,
    plan: "pro",
    seats: 10,
  }));

  const state: LabState = { labId, subscriptions: subs, updatedAt: Date.now() };
  store[labId] = state;
  saveStore(store);
  return state;
}

export function setLabState(labId: string, subscriptions: Subscription[]) {
  const store = loadStore();
  store[labId] = { labId, subscriptions, updatedAt: Date.now() };
  saveStore(store);
}

export function applyDefaults(subs: Subscription[], plan: Plan, seats: number, start?:string, end?:string) {
  return subs.map(s => ({
    ...s,
    plan,
    seats,
    start: start ?? s.start,
    end: end ?? s.end,
  }));
}
