import type { Lab, Service } from "./types";

export const SERVICES: Service[] = [
  { id:"pms", nameZh:"PMS 專案管理", nameEn:"PMS", description:"專案/案件/排程/報告流程", category:"core", icon:"./assets/icons/pms.png" },
  { id:"quotation", nameZh:"報價系統", nameEn:"Quotation", description:"報價單、合約、收款節點", category:"ops", icon:"./assets/icons/quotation.png" },
  { id:"hr", nameZh:"人資系統", nameEn:"HR", description:"人員/職級/出勤/權限對接", category:"admin", icon:"./assets/icons/hr.png" },
  { id:"samples", nameZh:"樣品管理", nameEn:"Sample", description:"收樣/標籤/追蹤/chain-of-custody", category:"core", icon:"./assets/icons/samples.png" },
  { id:"equipment", nameZh:"設備管理", nameEn:"Equipment", description:"儀器台帳/校正/維修/保養", category:"qa", icon:"./assets/icons/equipment.png" },
  { id:"kpi", nameZh:"KPI 儀表板", nameEn:"KPI", description:"營收/產能/交期/品質指標", category:"ops", icon:"./assets/icons/kpi.png" },
  { id:"visitor", nameZh:"訪客管理", nameEn:"Visitor", description:"訪客申請/門禁/稽核紀錄", category:"qa", icon:"./assets/icons/visitor.png" },
];

export const LABS: Lab[] = [
  { id:"labA", companyCode:"THEONE-TW", name:"The One Lab（台灣）", tags:["TW","Cybersecurity"], region:"Taiwan" },
  { id:"labB", companyCode:"ALPHA-IN", name:"Alpha Lab（India）", tags:["IN","Telecom"], region:"India" },
  { id:"labC", companyCode:"CHEMI-JP", name:"Chemitox（Japan）", tags:["JP","Medical"], region:"Japan" },
  { id:"labD", companyCode:"DEMO-MY", name:"Malaysia Demo Lab", tags:["MY","IoT"], region:"Malaysia" },
];

export const ALL_TAGS = Array.from(
  new Set(LABS.flatMap(l => l.tags))
).sort((a,b)=>a.localeCompare(b));
