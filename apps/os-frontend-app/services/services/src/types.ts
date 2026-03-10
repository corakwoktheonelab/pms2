export type Plan = "basic" | "pro" | "ent";

export type Service = {
  id: string;
  nameZh: string;
  nameEn: string;
  description: string;
  icon?: string; // path to png/svg
  category: "core" | "ops" | "admin" | "qa";
};

export type Lab = {
  id: string;
  companyCode: string;
  name: string;
  tags: string[];
  region?: string;
};

export type Subscription = {
  serviceId: string;
  enabled: boolean;
  plan: Plan;
  seats: number;
  start?: string; // yyyy-mm-dd
  end?: string;   // yyyy-mm-dd
};

export type LabState = {
  labId: string;
  subscriptions: Subscription[];
  updatedAt: number;
};
