/* =====================================================
 * 084_seed_service_catalog.sql
 * Seed service catalog master data from Glodacert exports
 * ===================================================== */

BEGIN;

WITH service_rows AS (
  SELECT
    COALESCE(NULLIF(BTRIM(payload #>> '{_id,$oid}'), ''), md5(payload::text)) AS source_oid,
    NULLIF(BTRIM(payload->>'ServiceCode'), '') AS service_code,
    NULLIF(BTRIM(payload->>'ServiceItemCode'), '') AS service_item_code,
    NULLIF(BTRIM(payload->>'SDCode'), '') AS sd_code,
    NULLIF(BTRIM(payload->>'Country'), '') AS country,
    NULLIF(BTRIM(payload->>'Region'), '') AS region,
    NULLIF(BTRIM(payload->>'CertificationName'), '') AS certification_name,
    NULLIF(BTRIM(payload->>'ItemName'), '') AS item_name,
    COALESCE(payload->'AppliedTests_StandardName', '[]'::jsonb) AS applied_tests_standard_name,
    NULLIF(BTRIM(payload->>'Authority'), '') AS authority,
    NULLIF(BTRIM(payload->>'CertificateValidity'), '') AS certificate_validity,
    NULLIF(BTRIM(payload->>'CertificationRequirement'), '') AS certification_requirement,
    NULLIF(BTRIM(payload->>'InCountryTesting'), '') AS in_country_testing,
    NULLIF(BTRIM(payload->>'ItemNumber'), '') AS item_number,
    NULLIF(BTRIM(payload->>'LabelMarkingRequirement'), '') AS label_marking_requirement,
    NULLIF(BTRIM(payload->>'LocalRepRequired'), '') AS local_rep_required,
    NULLIF(BTRIM(payload->>'MainCertField'), '') AS main_cert_field,
    NULLIF(BTRIM(payload->>'Status'), '') AS source_status,
    NULLIF(BTRIM(payload->>'Title'), '') AS title,
    NULLIF(BTRIM(payload->>'CSM'), '') AS csm,
    NULLIF(BTRIM(payload->>'CSM_Backup'), '') AS csm_backup,
    payload AS source_payload,
    COALESCE(NULLIF(payload #>> '{createdAt,$date}', ''), NULLIF(payload->>'createdAt', ''))::timestamptz AS source_created_at,
    COALESCE(NULLIF(payload #>> '{updatedAt,$date}', ''), NULLIF(payload->>'updatedAt', ''))::timestamptz AS source_updated_at
  FROM jsonb_array_elements($service_catalog$[{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffccb"
  },
  "ServiceItemCode": "IN-ISI0-AS-001",
  "AppliedTests_StandardName": [],
  "CSM": "Wendy Hong/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "ISI",
  "CertificationRequirement": "",
  "Country": "INDIA",
  "InCountryTesting": "Yes(In Country Testing)",
  "ItemName": "BIS Product Certification  (ISI Mark) :",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "South Asia",
  "ServiceCode": "IN-ISI0",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffb79"
  },
  "ServiceItemCode": "TW-ITAV-AS-003",
  "AppliedTests_StandardName": [],
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "BSMI-ITE/AV",
  "CertificationRequirement": "",
  "Country": "TAIWAN",
  "InCountryTesting": "NA",
  "ItemName": "BSMI Application fee:",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "East Asia",
  "ServiceCode": "TW-ITAV",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffc99"
  },
  "ServiceItemCode": "UL-ITAV-AS-012",
  "AppliedTests_StandardName": [],
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "UL-ITE/AV",
  "CertificationRequirement": "",
  "Country": "UL",
  "InCountryTesting": "Yes",
  "ItemName": "UL  Application  :UL 62368-1, 3rd Edition, 2021-10-22 / CAN/CSA C22.2 No. 62368-1:19, 3rd Edition, 2021-10-22",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "UL-ITAV-SD-002",
  "ServiceCode": "UL-ITAV",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffc3a"
  },
  "ServiceItemCode": "IN-WPC0-AS-003",
  "AppliedTests_StandardName": [],
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "WPC",
  "CertificationRequirement": "",
  "Country": "INDIA",
  "InCountryTesting": "NA",
  "ItemName": "WPC  Application for ETA- Self declaration approval (per model) :",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "South Asia",
  "ServiceCode": "IN-WPC0",
  "Status": "Draft",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffb1d"
  },
  "ServiceItemCode": "UL-UMED-AS-006",
  "AppliedTests_StandardName": [],
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "UL-MED",
  "CertificationRequirement": "",
  "Country": "UL",
  "InCountryTesting": "Yes",
  "ItemName": "UL Application, Upgrade standard:ANSI/AAMI ES60601-1:2005/(R)2012 and A1:2012, C1:2009/(R)2012 and A2:2010/(R)2012 / CAN/CSA-C22.2 No. 60601-1:14",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "UL-UMED-SD-002",
  "ServiceCode": "UL-UMED",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffc03"
  },
  "ServiceItemCode": "IN-BIS0-AS-007",
  "AppliedTests_StandardName": [],
  "CSM": "Wendy Hong/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "BIS",
  "CertificationRequirement": "",
  "Country": "INDIA",
  "InCountryTesting": "Yes",
  "ItemName": "BIS Registration, Update :",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "South Asia",
  "SDCode": "IN-BIS0-SD-003",
  "ServiceCode": "IN-BIS0",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffd31"
  },
  "ServiceItemCode": "UL-IDS0-AS-001",
  "AppliedTests_StandardName": [],
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "UL-Industrial",
  "CertificationRequirement": "",
  "Country": "UL",
  "InCountryTesting": "Yes",
  "ItemName": "UL 61010-1-1 3rd Application :UL 61010-1,3rd Edition,2012-05-11,CAN/CSA-C22.2 No. 61010-1,3rd Edition,2012-05-01",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "UL-IDS0-SD-001",
  "ServiceCode": "UL-IDS0",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffc5c"
  },
  "ServiceItemCode": "TW-EMC0-AS-001",
  "AppliedTests_StandardName": [],
  "CSM": "Jessica Chang/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "BSMI-EMC",
  "CertificationRequirement": "",
  "Country": "TAIWAN",
  "InCountryTesting": "Yes",
  "ItemName": "BSMI-EMC Test Report:",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "East Asia",
  "ServiceCode": "TW-EMC0",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffaf5"
  },
  "ServiceItemCode": "UL-UMED-AS-004",
  "AppliedTests_StandardName": [],
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "UL-MED",
  "CertificationRequirement": "",
  "Country": "UL",
  "InCountryTesting": "Yes",
  "ItemName": "UL Application :ANSI/AAMI ES60601-1:2005/(R)2012 and A1:2012, C1:2009/(R)2012 and A2:2010/(R)2012 / CAN/CSA-C22.2 No. 60601-1:14",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "UL-UMED-SD-002",
  "ServiceCode": "UL-UMED",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffc9e"
  },
  "ServiceItemCode": "TW-ITAV-AS-006",
  "AppliedTests_StandardName": [],
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "BSMI-ITE/AV",
  "CertificationRequirement": "",
  "Country": "TAIWAN",
  "InCountryTesting": "Yes",
  "ItemName": "BSMI CNS 14336-1 Test Report:CNS 14336 (104版)",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "East Asia",
  "SDCode": "TW-ITAV-SD-003",
  "ServiceCode": "TW-ITAV",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffc20"
  },
  "ServiceItemCode": "UL-BAT0-AS-005",
  "AppliedTests_StandardName": [],
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "UL-Battery",
  "CertificationRequirement": "",
  "Country": "UL",
  "InCountryTesting": "Yes",
  "ItemName": "UL 4200A Test  Report issued by PTC  (含結構review, Marking review):UL 4200A Ed1 2023",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "UL-BAT0-SD-003",
  "ServiceCode": "UL-BAT0",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffb20"
  },
  "ServiceItemCode": "UL-ITAV-AS-005",
  "AppliedTests_StandardName": [],
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "UL-ITE/AV",
  "CertificationRequirement": "",
  "Country": "UL",
  "InCountryTesting": "Yes",
  "ItemName": "UL Application:UL 62368-1, 2nd Edition, 2014-12-01 / CAN/CSA C22.2 No. 62368-1-14, 2nd Edition, 2014-12",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "UL-ITAV-SD-001",
  "ServiceCode": "UL-ITAV",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffb82"
  },
  "ServiceItemCode": "CE-MED0-AS-002",
  "AppliedTests_StandardName": [],
  "Authority": "歐盟",
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "CE-MED",
  "CertificationRequirement": "",
  "Country": "CE",
  "InCountryTesting": "Yes",
  "ItemName": "MDR  Safety Test Report :EN 60601-1:2006/A2:2021",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "CE-MED0-SD-003",
  "ServiceCode": "CE-MED0",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffd42"
  },
  "ServiceItemCode": "CE-LVD0-AS-005",
  "AppliedTests_StandardName": [],
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "CE-ITE/AV",
  "CertificationRequirement": "",
  "Country": "CE",
  "InCountryTesting": "Yes",
  "ItemName": "Test :",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "CE-LVD0-SD-007",
  "ServiceCode": "CE-LVD0",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffc4f"
  },
  "ServiceItemCode": "EP-LOT6-AS-001",
  "AppliedTests_StandardName": [],
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "EE-ERP Speaker or Hub",
  "CertificationRequirement": "",
  "Country": "EE",
  "InCountryTesting": "Yes",
  "ItemName": "ERP Lot 6 Test  Report:COMMISSION REGULATION (EC) No 1275_2008",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "EP-LOT6-SD-001",
  "ServiceCode": "EP-LOT6",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffc28"
  },
  "ServiceItemCode": "CE-MED0-AS-006",
  "AppliedTests_StandardName": [],
  "Authority": "歐盟",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "CE-MED",
  "CertificationRequirement": "",
  "Country": "CE",
  "InCountryTesting": "Depend on Product",
  "ItemName": "CE- EMCTest report  (EN60601-1-2) :",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "CE-MED0-SD-005",
  "ServiceCode": "CE-MED0",
  "Status": "Draft",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffcab"
  },
  "ServiceItemCode": "RU-EAC0-AS-002",
  "AppliedTests_StandardName": [],
  "CSM": "Wendy Hong/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "EAC",
  "CertificationRequirement": "",
  "Country": "RUSSIAN FEDERATION",
  "InCountryTesting": "NA",
  "ItemName": "EAC Application:",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "Eastern Europe",
  "ServiceCode": "RU-EAC0",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffb5c"
  },
  "ServiceItemCode": "UL-ITAV-AS-008",
  "AppliedTests_StandardName": [],
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "UL-ITE/AV",
  "CertificationRequirement": "",
  "Country": "UL",
  "InCountryTesting": "Yes",
  "ItemName": "UL Application, Alt :UL 62368-1, 2nd Edition, 2014-12-01 / CAN/CSA C22.2 No. 62368-1-14, 2nd Edition, 2014-12",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "UL-ITAV-SD-001",
  "ServiceCode": "UL-ITAV",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffd15"
  },
  "ServiceItemCode": "TW-BATS-AS-002",
  "AppliedTests_StandardName": [],
  "Authority": "BSMI",
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "BSMI-3C battery",
  "CertificationRequirement": "",
  "Country": "TAIWAN",
  "InCountryTesting": "No",
  "ItemName": "BSMI  申請,   延展/ 授權:CNS 15364 (102年版) ",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "East Asia",
  "SDCode": "TW-BATS-SD-001",
  "ServiceCode": "TW-BATS",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffac3"
  },
  "ServiceItemCode": "UL-UMED-AS-002",
  "AppliedTests_StandardName": [],
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "UL-MED",
  "CertificationRequirement": "",
  "Country": "UL",
  "InCountryTesting": "Yes",
  "ItemName": "UL Application  :ANSI/AAMI ES60601-1:2005/(R)2012 and A1:2012, C1:2009/(R)2012 and A2:2010/(R)2012 / CAN/CSA-C22.2 No. 60601-1:14",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "UL-UMED-SD-002",
  "ServiceCode": "UL-UMED",
  "Status": "VOID",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffb74"
  },
  "ServiceItemCode": "CB-ITAV-AS-006",
  "AppliedTests_StandardName": [],
  "Authority": "IECEE",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "CB-ITE/AV",
  "CertificationRequirement": "",
  "Country": "CB",
  "InCountryTesting": "Yes",
  "ItemName": "Additional  Demko CB (950) :IEC 60950-1:2005 (Second Edition),Am1:2009 + Am2:2013",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "CB-ITAV-SD-004",
  "ServiceCode": "CB-ITAV",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffc47"
  },
  "ServiceItemCode": "EP-NRCB-AS-001",
  "AppliedTests_StandardName": [],
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "EE- NRCan BC",
  "CertificationRequirement": "",
  "Country": "EE",
  "InCountryTesting": "Yes",
  "ItemName": "NRCan for BCS:CAN/CSA C381.2-17",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "EP-NRCB-SD-001",
  "ServiceCode": "EP-NRCB",
  "Status": "Draft",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffc7b"
  },
  "ServiceItemCode": "CE-EMC0-AS-002",
  "AppliedTests_StandardName": [],
  "CSM": "Jessica Chang/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "CE-EMC",
  "CertificationRequirement": "",
  "Country": "CE",
  "InCountryTesting": "Yes",
  "ItemName": "IEC 62471 Test Report :",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "ServiceCode": "CE-EMC0",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffabb"
  },
  "ServiceItemCode": "UL-UMED-LR-001",
  "AppliedTests_StandardName": [],
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "UL-MED",
  "CertificationRequirement": "",
  "Country": "UL",
  "ItemName": "UL-MED Application Fee:",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "ServiceCode": "UL-UMED",
  "Status": "VOID",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffccf"
  },
  "ServiceItemCode": "CE-EMC0-AS-001",
  "AppliedTests_StandardName": [],
  "CSM": "Jessica Chang/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "CE-EMC",
  "CertificationRequirement": "",
  "Country": "CE",
  "InCountryTesting": "Yes",
  "ItemName": "CE - EMC Test Report :",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "ServiceCode": "CE-EMC0",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffbeb"
  },
  "ServiceItemCode": "MP-MP11-AS-001",
  "AppliedTests_StandardName": [],
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "Md used in the home healthcare_家用醫療",
  "CertificationRequirement": "",
  "Country": "MED Particular",
  "InCountryTesting": "Yes",
  "ItemName": "IEC/EN 60601-1-11   test report (Home Care):IEC 60601-1-11:2015/AMD1:2020,EN 60601-1-11:2015/A1:2021",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "MP-MP11-SD-001",
  "ServiceCode": "MP-MP11",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffc94"
  },
  "ServiceItemCode": "TW-BIKE-AS-004",
  "AppliedTests_StandardName": [],
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "BSMI-E-bike",
  "CertificationRequirement": "",
  "Country": "TAIWAN",
  "InCountryTesting": "Yes",
  "ItemName": "BSMI CNS 15425-1  Safety Test  Report   :CNS 15424-2(104年版)",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "East Asia",
  "SDCode": "TW-BIKE-SD-003",
  "ServiceCode": "TW-BIKE",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffb14"
  },
  "ServiceItemCode": "UL-ITAV-AS-004",
  "AppliedTests_StandardName": [],
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "UL-ITE/AV",
  "CertificationRequirement": "",
  "Country": "UL",
  "InCountryTesting": "Yes",
  "ItemName": "UL  Application :UL 62368-1, 2nd Edition, 2014-12-01 / CAN/CSA C22.2 No. 62368-1-14, 2nd Edition, 2014-12",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "UL-ITAV-SD-001",
  "ServiceCode": "UL-ITAV",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffd6c"
  },
  "ServiceItemCode": "TW-UPS0-AS-002",
  "AppliedTests_StandardName": [],
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "BSMI-UPS",
  "CertificationRequirement": "",
  "Country": "TAIWAN",
  "InCountryTesting": "Yes",
  "ItemName": "BSMI  Application :",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "East Asia",
  "SDCode": "TW-UPS0-SD-001",
  "ServiceCode": "TW-UPS0",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffbc6"
  },
  "ServiceItemCode": "PU-PU85-AS-001",
  "AppliedTests_StandardName": [],
  "CSM": "Judy Lin/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "61850",
  "CertificationRequirement": "",
  "Country": "61850",
  "InCountryTesting": "Yes",
  "ItemName": "IEC 61850-3/IEEE 1613 informative report (via UL), New Project:IEC 61850-3:2013 Ed 2,IEEE 1613-2009",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "PU-PU85-SD-001 , PU-PU85-SD-005",
  "ServiceCode": "PU-PU85",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffc05"
  },
  "ServiceItemCode": "PU-PU85-AS-003",
  "AppliedTests_StandardName": [],
  "CSM": "Jessica Chang/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "61850",
  "CertificationRequirement": "",
  "Country": "61850",
  "InCountryTesting": "Yes",
  "ItemName": "EMC  IEEE1613.1 Test  Report, New Project:IEEE 1613.1 2013",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "PU-PU85-SD-006",
  "ServiceCode": "PU-PU85",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffce2"
  },
  "ServiceItemCode": "PS-PSEB-AS-001",
  "AppliedTests_StandardName": [],
  "CSM": "Wendy Hong/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "PSE-BATT",
  "CertificationRequirement": "",
  "Country": "PSE BATT",
  "InCountryTesting": "Yes",
  "ItemName": "PSE DoC Test  Report:PSE_JIS C 62133-2:2020 別表12",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "PS-PSEB-SD-001",
  "ServiceCode": "PS-PSEB",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffcf8"
  },
  "ServiceItemCode": "UL-IDS0-AS-003",
  "AppliedTests_StandardName": [],
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "UL-Industrial",
  "CertificationRequirement": "",
  "Country": "UL",
  "InCountryTesting": "Yes",
  "ItemName": "PTC Service:UL 61010-1, 3rd Edition, 2012-05-11, CAN/CSA-C22.2 No. 61010-1, 3rd Edition, 2012-05-01,UL 61010-2-201, 2nd Edition, Revised 2018/05/14, CSA C22.2 NO. 61010-2-201:18, 2nd Edition, 2018/02/01",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "UL-IDS0-SD-001 , UL-IDS0-SD-003",
  "ServiceCode": "UL-IDS0",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffd51"
  },
  "ServiceItemCode": "TW-UPS0-AS-001",
  "AppliedTests_StandardName": [],
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "BSMI-UPS",
  "CertificationRequirement": "",
  "Country": "TAIWAN",
  "InCountryTesting": "Yes",
  "ItemName": "BSMI  CNS 14843-1 Safety  Test Report:CNS 14843-1 93年版",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "East Asia",
  "SDCode": "TW-UPS0-SD-001",
  "ServiceCode": "TW-UPS0",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffbc0"
  },
  "ServiceItemCode": "CB-BAT0-AS-003",
  "AppliedTests_StandardName": [],
  "CSM": "Angus Hsu/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "CB-Battery",
  "CertificationRequirement": "",
  "Country": "CB",
  "InCountryTesting": "Yes",
  "ItemName": "Demko CB  (bundle UL)  for Cell:IEC 62133-2 Ed1 AM1 2021-07",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "CB-BAT0-SD-002",
  "ServiceCode": "CB-BAT0",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffd4a"
  },
  "ServiceItemCode": "EP-CECC-AS-001",
  "AppliedTests_StandardName": [],
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "EE-CEC Computer",
  "CertificationRequirement": "",
  "Country": "EE",
  "InCountryTesting": "Yes",
  "ItemName": "Energy Efficiency, CEC  Test  :",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "ServiceCode": "EP-CECC",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffd20"
  },
  "ServiceItemCode": "AU-RCM0-AS-001",
  "AppliedTests_StandardName": [],
  "CSM": "Wendy Hong/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "RCM",
  "CertificationRequirement": "",
  "Country": "AUSTRALIA",
  "InCountryTesting": "No",
  "ItemName": "RCM - EMC DoC :",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "Oceania",
  "ServiceCode": "AU-RCM0",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffbdd"
  },
  "ServiceItemCode": "CE-MED0-AS-003",
  "AppliedTests_StandardName": [],
  "Authority": "歐盟",
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "CE-MED",
  "CertificationRequirement": "",
  "Country": "CE",
  "InCountryTesting": "Depend on Product",
  "ItemName": "Review Risk Management File by PTC:ISO 14971 Ed3 2019",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "CE-MED0-SD-005",
  "ServiceCode": "CE-MED0",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffafb"
  },
  "ServiceItemCode": "CB-ITAV-AS-002",
  "AppliedTests_StandardName": [],
  "Authority": "IECEE",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "CB-ITE/AV",
  "CertificationRequirement": "",
  "Country": "CB",
  "InCountryTesting": "Yes",
  "ItemName": "Demko CB only :IEC 62368-1:2014 (Second Edition)",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "CB-ITAV-SD-002",
  "ServiceCode": "CB-ITAV",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffadd"
  },
  "ServiceItemCode": "IN-BIS0-AS-002",
  "AppliedTests_StandardName": [],
  "CSM": "Wendy Hong/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "BIS",
  "CertificationRequirement": "",
  "Country": "INDIA",
  "InCountryTesting": "No",
  "ItemName": "BIS Registration, Update CCL:IS 16046:2018",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "South Asia",
  "SDCode": "IN-BIS0-SD-001",
  "ServiceCode": "IN-BIS0",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffb18"
  },
  "ServiceItemCode": "CB-ITAV-AS-003",
  "AppliedTests_StandardName": [],
  "Authority": "IECEE",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "CB-ITE/AV",
  "CertificationRequirement": "",
  "Country": "CB",
  "InCountryTesting": "Yes",
  "ItemName": "TUV/R CB Only :IEC 62368-1: 2018,(Third Edition)",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "CB-ITAV-SD-001",
  "ServiceCode": "CB-ITAV",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffc51"
  },
  "ServiceItemCode": "TW-ITAV-AS-008",
  "AppliedTests_StandardName": [],
  "CSM": "Jessica Chang/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "BSMI-ITE/AV",
  "CertificationRequirement": "",
  "Country": "TAIWAN",
  "InCountryTesting": "Yes",
  "ItemName": "BSMI - EMC Test Report:",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "East Asia",
  "SDCode": "TW-ITAV-SD-001",
  "ServiceCode": "TW-ITAV",
  "Status": "InActive",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffafd"
  },
  "ServiceItemCode": "TW-BIKE-AS-001",
  "AppliedTests_StandardName": [],
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "BSMI-E-bike",
  "CertificationRequirement": "",
  "Country": "TAIWAN",
  "InCountryTesting": "Yes",
  "ItemName": "BSMI CNS 15387 Test  Report:CNS 15387(104年版)",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "East Asia",
  "SDCode": "TW-BIKE-SD-001",
  "ServiceCode": "TW-BIKE",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffc07"
  },
  "ServiceItemCode": "MX-NOM0-AS-001",
  "AppliedTests_StandardName": [],
  "CSM": "Wendy Hong/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "NOM",
  "CertificationRequirement": "",
  "Country": "MEXICO",
  "InCountryTesting": "NA",
  "ItemName": "Mexico NOM  Mark by NYCE:",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "North America",
  "ServiceCode": "MX-NOM0",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffb47"
  },
  "ServiceItemCode": "UL-UMED-AS-010",
  "AppliedTests_StandardName": [],
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "UL-MED",
  "CertificationRequirement": "",
  "Country": "UL",
  "InCountryTesting": "NA",
  "ItemName": "PTC Service fee :",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "ServiceCode": "UL-UMED",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffbd6"
  },
  "ServiceItemCode": "CB-ITAV-AS-007",
  "AppliedTests_StandardName": [],
  "Authority": "IECEE",
  "CSM": "Angus Hsu/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "CB-ITE/AV",
  "CertificationRequirement": "",
  "Country": "CB",
  "InCountryTesting": "Yes",
  "ItemName": "Demko CB  :IEC 62368-1: 2018,(Third Edition)",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "CB-ITAV-SD-001",
  "ServiceCode": "CB-ITAV",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffc11"
  },
  "ServiceItemCode": "CB-MED0-AS-002",
  "AppliedTests_StandardName": [],
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "CB-MED",
  "CertificationRequirement": "",
  "Country": "CB",
  "InCountryTesting": "NA",
  "ItemName": "Risk Management File  Process :ISO 14971:2019",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "CB-MED0-SD-005",
  "ServiceCode": "CB-MED0",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffc9b"
  },
  "ServiceItemCode": "TW-ITAV-AS-005",
  "AppliedTests_StandardName": [],
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "BSMI-ITE/AV",
  "CertificationRequirement": "",
  "Country": "TAIWAN",
  "InCountryTesting": "NA",
  "ItemName": "BSMI  Application :",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "East Asia",
  "ServiceCode": "TW-ITAV",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffbe5"
  },
  "ServiceItemCode": "MP-EC53-AS-003",
  "AppliedTests_StandardName": [],
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "ECG Trunk Cables and Patient Leadwires_心電圖主(幹)線電纜和患者導程線",
  "CertificationRequirement": "",
  "Country": "MED Particular",
  "InCountryTesting": "Yes",
  "ItemName": "Test Report according to ANSI/AAMI EC53  (不評估section 5.3.2):ANSI/AAMI EC53:2013/(R2020)",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "MP-EC53-SD-001",
  "ServiceCode": "MP-EC53",
  "Status": "Draft",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffd2b"
  },
  "ServiceItemCode": "MA-MRCO-AS-001",
  "AppliedTests_StandardName": [],
  "CSM": "Wendy Hong/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "Morocco",
  "CertificationRequirement": "",
  "Country": "MOROCCO",
  "InCountryTesting": "NA",
  "ItemName": "Morocco SDOC Application:",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "Africa",
  "ServiceCode": "MA-MRCO",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffad4"
  },
  "ServiceItemCode": "UL-ITAV-AS-001",
  "AppliedTests_StandardName": [],
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "UL-ITE/AV",
  "CertificationRequirement": "",
  "Country": "UL",
  "InCountryTesting": "Yes",
  "ItemName": "PTC Service fee:",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "ServiceCode": "UL-ITAV",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffca5"
  },
  "ServiceItemCode": "TW-ITAV-AS-007",
  "AppliedTests_StandardName": [],
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "BSMI-ITE/AV",
  "CertificationRequirement": "",
  "Country": "TAIWAN",
  "InCountryTesting": "NA",
  "ItemName": "BSMI Application fee:",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "East Asia",
  "ServiceCode": "TW-ITAV",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffcc3"
  },
  "ServiceItemCode": "TH-TISI-AS-001",
  "AppliedTests_StandardName": [],
  "CSM": "Wendy Hong/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "TISI",
  "CertificationRequirement": "",
  "Country": "THAILAND",
  "InCountryTesting": "NA",
  "ItemName": "TISI Certification (update factory name):",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "Southeast Asia",
  "ServiceCode": "TH-TISI",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffd5c"
  },
  "ServiceItemCode": "CE-RELY-AS-002",
  "AppliedTests_StandardName": [],
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "CE-Reliability (環測/IP/震動/衝擊)",
  "CertificationRequirement": "",
  "Country": "CE",
  "InCountryTesting": "NA",
  "ItemName": "鹽水噴霧測試:CNS 8886(101年版)",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "CE-RELY-SD-010",
  "ServiceCode": "CE-RELY",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334fface"
  },
  "ServiceItemCode": "UL-UMED-LR-003",
  "AppliedTests_StandardName": [],
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "UL-MED",
  "CertificationRequirement": "",
  "Country": "UL",
  "ItemName": "UL-MED Application Fee:",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "ServiceCode": "UL-UMED",
  "Status": "VOID",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffb3e"
  },
  "ServiceItemCode": "UL-UMED-AS-008",
  "AppliedTests_StandardName": [],
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "UL-MED",
  "CertificationRequirement": "",
  "Country": "UL",
  "InCountryTesting": "NA",
  "ItemName": "PTC Service  for UL :",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "ServiceCode": "UL-UMED",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffad6"
  },
  "ServiceItemCode": "UL-ITAV-AS-002",
  "AppliedTests_StandardName": [],
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "UL-ITE/AV",
  "CertificationRequirement": "",
  "Country": "UL",
  "InCountryTesting": "Yes",
  "ItemName": "UL Application :UL 62368-1, 3rd Edition, 2021-10-22 / CAN/CSA C22.2 No. 62368-1:19, 3rd Edition, 2021-10-22",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "UL-ITAV-SD-002",
  "ServiceCode": "UL-ITAV",
  "Status": "InActive",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffaed"
  },
  "ServiceItemCode": "IN-BIS0-AS-004",
  "AppliedTests_StandardName": [],
  "CSM": "Wendy Hong/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "BIS",
  "CertificationRequirement": "",
  "Country": "INDIA",
  "InCountryTesting": "No",
  "ItemName": "BIS Registration, Inclusion:",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "South Asia",
  "SDCode": "IN-BIS0-SD-001",
  "ServiceCode": "IN-BIS0",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffc26"
  },
  "ServiceItemCode": "CE-MDD0-AS-002",
  "AppliedTests_StandardName": [],
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "CE-Medical Test report",
  "CertificationRequirement": "",
  "Country": "CE",
  "InCountryTesting": "Yes",
  "ItemName": "IEC 60601-1 V3.2 Safety Test Report:EN 60601-1:2006/A2:2021",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "CE-MDD0-SD-003",
  "ServiceCode": "CE-MDD0",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffaf6"
  },
  "ServiceItemCode": "UL-UMED-AS-005",
  "AppliedTests_StandardName": [],
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "UL-MED",
  "CertificationRequirement": "",
  "Country": "UL",
  "InCountryTesting": "Yes",
  "ItemName": "UL Application:ANSI/AAMI ES60601-1:2005 and A1:2012 and A2:2021,CAN/CSA C22.2 No. 60601-1-9-15 (R2019) +A2-21",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "UL-UMED-SD-001",
  "ServiceCode": "UL-UMED",
  "Status": "InActive",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffb99"
  },
  "ServiceItemCode": "IN-TEC0-AS-001",
  "AppliedTests_StandardName": [],
  "Authority": "TEC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "TEC",
  "CertificationRequirement": "",
  "Country": "INDIA",
  "InCountryTesting": "Yes(In Country Testing)",
  "ItemName": "TEC Application:",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "South Asia",
  "ServiceCode": "IN-TEC0",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffaca"
  },
  "ServiceItemCode": "UL-UMED-AS-003",
  "AppliedTests_StandardName": [],
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "UL-MED",
  "CertificationRequirement": "",
  "Country": "UL",
  "InCountryTesting": "Yes",
  "ItemName": "UL-MED:UL 62304,UL 60601-1-6,UL 60601-1 Ed.3.2,ANSI/AAMI ES60601-1:2005 and A1:2012 and A2:2021,CAN/CSA C22.2 No. 60601-1-9-15 (R2019) +A2-21",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "UL-UMED-SD-004 , UL-UMED-SD-003 , UL-UMED-SD-002 , UL-UMED-SD-001",
  "ServiceCode": "UL-UMED",
  "Status": "VOID",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffc68"
  },
  "ServiceItemCode": "CE-LVD0-AS-004",
  "AppliedTests_StandardName": [],
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "CE-ITE/AV",
  "CertificationRequirement": "",
  "Country": "CE",
  "InCountryTesting": "Yes",
  "ItemName": "LVD Test Report:EN 62368-1: 2014 +A11:2017",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "CE-LVD0-SD-007",
  "ServiceCode": "CE-LVD0",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffcd5"
  },
  "ServiceItemCode": "TW-BATS-AS-001",
  "AppliedTests_StandardName": [],
  "Authority": "BSMI",
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "BSMI-3C battery",
  "CertificationRequirement": "",
  "Country": "TAIWAN",
  "InCountryTesting": "Yes",
  "ItemName": "BSMI  CNS 15364 Test Report:CNS 15364 (102年版) ",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "East Asia",
  "SDCode": "TW-BATS-SD-001",
  "ServiceCode": "TW-BATS",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffc8a"
  },
  "ServiceItemCode": "EP-ESDP-AS-001",
  "AppliedTests_StandardName": [],
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "EE-Energy star Display/Monitor",
  "CertificationRequirement": "",
  "Country": "EE",
  "InCountryTesting": "Yes",
  "ItemName": "Energy Star Certification Mark for Display/Monitor,  by PTC Test and UL Registration:ENERGY STAR® Display 8.0",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "EP-ESDP-SD-001",
  "ServiceCode": "EP-ESDP",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffae6"
  },
  "ServiceItemCode": "CB-BAT0-AS-001",
  "AppliedTests_StandardName": [],
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "CB-Battery",
  "CertificationRequirement": "",
  "Country": "CB",
  "InCountryTesting": "Yes",
  "ItemName": "Demko CB only:IEC 62133-2:2017+ AM1:2021",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "CB-BAT0-SD-002",
  "ServiceCode": "CB-BAT0",
  "Status": "InActive",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffcfb"
  },
  "ServiceItemCode": "UL-BIKE-AS-001",
  "AppliedTests_StandardName": [],
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "UL-E-bike",
  "CertificationRequirement": "",
  "Country": "UL",
  "InCountryTesting": "Yes",
  "ItemName": "UL 2271 Application  :UL 2271 3rd 2023",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "UL-BIKE-SD-001",
  "ServiceCode": "UL-BIKE",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffbe7"
  },
  "ServiceItemCode": "CE-MED0-AS-004",
  "AppliedTests_StandardName": [],
  "Authority": "歐盟",
  "CSM": "Tony Hsu/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "CE-MED",
  "CertificationRequirement": "",
  "Country": "CE",
  "InCountryTesting": "Depend on Product",
  "ItemName": "軟體確效報告輔導服務費, According to IEC 62304:2015 Software life cycle processes:EN 62304:2015 Ed1",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "CE-MED0-SD-004",
  "ServiceCode": "CE-MED0",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffd4f"
  },
  "ServiceItemCode": "CB-BAT0-AS-005",
  "AppliedTests_StandardName": [],
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "CB-Battery",
  "CertificationRequirement": "",
  "Country": "CB",
  "InCountryTesting": "Yes",
  "ItemName": "IEC/EN 62133-2 Test Report   :IEC 62133-2:2017+ AM1:2021",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "CB-BAT0-SD-002",
  "ServiceCode": "CB-BAT0",
  "Status": "Rejected",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffb07"
  },
  "ServiceItemCode": "KR-KC00-AS-002",
  "AppliedTests_StandardName": [],
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "KC_Korea",
  "CertificationRequirement": "",
  "Country": "SOUTH KOREA",
  "InCountryTesting": "Yes(In Country Testing)",
  "ItemName": "KC EMC Test (MSIP)  for Desktop PC:",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "East Asia",
  "ServiceCode": "KR-KC00",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffbfc"
  },
  "ServiceItemCode": "MP-EC12-AS-002",
  "AppliedTests_StandardName": [],
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "Disposable ECG electrodes_一次性ECG電極貼片",
  "CertificationRequirement": "",
  "Country": "MED Particular",
  "InCountryTesting": "Yes",
  "ItemName": "架存時間測試(shelf life)  for 一次性ECG電極貼片:ANSI/AAMI EC12:2000/(R)2020",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "MP-EC12-SD-001",
  "ServiceCode": "MP-EC12",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffb43"
  },
  "ServiceItemCode": "UL-UMED-AS-009",
  "AppliedTests_StandardName": [],
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "UL-MED",
  "CertificationRequirement": "",
  "Country": "UL",
  "InCountryTesting": "Yes",
  "ItemName": "UL only, Upgrade Standard, after add:",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "UL-UL00-SD-001",
  "ServiceCode": "UL-UMED",
  "Status": "InActive",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffd24"
  },
  "ServiceItemCode": "CB-BAT0-AS-004",
  "AppliedTests_StandardName": [],
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "CB-Battery",
  "CertificationRequirement": "",
  "Country": "CB",
  "InCountryTesting": "Yes",
  "ItemName": "PTC Service :",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "CB-BAT0-SD-001",
  "ServiceCode": "CB-BAT0",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffd39"
  },
  "ServiceItemCode": "CB-IDS0-AS-001",
  "AppliedTests_StandardName": [],
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "CB-Industrial",
  "CertificationRequirement": "",
  "Country": "CB",
  "InCountryTesting": "Yes",
  "ItemName": "Demko CB Test Report/Test Certificate:IEC 61010-2-201:2017 Ed2,IEC 61010-1:2010/AMD1:2016",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "CB-IDS0-SD-002 , CB-IDS0-SD-009",
  "ServiceCode": "CB-IDS0",
  "Status": "Draft",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffcca"
  },
  "ServiceItemCode": "CE-RELY-AS-001",
  "AppliedTests_StandardName": [],
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "CE-Reliability (環測/IP/震動/衝擊)",
  "CertificationRequirement": "",
  "Country": "CE",
  "InCountryTesting": "Yes",
  "ItemName": "IP Test Report:IEC 60529:2013 Ed 2.2",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "CE-RELY-SD-001",
  "ServiceCode": "CE-RELY",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffca4"
  },
  "ServiceItemCode": "UL-C1D2-AS-001",
  "AppliedTests_StandardName": [],
  "Authority": "ANSI/UL",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "UL-CIDII",
  "CertificationRequirement": "",
  "Country": "UL",
  "InCountryTesting": "Yes",
  "ItemName": "UL-CIDII:UL 121201 (Ninth Edition),CSA C22.2 No. 213-17(Third Edition)",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "UL-C1D2-SD-001",
  "ServiceCode": "UL-C1D2",
  "Status": "Draft",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffcae"
  },
  "ServiceItemCode": "CE-BAT0-AS-001",
  "AppliedTests_StandardName": [],
  "CSM": "David Peng/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "CE-Battery",
  "CertificationRequirement": "",
  "Country": "CE",
  "InCountryTesting": "Yes",
  "ItemName": "EN50604-1 Test Report (In-Tube):EN 50604-1: 2016+A1: 2021",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "CE-BAT0-SD-002",
  "ServiceCode": "CE-BAT0",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffc64"
  },
  "ServiceItemCode": "KR-KC00-AS-003",
  "AppliedTests_StandardName": [],
  "CSM": "Wendy Hong/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "KC_Korea",
  "CertificationRequirement": "",
  "Country": "SOUTH KOREA",
  "InCountryTesting": "No",
  "ItemName": "KC Mark in Korea:",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "East Asia",
  "ServiceCode": "KR-KC00",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffb62"
  },
  "ServiceItemCode": "IN-BIS0-AS-005",
  "AppliedTests_StandardName": [],
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "BIS",
  "CertificationRequirement": "",
  "Country": "INDIA",
  "InCountryTesting": "Yes",
  "ItemName": "BIS Registration, New R-Number:",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "South Asia",
  "SDCode": "IN-BIS0-SD-003 , IN-BIS0-SD-004",
  "ServiceCode": "IN-BIS0",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffbb9"
  },
  "ServiceItemCode": "RU-EAC0-AS-001",
  "AppliedTests_StandardName": [],
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "EAC",
  "CertificationRequirement": "",
  "Country": "RUSSIAN FEDERATION",
  "InCountryTesting": "No",
  "ItemName": "EAEU-EAC DOC Certification Fee:",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "Eastern Europe",
  "ServiceCode": "RU-EAC0",
  "Status": "Draft",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffc02"
  },
  "ServiceItemCode": "TW-ITAV-AS-004",
  "AppliedTests_StandardName": [],
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "BSMI-ITE/AV",
  "CertificationRequirement": "",
  "Country": "TAIWAN",
  "InCountryTesting": "Depend on Product",
  "ItemName": "BSMI  DoC report (CNS15598-1), New Project:CNS 15598-1:2020(109年版)",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "East Asia",
  "SDCode": "TW-ITAV-SD-001",
  "ServiceCode": "TW-ITAV",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffb55"
  },
  "ServiceItemCode": "CB-ITAV-AS-004",
  "AppliedTests_StandardName": [],
  "Authority": "IECEE",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "CB-ITE/AV",
  "CertificationRequirement": "",
  "Country": "CB",
  "InCountryTesting": "Yes",
  "ItemName": "Demko CB application & PTC service   :IEC 62368-1: 2018,(Third Edition)",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "CB-ITAV-SD-001",
  "ServiceCode": "CB-ITAV",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffbe0"
  },
  "ServiceItemCode": "MP-EC53-AS-001",
  "AppliedTests_StandardName": [],
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "ECG Trunk Cables and Patient Leadwires_心電圖主(幹)線電纜和患者導程線",
  "CertificationRequirement": "",
  "Country": "MED Particular",
  "InCountryTesting": "Yes",
  "ItemName": "Test Report according to ANSI/AAMI EC53  (不評估section 5.3.2):ANSI/AAMI EC53:2013/(R2020)",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "MP-EC53-SD-001",
  "ServiceCode": "MP-EC53",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffd70"
  },
  "ServiceItemCode": "TW-UPS0-AS-003",
  "AppliedTests_StandardName": [],
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "BSMI-UPS",
  "CertificationRequirement": "",
  "Country": "TAIWAN",
  "InCountryTesting": "Yes",
  "ItemName": "BSMI  Application:",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "East Asia",
  "SDCode": "TW-UPS0-SD-001",
  "ServiceCode": "TW-UPS0",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffafa"
  },
  "ServiceItemCode": "CB-ITAV-AS-001",
  "AppliedTests_StandardName": [],
  "Authority": "IECEE",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "CB-ITE/AV",
  "CertificationRequirement": "",
  "Country": "CB",
  "InCountryTesting": "Yes",
  "ItemName": "Demko CB only  :IEC 62368-1: 2018,(Third Edition)",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "CB-ITAV-SD-001",
  "ServiceCode": "CB-ITAV",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffc67"
  },
  "ServiceItemCode": "TW-EMC0-AS-002",
  "AppliedTests_StandardName": [],
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "BSMI-EMC",
  "CertificationRequirement": "",
  "Country": "TAIWAN",
  "InCountryTesting": "Yes",
  "ItemName": "BSMI-EMC Test Report:",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "East Asia",
  "ServiceCode": "TW-EMC0",
  "Status": "Draft",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffb32"
  },
  "ServiceItemCode": "UL-ITAV-AS-006",
  "AppliedTests_StandardName": [],
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "UL-ITE/AV",
  "CertificationRequirement": "",
  "Country": "UL",
  "ItemName": "PTC Service fee:",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "ServiceCode": "UL-ITAV",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffbf8"
  },
  "ServiceItemCode": "MP-EC12-AS-001",
  "AppliedTests_StandardName": [],
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "Disposable ECG electrodes_一次性ECG電極貼片",
  "CertificationRequirement": "",
  "Country": "MED Particular",
  "InCountryTesting": "Yes",
  "ItemName": "功能性試驗(Performance test)  for 一次性ECG電極貼片:ANSI/AAMI EC12:2000/(R)2020",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "MP-EC12-SD-001",
  "ServiceCode": "MP-EC12",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffc85"
  },
  "ServiceItemCode": "PU-PU85-AS-005",
  "AppliedTests_StandardName": [],
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "61850",
  "CertificationRequirement": "",
  "Country": "61850",
  "InCountryTesting": "Yes",
  "ItemName": "Vibration Test  Report :EN 60255-21-2 Ed1 1995",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "PU-PU85-SD-003",
  "ServiceCode": "PU-PU85",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffb92"
  },
  "ServiceItemCode": "EP-ESPC-AS-001",
  "AppliedTests_StandardName": [],
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "EE-Energy star Computer",
  "CertificationRequirement": "",
  "Country": "EE",
  "InCountryTesting": "Yes",
  "ItemName": "Energy Star Certification Mark for Computer, by PTC Test and UL Registration :ENERGY STAR® Program Requirements for Computers 8.0",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "EP-ESPC-SD-001",
  "ServiceCode": "EP-ESPC",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffbf5"
  },
  "ServiceItemCode": "FA-TFDA-AS-001",
  "AppliedTests_StandardName": [],
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "TW-FDA",
  "CertificationRequirement": "",
  "Country": "FDA",
  "InCountryTesting": "NA",
  "ItemName": "TFDA台灣衛福部醫療器材許可證申請:",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "ServiceCode": "FA-TFDA",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffcdb"
  },
  "ServiceItemCode": "TW-BATS-LR-001",
  "AppliedTests_StandardName": [],
  "Authority": "BSMI",
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "BSMI-3C battery",
  "CertificationRequirement": "",
  "Country": "TAIWAN",
  "ItemName": "BSMI Application Fee:",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "East Asia",
  "ServiceCode": "TW-BATS",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffd53"
  },
  "ServiceItemCode": "CB-ITAV-AS-009",
  "AppliedTests_StandardName": [],
  "Authority": "IECEE",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "CB-ITE/AV",
  "CertificationRequirement": "",
  "Country": "CB",
  "InCountryTesting": "Yes",
  "ItemName": "PTC Service:",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "CB-ITAV-SD-002",
  "ServiceCode": "CB-ITAV",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffabf"
  },
  "ServiceItemCode": "UL-UMED-AS-001",
  "AppliedTests_StandardName": [],
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "UL-MED",
  "CertificationRequirement": "",
  "Country": "UL",
  "InCountryTesting": "Yes",
  "ItemName": "UL Application:ANSI/AAMI ES60601-1:2005/(R)2012 and A1:2012, C1:2009/(R)2012 and A2:2010/(R)2012 / CAN/CSA-C22.2 No. 60601-1:14",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "UL-UMED-SD-002",
  "ServiceCode": "UL-UMED",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffac6"
  },
  "ServiceItemCode": "IN-BIS0-AS-001",
  "AppliedTests_StandardName": [],
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "BIS",
  "CertificationRequirement": "",
  "Country": "INDIA",
  "InCountryTesting": "Yes",
  "ItemName": "BIS Registration, New R-number:IS 16046:2018",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "South Asia",
  "SDCode": "IN-BIS0-SD-001",
  "ServiceCode": "IN-BIS0",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffcbf"
  },
  "ServiceItemCode": "CN-CCC0-AS-001",
  "AppliedTests_StandardName": [],
  "Authority": "CQC",
  "CSM": "Wendy Hong/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "CCC_China",
  "CertificationRequirement": "",
  "Country": "CHINA",
  "InCountryTesting": "Yes(In Country Testing)",
  "ItemName": "China CCC mark (GB4943.1-2022, GB/T9254.1-2021, GB 17625.1-2022):",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "East Asia",
  "SDCode": "CN-CCC0-SD-002",
  "ServiceCode": "CN-CCC0",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffcc2"
  },
  "ServiceItemCode": "IN-BIS0-AS-009",
  "AppliedTests_StandardName": [],
  "CSM": "Wendy Hong/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "BIS",
  "CertificationRequirement": "",
  "Country": "INDIA",
  "InCountryTesting": "No",
  "ItemName": "BIS Renewal :",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "South Asia",
  "SDCode": "IN-BIS0-SD-001 , IN-BIS0-SD-002 , IN-BIS0-SD-003 , IN-BIS0-SD-004",
  "ServiceCode": "IN-BIS0",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffba4"
  },
  "ServiceItemCode": "RU-GOST-AS-001",
  "AppliedTests_StandardName": [],
  "CSM": "Wendy Hong/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "GOST-R",
  "CertificationRequirement": "",
  "Country": "RUSSIAN FEDERATION",
  "InCountryTesting": "NA",
  "ItemName": "GOST-R Doc, New project :",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "Eastern Europe",
  "ServiceCode": "RU-GOST",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffbba"
  },
  "ServiceItemCode": "UL-BAT0-AS-003",
  "AppliedTests_StandardName": [],
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "UL-Battery",
  "CertificationRequirement": "",
  "Country": "UL",
  "InCountryTesting": "Yes",
  "ItemName": "UL 62133 Application :UL 62133-2 Ed1 2020",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "UL-BAT0-SD-002",
  "ServiceCode": "UL-BAT0",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffb9d"
  },
  "ServiceItemCode": "IN-WPC0-AS-001",
  "AppliedTests_StandardName": [],
  "CSM": "Wendy Hong/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "WPC",
  "CertificationRequirement": "",
  "Country": "INDIA",
  "InCountryTesting": "NA",
  "ItemName": "WPC  Application for ETA- Self declaration approval (per model) :",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "South Asia",
  "ServiceCode": "IN-WPC0",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffbb2"
  },
  "ServiceItemCode": "UL-BAT0-AS-002",
  "AppliedTests_StandardName": [],
  "CSM": "Tony Hsu/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "UL-Battery",
  "CertificationRequirement": "",
  "Country": "UL",
  "InCountryTesting": "Yes",
  "ItemName": "UL 2054 Application:UL 2054 Ed3 2021",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "UL-BAT0-SD-001",
  "ServiceCode": "UL-BAT0",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffba8"
  },
  "ServiceItemCode": "CE-MDD0-AS-001",
  "AppliedTests_StandardName": [],
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "CE-Medical Test report",
  "CertificationRequirement": "",
  "Country": "CE",
  "InCountryTesting": "Yes",
  "ItemName": "Medical Safety Test  Report:EN 60601-1:2006/A2:2021",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "CE-MDD0-SD-003",
  "ServiceCode": "CE-MDD0",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffc2f"
  },
  "ServiceItemCode": "IN-WPC0-AS-002",
  "AppliedTests_StandardName": [],
  "CSM": "Wendy Hong/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "WPC",
  "CertificationRequirement": "",
  "Country": "INDIA",
  "InCountryTesting": "No",
  "ItemName": "WPC  Application for ETA- Self declaration approval (per model) :",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "South Asia",
  "ServiceCode": "IN-WPC0",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffc1e"
  },
  "ServiceItemCode": "RU-GOST-AS-002",
  "AppliedTests_StandardName": [],
  "CSM": "Wendy Hong/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "GOST-R",
  "CertificationRequirement": "",
  "Country": "RUSSIAN FEDERATION",
  "InCountryTesting": "No",
  "ItemName": "GOST-R  DoC Application:",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "Eastern Europe",
  "ServiceCode": "RU-GOST",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffc0b"
  },
  "ServiceItemCode": "UL-UMED-AS-011",
  "AppliedTests_StandardName": [],
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "UL-MED",
  "CertificationRequirement": "",
  "Country": "UL",
  "InCountryTesting": "Yes",
  "ItemName": "UL Application  :ANSI/AAMI ES60601-1:2005/A2:2021",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "UL-UMED-SD-002",
  "ServiceCode": "UL-UMED",
  "Status": "Rejected",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffc44"
  },
  "ServiceItemCode": "IN-WPC0-AS-004",
  "AppliedTests_StandardName": [],
  "CSM": "Wendy Hong/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "WPC",
  "CertificationRequirement": "",
  "Country": "INDIA",
  "InCountryTesting": "No",
  "ItemName": "WPC Application for ETA- Self declaration approval (per model) :",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "South Asia",
  "ServiceCode": "IN-WPC0",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffcea"
  },
  "ServiceItemCode": "UL-IDS0-AS-002",
  "AppliedTests_StandardName": [],
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "UL-Industrial",
  "CertificationRequirement": "",
  "Country": "UL",
  "InCountryTesting": "Yes",
  "ItemName": "UL 61010-1-1 3rd  & UL 61010-2-101  Application :UL 61010-1, 3rd Edition, 2012-05-11, CAN/CSA-C22.2 No. 61010-1, 3rd Edition, 2012-05-01,UL 61010-2-201, 2nd Edition, Revised 2018/05/14, CSA C22.2 NO. 61010-2-201:18, 2nd Edition, 2018/02/01",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "UL-IDS0-SD-001 , UL-IDS0-SD-003",
  "ServiceCode": "UL-IDS0",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffb35"
  },
  "ServiceItemCode": "UL-UMED-AS-007",
  "AppliedTests_StandardName": [],
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "UL-MED",
  "CertificationRequirement": "",
  "Country": "UL",
  "InCountryTesting": "NA",
  "ItemName": "UL  Multiple Listing (ML) Application:",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "ServiceCode": "UL-UMED",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffb60"
  },
  "ServiceItemCode": "TW-BIKE-AS-002",
  "AppliedTests_StandardName": [],
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "BSMI-E-bike",
  "CertificationRequirement": "",
  "Country": "TAIWAN",
  "InCountryTesting": "Yes",
  "ItemName": "BSMI CNS 15424-1 Test  Report :CNS 15424-1(104年版)",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "East Asia",
  "SDCode": "TW-BIKE-SD-002",
  "ServiceCode": "TW-BIKE",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffcdd"
  },
  "ServiceItemCode": "EP-LOT9-AS-001",
  "AppliedTests_StandardName": [],
  "Authority": "EU",
  "CSM": "Tony Hsu/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "EE-ERP Server",
  "CertificationRequirement": "",
  "Country": "EE",
  "InCountryTesting": "Depend on Product",
  "ItemName": "ERP Lot 9 Test Report:Commision Regulation (EU) 2019/424",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "EP-LOT9-RG-001",
  "ServiceCode": "EP-LOT9",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffb0e"
  },
  "ServiceItemCode": "CB-BAT0-AS-002",
  "AppliedTests_StandardName": [],
  "CSM": "Angus Hsu/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "CB-Battery",
  "CertificationRequirement": "",
  "Country": "CB",
  "InCountryTesting": "Yes",
  "ItemName": "TUV  SUD  CB only, (Battery):IEC 62133-2 Ed1 AM1 2021-07",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "CB-BAT0-SD-002",
  "ServiceCode": "CB-BAT0",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffb67"
  },
  "ServiceItemCode": "MP-MP18-AS-001",
  "AppliedTests_StandardName": [],
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "Endoscopic_內視鏡",
  "CertificationRequirement": "",
  "Country": "MED Particular",
  "InCountryTesting": "Yes",
  "ItemName": "Endoscopic_內視鏡:",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "ServiceCode": "MP-MP18",
  "Status": "Draft",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffc81"
  },
  "ServiceItemCode": "PU-PU85-AS-004",
  "AppliedTests_StandardName": [],
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "61850",
  "CertificationRequirement": "",
  "Country": "61850",
  "InCountryTesting": "Yes",
  "ItemName": "Shock Test  Report :EN 60255-21-2 Ed1 1995",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "PU-PU85-SD-003",
  "ServiceCode": "PU-PU85",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffb71"
  },
  "ServiceItemCode": "TW-ITAV-AS-001",
  "AppliedTests_StandardName": [],
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "BSMI-ITE/AV",
  "CertificationRequirement": "",
  "Country": "TAIWAN",
  "InCountryTesting": "Yes",
  "ItemName": "BSMI Safety Report, Modify:CNS 15598-1:2020(109年版)",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "East Asia",
  "SDCode": "TW-ITAV-SD-001",
  "ServiceCode": "TW-ITAV",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffbc9"
  },
  "ServiceItemCode": "CE-MED0-AS-005",
  "AppliedTests_StandardName": [],
  "Authority": "歐盟",
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "CE-MED",
  "CertificationRequirement": "",
  "Country": "CE",
  "InCountryTesting": "Depend on Product",
  "ItemName": "Usability Verification Testing  :EN 60601-1-6 AM2 2021,EN 62366-1:2015+A1:2020",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "CE-MED0-SD-006 , CE-MED0-SD-007",
  "ServiceCode": "CE-MED0",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffc33"
  },
  "ServiceItemCode": "TW-BIKE-LR-001",
  "AppliedTests_StandardName": [],
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "BSMI-E-bike",
  "CertificationRequirement": "",
  "Country": "TAIWAN",
  "ItemName": "BSMI Application fee for E-bike:",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "East Asia",
  "ServiceCode": "TW-BIKE",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffbd9"
  },
  "ServiceItemCode": "DN-MDNV-AS-001",
  "AppliedTests_StandardName": [],
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "Marine-DNV",
  "CertificationRequirement": "",
  "Country": "DNV",
  "InCountryTesting": "Yes",
  "ItemName": "EN 60945-1 Test Report:IEC 60945 Ed4 2002",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "DN-MDNV-SD-001",
  "ServiceCode": "DN-MDNV",
  "Status": "Draft",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffbc7"
  },
  "ServiceItemCode": "IN-BIS0-AS-006",
  "AppliedTests_StandardName": [],
  "CSM": "Wendy Hong/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "BIS",
  "CertificationRequirement": "",
  "Country": "INDIA",
  "InCountryTesting": "Yes",
  "ItemName": "BIS Registration, Inclusion:",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "South Asia",
  "SDCode": "IN-BIS0-SD-003 , IN-BIS0-SD-004",
  "ServiceCode": "IN-BIS0",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffc0d"
  },
  "ServiceItemCode": "CB-MED0-AS-001",
  "AppliedTests_StandardName": [],
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "CB-MED",
  "CertificationRequirement": "",
  "Country": "CB",
  "InCountryTesting": "Yes",
  "ItemName": "Demko CB  (Medical) :IEC 60601-1:2005/AMD2:2020",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "CB-MED0-SD-004",
  "ServiceCode": "CB-MED0",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffb78"
  },
  "ServiceItemCode": "TW-ITAV-AS-002",
  "AppliedTests_StandardName": [],
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "BSMI-ITE/AV",
  "CertificationRequirement": "",
  "Country": "TAIWAN",
  "InCountryTesting": "Yes",
  "ItemName": "BSMI Safety Report , New Project:CNS 15598-1:2020(109年版)",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "East Asia",
  "SDCode": "TW-ITAV-SD-001",
  "ServiceCode": "TW-ITAV",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffb01"
  },
  "ServiceItemCode": "KR-KC00-AS-001",
  "AppliedTests_StandardName": [],
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "KC_Korea",
  "CertificationRequirement": "",
  "Country": "SOUTH KOREA",
  "InCountryTesting": "Yes(In Country Testing)",
  "ItemName": "KC ENERGY EFFICIENCY  for Desktop PC:",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "East Asia",
  "ServiceCode": "KR-KC00",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffc16"
  },
  "ServiceItemCode": "CB-MED0-AS-003",
  "AppliedTests_StandardName": [],
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "CB-MED",
  "CertificationRequirement": "",
  "Country": "CB",
  "InCountryTesting": "Yes",
  "ItemName": "Usability Engineering t File process to medical device:IEC 60601-1-6 Ed3.2 2020,IEC 62366-1 Ed1.1 2020",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "CB-MED0-SD-006 , CB-MED0-SD-007",
  "ServiceCode": "CB-MED0",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffc6f"
  },
  "ServiceItemCode": "TW-NCC0-AS-001",
  "AppliedTests_StandardName": [],
  "CSM": "Jessica Chang/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "TW-NCC",
  "CertificationRequirement": "",
  "Country": "TAIWAN",
  "InCountryTesting": "Yes",
  "ItemName": "TW-NCC Test  Report & Application Fee:",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "East Asia",
  "ServiceCode": "TW-NCC0",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffcb5"
  },
  "ServiceItemCode": "CB-ITAV-AS-008",
  "AppliedTests_StandardName": [],
  "Authority": "IECEE",
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "CB-ITE/AV",
  "CertificationRequirement": "",
  "Country": "CB",
  "InCountryTesting": "Yes",
  "ItemName": "Demko CB  :IEC 62368-1:2014 (Second Edition)",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "CB-ITAV-SD-002",
  "ServiceCode": "CB-ITAV",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffc77"
  },
  "ServiceItemCode": "CB-IDS0-AS-002",
  "AppliedTests_StandardName": [],
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "CB-Industrial",
  "CertificationRequirement": "",
  "Country": "CB",
  "InCountryTesting": "Yes",
  "ItemName": "TUV R CB  application:IEC 61010-1:2010 (Third Edition)",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "CB-IDS0-SD-001",
  "ServiceCode": "CB-IDS0",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffd74"
  },
  "ServiceItemCode": "FA-TFDA-AS-002",
  "AppliedTests_StandardName": [],
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "TW-FDA",
  "CertificationRequirement": "",
  "Country": "FDA",
  "InCountryTesting": "Special",
  "ItemName": "資訊安全檢測英文報告,\r\r\n項目: 軟體的弱點測試 (含原碼掃描):",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "ServiceCode": "FA-TFDA",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffaf4"
  },
  "ServiceItemCode": "UL-ITAV-AS-003",
  "AppliedTests_StandardName": [],
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "UL-ITE/AV",
  "CertificationRequirement": "",
  "Country": "UL",
  "InCountryTesting": "Yes",
  "ItemName": "UL Application :UL 62368-1, 3rd Edition, 2021-10-22 / CAN/CSA C22.2 No. 62368-1:19, 3rd Edition, 2021-10-22",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "UL-ITAV-SD-002",
  "ServiceCode": "UL-ITAV",
  "Status": "InActive",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffc08"
  },
  "ServiceItemCode": "MP-MP10-AS-001",
  "AppliedTests_StandardName": [],
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "Nerve and Muscle Stimulator_神經刺激器",
  "CertificationRequirement": "",
  "Country": "MED Particular",
  "InCountryTesting": "Yes",
  "ItemName": "PTC  Test  Report  for Nerve and Muscle Stimulator:IEC 60601-2-10:2012/AMD2 2023",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "MP-MP10-SD-001",
  "ServiceCode": "MP-MP10",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffcec"
  },
  "ServiceItemCode": "UL-BAT0-AS-004",
  "AppliedTests_StandardName": [],
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "UL-Battery",
  "CertificationRequirement": "",
  "Country": "UL",
  "InCountryTesting": "Yes",
  "ItemName": "PTC Service fee:",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "ServiceCode": "UL-BAT0",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffb0a"
  },
  "ServiceItemCode": "CE-MED0-AS-001",
  "AppliedTests_StandardName": [],
  "Authority": "歐盟",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "CE-MED",
  "CertificationRequirement": "",
  "Country": "CE",
  "InCountryTesting": "Depend on Product",
  "ItemName": "Risk Management File Process :ISO 14971 Ed3 2019",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "CE-MED0-SD-005",
  "ServiceCode": "CE-MED0",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffb4b"
  },
  "ServiceItemCode": "CE-LVD0-AS-001",
  "AppliedTests_StandardName": [],
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "CE-ITE/AV",
  "CertificationRequirement": "",
  "Country": "CE",
  "InCountryTesting": "Yes",
  "ItemName": "LVD Test Report :EN 62368-1:2020",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "CE-LVD0-SD-008",
  "ServiceCode": "CE-LVD0",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffb58"
  },
  "ServiceItemCode": "UL-ITAV-AS-007",
  "AppliedTests_StandardName": [],
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "UL-ITE/AV",
  "CertificationRequirement": "",
  "Country": "UL",
  "InCountryTesting": "Yes",
  "ItemName": "UL Application, Alt :UL 62368-1, 3rd Edition, 2021-10-22 / CAN/CSA C22.2 No. 62368-1:19, 3rd Edition, 2021-10-22",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "UL-ITAV-SD-002",
  "ServiceCode": "UL-ITAV",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffb8d"
  },
  "ServiceItemCode": "CE-LVD0-AS-002",
  "AppliedTests_StandardName": [],
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "CE-ITE/AV",
  "CertificationRequirement": "",
  "Country": "CE",
  "InCountryTesting": "Yes",
  "ItemName": "LVD Test Report:EN 62368-1: 2014 +A11:2017",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "CE-LVD0-SD-007",
  "ServiceCode": "CE-LVD0",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffd16"
  },
  "ServiceItemCode": "UN-U383-AS-001",
  "AppliedTests_StandardName": [],
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "UN38.3 Test report",
  "CertificationRequirement": "",
  "Country": "UN38.3",
  "InCountryTesting": "Yes",
  "ItemName": "UN38.3 Test Report issued by  PTC:ST-SG-AC10-11 REV7 AM1",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "UN-U383-SD-001",
  "ServiceCode": "UN-U383",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffbff"
  },
  "ServiceItemCode": "PU-PU85-AS-002",
  "AppliedTests_StandardName": [],
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "61850",
  "CertificationRequirement": "",
  "Country": "61850",
  "InCountryTesting": "Yes",
  "ItemName": "IEC 61850-3/IEEE 1613 Test Report, New Project:IEC 61850-3:2013 Ed 2,IEEE 1613-2009",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "PU-PU85-SD-001 , PU-PU85-SD-005",
  "ServiceCode": "PU-PU85",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffcd1"
  },
  "ServiceItemCode": "IN-ISI0-AS-002",
  "AppliedTests_StandardName": [],
  "CSM": "Wendy Hong/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "ISI",
  "CertificationRequirement": "",
  "Country": "INDIA",
  "InCountryTesting": "Yes",
  "ItemName": "BIS Product Certification  (ISI Mark) :",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "South Asia",
  "ServiceCode": "IN-ISI0",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffc70"
  },
  "ServiceItemCode": "UL-ITAV-AS-010",
  "AppliedTests_StandardName": [],
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "UL-ITE/AV",
  "CertificationRequirement": "",
  "Country": "UL",
  "InCountryTesting": "Yes",
  "ItemName": "UL Application, Alt :UL 62368-1, 2nd Edition, 2014-12-01 / CAN/CSA C22.2 No. 62368-1-14, 2nd Edition, 2014-12",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "UL-ITAV-SD-001",
  "ServiceCode": "UL-ITAV",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffc78"
  },
  "ServiceItemCode": "UL-ITAV-AS-011",
  "AppliedTests_StandardName": [],
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "UL-ITE/AV",
  "CertificationRequirement": "",
  "Country": "UL",
  "InCountryTesting": "Yes",
  "ItemName": "UL Application :UL 62368-1, 2nd Edition, 2014-12-01 / CAN/CSA C22.2 No. 62368-1-14, 2nd Edition, 2014-12",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "UL-ITAV-SD-001",
  "ServiceCode": "UL-ITAV",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffb85"
  },
  "ServiceItemCode": "UL-BAT0-AS-001",
  "AppliedTests_StandardName": [],
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "UL-Battery",
  "CertificationRequirement": "",
  "Country": "UL",
  "InCountryTesting": "Yes",
  "ItemName": "UL 1642 Application:UL 1642 Ed.6",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "UL-BAT0-SD-004",
  "ServiceCode": "UL-BAT0",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffd1b"
  },
  "ServiceItemCode": "CE-IDS0-AS-001",
  "AppliedTests_StandardName": [],
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "CE-Industrial",
  "CertificationRequirement": "",
  "Country": "CE",
  "InCountryTesting": "Yes",
  "ItemName": "CE-Industrial:EN 61010-1:2010/A1:2019",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "CE-IDS0-SD-001",
  "ServiceCode": "CE-IDS0",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffba1"
  },
  "ServiceItemCode": "CE-LVD0-AS-003",
  "AppliedTests_StandardName": [],
  "CSM": "David Peng/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "CE-ITE/AV",
  "CertificationRequirement": "",
  "Country": "CE",
  "InCountryTesting": "Yes",
  "ItemName": "LVD Test Report,:EN 62368-1:2020",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "CE-LVD0-SD-008",
  "ServiceCode": "CE-LVD0",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffbb1"
  },
  "ServiceItemCode": "CB-ITAV-AS-011",
  "AppliedTests_StandardName": [],
  "Authority": "IECEE",
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "CB-ITE/AV",
  "CertificationRequirement": "",
  "Country": "CB",
  "InCountryTesting": "Yes",
  "ItemName": "Demko CB  :IEC 62368-1: 2018,(Third Edition)",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "CB-ITAV-SD-001",
  "ServiceCode": "CB-ITAV",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffbe3"
  },
  "ServiceItemCode": "UL-ITAV-AS-009",
  "AppliedTests_StandardName": [],
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "UL-ITE/AV",
  "CertificationRequirement": "",
  "Country": "UL",
  "InCountryTesting": "Yes",
  "ItemName": "UL  Application, Alt  :UL 62368-1, 3rd Edition, 2021-10-22 / CAN/CSA C22.2 No. 62368-1:19, 3rd Edition, 2021-10-22",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "UL-ITAV-SD-002",
  "ServiceCode": "UL-ITAV",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffd0e"
  },
  "ServiceItemCode": "MP-EC12-AS-003",
  "AppliedTests_StandardName": [],
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "Disposable ECG electrodes_一次性ECG電極貼片",
  "CertificationRequirement": "",
  "Country": "MED Particular",
  "InCountryTesting": "Yes",
  "ItemName": "Test Report according ANSI/AAMI EC12:2000/(R)2020,New project:ANSI/AAMI EC12:2000/(R)2020",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "MP-EC12-SD-001",
  "ServiceCode": "MP-EC12",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffba9"
  },
  "ServiceItemCode": "CB-ITAV-AS-010",
  "AppliedTests_StandardName": [],
  "Authority": "IECEE",
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "CB-ITE/AV",
  "CertificationRequirement": "",
  "Country": "CB",
  "InCountryTesting": "Yes",
  "ItemName": "Demko CB  :IEC 62368-1:2014 (Second Edition)",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "CB-ITAV-SD-002",
  "ServiceCode": "CB-ITAV",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffac0"
  },
  "ServiceItemCode": "UL-UMED-LR-002",
  "AppliedTests_StandardName": [],
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "UL-MED",
  "CertificationRequirement": "",
  "Country": "UL",
  "ItemName": "UL-MED Application Fee:",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "ServiceCode": "UL-UMED",
  "Status": "VOID",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffd04"
  },
  "ServiceItemCode": "UN-U383-AS-002",
  "AppliedTests_StandardName": [],
  "CSM": "Tony Hsu/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "UN38.3 Test report",
  "CertificationRequirement": "",
  "Country": "UN38.3",
  "InCountryTesting": "Yes",
  "ItemName": "3M Stack  Test  Report issued by  PTC:",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "UN-U383-SD-001",
  "ServiceCode": "UN-U383",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffc8e"
  },
  "ServiceItemCode": "EP-ESPC-AS-002",
  "AppliedTests_StandardName": [],
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "EE-Energy star Computer",
  "CertificationRequirement": "",
  "Country": "EE",
  "InCountryTesting": "Yes",
  "ItemName": "Service fee  for Energy Star:",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "EP-ESPC-SD-001",
  "ServiceCode": "EP-ESPC",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffcb7"
  },
  "ServiceItemCode": "CE-BAT0-AS-002",
  "AppliedTests_StandardName": [],
  "CSM": "David Peng/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "CE-Battery",
  "CertificationRequirement": "",
  "Country": "CE",
  "InCountryTesting": "Yes",
  "ItemName": "EN50604-1 Test Report (Outer-Tube):EN 50604-1: 2016+A1: 2021",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "CE-BAT0-SD-002",
  "ServiceCode": "CE-BAT0",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffc3e"
  },
  "ServiceItemCode": "CB-ITAV-AS-012",
  "AppliedTests_StandardName": [],
  "Authority": "IECEE",
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "CB-ITE/AV",
  "CertificationRequirement": "",
  "Country": "CB",
  "InCountryTesting": "Yes",
  "ItemName": "Demko CB application & PTC service   :IEC 62368-1:2014 (Second Edition)",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "CB-ITAV-SD-002",
  "ServiceCode": "CB-ITAV",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffae1"
  },
  "ServiceItemCode": "IN-BIS0-AS-003",
  "AppliedTests_StandardName": [],
  "CSM": "Wendy Hong/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "BIS",
  "CertificationRequirement": "",
  "Country": "INDIA",
  "InCountryTesting": "Yes",
  "ItemName": "BIS Registration,  Inclusion into existed R_no:IS 16046:2018",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "South Asia",
  "SDCode": "IN-BIS0-SD-001",
  "ServiceCode": "IN-BIS0",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffb6c"
  },
  "ServiceItemCode": "CB-ITAV-AS-005",
  "AppliedTests_StandardName": [],
  "Authority": "IECEE",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "CB-ITE/AV",
  "CertificationRequirement": "",
  "Country": "CB",
  "InCountryTesting": "Yes",
  "ItemName": "TUV SUD CB Only :IEC 62368-1: 2018,(Third Edition)",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "CB-ITAV-SD-001",
  "ServiceCode": "CB-ITAV",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffd3c"
  },
  "ServiceItemCode": "MX-NOM0-AS-002",
  "AppliedTests_StandardName": [],
  "CSM": "Wendy Hong/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "NOM",
  "CertificationRequirement": "",
  "Country": "MEXICO",
  "InCountryTesting": "NA",
  "ItemName": "Mexico NOM  Mark by UL:",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "North America",
  "ServiceCode": "MX-NOM0",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffb52"
  },
  "ServiceItemCode": "EP-LOT3-AS-001",
  "AppliedTests_StandardName": [],
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "EE-ERP Computer",
  "CertificationRequirement": "",
  "Country": "EE",
  "InCountryTesting": "Yes",
  "ItemName": "ERP Lot 3 Test Report (2009/125/EC):",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "ServiceCode": "EP-LOT3",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffbac"
  },
  "ServiceItemCode": "TW-BIKE-AS-003",
  "AppliedTests_StandardName": [],
  "CSM": "Mandy Tai/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "BSMI-E-bike",
  "CertificationRequirement": "",
  "Country": "TAIWAN",
  "InCountryTesting": "Yes",
  "ItemName": "BSMI CNS 15424-2 Test  Report:CNS 15424-2(104年版)",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "East Asia",
  "SDCode": "TW-BIKE-SD-003",
  "ServiceCode": "TW-BIKE",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffbcb"
  },
  "ServiceItemCode": "MP-EC53-AS-002",
  "AppliedTests_StandardName": [],
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "ECG Trunk Cables and Patient Leadwires_心電圖主(幹)線電纜和患者導程線",
  "CertificationRequirement": "",
  "Country": "MED Particular",
  "InCountryTesting": "Yes",
  "ItemName": "Test Report according to ANSI/AAMI EC53  (不評估section 5.3.2):ANSI/AAMI EC53:2013/(R2020)",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "NA",
  "SDCode": "MP-EC53-SD-001",
  "ServiceCode": "MP-EC53",
  "Status": "Draft",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.680Z"
  }
},
{
  "_id": {
    "$oid": "6614e3a5c9e833d1334ffcaa"
  },
  "ServiceItemCode": "IN-BIS0-AS-008",
  "AppliedTests_StandardName": [],
  "CSM": "Wendy Hong/PTC",
  "CSM_Backup": "",
  "CSM_BackupChinese": "",
  "CSM_Chinese": "",
  "CertificateValidity": "",
  "CertificationName": "BIS",
  "CertificationRequirement": "",
  "Country": "INDIA",
  "InCountryTesting": "Yes",
  "ItemName": "BIS Registration,  Amend Test Report :",
  "ItemNumber": "",
  "LabelMarkingRequirement": "",
  "LocalRepRequired": "",
  "MainCertField": "",
  "Recycled": false,
  "Region": "South Asia",
  "SDCode": "IN-BIS0-SD-001",
  "ServiceCode": "IN-BIS0",
  "Status": "Active",
  "Title": "",
  "createdAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  },
  "updatedAt": {
    "$date": "2024-04-09T06:43:48.645Z"
  }
}]$service_catalog$::jsonb) AS src(payload)
  WHERE NULLIF(BTRIM(payload->>'ServiceItemCode'), '') IS NOT NULL
)
INSERT INTO service_and_country_catalogs (
  id,
  source_oid,
  service_code,
  service_item_code,
  sd_code,
  country,
  region,
  certification_name,
  item_name,
  applied_tests_standard_name,
  authority,
  certificate_validity,
  certification_requirement,
  in_country_testing,
  item_number,
  label_marking_requirement,
  local_rep_required,
  main_cert_field,
  source_status,
  title,
  csm,
  csm_backup,
  source_payload,
  created_by,
  created_at,
  updated_by,
  updated_at
)
SELECT
  gen_nano_id('service_and_country_catalogs'),
  source_oid,
  service_code,
  service_item_code,
  sd_code,
  country,
  region,
  certification_name,
  item_name,
  applied_tests_standard_name,
  authority,
  certificate_validity,
  certification_requirement,
  in_country_testing,
  item_number,
  label_marking_requirement,
  local_rep_required,
  main_cert_field,
  source_status,
  title,
  csm,
  csm_backup,
  source_payload,
  'system',
  COALESCE(source_created_at, now()),
  'system',
  COALESCE(source_updated_at, now())
FROM service_rows
ON CONFLICT (source_oid) DO UPDATE SET
  service_code = EXCLUDED.service_code,
  service_item_code = EXCLUDED.service_item_code,
  sd_code = EXCLUDED.sd_code,
  country = EXCLUDED.country,
  region = EXCLUDED.region,
  certification_name = EXCLUDED.certification_name,
  item_name = EXCLUDED.item_name,
  applied_tests_standard_name = EXCLUDED.applied_tests_standard_name,
  authority = EXCLUDED.authority,
  certificate_validity = EXCLUDED.certificate_validity,
  certification_requirement = EXCLUDED.certification_requirement,
  in_country_testing = EXCLUDED.in_country_testing,
  item_number = EXCLUDED.item_number,
  label_marking_requirement = EXCLUDED.label_marking_requirement,
  local_rep_required = EXCLUDED.local_rep_required,
  main_cert_field = EXCLUDED.main_cert_field,
  source_status = EXCLUDED.source_status,
  title = EXCLUDED.title,
  csm = EXCLUDED.csm,
  csm_backup = EXCLUDED.csm_backup,
  source_payload = EXCLUDED.source_payload,
  updated_by = 'system',
  updated_at = COALESCE(EXCLUDED.updated_at, now()),
  isDeleted = FALSE,
  deleted_at = NULL,
  deleted_by = NULL;

WITH document_rows AS (
  SELECT
    COALESCE(NULLIF(BTRIM(payload #>> '{_id,$oid}'), ''), md5(payload::text)) AS source_oid,
    NULLIF(BTRIM(payload->>'ServiceCode'), '') AS service_code,
    NULLIF(BTRIM(payload->>'Group'), '') AS group_name,
    NULLIF(BTRIM(payload->>'GroupDescription'), '') AS group_description,
    NULLIF(BTRIM(payload->>'DocumentCategory'), '') AS document_category,
    NULLIF(BTRIM(payload->>'DocumentType'), '') AS document_type,
    NULLIF(BTRIM(payload->>'Name'), '') AS name,
    NULLIF(BTRIM(payload->>'CertName'), '') AS cert_name,
    NULLIF(BTRIM(payload->>'Country'), '') AS country,
    NULLIF(BTRIM(payload->>'ProjectType'), '') AS project_type,
    NULLIF(BTRIM(payload->>'DocumentFeature'), '') AS document_feature,
    NULLIF(BTRIM(payload->>'CertField'), '') AS cert_field,
    NULLIF(BTRIM(payload->>'RemarkToClient'), '') AS remark_to_client,
    payload AS source_payload,
    COALESCE(NULLIF(payload #>> '{createdAt,$date}', ''), NULLIF(payload->>'createdAt', ''))::timestamptz AS source_created_at,
    COALESCE(NULLIF(payload #>> '{updatedAt,$date}', ''), NULLIF(payload->>'updatedAt', ''))::timestamptz AS source_updated_at
  FROM jsonb_array_elements($subproject_documents$[{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac25c"
  },
  "ServiceCode": "IL-SII9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Reports",
  "DocumentType": "CE EMC Test Reports",
  "Name": "CE EMC report",
  "CertName": "SII",
  "Country": "ISRAEL",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "",
  "RemarkToClient": "CB report 的製造商必須和 EMC report 的申請者是同一家廠商",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac23e"
  },
  "ServiceCode": "ZA-ICAS",
  "Group": "Generic",
  "GroupDescription": "Common Certification(WLAN/WWAN)",
  "DocumentCategory": "Applicant info",
  "DocumentType": "Local Representative Contact Details",
  "Name": "Local rep contact details",
  "CertName": "ICASA",
  "Country": "SOUTH AFRICA",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "local rep should be registered with ICASA.",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2d9"
  },
  "ServiceCode": "VE-CONA",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "CONATEL",
  "Country": "VENEZUELA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac30b"
  },
  "ServiceCode": "CL-SUBT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "SUBTEL",
  "Country": "CHILE",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac322"
  },
  "ServiceCode": "AM-PSRC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "SAR/MPE Test Reports",
  "Name": "SAR/MPE report",
  "CertName": "PSRC",
  "Country": "ARMENIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac323"
  },
  "ServiceCode": "AM-PSRC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "PSRC",
  "Country": "ARMENIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1a0"
  },
  "ServiceCode": "KR-MSIP",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Applicant info",
  "DocumentType": "Business Registration Certificate",
  "Name": "usiness Registration Certificate報告申請者公司營登",
  "CertName": "MSIP",
  "Country": "SOUTH KOREA",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1a7"
  },
  "ServiceCode": "KH-TRC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Application Form",
  "Name": "Application form",
  "CertName": "TRC",
  "Country": "CAMBODIA",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "Country of Manufacturer refers to the factory location\nwill be listed on the certification",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1bf"
  },
  "ServiceCode": "IN-BIS9",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Earbuds with Li-ion Battery)",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Declaration Letters",
  "Name": "Declaration Letters-Undertaking for AIR",
  "CertName": "BIS",
  "Country": "INDIA",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1eb"
  },
  "ServiceCode": "MR-ARE9",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Wireless Computer)",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DoC",
  "CertName": "ARE",
  "Country": "MAURITANIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1ef"
  },
  "ServiceCode": "MR-ARE9",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Wireless Computer)",
  "DocumentCategory": "Reports",
  "DocumentType": "Safety Report",
  "Name": "Safety Test report stated In DoC",
  "CertName": "ARE",
  "Country": "MAURITANIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1f9"
  },
  "ServiceCode": "TZ-TCRA",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "Photo",
  "CertName": "TCRA",
  "Country": "TANZANIA",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac201"
  },
  "ServiceCode": "MX-IFET",
  "Group": "Generic",
  "GroupDescription": "Common Certification(NFC Server)",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "Factory/Manufacturer ISO Certificate",
  "Name": "ISO cert",
  "CertName": "IFETEL",
  "Country": "MEXICO",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac259"
  },
  "ServiceCode": "KW-CITR",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Wireless)",
  "DocumentCategory": "Reports",
  "DocumentType": "SAR/MPE Test Reports",
  "Name": "CE SAR/MPE reports",
  "CertName": "CITRA",
  "Country": "KUWAIT",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac262"
  },
  "ServiceCode": "EG-NTRA",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User Manual ",
  "CertName": "NTRA",
  "Country": "EGYPT",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac287"
  },
  "ServiceCode": "QA-CRA9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Reports",
  "DocumentType": "SAR/MPE Test Reports",
  "Name": "SAR/ MPE report ",
  "CertName": "CRA",
  "Country": "QATAR",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2c7"
  },
  "ServiceCode": "OM-TRA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "RF report",
  "CertName": "TRA",
  "Country": "OMAN",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac31d"
  },
  "ServiceCode": "AM-PSRC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "PSRC",
  "Country": "ARMENIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac335"
  },
  "ServiceCode": "CF-ART9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "ART",
  "Country": "CENTRAL AFRICAN REPUBLIC",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1ba"
  },
  "ServiceCode": "IN-BIS9",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Earbuds with Li-ion Battery)",
  "DocumentCategory": "Technical files",
  "DocumentType": "Circuit Diagram",
  "Name": "Circuit Diagram",
  "CertName": "BIS",
  "Country": "INDIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1e7"
  },
  "ServiceCode": "BW-BTA9",
  "Group": "Generic",
  "GroupDescription": "Wireless (Field Computer)",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF Test report stated in DoC",
  "CertName": "BTA",
  "Country": "BOTSWANA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac232"
  },
  "ServiceCode": "AE-TRA9",
  "Group": "Generic",
  "GroupDescription": "WLAN Device",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "Product Technical Specification-UAE Datasheet",
  "CertName": "TRA",
  "Country": "UNITED ARAB EMIRATES",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "It should be signed & stamped by manufacturer and with manufacturer letterhead.",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac272"
  },
  "ServiceCode": "TW-NCC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Keyfobs)",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product Internal Photos",
  "Name": "Photos",
  "CertName": "NCC",
  "Country": "TAIWAN",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2a3"
  },
  "ServiceCode": "SA-CITC",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "CST",
  "Country": "SAUDI ARABIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2e3"
  },
  "ServiceCode": "LB-TRA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CB Safety Report and Certificate",
  "Name": "CB/LVD report & Cert",
  "CertName": "MoT",
  "Country": "LEBANON",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac301"
  },
  "ServiceCode": "CO-CRC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "CRC",
  "Country": "COLOMBIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac316"
  },
  "ServiceCode": "CM-ART9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "Product photo",
  "CertName": "ART",
  "Country": "CAMEROON",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac365"
  },
  "ServiceCode": "AO-INAC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "INACOM",
  "Country": "ANGOLA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4a6"
  },
  "ServiceCode": "BZ-PUC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "PUC",
  "Country": "BELIZE",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac507"
  },
  "ServiceCode": "MY-SIRI",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE EMC Test Reports",
  "Name": "CE EMC report",
  "CertName": "SIRIM(ST)",
  "Country": "MALAYSIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3a2"
  },
  "ServiceCode": "CI-ARTC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "ARTCI",
  "Country": "COTE D'IOVIRE(IOVRY COAST)",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3c6"
  },
  "ServiceCode": "GH-NCA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "NCA",
  "Country": "GHANA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3fc"
  },
  "ServiceCode": "MG-ARTE",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "ARTEC",
  "Country": "MADAGASCAR",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac40e"
  },
  "ServiceCode": "MR-ARE9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "ARE",
  "Country": "MAURITANIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac42f"
  },
  "ServiceCode": "NE-ARM9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CB Safety Report and Certificate",
  "Name": "CB REPORT & CERT",
  "CertName": "ARM",
  "Country": "NIGER",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac44f"
  },
  "ServiceCode": "SC-MISD",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "MISD",
  "Country": "SEYCHELLES",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac466"
  },
  "ServiceCode": "TN-CERT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "USER MANUAL",
  "CertName": "CERT",
  "Country": "TUNISIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac473"
  },
  "ServiceCode": "UG-UCC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "UCC",
  "Country": "UGANDA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac48a"
  },
  "ServiceCode": "AG-ABTD",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "ABTD",
  "Country": "ANTIGUA AND BARBUDA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4ac"
  },
  "ServiceCode": "BM-DOT9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "DOT",
  "Country": "BERMUDA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4e0"
  },
  "ServiceCode": "DM-NTRC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "NTRC",
  "Country": "DOMINICA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4eb"
  },
  "ServiceCode": "EC-ARCO",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "ARCOTEL",
  "Country": "ECUADOR",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac414"
  },
  "ServiceCode": "MU-ICTA",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE EMC Test Reports",
  "Name": "EMC report",
  "CertName": "ICTA",
  "Country": "MAURITIUS",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac443"
  },
  "ServiceCode": "RW-RURU",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE EMC Test Reports",
  "Name": "EMC report",
  "CertName": "RURU",
  "Country": "RWANDA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac499"
  },
  "ServiceCode": "BB-UNIT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "TU",
  "Country": "BARBADOS",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4dc"
  },
  "ServiceCode": "DM-NTRC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "NTRC",
  "Country": "DOMINICA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac37f"
  },
  "ServiceCode": "BI-ARCT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "ARCT",
  "Country": "BURUNDI",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac410"
  },
  "ServiceCode": "MU-ICTA",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "USER MANUAL",
  "CertName": "ICTA",
  "Country": "MAURITIUS",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1ab"
  },
  "ServiceCode": "DM-NTRC",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Application Form",
  "Name": "Application form",
  "CertName": "NTRC",
  "Country": "DOMINICA",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1cd"
  },
  "ServiceCode": "CN-CCC9",
  "Group": "Generic",
  "GroupDescription": "Panel PC",
  "DocumentCategory": "Technical files",
  "DocumentType": "Component Dimension",
  "Name": "Dimension for Back enclosure",
  "CertName": "CCC",
  "Country": "CHINA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac204"
  },
  "ServiceCode": "MX-IFET",
  "Group": "Generic",
  "GroupDescription": "Common Certification(NFC Server)",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "Product SPEC",
  "CertName": "IFETEL",
  "Country": "MEXICO",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac225"
  },
  "ServiceCode": "US-FCC9",
  "Group": "Module B",
  "GroupDescription": "FCC ID Change /授權",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "Change in ID",
  "CertName": "FCC",
  "Country": "UNITED STATES",
  "ProjectType": "Renew",
  "DocumentFeature": "Country Specific",
  "CertField": "",
  "RemarkToClient": " Request to change in identification per section 2.933 of FCC rules",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac231"
  },
  "ServiceCode": "JP-MOSS",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Application Form",
  "Name": "J MOSS 申請表",
  "CertName": "MOSS",
  "Country": "JAPAN",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "CHEMICAL",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac285"
  },
  "ServiceCode": "QA-CRA9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Reports",
  "DocumentType": "CB Safety Report and Certificate",
  "Name": "CB report & cert",
  "CertName": "CRA",
  "Country": "QATAR",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac293"
  },
  "ServiceCode": "RS-RATE",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "RATEL",
  "Country": "SERBIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac295"
  },
  "ServiceCode": "RS-RATE",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report ",
  "CertName": "RATEL",
  "Country": "SERBIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac29e"
  },
  "ServiceCode": "SA-CITC",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Reports",
  "DocumentType": "CB Safety Report and Certificate",
  "Name": "CB report & cert",
  "CertName": "CST",
  "Country": "SAUDI ARABIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2ca"
  },
  "ServiceCode": "OM-TRA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "SAR/MPE Test Reports",
  "Name": "SAR report",
  "CertName": "TRA",
  "Country": "OMAN",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2d3"
  },
  "ServiceCode": "BH-TRA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "SAR/MPE Test Reports",
  "Name": "SAR/MPE report",
  "CertName": "TRA",
  "Country": "BAHRAIN",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2d7"
  },
  "ServiceCode": "VE-CONA",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "CONATEL",
  "Country": "VENEZUELA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2f6"
  },
  "ServiceCode": "AZ-AZS9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE EMC Test Reports",
  "Name": "SAR/MPE report",
  "CertName": "AZS",
  "Country": "AZERBAIJAN",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2ff"
  },
  "ServiceCode": "CO-CRC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "CRC",
  "Country": "COLOMBIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac31e"
  },
  "ServiceCode": "AM-PSRC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "Product photo",
  "CertName": "PSRC",
  "Country": "ARMENIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac338"
  },
  "ServiceCode": "CF-ART9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "Product photo",
  "CertName": "ART",
  "Country": "CENTRAL AFRICAN REPUBLIC",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac185"
  },
  "ServiceCode": "BR-ANAT",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User Manual",
  "CertName": "ANATEL",
  "Country": "BRAZIL",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "(1) end user devices must be in Portuguese(2) Professional devices can be in English / Spanish ",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac190"
  },
  "ServiceCode": "MY-MCMC",
  "Group": "Generic",
  "GroupDescription": "Common Certification(BT Speaker)",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "Product SPEC",
  "CertName": "SIRIM(MCMC)",
  "Country": "MALAYSIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1ee"
  },
  "ServiceCode": "MR-ARE9",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Wireless Computer)",
  "DocumentCategory": "Reports",
  "DocumentType": "CE SAR/MPE Test Reports",
  "Name": "Test report stated In DoC",
  "CertName": "ARE",
  "Country": "MAURITANIA",
  "ProjectType": "New",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2c3"
  },
  "ServiceCode": "SY-SYTR",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Application Form",
  "Name": "Application letter (sign+stamp)",
  "CertName": "SYTRA",
  "Country": "SYRIA",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "EMC;WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac157"
  },
  "ServiceCode": "EX-EAEU",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "Factory/Manufacturer ISO Certificate",
  "Name": "CIG 023 factory inspection Report ",
  "CertName": "EAEU",
  "Country": "RUSSIAN FEDERATION",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac159"
  },
  "ServiceCode": "TH-TISI",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Declaration Letters",
  "Name": "DoC from real importer",
  "CertName": "TISI",
  "Country": "THAILAND",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac16d"
  },
  "ServiceCode": "PH-NTC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product Internal Photos",
  "Name": "Internal Photo of Equipment",
  "CertName": "NTC",
  "Country": "PHILIPPINES",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1b2"
  },
  "ServiceCode": "ZA-ICAS",
  "Group": "Generic",
  "GroupDescription": "Common Certification(WLAN/WWAN)",
  "DocumentCategory": "CE RF Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF Test reports",
  "CertName": "ICASA",
  "Country": "SOUTH AFRICA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac212"
  },
  "ServiceCode": "US-FCC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Reports",
  "DocumentType": "CE SAR/MPE Test Reports",
  "Name": "HAC Declaration Letter",
  "CertName": "FCC",
  "Country": "UNITED STATES",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "Shall provide if the product has support HAC function.",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac282"
  },
  "ServiceCode": "PK-PTA9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Product/Sample info",
  "DocumentType": "Type Approval Information Summary",
  "Name": "Normal sample",
  "CertName": "PTA",
  "Country": "PAKISTAN",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "EMC;WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac324"
  },
  "ServiceCode": "AM-PSRC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Other Applicant Information",
  "Name": "HS Code",
  "CertName": "PSRC",
  "Country": "ARMENIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac289"
  },
  "ServiceCode": "QA-CRA9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "CRA",
  "Country": "QATAR",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2b5"
  },
  "ServiceCode": "EU-CE97",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Applicant info",
  "DocumentType": "Manufacture Information",
  "Name": "RF_062_05 Declaration of Identity",
  "CertName": "CE-RED",
  "Country": "EU",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "產品宣告信",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac17b"
  },
  "ServiceCode": "TH-NBTC",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Reports",
  "DocumentType": "RF Test Report (and cert if any)",
  "Name": "RF test report",
  "CertName": "NBTC",
  "Country": "THAILAND",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac17c"
  },
  "ServiceCode": "PH-NTC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Reports",
  "DocumentType": "RF Test Report (and cert if any)",
  "Name": "RF test report",
  "CertName": "NTC",
  "Country": "PHILIPPINES",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac24b"
  },
  "ServiceCode": "JO-TRC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification(WLAN Device)",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "TRC",
  "Country": "JORDAN",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac277"
  },
  "ServiceCode": "MY-MCMC",
  "Group": "Generic",
  "GroupDescription": "Common Certification(BT Speaker)",
  "DocumentCategory": "Labeling",
  "DocumentType": "Label Sample & Location Drawing",
  "Name": "Actual label photos (front view)",
  "CertName": "SIRIM(MCMC)",
  "Country": "MALAYSIA",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac28b"
  },
  "ServiceCode": "QA-CRA9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Declaration of Modular Report for End Product",
  "Name": "Module declaration",
  "CertName": "CRA",
  "Country": "QATAR",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac330"
  },
  "ServiceCode": "PZ-ASEP",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "FCC RF Test Report",
  "Name": "FCC report",
  "CertName": "ASEP",
  "Country": "PANAMA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac361"
  },
  "ServiceCode": "DZ-ARPC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Others",
  "DocumentType": "Others Documents",
  "Name": "Cert of Compliance",
  "CertName": "ARPCE",
  "Country": "ALGERIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac36f"
  },
  "ServiceCode": "ZW-POTR",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "POTRAZ",
  "Country": "ZIMBABWE",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac378"
  },
  "ServiceCode": "AW-DTA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "DTZ",
  "Country": "ARUBA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3db"
  },
  "ServiceCode": "KE-CCK9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "CCK",
  "Country": "KENYA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3e9"
  },
  "ServiceCode": "LS-LCA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE SAR/MPE Test Reports",
  "Name": "SAR/MPE report",
  "CertName": "LCA",
  "Country": "LESOTHO",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac41b"
  },
  "ServiceCode": "MZ-INCM",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "INCM",
  "Country": "MOZAMBIQUE",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac41e"
  },
  "ServiceCode": "NA-NCC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "CRAN",
  "Country": "NAMIBIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac43b"
  },
  "ServiceCode": "RW-RURU",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Application Form",
  "Name": "Application form",
  "CertName": "RURU",
  "Country": "RWANDA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac454"
  },
  "ServiceCode": "SL-NATC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "NATCOM",
  "Country": "SIERRA LEONE",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac497"
  },
  "ServiceCode": "BB-UNIT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "TU",
  "Country": "BARBADOS",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4ab"
  },
  "ServiceCode": "BZ-PUC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "FCC Grant (ID)",
  "Name": "FCC ID",
  "CertName": "PUC",
  "Country": "BELIZE",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4d7"
  },
  "ServiceCode": "CW-BTNP",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "BTNP",
  "Country": "CURAÇAO",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac531"
  },
  "ServiceCode": "ID-SDPP",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "SDPPI",
  "Country": "INDONESIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac500"
  },
  "ServiceCode": "MY-SIRI",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Application Form",
  "Name": "Application form",
  "CertName": "SIRIM(ST)",
  "Country": "MALAYSIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3aa"
  },
  "ServiceCode": "DJ-MCCP",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "MCCPT",
  "Country": "DJIBOUTI",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3c0"
  },
  "ServiceCode": "GM-PURA",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "PURA",
  "Country": "GAMBIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac463"
  },
  "ServiceCode": "TN-CERT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Application Form",
  "Name": "Application form",
  "CertName": "CERT",
  "Country": "TUNISIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3b7"
  },
  "ServiceCode": "GA-ARCE",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "ARCEP",
  "Country": "GABON",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3bf"
  },
  "ServiceCode": "GM-PURA",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "PURA",
  "Country": "GAMBIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4ec"
  },
  "ServiceCode": "EC-ARCO",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "PHOTO",
  "CertName": "ARCOTEL",
  "Country": "ECUADOR",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac38b"
  },
  "ServiceCode": "CV-ANAC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "ANAC",
  "Country": "CAPE VERDE",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3a0"
  },
  "ServiceCode": "CI-ARTC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "ARTCI",
  "Country": "COTE D'IOVIRE(IOVRY COAST)",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac42c"
  },
  "ServiceCode": "NE-ARM9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "PRODUCT PHOTO",
  "CertName": "ARM",
  "Country": "NIGER",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac444"
  },
  "ServiceCode": "RW-RURU",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE SAR/MPE Test Reports",
  "Name": "SAR/MPE report",
  "CertName": "RURU",
  "Country": "RWANDA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac49c"
  },
  "ServiceCode": "BY-UEG9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Application Form",
  "Name": "Application form",
  "CertName": "UEG",
  "Country": "BELARUS",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac245"
  },
  "ServiceCode": "IL-MOC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "MOC",
  "Country": "ISRAEL",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2e6"
  },
  "ServiceCode": "LB-TRA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "MoT",
  "Country": "LEBANON",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac170"
  },
  "ServiceCode": "PH-NTC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "Technical specification",
  "CertName": "NTC",
  "Country": "PHILIPPINES",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac183"
  },
  "ServiceCode": "BR-ANAT",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Technical files",
  "DocumentType": "PCB Layout",
  "Name": "Electrical Schematics-PCB Layout",
  "CertName": "ANATEL",
  "Country": "BRAZIL",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1c2"
  },
  "ServiceCode": "CN-CCC9",
  "Group": "Generic",
  "GroupDescription": "Panel PC",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "Product Technical Specification",
  "CertName": "CCC",
  "Country": "CHINA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1da"
  },
  "ServiceCode": "BW-BTA9",
  "Group": "Generic",
  "GroupDescription": "Wireless (Field Computer)",
  "DocumentCategory": "Reports",
  "DocumentType": "Safety Report",
  "Name": "Safety Reports stated in the DoC",
  "CertName": "BTA",
  "Country": "BOTSWANA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac200"
  },
  "ServiceCode": "MX-IFET",
  "Group": "Generic",
  "GroupDescription": "Common Certification(NFC Server)",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "PoA",
  "CertName": "IFETEL",
  "Country": "MEXICO",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac20c"
  },
  "ServiceCode": "US-FCC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Declaration Letters",
  "Name": "Declaration Letter of Co-location",
  "CertName": "FCC",
  "Country": "UNITED STATES",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "if device  support Co-location function",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac218"
  },
  "ServiceCode": "US-FCC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Confidentiality Instructions",
  "Name": "Operational Description",
  "CertName": "FCC",
  "Country": "UNITED STATES",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "1. For 2.4G only\n2. For 2.4G+5G (11abgn/ac)\n3. For 2.4G+5G(ax mode)\n4. For 2.4G+5G+BT\n5. For BT ",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac222"
  },
  "ServiceCode": "US-FCC9",
  "Group": "Module B",
  "GroupDescription": "FCC ID Change /授權",
  "DocumentCategory": "Labeling",
  "DocumentType": "Label Sample & Location Drawing",
  "Name": "Change in ID",
  "CertName": "FCC",
  "Country": "UNITED STATES",
  "ProjectType": "Renew",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": " Request to change in identification per section 2.933 of FCC rules",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac22c"
  },
  "ServiceCode": "BO-ATT9",
  "Group": "Generic",
  "GroupDescription": "Wireless LAN Interface",
  "DocumentCategory": "Technical files",
  "DocumentType": "Block Diagram",
  "Name": "Block Diagram",
  "CertName": "ATT",
  "Country": "BOLIVIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac24d"
  },
  "ServiceCode": "JO-TRC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification(WLAN Device)",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "TRC",
  "Country": "JORDAN",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac265"
  },
  "ServiceCode": "UZ-AIMC",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Automotive radar)",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "PoA",
  "CertName": "AIMC",
  "Country": "UZBEKISTAN",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "Sign and stamp",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac267"
  },
  "ServiceCode": "IN-WPC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Wireless Server)",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "LoA",
  "CertName": "WPC",
  "Country": "INDIA",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "LoA from Manufacturer to AIR",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2ba"
  },
  "ServiceCode": "IL-MEPS",
  "Group": "Generic",
  "GroupDescription": "a",
  "DocumentCategory": "Applicant info",
  "DocumentType": "Local Representative Contact Details",
  "Name": "local rep contact details",
  "CertName": "MEPS",
  "Country": "ISRAEL",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "ENERGY EFFICIENCY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2c2"
  },
  "ServiceCode": "SY-SYTR",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE EMC Test Reports",
  "Name": "EMC report",
  "CertName": "SYTRA",
  "Country": "SYRIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2d6"
  },
  "ServiceCode": "BH-TRA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "TRA",
  "Country": "BAHRAIN",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2ec"
  },
  "ServiceCode": "MA-ANRT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE EMC Test Reports",
  "Name": "EMC report ",
  "CertName": "ANRT",
  "Country": "MOROCCO",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2f2"
  },
  "ServiceCode": "AZ-AZS9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "AZS",
  "Country": "AZERBAIJAN",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2f3"
  },
  "ServiceCode": "AZ-AZS9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "AZS",
  "Country": "AZERBAIJAN",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2f7"
  },
  "ServiceCode": "AZ-AZS9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "AZS",
  "Country": "AZERBAIJAN",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2f8"
  },
  "ServiceCode": "AZ-AZS9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "AZS",
  "Country": "AZERBAIJAN",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac32d"
  },
  "ServiceCode": "PZ-ASEP",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "ASEP",
  "Country": "PANAMA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac332"
  },
  "ServiceCode": "PZ-ASEP",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "Product photo",
  "CertName": "ASEP",
  "Country": "PANAMA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac336"
  },
  "ServiceCode": "CF-ART9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "ART",
  "Country": "CENTRAL AFRICAN REPUBLIC",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac152"
  },
  "ServiceCode": "EX-EAEU",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Reports",
  "DocumentType": "CB Safety Report and Certificate",
  "Name": "CB cert.and reports ",
  "CertName": "EAEU",
  "Country": "RUSSIAN FEDERATION",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2a7"
  },
  "ServiceCode": "SA-CITC",
  "Group": "Supplemental",
  "GroupDescription": "A Normal Sample",
  "DocumentCategory": "Product/Sample info",
  "DocumentType": "Type Approval Information Summary",
  "Name": "A Normal sample",
  "CertName": "CST",
  "Country": "SAUDI ARABIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac363"
  },
  "ServiceCode": "DZ-ARPC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Labeling",
  "DocumentType": "Label Sample & Location Drawing",
  "Name": "Label",
  "CertName": "ARPCE",
  "Country": "ALGERIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac372"
  },
  "ServiceCode": "ZW-POTR",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "POTRAZ",
  "Country": "ZIMBABWE",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3b2"
  },
  "ServiceCode": "ET-ETA9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "ETA",
  "Country": "ETHIOPIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3ca"
  },
  "ServiceCode": "GH-NCA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "Product photo",
  "CertName": "NCA",
  "Country": "GHANA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3cf"
  },
  "ServiceCode": "GW-ICGB",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "ICGB",
  "Country": "GUINEA-BISSAU",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3d5"
  },
  "ServiceCode": "GY-NATA",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "NATA",
  "Country": "GUYANA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3eb"
  },
  "ServiceCode": "LR-LTA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Application Form",
  "Name": "Application form",
  "CertName": "LTA",
  "Country": "LIBERIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac40b"
  },
  "ServiceCode": "MR-ARE9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "ARE",
  "Country": "MAURITANIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac411"
  },
  "ServiceCode": "MU-ICTA",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "ICTA",
  "Country": "MAURITIUS",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac426"
  },
  "ServiceCode": "NA-NCC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "SAR/MPE Test Reports",
  "Name": "SAR/MPE report",
  "CertName": "CRAN",
  "Country": "NAMIBIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac428"
  },
  "ServiceCode": "NE-ARM9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "ARM",
  "Country": "NIGER",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac42d"
  },
  "ServiceCode": "NE-ARM9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF REPORT",
  "CertName": "ARM",
  "Country": "NIGER",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac42e"
  },
  "ServiceCode": "NE-ARM9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE EMC Test Reports",
  "Name": "CE EMC REPORT",
  "CertName": "ARM",
  "Country": "NIGER",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac43f"
  },
  "ServiceCode": "RW-RURU",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "Product photo",
  "CertName": "RURU",
  "Country": "RWANDA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac446"
  },
  "ServiceCode": "SN-ARTP",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "ARTP",
  "Country": "SENEGAL",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac447"
  },
  "ServiceCode": "SN-ARTP",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "ARTP",
  "Country": "SENEGAL",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac459"
  },
  "ServiceCode": "EA-ESCC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "ESCCOM",
  "Country": "ESWATINI",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac45b"
  },
  "ServiceCode": "EA-ESCC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "ESCCOM",
  "Country": "ESWATINI",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac46f"
  },
  "ServiceCode": "UG-UCC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "PHOTO",
  "CertName": "UCC",
  "Country": "UGANDA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac471"
  },
  "ServiceCode": "UG-UCC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CB Safety Report and Certificate",
  "Name": "Safety report & cert",
  "CertName": "UCC",
  "Country": "UGANDA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac489"
  },
  "ServiceCode": "AG-ABTD",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "ABTD",
  "Country": "ANTIGUA AND BARBUDA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4d4"
  },
  "ServiceCode": "CW-BTNP",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "BTNP",
  "Country": "CURAÇAO",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4d9"
  },
  "ServiceCode": "CW-BTNP",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "FCC RF Test Report",
  "Name": "FCC report",
  "CertName": "BTNP",
  "Country": "CURAÇAO",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4e4"
  },
  "ServiceCode": "DO-INDO",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "PHOTO",
  "CertName": "INDOTEL",
  "Country": "DOMINICAN REPUBLIC",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4f6"
  },
  "ServiceCode": "EC-ARCO",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Applicant info",
  "DocumentType": "Manufacture Information",
  "Name": "Manufacture information",
  "CertName": "ARCOTEL",
  "Country": "ECUADOR",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4f8"
  },
  "ServiceCode": "SV-SIGE",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "SIGET",
  "Country": "EL SALVADOR",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4fb"
  },
  "ServiceCode": "SV-SIGE",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "PHOTO",
  "CertName": "SIGET",
  "Country": "EL SALVADOR",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4fd"
  },
  "ServiceCode": "SV-SIGE",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "SIGET",
  "Country": "EL SALVADOR",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4fe"
  },
  "ServiceCode": "SV-SIGE",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "FCC RF Test Report",
  "Name": "FCC report",
  "CertName": "SIGET",
  "Country": "EL SALVADOR",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac51d"
  },
  "ServiceCode": "GN-ARPT",
  "Group": "Generic",
  "GroupDescription": "common",
  "DocumentCategory": "Reports",
  "DocumentType": "CB Safety Report and Certificate",
  "Name": "Safety report & cert",
  "CertName": "ARPT",
  "Country": "GUINEA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac520"
  },
  "ServiceCode": "GN-ARPT",
  "Group": "Generic",
  "GroupDescription": "common",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "ARPT",
  "Country": "GUINEA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3d8"
  },
  "ServiceCode": "GY-NATA",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "NATA",
  "Country": "GUYANA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac49d"
  },
  "ServiceCode": "BY-UEG9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "UEG",
  "Country": "BELARUS",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac39f"
  },
  "ServiceCode": "KM-ANTI",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Applicant info",
  "DocumentType": "Manufacture Information",
  "Name": "Manufacture information",
  "CertName": "ANTIC",
  "Country": "COMOROS",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac169"
  },
  "ServiceCode": "TH-NBTC",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "Sample photo",
  "CertName": "NBTC",
  "Country": "THAILAND",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac19c"
  },
  "ServiceCode": "KR-MSIP",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "Product Technical Specification",
  "CertName": "MSIP",
  "Country": "SOUTH KOREA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac19e"
  },
  "ServiceCode": "KR-MSIP",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Applicant info",
  "DocumentType": "Company Profile",
  "Name": "終端客戶的CEO姓名",
  "CertName": "MSIP",
  "Country": "SOUTH KOREA",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1cb"
  },
  "ServiceCode": "CN-CCC9",
  "Group": "Generic",
  "GroupDescription": "Panel PC",
  "DocumentCategory": "Reports",
  "DocumentType": "Safety Report",
  "Name": "Safety Report",
  "CertName": "CCC",
  "Country": "CHINA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac208"
  },
  "ServiceCode": "MX-IFET",
  "Group": "Generic",
  "GroupDescription": "Common Certification(NFC Server)",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "IFETEL",
  "Country": "MEXICO",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "The manual requirement",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac213"
  },
  "ServiceCode": "US-FCC9",
  "Group": "Supplemental",
  "GroupDescription": "modular approval",
  "DocumentCategory": "Reports",
  "DocumentType": "RF Test Report of Certified Module",
  "Name": "RF Test Report of Certified module     ",
  "CertName": "FCC",
  "Country": "UNITED STATES",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "If the equipment is module ",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac22e"
  },
  "ServiceCode": "BO-ATT9",
  "Group": "Generic",
  "GroupDescription": "Wireless LAN Interface",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "Product Technical Specification",
  "CertName": "ATT",
  "Country": "BOLIVIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac24e"
  },
  "ServiceCode": "JO-TRC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification(WLAN Device)",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "TRC",
  "Country": "JORDAN",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac278"
  },
  "ServiceCode": "IN-BIS9",
  "Group": "Supplemental",
  "GroupDescription": "Camera",
  "DocumentCategory": "Others",
  "DocumentType": "Others Documents",
  "Name": "GST certificate",
  "CertName": "BIS",
  "Country": "INDIA",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "SAFETY",
  "RemarkToClient": "Use client's AIR required docs",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2a5"
  },
  "ServiceCode": "SA-CITC",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Reports",
  "DocumentType": "SAR/MPE Test Reports",
  "Name": "SAR/MPE report",
  "CertName": "CST",
  "Country": "SAUDI ARABIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2e7"
  },
  "ServiceCode": "LB-TRA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "MoT",
  "Country": "LEBANON",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac33d"
  },
  "ServiceCode": "MG-CRC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "CRC",
  "Country": "MONGOLIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1b0"
  },
  "ServiceCode": "ZA-ICAS",
  "Group": "Supplemental",
  "GroupDescription": "Wireless (headphone/Portable device)",
  "DocumentCategory": "Reports",
  "DocumentType": "SAR/MPE Test Reports",
  "Name": "CE Health (SAR) Test reports ",
  "CertName": "ICASA",
  "Country": "SOUTH AFRICA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1cf"
  },
  "ServiceCode": "CN-CCC9",
  "Group": "Generic",
  "GroupDescription": "Panel PC",
  "DocumentCategory": "Technical files",
  "DocumentType": "Component Dimension",
  "Name": "Cable dimension",
  "CertName": "CCC",
  "Country": "CHINA",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "EMC;SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac229"
  },
  "ServiceCode": "CW-BTNP",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Application Form",
  "Name": "Application form Wireless Data connections",
  "CertName": "BTNP",
  "Country": "CURAÇAO",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac274"
  },
  "ServiceCode": "TW-NCC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Keyfobs)",
  "DocumentCategory": "Applicant info",
  "DocumentType": "Business Registration Certificate",
  "Name": "Applicant's cert of establishment",
  "CertName": "NCC",
  "Country": "TAIWAN",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "Applicant's cert of establishment (company business license)",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2b4"
  },
  "ServiceCode": "HK-OFCA",
  "Group": "Generic",
  "GroupDescription": "Common Certification (AP/ROUTER)",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "Photos",
  "CertName": "OFCA",
  "Country": "HONG KONG",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "EMC;WIRELESS;TELECOM",
  "RemarkToClient": "Photographs / product brochure showing the circuit layout, appearance of the equipment including front, rear, side views and brand name, model number, control buttons, switches and indicators, etc. (Please submit in a separated .pdf/.jpeg file) ",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2cc"
  },
  "ServiceCode": "OM-TRA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "SPEC",
  "CertName": "TRA",
  "Country": "OMAN",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac30d"
  },
  "ServiceCode": "CL-SUBT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "Photo",
  "CertName": "SUBTEL",
  "Country": "CHILE",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2f0"
  },
  "ServiceCode": "MA-ANRT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "ANRT",
  "Country": "MOROCCO",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac23c"
  },
  "ServiceCode": "ZA-ICAS",
  "Group": "Generic",
  "GroupDescription": "Common Certification(WLAN/WWAN)",
  "DocumentCategory": "Technical files",
  "DocumentType": "Block Diagram",
  "Name": "Block",
  "CertName": "ICASA",
  "Country": "SOUTH AFRICA",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "Model name should be mentioned in the Block.",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1e0"
  },
  "ServiceCode": "GQ-ORTE",
  "Group": "Generic",
  "GroupDescription": "Wireless (Field Computer)",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User's Manual (English)",
  "CertName": "ORTEL",
  "Country": "EQUATORIAL GUINEA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac27b"
  },
  "ServiceCode": "PK-PTA9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "Undertasking",
  "CertName": "PTA",
  "Country": "PAKISTAN",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "EMC;WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac180"
  },
  "ServiceCode": "BR-ANAT",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Applicant info",
  "DocumentType": "Local Representative Contact Details",
  "Name": "General information ",
  "CertName": "ANATEL",
  "Country": "BRAZIL",
  "ProjectType": "New",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "1. Manufacturer\n2. Brazilian applicant (local rep)",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1d9"
  },
  "ServiceCode": "BW-BTA9",
  "Group": "Generic",
  "GroupDescription": "Wireless (Field Computer)",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "Product External Photos",
  "CertName": "BTA",
  "Country": "BOTSWANA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac23b"
  },
  "ServiceCode": "AE-TRA9",
  "Group": "Supplemental",
  "GroupDescription": "WWAN Device",
  "DocumentCategory": "Product/Sample info",
  "DocumentType": "Type Approval Information Summary",
  "Name": "One Normal sample",
  "CertName": "TRA",
  "Country": "UNITED ARAB EMIRATES",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "A commercial box and full set of accessories are needed. The IMEI No. setting in the sample should be the same as the one in the GSMA letter and IMEI letter.",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac27d"
  },
  "ServiceCode": "PK-PTA9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Reports",
  "DocumentType": "CB Safety Report and Certificate",
  "Name": "CB report & cert",
  "CertName": "PTA",
  "Country": "PAKISTAN",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2d8"
  },
  "ServiceCode": "VE-CONA",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "CONATEL",
  "Country": "VENEZUELA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac320"
  },
  "ServiceCode": "AM-PSRC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CB Safety Report and Certificate",
  "Name": "CB/LVD report",
  "CertName": "PSRC",
  "Country": "ARMENIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac341"
  },
  "ServiceCode": "MG-CRC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "Safety Report",
  "Name": "Safety report",
  "CertName": "CRC",
  "Country": "MONGOLIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac34b"
  },
  "ServiceCode": "BJ-ARCE",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE EMC Test Reports",
  "Name": "EMC report",
  "CertName": "ARCEP",
  "Country": "BENIN",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac34c"
  },
  "ServiceCode": "BJ-ARCE",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE SAR/MPE Test Reports",
  "Name": "SAR/MPE report",
  "CertName": "ARCEP",
  "Country": "BENIN",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac357"
  },
  "ServiceCode": "DZ-ARPC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "ARPCE",
  "Country": "ALGERIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac399"
  },
  "ServiceCode": "KM-ANTI",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "ANTIC",
  "Country": "COMOROS",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3a5"
  },
  "ServiceCode": "CI-ARTC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE EMC Test Reports",
  "Name": "EMC report",
  "CertName": "ARTCI",
  "Country": "COTE D'IOVIRE(IOVRY COAST)",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3fa"
  },
  "ServiceCode": "MG-ARTE",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "ARTEC",
  "Country": "MADAGASCAR",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac43c"
  },
  "ServiceCode": "RW-RURU",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "RURU",
  "Country": "RWANDA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac452"
  },
  "ServiceCode": "SL-NATC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "NATCOM",
  "Country": "SIERRA LEONE",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac468"
  },
  "ServiceCode": "TN-CERT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CB Safety Report and Certificate",
  "Name": "CB/LVD report & Cert",
  "CertName": "CERT",
  "Country": "TUNISIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac474"
  },
  "ServiceCode": "UG-UCC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Technical files",
  "DocumentType": "Circuit Diagram",
  "Name": "CIRCUIT",
  "CertName": "UCC",
  "Country": "UGANDA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4ca"
  },
  "ServiceCode": "KH-ISC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "FCC Grant (ID)",
  "Name": "FCC ID",
  "CertName": "ISC",
  "Country": "CAMBODIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4df"
  },
  "ServiceCode": "DM-NTRC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "NTRC",
  "Country": "DOMINICA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac385"
  },
  "ServiceCode": "BI-ARCT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "ARCT",
  "Country": "BURUNDI",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3c1"
  },
  "ServiceCode": "GM-PURA",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "Product photo",
  "CertName": "PURA",
  "Country": "GAMBIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac456"
  },
  "ServiceCode": "SL-NATC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "NATCOM",
  "Country": "SIERRA LEONE",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac491"
  },
  "ServiceCode": "AR-ENAC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "PHOTO",
  "CertName": "ENACOM",
  "Country": "ARGENTINA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4da"
  },
  "ServiceCode": "CW-BTNP",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "FCC Grant (ID)",
  "Name": "FCC ID",
  "CertName": "BTNP",
  "Country": "CURAÇAO",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3f6"
  },
  "ServiceCode": "LY-GTA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "GTA",
  "Country": "LIBYA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac496"
  },
  "ServiceCode": "BB-UNIT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "TU",
  "Country": "BARBADOS",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac39e"
  },
  "ServiceCode": "KM-ANTI",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "ANTIC",
  "Country": "COMOROS",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3bd"
  },
  "ServiceCode": "GA-ARCE",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "ARCEP",
  "Country": "GABON",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4a2"
  },
  "ServiceCode": "BY-UEG9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Others",
  "DocumentType": "Others Documents",
  "Name": "HS Code",
  "CertName": "UEG",
  "Country": "BELARUS",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4b8"
  },
  "ServiceCode": "BN-AITI",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "SAR/MPE Test Reports",
  "Name": "SAR/MPE report",
  "CertName": "AITI",
  "Country": "BRUNEI DARUSSALAM",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4ba"
  },
  "ServiceCode": "BN-AITI",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "AITI",
  "Country": "BRUNEI DARUSSALAM",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4f5"
  },
  "ServiceCode": "EC-ARCO",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Other Applicant Information",
  "Name": "Selling price of product",
  "CertName": "ARCOTEL",
  "Country": "ECUADOR",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1af"
  },
  "ServiceCode": "ZA-ICAS",
  "Group": "Generic",
  "GroupDescription": "Common Certification(WLAN/WWAN)",
  "DocumentCategory": "Reports",
  "DocumentType": "Safety Report",
  "Name": "Safety Test reports & cert",
  "CertName": "ICASA",
  "Country": "SOUTH AFRICA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "Kindly provide us the Safety Test reports as stated on the DoC.",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1e6"
  },
  "ServiceCode": "GQ-ORTE",
  "Group": "Generic",
  "GroupDescription": "Wireless (Field Computer)",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF Test report stated in DoC",
  "CertName": "ORTEL",
  "Country": "EQUATORIAL GUINEA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac337"
  },
  "ServiceCode": "CF-ART9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "ART",
  "Country": "CENTRAL AFRICAN REPUBLIC",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac202"
  },
  "ServiceCode": "MX-IFET",
  "Group": "Generic",
  "GroupDescription": "Common Certification(NFC Server)",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product Internal Photos",
  "Name": "Product Internal Photo",
  "CertName": "IFETEL",
  "Country": "MEXICO",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac193"
  },
  "ServiceCode": "MY-MCMC",
  "Group": "Generic",
  "GroupDescription": "Common Certification(BT Speaker)",
  "DocumentCategory": "Applicant info",
  "DocumentType": "Trademark Certificate",
  "Name": "Trademark certificate",
  "CertName": "SIRIM(MCMC)",
  "Country": "MALAYSIA",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1d5"
  },
  "ServiceCode": "BW-BTA9",
  "Group": "Generic",
  "GroupDescription": "Wireless (Field Computer)",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DoC",
  "CertName": "BTA",
  "Country": "BOTSWANA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1fd"
  },
  "ServiceCode": "TZ-TCRA",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Reports",
  "DocumentType": "CE SAR/MPE Test Reports",
  "Name": "CE SAR/MPE Test Reports stated in DoC",
  "CertName": "TCRA",
  "Country": "TANZANIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac234"
  },
  "ServiceCode": "AE-TRA9",
  "Group": "Generic",
  "GroupDescription": "WLAN Device",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User's Manual",
  "CertName": "TRA",
  "Country": "UNITED ARAB EMIRATES",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "model name should be mentioned in the user manual",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac263"
  },
  "ServiceCode": "BR-ANAT",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Others",
  "DocumentType": "Others Documents",
  "Name": "CNPJ",
  "CertName": "ANATEL",
  "Country": "BRAZIL",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac275"
  },
  "ServiceCode": "TW-NCC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Keyfobs)",
  "DocumentCategory": "Applicant info",
  "DocumentType": "Manufacture Information",
  "Name": "Manufacturer's Certificate of Competence or Closure (ISO 9001 cert)",
  "CertName": "NCC",
  "Country": "TAIWAN",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "Manufacturer's Certificate of Competence or Closure (ISO 9001 cert)",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2a2"
  },
  "ServiceCode": "SA-CITC",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "Brochure",
  "CertName": "CST",
  "Country": "SAUDI ARABIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2bb"
  },
  "ServiceCode": "SY-SYTR",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "DoC",
  "CertName": "SYTRA",
  "Country": "SYRIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2e4"
  },
  "ServiceCode": "LB-TRA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE EMC Test Reports",
  "Name": "CE EMC report",
  "CertName": "MoT",
  "Country": "LEBANON",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2fa"
  },
  "ServiceCode": "CG-ARPT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "ARPTC",
  "Country": "CONGO",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac302"
  },
  "ServiceCode": "CO-CRC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "CRC",
  "Country": "COLOMBIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac32e"
  },
  "ServiceCode": "PZ-ASEP",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "ASEP",
  "Country": "PANAMA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac14b"
  },
  "ServiceCode": "TW-BSMI",
  "Group": "Generic",
  "GroupDescription": "BSMI RPC Required Documents",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Application Form",
  "Name": "New application form ",
  "CertName": "BSMI",
  "Country": "TAIWAN",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "EMC;SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac195"
  },
  "ServiceCode": "TW-NCC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Keyfobs)",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "Technical SPEC",
  "CertName": "NCC",
  "Country": "TAIWAN",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "需含 天線規格書(有天線廠牌/型號/增益值)\n",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1cc"
  },
  "ServiceCode": "CN-CCC9",
  "Group": "Generic",
  "GroupDescription": "Panel PC",
  "DocumentCategory": "Technical files",
  "DocumentType": "Component Dimension",
  "Name": "Dimension for Mount kits and VESA mounting",
  "CertName": "CCC",
  "Country": "CHINA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1db"
  },
  "ServiceCode": "BW-BTA9",
  "Group": "Generic",
  "GroupDescription": "Wireless (Field Computer)",
  "DocumentCategory": "Reports",
  "DocumentType": "CE EMC Test Reports",
  "Name": "CE EMC Reports stated in the DoC",
  "CertName": "BTA",
  "Country": "BOTSWANA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac203"
  },
  "ServiceCode": "MX-IFET",
  "Group": "Generic",
  "GroupDescription": "Common Certification(NFC Server)",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "Product External Photo",
  "CertName": "IFETEL",
  "Country": "MEXICO",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac216"
  },
  "ServiceCode": "US-FCC9",
  "Group": "Supplemental",
  "GroupDescription": "Portable Device",
  "DocumentCategory": "Reports",
  "DocumentType": "SAR/MPE Test Reports",
  "Name": "RF Exposure -SAR Report",
  "CertName": "FCC",
  "Country": "UNITED STATES",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "Portable device for RF Exposure Requirements ",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac250"
  },
  "ServiceCode": "JO-TRC9",
  "Group": "Supplemental",
  "GroupDescription": "WWAN Function",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Others",
  "Name": "Sample",
  "CertName": "TRC",
  "Country": "JORDAN",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "A normal sample with IMEI no.",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac27c"
  },
  "ServiceCode": "PK-PTA9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "PTA",
  "Country": "PAKISTAN",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2d4"
  },
  "ServiceCode": "BH-TRA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "TRA",
  "Country": "BAHRAIN",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2eb"
  },
  "ServiceCode": "MA-ANRT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CB Safety Report and Certificate",
  "Name": "CB/LVD report & Cert",
  "CertName": "ANRT",
  "Country": "MOROCCO",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac30a"
  },
  "ServiceCode": "CL-SUBT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "SUBTEL",
  "Country": "CHILE",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac317"
  },
  "ServiceCode": "CM-ART9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "ART",
  "Country": "CAMEROON",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac242"
  },
  "ServiceCode": "IL-MOC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Reports",
  "DocumentType": "CE EMC Test Reports",
  "Name": "CE EMC report",
  "CertName": "MOC",
  "Country": "ISRAEL",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "EMC report or CE EMC report is ok",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac258"
  },
  "ServiceCode": "KW-CITR",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Wireless)",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "Product Technical Specification",
  "CertName": "CITRA",
  "Country": "KUWAIT",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac299"
  },
  "ServiceCode": "RS-RATE",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "RATEL",
  "Country": "SERBIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2c4"
  },
  "ServiceCode": "SY-SYTR",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "SYTRA",
  "Country": "SYRIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2dd"
  },
  "ServiceCode": "VE-CONA",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE EMC Test Reports",
  "Name": "EMC report",
  "CertName": "CONATEL",
  "Country": "VENEZUELA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac30f"
  },
  "ServiceCode": "CL-SUBT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "SUBTEL",
  "Country": "CHILE",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac311"
  },
  "ServiceCode": "CL-SUBT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "FCC Grant (ID)",
  "Name": "FCC ID",
  "CertName": "SUBTEL",
  "Country": "CHILE",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3dd"
  },
  "ServiceCode": "KE-CCK9",
  "Group": "Generic",
  "GroupDescription": "B",
  "DocumentCategory": "Others",
  "DocumentType": "Others Documents",
  "Name": "GSMA letter",
  "CertName": "CCK",
  "Country": "KENYA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4f1"
  },
  "ServiceCode": "EC-ARCO",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE SAR/MPE Test Reports",
  "Name": "SAR/MPE report",
  "CertName": "ARCOTEL",
  "Country": "ECUADOR",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac351"
  },
  "ServiceCode": "TD-ARCE",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "ARCEP",
  "Country": "CHAD",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac393"
  },
  "ServiceCode": "BF-ARTE",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE EMC Test Reports",
  "Name": "EMC report",
  "CertName": "ARTEL",
  "Country": "BURKINA FASO",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3f2"
  },
  "ServiceCode": "LR-LTA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "FCC Grant (ID)",
  "Name": "FCC ID",
  "CertName": "LTA",
  "Country": "LIBERIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac425"
  },
  "ServiceCode": "NA-NCC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE EMC Test Reports",
  "Name": "EMC report",
  "CertName": "CRAN",
  "Country": "NAMIBIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac35c"
  },
  "ServiceCode": "DZ-ARPC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE SAR/MPE Test Reports",
  "Name": "SAR/MPE report",
  "CertName": "ARPCE",
  "Country": "ALGERIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac38c"
  },
  "ServiceCode": "CV-ANAC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "FCC RF Test Report",
  "Name": "FCC RF report",
  "CertName": "ANAC",
  "Country": "CAPE VERDE",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3b6"
  },
  "ServiceCode": "GA-ARCE",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "ARCEP",
  "Country": "GABON",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3e3"
  },
  "ServiceCode": "LS-LCA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "LCA",
  "Country": "LESOTHO",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3e5"
  },
  "ServiceCode": "LS-LCA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "LCA",
  "Country": "LESOTHO",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac46d"
  },
  "ServiceCode": "UG-UCC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "UCC",
  "Country": "UGANDA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac485"
  },
  "ServiceCode": "AI-PUC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "FCC Grant (ID)",
  "Name": "FCC ID",
  "CertName": "PUC",
  "Country": "ANGUILLA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac512"
  },
  "ServiceCode": "GD-NTRC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "FCC Grant (ID)",
  "Name": "FCC ID",
  "CertName": "NTRC",
  "Country": "GRENADA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac529"
  },
  "ServiceCode": "HN-CONA",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "CONATEL",
  "Country": "HONDURAS",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3fb"
  },
  "ServiceCode": "MG-ARTE",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Other Applicant Information",
  "Name": "Serial number",
  "CertName": "ARTEC",
  "Country": "MADAGASCAR",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac358"
  },
  "ServiceCode": "DZ-ARPC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "ARPCE",
  "Country": "ALGERIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac382"
  },
  "ServiceCode": "BI-ARCT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "ARCT",
  "Country": "BURUNDI",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac412"
  },
  "ServiceCode": "MU-ICTA",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF REPORT",
  "CertName": "ICTA",
  "Country": "MAURITIUS",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac42a"
  },
  "ServiceCode": "NE-ARM9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Technical files",
  "DocumentType": "Block Diagram",
  "Name": "BLOCK",
  "CertName": "ARM",
  "Country": "NIGER",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac448"
  },
  "ServiceCode": "SN-ARTP",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "ARTP",
  "Country": "SENEGAL",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac449"
  },
  "ServiceCode": "SN-ARTP",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "ARTP",
  "Country": "SENEGAL",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac495"
  },
  "ServiceCode": "AR-ENAC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Others",
  "DocumentType": "Others Documents",
  "Name": "TEST SOP",
  "CertName": "ENACOM",
  "Country": "ARGENTINA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac498"
  },
  "ServiceCode": "BB-UNIT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "TU",
  "Country": "BARBADOS",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac505"
  },
  "ServiceCode": "MY-SIRI",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Applicant info",
  "DocumentType": "Local Representative Contact Details",
  "Name": "Local rep contact details",
  "CertName": "SIRIM(ST)",
  "Country": "MALAYSIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac510"
  },
  "ServiceCode": "GD-NTRC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "NTRC",
  "Country": "GRENADA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac525"
  },
  "ServiceCode": "HT-CONA",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "CONATEL",
  "Country": "HAITI",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3bb"
  },
  "ServiceCode": "GA-ARCE",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE EMC Test Reports",
  "Name": "CE EMC report ",
  "CertName": "ARCEP",
  "Country": "GABON",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3cc"
  },
  "ServiceCode": "GH-NCA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CB Safety Report and Certificate",
  "Name": "CB/LVD report & Cert",
  "CertName": "NCA",
  "Country": "GHANA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac154"
  },
  "ServiceCode": "EX-EAEU",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "Product Technical Specification",
  "CertName": "EAEU",
  "Country": "RUSSIAN FEDERATION",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac18d"
  },
  "ServiceCode": "MY-MCMC",
  "Group": "Generic",
  "GroupDescription": "Common Certification(BT Speaker)",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product Internal Photos",
  "Name": "Product Internal photo (with label)",
  "CertName": "SIRIM(MCMC)",
  "Country": "MALAYSIA",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac191"
  },
  "ServiceCode": "MY-MCMC",
  "Group": "Generic",
  "GroupDescription": "Common Certification(BT Speaker)",
  "DocumentCategory": "Reports",
  "DocumentType": "RF Test Report (and cert if any)",
  "Name": "CE RF test report",
  "CertName": "SIRIM(MCMC)",
  "Country": "MALAYSIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1ca"
  },
  "ServiceCode": "CN-CCC9",
  "Group": "Generic",
  "GroupDescription": "Panel PC",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "Safety Certificate for Power Adapter",
  "Name": "Power spply cert and report",
  "CertName": "CCC",
  "Country": "CHINA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac20f"
  },
  "ServiceCode": "US-FCC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Confidentiality Instructions",
  "Name": "FCC Short-Term Confidentiality Request Letter ",
  "CertName": "FCC",
  "Country": "UNITED STATES",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "Confidential documents:\n1. External Photos\n2. Test Setup Photos\n3. User’s Manual\n4. Internal Photos\nDate of confidential (total :180 days)",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac210"
  },
  "ServiceCode": "US-FCC9",
  "Group": "Supplemental",
  "GroupDescription": "UNII Device",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Declaration Letters",
  "Name": "DFS declaration letter",
  "CertName": "FCC",
  "Country": "UNITED STATES",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "1. For DFS client+Master device (w/ 5600-5650)\n2. For DFS client+Master device (w/o 5600-5650)\n3.For DFS client device (w/ 5600-5650)\n4.For DFS client device (w/o 5600-5650)\n5. For DFS Master device ",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac230"
  },
  "ServiceCode": "BO-ATT9",
  "Group": "Generic",
  "GroupDescription": "Wireless LAN Interface",
  "DocumentCategory": "Reports",
  "DocumentType": "SAR/MPE Test Reports",
  "Name": "SAR/MPE Test Reports",
  "CertName": "ATT",
  "Country": "BOLIVIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac246"
  },
  "ServiceCode": "IL-MOC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Reports",
  "DocumentType": "CE SAR/MPE Test Reports",
  "Name": "CE SAR/MPE report",
  "CertName": "MOC",
  "Country": "ISRAEL",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac26c"
  },
  "ServiceCode": "IN-WPC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Wireless Server)",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "WPC",
  "Country": "INDIA",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "User manual",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2a0"
  },
  "ServiceCode": "SA-CITC",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "CST",
  "Country": "SAUDI ARABIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2a4"
  },
  "ServiceCode": "SA-CITC",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "CST",
  "Country": "SAUDI ARABIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac305"
  },
  "ServiceCode": "CO-CRC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "CRC",
  "Country": "COLOMBIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac15c"
  },
  "ServiceCode": "TH-TISI",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User Manual",
  "CertName": "TISI",
  "Country": "THAILAND",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac184"
  },
  "ServiceCode": "BR-ANAT",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Technical files",
  "DocumentType": "Circuit Diagram",
  "Name": "Electrical Schematics-Circuit Diagram",
  "CertName": "ANATEL",
  "Country": "BRAZIL",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "if client has confidentiality concerns we can prepare one letter to be signed to waive provide the schematics",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1dd"
  },
  "ServiceCode": "GQ-ORTE",
  "Group": "Generic",
  "GroupDescription": "Wireless (Field Computer)",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Local Representative Letter of Attestation",
  "Name": "LoA",
  "CertName": "ORTEL",
  "Country": "EQUATORIAL GUINEA",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac25a"
  },
  "ServiceCode": "KW-CITR",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Wireless)",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Declaration of Modular Report for End Product",
  "Name": "Declaration of modular report for end product",
  "CertName": "CITRA",
  "Country": "KUWAIT",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac25b"
  },
  "ServiceCode": "IL-SII9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Reports",
  "DocumentType": "CB Safety Report and Certificate",
  "Name": "CB report & cert",
  "CertName": "SII",
  "Country": "ISRAEL",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "",
  "RemarkToClient": "CB report 的製造商必須和 EMC report 的申請者是同一家廠商",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac269"
  },
  "ServiceCode": "IN-WPC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Wireless Server)",
  "DocumentCategory": "Reports",
  "DocumentType": "CE EMC Test Reports",
  "Name": "CE report (EMC/RF/Safety) with CoC",
  "CertName": "WPC",
  "Country": "INDIA",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "CE report (EMC/RF/Safety) with CoC",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac325"
  },
  "ServiceCode": "PL-MTIT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "MTIT",
  "Country": "PALESTINE",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac32b"
  },
  "ServiceCode": "PL-MTIT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "MTIT",
  "Country": "PALESTINE",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac33b"
  },
  "ServiceCode": "MG-CRC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "CRC",
  "Country": "MONGOLIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac165"
  },
  "ServiceCode": "TH-TISI",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Factory audit",
  "DocumentType": "Testing Equipment list",
  "Name": "Testing Equipment ",
  "CertName": "TISI",
  "Country": "THAILAND",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1a2"
  },
  "ServiceCode": "SG-IMDA",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Labeling",
  "DocumentType": "Label Sample & Location Drawing",
  "Name": "Label",
  "CertName": "IMDA",
  "Country": "SINGAPORE",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac17a"
  },
  "ServiceCode": "EG-NTRA",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "FCC Grant (ID)",
  "Name": "VoC Certificate from an NTRA accredited Testing Lab (only for ChineseTesting Labs)",
  "CertName": "NTRA",
  "Country": "EGYPT",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "from partner Soft Concept Africa",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1ac"
  },
  "ServiceCode": "ZA-ICAS",
  "Group": "Generic",
  "GroupDescription": "Common Certification(WLAN/WWAN)",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Local Representative Letter of Attestation",
  "Name": "LoA",
  "CertName": "ICASA",
  "Country": "SOUTH AFRICA",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1bc"
  },
  "ServiceCode": "IN-BIS9",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Earbuds with Li-ion Battery)",
  "DocumentCategory": "Technical files",
  "DocumentType": "CDF/CCL",
  "Name": "CDF",
  "CertName": "BIS",
  "Country": "INDIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2bf"
  },
  "ServiceCode": "SY-SYTR",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "Operating Instructions",
  "CertName": "SYTRA",
  "Country": "SYRIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2e9"
  },
  "ServiceCode": "MA-ANRT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "ANRT",
  "Country": "MOROCCO",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac309"
  },
  "ServiceCode": "CL-SUBT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Technical files",
  "DocumentType": "Block Diagram",
  "Name": "BLOCK",
  "CertName": "SUBTEL",
  "Country": "CHILE",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4f3"
  },
  "ServiceCode": "EC-ARCO",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "FCC RF Test Report",
  "Name": "FCC report",
  "CertName": "ARCOTEL",
  "Country": "ECUADOR",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac34f"
  },
  "ServiceCode": "TD-ARCE",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "ARCEP",
  "Country": "CHAD",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac364"
  },
  "ServiceCode": "AO-INAC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "INACOM",
  "Country": "ANGOLA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3cd"
  },
  "ServiceCode": "GH-NCA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "FCC RF Test Report",
  "Name": "FCC report",
  "CertName": "NCA",
  "Country": "GHANA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac43a"
  },
  "ServiceCode": "NG-NCC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "NCC",
  "Country": "NIGERIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac450"
  },
  "ServiceCode": "SC-MISD",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "FCC RF Test Report",
  "Name": "FCC report",
  "CertName": "MISD",
  "Country": "SEYCHELLES",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac460"
  },
  "ServiceCode": "TG-ARTP",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "Product photo",
  "CertName": "ART&P",
  "Country": "TOGO",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac46b"
  },
  "ServiceCode": "UG-UCC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "UCC",
  "Country": "UGANDA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4a3"
  },
  "ServiceCode": "BY-UEG9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (Local)",
  "Name": "Russian user manual",
  "CertName": "UEG",
  "Country": "BELARUS",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4b4"
  },
  "ServiceCode": "BN-AITI",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "AITI",
  "Country": "BRUNEI DARUSSALAM",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4c4"
  },
  "ServiceCode": "KH-ISC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "ISC",
  "Country": "CAMBODIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4c9"
  },
  "ServiceCode": "KH-ISC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "FCC RF Test Report",
  "Name": "FCC report",
  "CertName": "ISC",
  "Country": "CAMBODIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4cf"
  },
  "ServiceCode": "CR-SUTE",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "SUTEL",
  "Country": "COSTA RICA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4e7"
  },
  "ServiceCode": "DO-INDO",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "FCC RF Test Report",
  "Name": "FCC report",
  "CertName": "INDOTEL",
  "Country": "DOMINICAN REPUBLIC",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4f7"
  },
  "ServiceCode": "EC-ARCO",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Others",
  "DocumentType": "Others Documents",
  "Name": "TEST SOP",
  "CertName": "ARCOTEL",
  "Country": "ECUADOR",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3b0"
  },
  "ServiceCode": "DJ-MCCP",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Applicant info",
  "DocumentType": "Manufacture Information",
  "Name": "Manufacture information",
  "CertName": "MCCPT",
  "Country": "DJIBOUTI",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac427"
  },
  "ServiceCode": "NE-ARM9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "ARM",
  "Country": "NIGER",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac494"
  },
  "ServiceCode": "AR-ENAC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "FCC Grant (ID)",
  "Name": "FCC ID",
  "CertName": "ENACOM",
  "Country": "ARGENTINA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4bd"
  },
  "ServiceCode": "BN-AITI",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Applicant info",
  "DocumentType": "Manufacture Information",
  "Name": "Manufacture contact information",
  "CertName": "AITI",
  "Country": "BRUNEI DARUSSALAM",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4d2"
  },
  "ServiceCode": "CR-SUTE",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "FCC Grant (ID)",
  "Name": "FCC ID",
  "CertName": "SUTEL",
  "Country": "COSTA RICA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4d3"
  },
  "ServiceCode": "CW-BTNP",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "BTNP",
  "Country": "CURAÇAO",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4e8"
  },
  "ServiceCode": "DO-INDO",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "FCC Grant (ID)",
  "Name": "FCC ID",
  "CertName": "INDOTEL",
  "Country": "DOMINICAN REPUBLIC",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4e9"
  },
  "ServiceCode": "EC-ARCO",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Application Form",
  "Name": "Application form",
  "CertName": "ARCOTEL",
  "Country": "ECUADOR",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4ed"
  },
  "ServiceCode": "EC-ARCO",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Others",
  "DocumentType": "Others Documents",
  "Name": "GSMA letter",
  "CertName": "ARCOTEL",
  "Country": "ECUADOR",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac50d"
  },
  "ServiceCode": "GD-NTRC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "NTRC",
  "Country": "GRENADA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac434"
  },
  "ServiceCode": "NG-NCC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "USER MANUAL",
  "CertName": "NCC",
  "Country": "NIGERIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac35d"
  },
  "ServiceCode": "DZ-ARPC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE-Notify Body Certificate/Expert Opinion",
  "Name": "NB Cert",
  "CertName": "ARPCE",
  "Country": "ALGERIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3e6"
  },
  "ServiceCode": "LS-LCA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE-Notify Body Certificate/Expert Opinion",
  "Name": "NB cert",
  "CertName": "LCA",
  "Country": "LESOTHO",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac415"
  },
  "ServiceCode": "MU-ICTA",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "SAR/MPE Test Reports",
  "Name": "SAR/MPE report",
  "CertName": "ICTA",
  "Country": "MAURITIUS",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac430"
  },
  "ServiceCode": "NE-ARM9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "ARM",
  "Country": "NIGER",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4c8"
  },
  "ServiceCode": "KH-ISC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "ISC",
  "Country": "CAMBODIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4dd"
  },
  "ServiceCode": "DM-NTRC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "NTRC",
  "Country": "DOMINICA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4e3"
  },
  "ServiceCode": "DO-INDO",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "INDOTEL",
  "Country": "DOMINICAN REPUBLIC",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3ee"
  },
  "ServiceCode": "LR-LTA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "LTA",
  "Country": "LIBERIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac15d"
  },
  "ServiceCode": "TH-TISI",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "Product SPEC",
  "CertName": "TISI",
  "Country": "THAILAND",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac26f"
  },
  "ServiceCode": "TW-NCC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Keyfobs)",
  "DocumentCategory": "Technical files",
  "DocumentType": "Antenna Specification",
  "Name": "Antenna spec",
  "CertName": "NCC",
  "Country": "TAIWAN",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "Antenna spec should include brand name, model name, grant, ...",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac14d"
  },
  "ServiceCode": "TW-BSMI",
  "Group": "Generic",
  "GroupDescription": "BSMI RPC Required Documents",
  "DocumentCategory": "Applicant info",
  "DocumentType": "Local Representative Contact Details",
  "Name": "Local Representative details-當地代理商宣告信\n",
  "CertName": "BSMI",
  "Country": "TAIWAN",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "EMC;SAFETY",
  "RemarkToClient": "當地代理商宣告信",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac153"
  },
  "ServiceCode": "EX-EAEU",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Reports",
  "DocumentType": "CE EMC Test Reports",
  "Name": "CE cert.and reports, ",
  "CertName": "EAEU",
  "Country": "RUSSIAN FEDERATION",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac18e"
  },
  "ServiceCode": "MY-MCMC",
  "Group": "Generic",
  "GroupDescription": "Common Certification(BT Speaker)",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "Product photo (with label)",
  "CertName": "SIRIM(MCMC)",
  "Country": "MALAYSIA",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac18f"
  },
  "ServiceCode": "MY-MCMC",
  "Group": "Generic",
  "GroupDescription": "Common Certification(BT Speaker)",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User Manual",
  "CertName": "SIRIM(MCMC)",
  "Country": "MALAYSIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1fe"
  },
  "ServiceCode": "TZ-TCRA",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Reports",
  "DocumentType": "Safety Report",
  "Name": "Safety Report stated in DoC",
  "CertName": "TCRA",
  "Country": "TANZANIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac248"
  },
  "ServiceCode": "JO-TRC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification(WLAN Device)",
  "DocumentCategory": "Reports",
  "DocumentType": "CB Safety Report and Certificate",
  "Name": "Safety report & cert",
  "CertName": "TRC",
  "Country": "JORDAN",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "CB or LVD report is ok",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac24f"
  },
  "ServiceCode": "JO-TRC9",
  "Group": "Supplemental",
  "GroupDescription": "WWAN Function",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "TAC (GSMA) Letter",
  "Name": "GSMA letter",
  "CertName": "TRC",
  "Country": "JORDAN",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac264"
  },
  "ServiceCode": "BR-ANAT",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Others",
  "DocumentType": "Others Documents",
  "Name": "Social contract cards",
  "CertName": "ANATEL",
  "Country": "BRAZIL",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2ce"
  },
  "ServiceCode": "OM-TRA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Applicant info",
  "DocumentType": "Local Representative Contact Details",
  "Name": "local rep",
  "CertName": "TRA",
  "Country": "OMAN",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac15b"
  },
  "ServiceCode": "TH-TISI",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Labeling",
  "DocumentType": "Label Sample & Location Drawing",
  "Name": "Label drawing",
  "CertName": "TISI",
  "Country": "THAILAND",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac171"
  },
  "ServiceCode": "PH-NTC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Authorization letter",
  "Name": "NTC Authorization letter",
  "CertName": "NTC",
  "Country": "PHILIPPINES",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "Local rep authorized Glodacert",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac181"
  },
  "ServiceCode": "BR-ANAT",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Technical files",
  "DocumentType": "Block Diagram",
  "Name": "Electrical  Schematics-Block Diagram",
  "CertName": "ANATEL",
  "Country": "BRAZIL",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1ea"
  },
  "ServiceCode": "MR-ARE9",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Wireless Computer)",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Local Representative Letter of Attestation",
  "Name": "LoA",
  "CertName": "ARE",
  "Country": "MAURITANIA",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac20e"
  },
  "ServiceCode": "US-FCC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Confidentiality Instructions",
  "Name": "Confidentiality (long-term)",
  "CertName": "FCC",
  "Country": "UNITED STATES",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "Permanent Confidentiality Request",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac21e"
  },
  "ServiceCode": "US-FCC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Labeling",
  "DocumentType": "Label Sample & Location Drawing",
  "Name": "Label drawing",
  "CertName": "FCC",
  "Country": "UNITED STATES",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "Shall have FCC ID.",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac22b"
  },
  "ServiceCode": "BO-ATT9",
  "Group": "Generic",
  "GroupDescription": "Wireless LAN Interface",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "Product External Photos",
  "CertName": "ATT",
  "Country": "BOLIVIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac29a"
  },
  "ServiceCode": "RS-RATE",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Declaration of Modular Report for End Product",
  "Name": "Module declaration",
  "CertName": "RATEL",
  "Country": "SERBIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2ed"
  },
  "ServiceCode": "MA-ANRT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "SAR/MPE Test Reports",
  "Name": "SAR/MPE report",
  "CertName": "ANRT",
  "Country": "MOROCCO",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac306"
  },
  "ServiceCode": "CO-CRC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "FCC Grant (ID)",
  "Name": "FCC ID",
  "CertName": "CRC",
  "Country": "COLOMBIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac310"
  },
  "ServiceCode": "CL-SUBT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "FCC RF Test Report",
  "Name": "FCC RF Report",
  "CertName": "SUBTEL",
  "Country": "CHILE",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac326"
  },
  "ServiceCode": "PL-MTIT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "MTIT",
  "Country": "PALESTINE",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac328"
  },
  "ServiceCode": "PL-MTIT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CB Safety Report and Certificate",
  "Name": "CB/LVD report",
  "CertName": "MTIT",
  "Country": "PALESTINE",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2b7"
  },
  "ServiceCode": "IL-MEPS",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "Energy Efficiency Report",
  "Name": "EE report",
  "CertName": "MEPS",
  "Country": "ISRAEL",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "ENERGY EFFICIENCY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac308"
  },
  "ServiceCode": "CL-SUBT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "SUBTEL",
  "Country": "CHILE",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac14f"
  },
  "ServiceCode": "TW-BSMI",
  "Group": "Generic",
  "GroupDescription": "BSMI RPC Required Documents",
  "DocumentCategory": "Labeling",
  "DocumentType": "Label Sample & Location Drawing",
  "Name": "Label Drawing &甲類警語",
  "CertName": "BSMI",
  "Country": "TAIWAN",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "EMC;SAFETY",
  "RemarkToClient": "For Class A ",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac217"
  },
  "ServiceCode": "US-FCC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Reports",
  "DocumentType": "FCC SAR/MPE Test Reports",
  "Name": "RF Exposure accessment report ",
  "CertName": "FCC",
  "Country": "UNITED STATES",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "For RF Exposure Requirements",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac227"
  },
  "ServiceCode": "EG-NTRA",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "Product Technical Specification",
  "CertName": "NTRA",
  "Country": "EGYPT",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "Data sheet of equipment",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac26b"
  },
  "ServiceCode": "IN-WPC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Wireless Server)",
  "DocumentCategory": "Reports",
  "DocumentType": "Safety Report",
  "Name": "CE report (EMC/RF/Safety) with CoC",
  "CertName": "WPC",
  "Country": "INDIA",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "CE report (EMC/RF/Safety) with CoC",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac29d"
  },
  "ServiceCode": "SA-CITC",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "CST",
  "Country": "SAUDI ARABIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2b2"
  },
  "ServiceCode": "HK-OFCA",
  "Group": "Generic",
  "GroupDescription": "Common Certification (AP/ROUTER)",
  "DocumentCategory": "Reports",
  "DocumentType": "RF Test Report (and cert if any)",
  "Name": "RF and SAR test report(s) with ISO 17025 accreditation logo ",
  "CertName": "OFCA",
  "Country": "HONG KONG",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "EMC;WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac30e"
  },
  "ServiceCode": "CL-SUBT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "RF report",
  "CertName": "SUBTEL",
  "Country": "CHILE",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac314"
  },
  "ServiceCode": "CM-ART9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "ART",
  "Country": "CAMEROON",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac32a"
  },
  "ServiceCode": "PL-MTIT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "SAR/MPE Test Reports",
  "Name": "SAR/MPE report",
  "CertName": "MTIT",
  "Country": "PALESTINE",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac480"
  },
  "ServiceCode": "AI-PUC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "PUC",
  "Country": "ANGUILLA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4d8"
  },
  "ServiceCode": "CW-BTNP",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "BTNP",
  "Country": "CURAÇAO",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac391"
  },
  "ServiceCode": "BF-ARTE",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "Product photo",
  "CertName": "ARTEL",
  "Country": "BURKINA FASO",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac345"
  },
  "ServiceCode": "BJ-ARCE",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "ARCEP",
  "Country": "BENIN",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac388"
  },
  "ServiceCode": "CV-ANAC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "ANAC",
  "Country": "CAPE VERDE",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3a4"
  },
  "ServiceCode": "CI-ARTC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "ARTCI",
  "Country": "COTE D'IOVIRE(IOVRY COAST)",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3b4"
  },
  "ServiceCode": "ET-ETA9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "ETA",
  "Country": "ETHIOPIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac432"
  },
  "ServiceCode": "NG-NCC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "NCC",
  "Country": "NIGERIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac45d"
  },
  "ServiceCode": "TG-ARTP",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "ART&P",
  "Country": "TOGO",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac46e"
  },
  "ServiceCode": "UG-UCC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Technical files",
  "DocumentType": "Block Diagram",
  "Name": "Block",
  "CertName": "UCC",
  "Country": "UGANDA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac475"
  },
  "ServiceCode": "ZM-ZICT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Application Form",
  "Name": "Application form",
  "CertName": "ZICTA",
  "Country": "ZAMBIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac521"
  },
  "ServiceCode": "HT-CONA",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "CONATEL",
  "Country": "HAITI",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3d2"
  },
  "ServiceCode": "GW-ICGB",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "ICGB",
  "Country": "GUINEA-BISSAU",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac413"
  },
  "ServiceCode": "MU-ICTA",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CB Safety Report and Certificate",
  "Name": "SAFETY REPORT & CERT",
  "CertName": "ICTA",
  "Country": "MAURITIUS",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac439"
  },
  "ServiceCode": "NG-NCC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Reports",
  "DocumentType": "CE SAR/MPE Test Reports",
  "Name": "SAR/MPE REPORT",
  "CertName": "NCC",
  "Country": "NIGERIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac472"
  },
  "ServiceCode": "UG-UCC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE EMC Test Reports",
  "Name": "EMC report",
  "CertName": "UCC",
  "Country": "UGANDA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac486"
  },
  "ServiceCode": "AG-ABTD",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "ABTD",
  "Country": "ANTIGUA AND BARBUDA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac493"
  },
  "ServiceCode": "AR-ENAC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "FCC RF Test Report",
  "Name": "FCC report",
  "CertName": "ENACOM",
  "Country": "ARGENTINA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4b3"
  },
  "ServiceCode": "BN-AITI",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "AITI",
  "Country": "BRUNEI DARUSSALAM",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4d6"
  },
  "ServiceCode": "CW-BTNP",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "PHOTO",
  "CertName": "BTNP",
  "Country": "CURAÇAO",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4db"
  },
  "ServiceCode": "CW-BTNP",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CB Safety Report and Certificate",
  "Name": "CB/LVD report & cert",
  "CertName": "BTNP",
  "Country": "CURAÇAO",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac514"
  },
  "ServiceCode": "GT-SIT9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "SIT",
  "Country": "GUATEMALA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3af"
  },
  "ServiceCode": "DJ-MCCP",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "MCCPT",
  "Country": "DJIBOUTI",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac46a"
  },
  "ServiceCode": "TN-CERT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Others",
  "DocumentType": "Others Documents",
  "Name": "TEST SOP",
  "CertName": "CERT",
  "Country": "TUNISIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac51e"
  },
  "ServiceCode": "GN-ARPT",
  "Group": "Generic",
  "GroupDescription": "common",
  "DocumentCategory": "Reports",
  "DocumentType": "CE EMC Test Reports",
  "Name": "EMC report",
  "CertName": "ARPT",
  "Country": "GUINEA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac523"
  },
  "ServiceCode": "HT-CONA",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "CONATEL",
  "Country": "HAITI",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac532"
  },
  "ServiceCode": "ID-SDPP",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "SDPPI",
  "Country": "INDONESIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac400"
  },
  "ServiceCode": "MW-MACR",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "MACRA",
  "Country": "MALAWI",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac442"
  },
  "ServiceCode": "RW-RURU",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CB Safety Report and Certificate",
  "Name": "CB report & Cert",
  "CertName": "RURU",
  "Country": "RWANDA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1bb"
  },
  "ServiceCode": "IN-BIS9",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Earbuds with Li-ion Battery)",
  "DocumentCategory": "Applicant info",
  "DocumentType": "Trademark Certificate",
  "Name": "Trademark certificate",
  "CertName": "BIS",
  "Country": "INDIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac29b"
  },
  "ServiceCode": "RS-RATE",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Reports",
  "DocumentType": "SAR/MPE Test Reports",
  "Name": "SAR/MPE report",
  "CertName": "RATEL",
  "Country": "SERBIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2b3"
  },
  "ServiceCode": "HK-OFCA",
  "Group": "Generic",
  "GroupDescription": "Common Certification (AP/ROUTER)",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product Internal Photos",
  "Name": "Photos",
  "CertName": "OFCA",
  "Country": "HONG KONG",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "EMC;WIRELESS;TELECOM",
  "RemarkToClient": "Photographs / product brochure showing the circuit layout, appearance of the equipment including front, rear, side views and brand name, model number, control buttons, switches and indicators, etc. (Please submit in a separated .pdf/.jpeg file) ",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2f5"
  },
  "ServiceCode": "AZ-AZS9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE EMC Test Reports",
  "Name": "EMC report",
  "CertName": "AZS",
  "Country": "AZERBAIJAN",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac298"
  },
  "ServiceCode": "RS-RATE",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "RATEL",
  "Country": "SERBIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1e9"
  },
  "ServiceCode": "BW-BTA9",
  "Group": "Generic",
  "GroupDescription": "Wireless (Field Computer)",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "Power of Attorney",
  "CertName": "BTA",
  "Country": "BOTSWANA",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1c3"
  },
  "ServiceCode": "CN-CCC9",
  "Group": "Generic",
  "GroupDescription": "Panel PC",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "Component Certificate",
  "Name": "Polyswitch cert",
  "CertName": "CCC",
  "Country": "CHINA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1c4"
  },
  "ServiceCode": "CN-CCC9",
  "Group": "Generic",
  "GroupDescription": "Panel PC",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "Component Certificate",
  "Name": "RTC Battery cert",
  "CertName": "CCC",
  "Country": "CHINA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac300"
  },
  "ServiceCode": "CO-CRC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Technical files",
  "DocumentType": "Block Diagram",
  "Name": "BLOCK",
  "CertName": "CRC",
  "Country": "COLOMBIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac151"
  },
  "ServiceCode": "EX-EAEU",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "Factory/Manufacturer ISO Certificate",
  "Name": "ISO 9001 Certificate",
  "CertName": "EAEU",
  "Country": "RUSSIAN FEDERATION",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;SAFETY",
  "RemarkToClient": "for factory inspection",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac194"
  },
  "ServiceCode": "TW-NCC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Keyfobs)",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (Local)",
  "Name": "User manual",
  "CertName": "NCC",
  "Country": "TAIWAN",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "目前規定每一上市銷售之低功率射頻器材皆隨附正體中文使用手冊或說明書，\n　投件時可先以英文版做審核，但仍要記得加註NCC警語\n\n取得審驗證明之低功率射頻器材，非經核准，公司、商號或使用者均不得擅自變更頻率、加大功率或變更原設計之特性及功能。\n低功率射頻器材之使用不得影響飛航安全及干擾合法通信；經發現有干擾現象時，應立即停用，並改善至無干擾時方得繼續使用。\n前述合法通信，指依電信管理法規定作業之無線電通信。\n低功率射頻器材須忍受合法通信或工業、科學及醫療用電波輻射性電機設備之干擾。\n",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1c0"
  },
  "ServiceCode": "IN-BIS9",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Earbuds with Li-ion Battery)",
  "DocumentCategory": "Applicant info",
  "DocumentType": "Trademark Authorization",
  "Name": "Trademark authorization letter",
  "CertName": "BIS",
  "Country": "INDIA",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1f3"
  },
  "ServiceCode": "MR-ARE9",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Wireless Computer)",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "Product Technical Specification",
  "CertName": "ARE",
  "Country": "MAURITANIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac211"
  },
  "ServiceCode": "US-FCC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Authorization letter",
  "Name": "Authorization Letter",
  "CertName": "FCC",
  "Country": "UNITED STATES",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2be"
  },
  "ServiceCode": "SY-SYTR",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Technical files",
  "DocumentType": "Circuit Diagram",
  "Name": "Circuit",
  "CertName": "SYTRA",
  "Country": "SYRIA",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "EMC;WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2f1"
  },
  "ServiceCode": "MA-ANRT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "Photo",
  "CertName": "ANRT",
  "Country": "MOROCCO",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac334"
  },
  "ServiceCode": "PZ-ASEP",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "ASEP",
  "Country": "PANAMA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac339"
  },
  "ServiceCode": "CF-ART9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "ART",
  "Country": "CENTRAL AFRICAN REPUBLIC",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac283"
  },
  "ServiceCode": "QA-CRA9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "CRA",
  "Country": "QATAR",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac156"
  },
  "ServiceCode": "EX-EAEU",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Labeling",
  "DocumentType": "Label Sample & Location Drawing",
  "Name": "Label sample Drawing in Russia",
  "CertName": "EAEU",
  "Country": "RUSSIAN FEDERATION",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "EMC;SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac188"
  },
  "ServiceCode": "BR-ANAT",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "Factory/Manufacturer ISO Certificate",
  "Name": "ISO 9001",
  "CertName": "ANATEL",
  "Country": "BRAZIL",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": " Original and sworn-in translation to Portuguese. ISO scope should cover the device being homologated",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac197"
  },
  "ServiceCode": "KR-MSIP",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Technical files",
  "DocumentType": "Circuit Diagram",
  "Name": "Circuit diagram",
  "CertName": "MSIP",
  "Country": "SOUTH KOREA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1b9"
  },
  "ServiceCode": "IN-BIS9",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Earbuds with Li-ion Battery)",
  "DocumentCategory": "Technical files",
  "DocumentType": "PCB Layout",
  "Name": "PCB Layout",
  "CertName": "BIS",
  "Country": "INDIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1fb"
  },
  "ServiceCode": "TZ-TCRA",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF Test Reports stated in DoC",
  "CertName": "TCRA",
  "Country": "TANZANIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac224"
  },
  "ServiceCode": "US-FCC9",
  "Group": "Module B",
  "GroupDescription": "FCC ID Change /授權",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "Change in ID",
  "CertName": "FCC",
  "Country": "UNITED STATES",
  "ProjectType": "Renew",
  "DocumentFeature": "Country Specific",
  "CertField": "",
  "RemarkToClient": " Request to change in identification per section 2.933 of FCC rules",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac26e"
  },
  "ServiceCode": "IN-WPC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Wireless Server)",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "",
  "CertName": "WPC",
  "Country": "INDIA",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "Photos",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac279"
  },
  "ServiceCode": "IN-BIS9",
  "Group": "Supplemental",
  "GroupDescription": "Camera",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Others",
  "Name": "Pan and Aadhar card of the signing authority",
  "CertName": "BIS",
  "Country": "INDIA",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "SAFETY",
  "RemarkToClient": "Use client's AIR ",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac33e"
  },
  "ServiceCode": "MG-CRC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE EMC Test Reports",
  "Name": "EMC report",
  "CertName": "CRC",
  "Country": "MONGOLIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3a3"
  },
  "ServiceCode": "CI-ARTC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "Product photo",
  "CertName": "ARTCI",
  "Country": "COTE D'IOVIRE(IOVRY COAST)",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac340"
  },
  "ServiceCode": "MG-CRC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "DFS report",
  "CertName": "CRC",
  "Country": "MONGOLIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac387"
  },
  "ServiceCode": "CV-ANAC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "ANAC",
  "Country": "CAPE VERDE",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3c4"
  },
  "ServiceCode": "GM-PURA",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "FCC RF Test Report",
  "Name": "FCC report",
  "CertName": "PURA",
  "Country": "GAMBIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3c5"
  },
  "ServiceCode": "GM-PURA",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "FCC Grant (ID)",
  "Name": "FCC ID",
  "CertName": "PURA",
  "Country": "GAMBIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4ee"
  },
  "ServiceCode": "EC-ARCO",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Applicant info",
  "DocumentType": "Local Representative Contact Details",
  "Name": "local rep contact details",
  "CertName": "ARCOTEL",
  "Country": "ECUADOR",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac50c"
  },
  "ServiceCode": "GD-NTRC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "NTRC",
  "Country": "GRENADA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3e0"
  },
  "ServiceCode": "KE-CCK9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE SAR/MPE Test Reports",
  "Name": "SAR/MPE report",
  "CertName": "CCK",
  "Country": "KENYA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4ce"
  },
  "ServiceCode": "CR-SUTE",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "PHOTO",
  "CertName": "SUTEL",
  "Country": "COSTA RICA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac404"
  },
  "ServiceCode": "MW-MACR",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "RF report",
  "CertName": "MACRA",
  "Country": "MALAWI",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac41a"
  },
  "ServiceCode": "MZ-INCM",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "INCM",
  "Country": "MOZAMBIQUE",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac44d"
  },
  "ServiceCode": "SC-MISD",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "MISD",
  "Country": "SEYCHELLES",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac45e"
  },
  "ServiceCode": "TG-ARTP",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "ART&P",
  "Country": "TOGO",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4a0"
  },
  "ServiceCode": "BY-UEG9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Applicant info",
  "DocumentType": "Local Representative Contact Details",
  "Name": "Local rep contact details",
  "CertName": "UEG",
  "Country": "BELARUS",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4a1"
  },
  "ServiceCode": "BY-UEG9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Others",
  "DocumentType": "Others Documents",
  "Name": "TEST SOP",
  "CertName": "UEG",
  "Country": "BELARUS",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4b6"
  },
  "ServiceCode": "BN-AITI",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "PHOTO",
  "CertName": "AITI",
  "Country": "BRUNEI DARUSSALAM",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac52f"
  },
  "ServiceCode": "HN-CONA",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "FCC Grant (ID)",
  "Name": "FCC ID",
  "CertName": "CONATEL",
  "Country": "HONDURAS",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac343"
  },
  "ServiceCode": "MG-CRC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "CRC",
  "Country": "MONGOLIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac344"
  },
  "ServiceCode": "BJ-ARCE",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "ARCEP",
  "Country": "BENIN",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac34d"
  },
  "ServiceCode": "BJ-ARCE",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "ARCEP",
  "Country": "BENIN",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac35a"
  },
  "ServiceCode": "DZ-ARPC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "ARPCE",
  "Country": "ALGERIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac375"
  },
  "ServiceCode": "ZW-POTR",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "FCC RF Test Report",
  "Name": "FCC report",
  "CertName": "POTRAZ",
  "Country": "ZIMBABWE",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac37b"
  },
  "ServiceCode": "AW-DTA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "DTZ",
  "Country": "ARUBA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3ab"
  },
  "ServiceCode": "DJ-MCCP",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "Product photo",
  "CertName": "MCCPT",
  "Country": "DJIBOUTI",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac433"
  },
  "ServiceCode": "NG-NCC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "NCC",
  "Country": "NIGERIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac440"
  },
  "ServiceCode": "RW-RURU",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Applicant info",
  "DocumentType": "Local Representative Contact Details",
  "Name": "Local rep contact details",
  "CertName": "RURU",
  "Country": "RWANDA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac451"
  },
  "ServiceCode": "SC-MISD",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "FCC Grant (ID)",
  "Name": "FCC ID",
  "CertName": "MISD",
  "Country": "SEYCHELLES",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac45c"
  },
  "ServiceCode": "TG-ARTP",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "ART&P",
  "Country": "TOGO",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac477"
  },
  "ServiceCode": "ZM-ZICT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "ZICTA",
  "Country": "ZAMBIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4af"
  },
  "ServiceCode": "BM-DOT9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "DOT",
  "Country": "BERMUDA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4e1"
  },
  "ServiceCode": "DM-NTRC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "FCC RF Test Report",
  "Name": "FCC report",
  "CertName": "NTRC",
  "Country": "DOMINICA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "CE or FCC report is ok",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4e5"
  },
  "ServiceCode": "DO-INDO",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "INDOTEL",
  "Country": "DOMINICAN REPUBLIC",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4f0"
  },
  "ServiceCode": "EC-ARCO",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE EMC Test Reports",
  "Name": "CE EMC report",
  "CertName": "ARCOTEL",
  "Country": "ECUADOR",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac52c"
  },
  "ServiceCode": "HN-CONA",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "CONATEL",
  "Country": "HONDURAS",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2dc"
  },
  "ServiceCode": "VE-CONA",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CB Safety Report and Certificate",
  "Name": "CB report & cert",
  "CertName": "CONATEL",
  "Country": "VENEZUELA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac14c"
  },
  "ServiceCode": "TW-BSMI",
  "Group": "Generic",
  "GroupDescription": "BSMI RPC Required Documents",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (Local)-中性手冊切結書",
  "Name": "User Manual-Declaration letter 中性手冊切結書",
  "CertName": "BSMI",
  "Country": "TAIWAN",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "EMC;SAFETY",
  "RemarkToClient": "Applies to manuals that do not have a specific model",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1a5"
  },
  "ServiceCode": "KH-TRC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Reports",
  "DocumentType": "FCC RF Test Report",
  "Name": "FCC ID & Report",
  "CertName": "TRC",
  "Country": "CAMBODIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac33a"
  },
  "ServiceCode": "CF-ART9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "ART",
  "Country": "CENTRAL AFRICAN REPUBLIC",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1b3"
  },
  "ServiceCode": "ZA-ICAS",
  "Group": "Generic",
  "GroupDescription": "Common Certification(WLAN/WWAN)",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User Manual",
  "CertName": "ICASA",
  "Country": "SOUTH AFRICA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1b4"
  },
  "ServiceCode": "ZA-ICAS",
  "Group": "Generic",
  "GroupDescription": "Common Certification(WLAN/WWAN)",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product Internal Photos",
  "Name": "EUT Internal Photos",
  "CertName": "ICASA",
  "Country": "SOUTH AFRICA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1c5"
  },
  "ServiceCode": "CN-CCC9",
  "Group": "Generic",
  "GroupDescription": "Panel PC",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "Component Certificate",
  "Name": "Thermal Pad cert",
  "CertName": "CCC",
  "Country": "CHINA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1d0"
  },
  "ServiceCode": "CN-CCC9",
  "Group": "Generic",
  "GroupDescription": "Panel PC",
  "DocumentCategory": "Technical files",
  "DocumentType": "Circuit Diagram",
  "Name": "Circuit Diagram",
  "CertName": "CCC",
  "Country": "CHINA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1d7"
  },
  "ServiceCode": "BW-BTA9",
  "Group": "Generic",
  "GroupDescription": "Wireless (Field Computer)",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "BTA",
  "Country": "BOTSWANA",
  "ProjectType": "New",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1e4"
  },
  "ServiceCode": "GQ-ORTE",
  "Group": "Generic",
  "GroupDescription": "Wireless (Field Computer)",
  "DocumentCategory": "Reports",
  "DocumentType": "CE EMC Test Reports",
  "Name": "CE EMC Test report stated on DoC",
  "CertName": "ORTEL",
  "Country": "EQUATORIAL GUINEA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac21f"
  },
  "ServiceCode": "US-FCC9",
  "Group": "Module B",
  "GroupDescription": "FCC ID Change /授權",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "Certificate of Certified Module",
  "Name": "Change in ID",
  "CertName": "FCC",
  "Country": "UNITED STATES",
  "ProjectType": "Renew",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": " Request to change in identification per section 2.933 of FCC rules",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac24c"
  },
  "ServiceCode": "JO-TRC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification(WLAN Device)",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "TRC",
  "Country": "JORDAN",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac251"
  },
  "ServiceCode": "JO-TRC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification(WLAN Device)",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Declaration of Modular Report for End Product",
  "Name": "Declaration of modular report for end product",
  "CertName": "TRC",
  "Country": "JORDAN",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac266"
  },
  "ServiceCode": "ZA-ICAS",
  "Group": "Generic",
  "GroupDescription": "Common Certification(WLAN/WWAN)",
  "DocumentCategory": "Labeling",
  "DocumentType": "Packing Drawing",
  "Name": "ICASA logo",
  "CertName": "ICASA",
  "Country": "SOUTH AFRICA",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac294"
  },
  "ServiceCode": "RS-RATE",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "RATEL",
  "Country": "SERBIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2af"
  },
  "ServiceCode": "HK-OFCA",
  "Group": "Generic",
  "GroupDescription": "Common Certification (AP/ROUTER)",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Authorization letter",
  "Name": "Authorization letter (if the applicant not same as the brand owner)",
  "CertName": "OFCA",
  "Country": "HONG KONG",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "EMC;WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2e1"
  },
  "ServiceCode": "LB-TRA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "MoT",
  "Country": "LEBANON",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac235"
  },
  "ServiceCode": "AE-TRA9",
  "Group": "Generic",
  "GroupDescription": "WLAN Device",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF test report",
  "CertName": "TRA",
  "Country": "UNITED ARAB EMIRATES",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac20d"
  },
  "ServiceCode": "US-FCC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Declaration Letters",
  "Name": "Country Code Selection letter",
  "CertName": "FCC",
  "Country": "UNITED STATES",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "Sofeware declaration",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac271"
  },
  "ServiceCode": "TW-NCC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Keyfobs)",
  "DocumentCategory": "Technical files",
  "DocumentType": "Circuit Diagram",
  "Name": "Circult diagram",
  "CertName": "NCC",
  "Country": "TAIWAN",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2e0"
  },
  "ServiceCode": "VE-CONA",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "FCC Grant (ID)",
  "Name": "FCC ID",
  "CertName": "CONATEL",
  "Country": "VENEZUELA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac179"
  },
  "ServiceCode": "EG-NTRA",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE-Notify Body Certificate/Expert Opinion",
  "Name": "CE-Notify Body Certificate/Expert Opinion)",
  "CertName": "NTRA",
  "Country": "EGYPT",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac19a"
  },
  "ServiceCode": "KR-MSIP",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Labeling",
  "DocumentType": "Label Sample & Location Drawing",
  "Name": "Label",
  "CertName": "MSIP",
  "Country": "SOUTH KOREA",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1d1"
  },
  "ServiceCode": "KW-CITR",
  "Group": "Supplemental",
  "GroupDescription": "LTE M.2 Module/ 5G WWAN Module",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "Initial Certificate",
  "Name": "CE Initial certificate  ",
  "CertName": "CITRA",
  "Country": "KUWAIT",
  "ProjectType": "Renew",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1dc"
  },
  "ServiceCode": "BW-BTA9",
  "Group": "Generic",
  "GroupDescription": "Wireless (Field Computer)",
  "DocumentCategory": "Reports",
  "DocumentType": "RoHS Report",
  "Name": "ROHS Reports stated in the CE DoC",
  "CertName": "BTA",
  "Country": "BOTSWANA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1e8"
  },
  "ServiceCode": "GQ-ORTE",
  "Group": "Generic",
  "GroupDescription": "Wireless (Field Computer)",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "PoA",
  "CertName": "ORTEL",
  "Country": "EQUATORIAL GUINEA",
  "ProjectType": "New",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac260"
  },
  "ServiceCode": "IL-SII9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Product/Sample info",
  "DocumentType": "Type Approval Information Summary",
  "Name": "Sample",
  "CertName": "SII",
  "Country": "ISRAEL",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "EMC;SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2b8"
  },
  "ServiceCode": "IL-MEPS",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "",
  "CertName": "MEPS",
  "Country": "ISRAEL",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "ENERGY EFFICIENCY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2cf"
  },
  "ServiceCode": "BH-TRA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "TRA",
  "Country": "BAHRAIN",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2e5"
  },
  "ServiceCode": "LB-TRA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "SAR/MPE Test Reports",
  "Name": "SAR/MPE report",
  "CertName": "MoT",
  "Country": "LEBANON",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2fb"
  },
  "ServiceCode": "CG-ARPT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "ARPTC",
  "Country": "CONGO",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac319"
  },
  "ServiceCode": "CM-ART9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE EMC Test Reports",
  "Name": "EMC report",
  "CertName": "ART",
  "Country": "CAMEROON",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac32f"
  },
  "ServiceCode": "PZ-ASEP",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "ASEP",
  "Country": "PANAMA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac346"
  },
  "ServiceCode": "BJ-ARCE",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "ARCEP",
  "Country": "BENIN",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac390"
  },
  "ServiceCode": "BF-ARTE",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "ARTEL",
  "Country": "BURKINA FASO",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac395"
  },
  "ServiceCode": "BF-ARTE",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CB Safety Report and Certificate",
  "Name": "Safety report & Cert ",
  "CertName": "ARTEL",
  "Country": "BURKINA FASO",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3a6"
  },
  "ServiceCode": "CI-ARTC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE SAR/MPE Test Reports",
  "Name": "SAR/MPE report",
  "CertName": "ARTCI",
  "Country": "COTE D'IOVIRE(IOVRY COAST)",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3b8"
  },
  "ServiceCode": "GA-ARCE",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "User manual",
  "CertName": "ARCEP",
  "Country": "GABON",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3c9"
  },
  "ServiceCode": "GH-NCA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Technical files",
  "DocumentType": "Block Diagram",
  "Name": "Block",
  "CertName": "NCA",
  "Country": "GHANA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3d3"
  },
  "ServiceCode": "GW-ICGB",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "ICGB",
  "Country": "GUINEA-BISSAU",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3e7"
  },
  "ServiceCode": "LS-LCA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "LCA",
  "Country": "LESOTHO",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3f4"
  },
  "ServiceCode": "LY-GTA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "GTA",
  "Country": "LIBYA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3ff"
  },
  "ServiceCode": "MG-ARTE",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "FCC RF Test Report",
  "Name": "FCC ID",
  "CertName": "ARTEC",
  "Country": "MADAGASCAR",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac408"
  },
  "ServiceCode": "MV-CAM9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "CAM",
  "Country": "MALDIVES",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac431"
  },
  "ServiceCode": "NE-ARM9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Applicant info",
  "DocumentType": "Manufacture Information",
  "Name": "Manufacture information",
  "CertName": "ARM",
  "Country": "NIGER",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac43e"
  },
  "ServiceCode": "RW-RURU",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "USER MANUAL",
  "CertName": "RURU",
  "Country": "RWANDA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac44b"
  },
  "ServiceCode": "SC-MISD",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "MISD",
  "Country": "SEYCHELLES",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac48b"
  },
  "ServiceCode": "AG-ABTD",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "FCC RF Test Report",
  "Name": "FCC report",
  "CertName": "ABTD",
  "Country": "ANTIGUA AND BARBUDA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac48d"
  },
  "ServiceCode": "AR-ENAC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "ENACOM",
  "Country": "ARGENTINA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4a4"
  },
  "ServiceCode": "BY-UEG9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Declaration Letters",
  "Name": "EAC or declaration letter",
  "CertName": "UEG",
  "Country": "BELARUS",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4c3"
  },
  "ServiceCode": "KH-ISC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Applicant info",
  "DocumentType": "Local Representative Contact Details",
  "Name": "Local rep contact details",
  "CertName": "ISC",
  "Country": "CAMBODIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4cd"
  },
  "ServiceCode": "CR-SUTE",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "SUTEL",
  "Country": "COSTA RICA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac503"
  },
  "ServiceCode": "MY-SIRI",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "SIRIM(ST)",
  "Country": "MALAYSIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac517"
  },
  "ServiceCode": "GT-SIT9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "FCC Grant (ID)",
  "Name": "FCC ID",
  "CertName": "SIT",
  "Country": "GUATEMALA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac52e"
  },
  "ServiceCode": "HN-CONA",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "FCC RF Test Report",
  "Name": "FCC report",
  "CertName": "CONATEL",
  "Country": "HONDURAS",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4cb"
  },
  "ServiceCode": "CR-SUTE",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "SUTEL",
  "Country": "COSTA RICA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac453"
  },
  "ServiceCode": "SL-NATC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "NATCOM",
  "Country": "SIERRA LEONE",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac368"
  },
  "ServiceCode": "AO-INAC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "INACOM",
  "Country": "ANGOLA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3d7"
  },
  "ServiceCode": "GY-NATA",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "NATA",
  "Country": "GUYANA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3f7"
  },
  "ServiceCode": "LY-GTA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "GTA",
  "Country": "LIBYA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac437"
  },
  "ServiceCode": "NG-NCC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Reports",
  "DocumentType": "CB Safety Report and Certificate",
  "Name": "CB REPORT & CERT",
  "CertName": "NCC",
  "Country": "NIGERIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac49b"
  },
  "ServiceCode": "BB-UNIT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "FCC Grant (ID)",
  "Name": "FCC ID",
  "CertName": "TU",
  "Country": "BARBADOS",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4f4"
  },
  "ServiceCode": "EC-ARCO",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "FCC Grant (ID)",
  "Name": "FCC ID",
  "CertName": "ARCOTEL",
  "Country": "ECUADOR",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac370"
  },
  "ServiceCode": "ZW-POTR",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "POTRAZ",
  "Country": "ZIMBABWE",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac16b"
  },
  "ServiceCode": "TH-NBTC",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "Product SPEC",
  "CertName": "NBTC",
  "Country": "THAILAND",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac182"
  },
  "ServiceCode": "BR-ANAT",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Technical files",
  "DocumentType": "BOM Placement",
  "Name": "Electrical Schematics-BOM Placement",
  "CertName": "ANATEL",
  "Country": "BRAZIL",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1d3"
  },
  "ServiceCode": "KW-CITR",
  "Group": "Supplemental",
  "GroupDescription": "LTE M.2 Module/ 5G WWAN Module",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "Power of Attorney",
  "CertName": "CITRA",
  "Country": "KUWAIT",
  "ProjectType": "Renew",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac205"
  },
  "ServiceCode": "MX-IFET",
  "Group": "Generic",
  "GroupDescription": "Common Certification(NFC Server)",
  "DocumentCategory": "Technical files",
  "DocumentType": "Block Diagram",
  "Name": "Block Diagram",
  "CertName": "IFETEL",
  "Country": "MEXICO",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac23a"
  },
  "ServiceCode": "AE-TRA9",
  "Group": "Supplemental",
  "GroupDescription": "WWAN Device",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Declaration Letters",
  "Name": "IMEI letter",
  "CertName": "TRA",
  "Country": "UNITED ARAB EMIRATES",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "should be signed and with manufacturer letterhead",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac24a"
  },
  "ServiceCode": "JO-TRC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification(WLAN Device)",
  "DocumentCategory": "Reports",
  "DocumentType": "CE SAR/MPE Test Reports",
  "Name": "CE SAR/MPE reports",
  "CertName": "TRC",
  "Country": "JORDAN",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2a1"
  },
  "ServiceCode": "SA-CITC",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Others",
  "Name": "Lab CoC",
  "CertName": "CST",
  "Country": "SAUDI ARABIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac321"
  },
  "ServiceCode": "AM-PSRC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE EMC Test Reports",
  "Name": "EMC report",
  "CertName": "PSRC",
  "Country": "ARMENIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac20b"
  },
  "ServiceCode": "US-FCC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Declaration Letters",
  "Name": "CH and Mode Declaration letter",
  "CertName": "FCC",
  "Country": "UNITED STATES",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2c9"
  },
  "ServiceCode": "OM-TRA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE EMC Test Reports",
  "Name": "EMC report",
  "CertName": "TRA",
  "Country": "OMAN",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac15e"
  },
  "ServiceCode": "TH-TISI",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Factory audit",
  "DocumentType": "Quality Manual (QM)",
  "Name": "Quality Manual",
  "CertName": "TISI",
  "Country": "THAILAND",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac167"
  },
  "ServiceCode": "TH-TISI",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Factory audit",
  "DocumentType": "Document and Record Control",
  "Name": "Document and Record Control",
  "CertName": "TISI",
  "Country": "THAILAND",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1b6"
  },
  "ServiceCode": "ZA-ICAS",
  "Group": "Supplemental",
  "GroupDescription": "for applying label permission",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Others",
  "Name": "Label permission letter",
  "CertName": "ICASA",
  "Country": "SOUTH AFRICA",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1d8"
  },
  "ServiceCode": "BW-BTA9",
  "Group": "Generic",
  "GroupDescription": "Wireless (Field Computer)",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product Internal Photos",
  "Name": "Product Internal Photos",
  "CertName": "BTA",
  "Country": "BOTSWANA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1f8"
  },
  "ServiceCode": "TZ-TCRA",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product Internal Photos",
  "Name": "Photo",
  "CertName": "TCRA",
  "Country": "TANZANIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac240"
  },
  "ServiceCode": "IL-MOC9",
  "Group": "Supplemental",
  "GroupDescription": "WLAN 5G- DFS function",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE DFS report",
  "CertName": "MOC",
  "Country": "ISRAEL",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "DFS report is needed for devices with DFS band",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2bd"
  },
  "ServiceCode": "SY-SYTR",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Technical files",
  "DocumentType": "Block Diagram",
  "Name": "BLOCK",
  "CertName": "SYTRA",
  "Country": "SYRIA",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "EMC;WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2c5"
  },
  "ServiceCode": "JP-VCCI",
  "Group": "Generic",
  "GroupDescription": "Basic form",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Other Applicant Information",
  "Name": "Application form of VCCI MEMBERSHIP",
  "CertName": "VCCI",
  "Country": "JAPAN",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "EMC",
  "RemarkToClient": "Application form of VCCI MEMBERSHIP",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2d1"
  },
  "ServiceCode": "BH-TRA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CB Safety Report and Certificate",
  "Name": "CB report & cert",
  "CertName": "TRA",
  "Country": "BAHRAIN",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2d5"
  },
  "ServiceCode": "BH-TRA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "TRA",
  "Country": "BAHRAIN",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2e8"
  },
  "ServiceCode": "LB-TRA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "MoT",
  "Country": "LEBANON",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac313"
  },
  "ServiceCode": "CM-ART9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "ART",
  "Country": "CAMEROON",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac329"
  },
  "ServiceCode": "PL-MTIT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE EMC Test Reports",
  "Name": "EMC report",
  "CertName": "MTIT",
  "Country": "PALESTINE",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac331"
  },
  "ServiceCode": "PZ-ASEP",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "FCC Grant (ID)",
  "Name": "FCC ID",
  "CertName": "ASEP",
  "Country": "PANAMA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac333"
  },
  "ServiceCode": "PZ-ASEP",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "ASEP",
  "Country": "PANAMA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2e2"
  },
  "ServiceCode": "LB-TRA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "MoT",
  "Country": "LEBANON",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2fd"
  },
  "ServiceCode": "CG-ARPT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "ARPTC",
  "Country": "CONGO",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac254"
  },
  "ServiceCode": "KW-CITR",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Wireless)",
  "DocumentCategory": "Reports",
  "DocumentType": "CB Safety Report and Certificate",
  "Name": "Safety report & cert",
  "CertName": "CITRA",
  "Country": "KUWAIT",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "CB or LVD is ok",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac199"
  },
  "ServiceCode": "KR-MSIP",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Application Form",
  "Name": "Application Form",
  "CertName": "MSIP",
  "Country": "SOUTH KOREA",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1a4"
  },
  "ServiceCode": "SG-IMDA",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "IMDA",
  "Country": "SINGAPORE",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1ce"
  },
  "ServiceCode": "CN-CCC9",
  "Group": "Generic",
  "GroupDescription": "Panel PC",
  "DocumentCategory": "Technical files",
  "DocumentType": "Product Dimension",
  "Name": "Porudct dimension",
  "CertName": "CCC",
  "Country": "CHINA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1f2"
  },
  "ServiceCode": "MR-ARE9",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Wireless Computer)",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "Product External Photos",
  "CertName": "ARE",
  "Country": "MAURITANIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac35b"
  },
  "ServiceCode": "DZ-ARPC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE EMC Test Reports",
  "Name": "EMC report",
  "CertName": "ARPCE",
  "Country": "ALGERIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4d0"
  },
  "ServiceCode": "CR-SUTE",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "SUTEL",
  "Country": "COSTA RICA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4de"
  },
  "ServiceCode": "DM-NTRC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "NTRC",
  "Country": "DOMINICA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac504"
  },
  "ServiceCode": "MY-SIRI",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "PHOTO",
  "CertName": "SIRIM(ST)",
  "Country": "MALAYSIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac513"
  },
  "ServiceCode": "GT-SIT9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "SIT",
  "Country": "GUATEMALA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac35f"
  },
  "ServiceCode": "DZ-ARPC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CD DOC",
  "CertName": "ARPCE",
  "Country": "ALGERIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac36b"
  },
  "ServiceCode": "BS-URCA",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "URCA",
  "Country": "BAHAMAS",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac38d"
  },
  "ServiceCode": "CV-ANAC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "FCC Grant (ID)",
  "Name": "FCC ID",
  "CertName": "ANAC",
  "Country": "CAPE VERDE",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac38f"
  },
  "ServiceCode": "BF-ARTE",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "ARTEL",
  "Country": "BURKINA FASO",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac396"
  },
  "ServiceCode": "BF-ARTE",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "ARTEL",
  "Country": "BURKINA FASO",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3c2"
  },
  "ServiceCode": "GM-PURA",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "PURA",
  "Country": "GAMBIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3d9"
  },
  "ServiceCode": "KE-CCK9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "CCK",
  "Country": "KENYA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3ef"
  },
  "ServiceCode": "LR-LTA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "LTA",
  "Country": "LIBERIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3fd"
  },
  "ServiceCode": "MG-ARTE",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "ARTEC",
  "Country": "MADAGASCAR",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac40f"
  },
  "ServiceCode": "MR-ARE9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF REPORT",
  "CertName": "ARE",
  "Country": "MAURITANIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac419"
  },
  "ServiceCode": "MZ-INCM",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "USER MANUAL",
  "CertName": "INCM",
  "Country": "MOZAMBIQUE",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac41c"
  },
  "ServiceCode": "MZ-INCM",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "FCC RF Test Report",
  "Name": "FCC REPORT",
  "CertName": "INCM",
  "Country": "MOZAMBIQUE",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac445"
  },
  "ServiceCode": "RW-RURU",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "RURU",
  "Country": "RWANDA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac467"
  },
  "ServiceCode": "TN-CERT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report ",
  "CertName": "CERT",
  "Country": "TUNISIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4b5"
  },
  "ServiceCode": "BN-AITI",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "AITI",
  "Country": "BRUNEI DARUSSALAM",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4e2"
  },
  "ServiceCode": "DM-NTRC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "FCC RF Test Report",
  "Name": "FCC ID",
  "CertName": "NTRC",
  "Country": "DOMINICA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac516"
  },
  "ServiceCode": "GT-SIT9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "FCC RF Test Report",
  "Name": "FCC report",
  "CertName": "SIT",
  "Country": "GUATEMALA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac51f"
  },
  "ServiceCode": "GN-ARPT",
  "Group": "Generic",
  "GroupDescription": "common",
  "DocumentCategory": "Reports",
  "DocumentType": "CE SAR/MPE Test Reports",
  "Name": "SAR/MPE report",
  "CertName": "ARPT",
  "Country": "GUINEA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac394"
  },
  "ServiceCode": "BF-ARTE",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "SAR/MPE Test Reports",
  "Name": "SAR/MPE report ",
  "CertName": "ARTEL",
  "Country": "BURKINA FASO",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3ed"
  },
  "ServiceCode": "LR-LTA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "LTA",
  "Country": "LIBERIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac409"
  },
  "ServiceCode": "MV-CAM9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "CAM",
  "Country": "MALDIVES",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac482"
  },
  "ServiceCode": "AI-PUC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "PUC",
  "Country": "ANGUILLA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac31c"
  },
  "ServiceCode": "AM-PSRC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "PSRC",
  "Country": "ARMENIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac223"
  },
  "ServiceCode": "US-FCC9",
  "Group": "Module B",
  "GroupDescription": "FCC ID Change /授權",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product Internal Photos",
  "Name": "Change in ID",
  "CertName": "FCC",
  "Country": "UNITED STATES",
  "ProjectType": "Renew",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": " Request to change in identification per section 2.933 of FCC rules",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac162"
  },
  "ServiceCode": "TH-TISI",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Factory audit",
  "DocumentType": "Production control process management",
  "Name": "Production control process management",
  "CertName": "TISI",
  "Country": "THAILAND",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1c6"
  },
  "ServiceCode": "CN-CCC9",
  "Group": "Generic",
  "GroupDescription": "Panel PC",
  "DocumentCategory": "Applicant info",
  "DocumentType": "Business Registration Certificate",
  "Name": "Company and Factory license",
  "CertName": "CCC",
  "Country": "CHINA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1c7"
  },
  "ServiceCode": "CN-CCC9",
  "Group": "Generic",
  "GroupDescription": "Panel PC",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "CCC",
  "Country": "CHINA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1ff"
  },
  "ServiceCode": "TZ-TCRA",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Product/Sample info",
  "DocumentType": "Serial No",
  "Name": "Serial no. for sample",
  "CertName": "TCRA",
  "Country": "TANZANIA",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac206"
  },
  "ServiceCode": "MX-IFET",
  "Group": "Generic",
  "GroupDescription": "Common Certification(NFC Server)",
  "DocumentCategory": "Technical files",
  "DocumentType": "Circuit Diagram",
  "Name": "Circuit",
  "CertName": "IFETEL",
  "Country": "MEXICO",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac26a"
  },
  "ServiceCode": "IN-WPC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Wireless Server)",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE report (EMC/RF/Safety) with CoC",
  "CertName": "WPC",
  "Country": "INDIA",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "CE report (EMC/RF/Safety) with CoC",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac296"
  },
  "ServiceCode": "RS-RATE",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Reports",
  "DocumentType": "CB Safety Report and Certificate",
  "Name": "CB report & cert",
  "CertName": "RATEL",
  "Country": "SERBIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2ae"
  },
  "ServiceCode": "HK-OFCA",
  "Group": "Generic",
  "GroupDescription": "Common Certification (AP/ROUTER)",
  "DocumentCategory": "Product/Sample info",
  "DocumentType": "Serial No",
  "Name": "Declaration of equipment identity (if have variant or model number change)",
  "CertName": "OFCA",
  "Country": "HONG KONG",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "EMC;WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1b1"
  },
  "ServiceCode": "ZA-ICAS",
  "Group": "Generic",
  "GroupDescription": "Common Certification(WLAN/WWAN)",
  "DocumentCategory": "Reports",
  "DocumentType": "CE EMC Test Reports",
  "Name": "CE EMC Test report",
  "CertName": "ICASA",
  "Country": "SOUTH AFRICA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac161"
  },
  "ServiceCode": "TH-TISI",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Factory audit",
  "DocumentType": "Purchasing and Incoming Quality Control (IQC)",
  "Name": "Purchasing and Incoming Quality Control IQC",
  "CertName": "TISI",
  "Country": "THAILAND",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac18a"
  },
  "ServiceCode": "BR-ANAT",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Authorization letter",
  "Name": "Local Representative Letter ",
  "CertName": "ANATEL",
  "Country": "BRAZIL",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "Manufacturer needs to sign",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac198"
  },
  "ServiceCode": "KR-MSIP",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Technical files",
  "DocumentType": "PCB Layout",
  "Name": "PCB Layout",
  "CertName": "MSIP",
  "Country": "SOUTH KOREA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1b8"
  },
  "ServiceCode": "IN-BIS9",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Earbuds with Li-ion Battery)",
  "DocumentCategory": "Labeling",
  "DocumentType": "Label Sample & Location Drawing",
  "Name": "Label DRAWING",
  "CertName": "BIS",
  "Country": "INDIA",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "SAFETY",
  "RemarkToClient": "Do not put BIS logo for the label",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1c9"
  },
  "ServiceCode": "CN-CCC9",
  "Group": "Generic",
  "GroupDescription": "Panel PC",
  "DocumentCategory": "Technical files",
  "DocumentType": "PCB Layout",
  "Name": "PCB Layout",
  "CertName": "CCC",
  "Country": "CHINA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1df"
  },
  "ServiceCode": "GQ-ORTE",
  "Group": "Generic",
  "GroupDescription": "Wireless (Field Computer)",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "Product Technical Specification",
  "CertName": "ORTEL",
  "Country": "EQUATORIAL GUINEA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac209"
  },
  "ServiceCode": "US-FCC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Application Form",
  "Name": "Application form",
  "CertName": "FCC",
  "Country": "UNITED STATES",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac219"
  },
  "ServiceCode": "US-FCC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "Operational Description",
  "CertName": "FCC",
  "Country": "UNITED STATES",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "1. For 2.4G only\n2. For 2.4G+5G (11abgn/ac)\n3. For 2.4G+5G(ax mode)\n4. For 2.4G+5G+BT\n5. For BT ",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac220"
  },
  "ServiceCode": "US-FCC9",
  "Group": "Module B",
  "GroupDescription": "FCC ID Change /授權",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "FCC Grant (ID)",
  "Name": "Change in ID",
  "CertName": "FCC",
  "Country": "UNITED STATES",
  "ProjectType": "Renew",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": " Request to change in identification per section 2.933 of FCC rules",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac237"
  },
  "ServiceCode": "AE-TRA9",
  "Group": "Generic",
  "GroupDescription": "WLAN Device",
  "DocumentCategory": "Reports",
  "DocumentType": "Safety Report",
  "Name": "CB/ LVD Safety report & cert",
  "CertName": "TRA",
  "Country": "UNITED ARAB EMIRATES",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "",
  "RemarkToClient": "Safety cert is needed, CB or LVD is ok.",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac252"
  },
  "ServiceCode": "JO-TRC9",
  "Group": "Supplemental",
  "GroupDescription": "WWAN Function",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Declaration of Modular Report for End Product",
  "Name": "Declaration of modular report for end product",
  "CertName": "TRC",
  "Country": "JORDAN",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac26d"
  },
  "ServiceCode": "IN-WPC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Wireless Server)",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product Internal Photos",
  "Name": "",
  "CertName": "WPC",
  "Country": "INDIA",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "Photos",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac28f"
  },
  "ServiceCode": "RS-KVAL",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Reports",
  "DocumentType": "CE EMC Test Reports",
  "Name": "CE EMC report",
  "CertName": "Kvalitet",
  "Country": "SERBIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac291"
  },
  "ServiceCode": "RS-KVAL",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "Kvalitet",
  "Country": "SERBIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac292"
  },
  "ServiceCode": "RS-KVAL",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "Kvalitet",
  "Country": "SERBIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2a9"
  },
  "ServiceCode": "VN-ICT9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Declaration Letters",
  "Name": "Declaration letter",
  "CertName": "ICT",
  "Country": "VIET NAM",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "Template of Declaration letter",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2de"
  },
  "ServiceCode": "VE-CONA",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "CONATEL",
  "Country": "VENEZUELA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac33c"
  },
  "ServiceCode": "MG-CRC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "CRC",
  "Country": "MONGOLIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac27f"
  },
  "ServiceCode": "PK-PTA9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "PTA",
  "Country": "PAKISTAN",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac374"
  },
  "ServiceCode": "ZW-POTR",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "POTRAZ",
  "Country": "ZIMBABWE",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac423"
  },
  "ServiceCode": "NA-NCC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF REPORT",
  "CertName": "CRAN",
  "Country": "NAMIBIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4d5"
  },
  "ServiceCode": "CW-BTNP",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "BTNP",
  "Country": "CURAÇAO",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4f2"
  },
  "ServiceCode": "EC-ARCO",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "ARCOTEL",
  "Country": "ECUADOR",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3ae"
  },
  "ServiceCode": "DJ-MCCP",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE SAR/MPE Test Reports",
  "Name": "SAR/MPE report",
  "CertName": "MCCPT",
  "Country": "DJIBOUTI",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac366"
  },
  "ServiceCode": "AO-INAC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "INACOM",
  "Country": "ANGOLA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac371"
  },
  "ServiceCode": "ZW-POTR",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "POTRAZ",
  "Country": "ZIMBABWE",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac39d"
  },
  "ServiceCode": "KM-ANTI",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CB Safety Report and Certificate",
  "Name": "Safety report & Cert",
  "CertName": "ANTIC",
  "Country": "COMOROS",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3d6"
  },
  "ServiceCode": "GY-NATA",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "NATA",
  "Country": "GUYANA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac436"
  },
  "ServiceCode": "NG-NCC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "RF REPORT",
  "CertName": "NCC",
  "Country": "NIGERIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac48f"
  },
  "ServiceCode": "AR-ENAC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "ENACOM",
  "Country": "ARGENTINA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4a5"
  },
  "ServiceCode": "BZ-PUC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "PUC",
  "Country": "BELIZE",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4b2"
  },
  "ServiceCode": "BM-DOT9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "FCC Grant (ID)",
  "Name": "FCC ID",
  "CertName": "DOT",
  "Country": "BERMUDA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4bc"
  },
  "ServiceCode": "BN-AITI",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "FCC RF Test Report",
  "Name": "FCC report",
  "CertName": "AITI",
  "Country": "BRUNEI DARUSSALAM",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4d1"
  },
  "ServiceCode": "CR-SUTE",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "FCC RF Test Report",
  "Name": "FCC report",
  "CertName": "SUTEL",
  "Country": "COSTA RICA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3e2"
  },
  "ServiceCode": "KE-CCK9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "CCK",
  "Country": "KENYA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac506"
  },
  "ServiceCode": "MY-SIRI",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "SIRIM(ST)",
  "Country": "MALAYSIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac35e"
  },
  "ServiceCode": "DZ-ARPC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CB Safety Report and Certificate",
  "Name": "Safety report & Cert",
  "CertName": "ARPCE",
  "Country": "ALGERIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac360"
  },
  "ServiceCode": "DZ-ARPC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Others",
  "DocumentType": "Others Documents",
  "Name": "Cert of origin",
  "CertName": "ARPCE",
  "Country": "ALGERIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac362"
  },
  "ServiceCode": "DZ-ARPC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Others",
  "DocumentType": "Others Documents",
  "Name": "ISO 17025 certificate of testing lab",
  "CertName": "ARPCE",
  "Country": "ALGERIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac36e"
  },
  "ServiceCode": "BS-URCA",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "FCC Grant (ID)",
  "Name": "FCC ID",
  "CertName": "URCA",
  "Country": "BAHAMAS",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac376"
  },
  "ServiceCode": "ZW-POTR",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "FCC Grant (ID)",
  "Name": "FCC ID",
  "CertName": "POTRAZ",
  "Country": "ZIMBABWE",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac37a"
  },
  "ServiceCode": "AW-DTA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "DTZ",
  "Country": "ARUBA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac381"
  },
  "ServiceCode": "BI-ARCT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "Product photo",
  "CertName": "ARCT",
  "Country": "BURUNDI",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac39c"
  },
  "ServiceCode": "KM-ANTI",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE EMC Test Reports",
  "Name": "EMC report",
  "CertName": "ANTIC",
  "Country": "COMOROS",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3ad"
  },
  "ServiceCode": "DJ-MCCP",
  "Group": "Renewal",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE EMC Test Reports",
  "Name": "CE EMC report",
  "CertName": "MCCPT",
  "Country": "DJIBOUTI",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3be"
  },
  "ServiceCode": "GM-PURA",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "PURA",
  "Country": "GAMBIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac405"
  },
  "ServiceCode": "MW-MACR",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC ",
  "CertName": "MACRA",
  "Country": "MALAWI",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac40d"
  },
  "ServiceCode": "MR-ARE9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "USER MANUAL",
  "CertName": "ARE",
  "Country": "MAURITANIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac418"
  },
  "ServiceCode": "MZ-INCM",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "INCM",
  "Country": "MOZAMBIQUE",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac465"
  },
  "ServiceCode": "TN-CERT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "CERT",
  "Country": "TUNISIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac47c"
  },
  "ServiceCode": "ZM-ZICT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "ZICTA",
  "Country": "ZAMBIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac481"
  },
  "ServiceCode": "AI-PUC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "PUC",
  "Country": "ANGUILLA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac483"
  },
  "ServiceCode": "AI-PUC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "PUC",
  "Country": "ANGUILLA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac27a"
  },
  "ServiceCode": "IN-BIS9",
  "Group": "Supplemental",
  "GroupDescription": "Camera",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Others",
  "Name": "Name/Designation/email id and contact number of the signing authority",
  "CertName": "BIS",
  "Country": "INDIA",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "SAFETY",
  "RemarkToClient": "use client's AIR ",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac163"
  },
  "ServiceCode": "TH-TISI",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Factory audit",
  "DocumentType": "Finish Goods Quality Control (FQC) or Outgoing Quality Control (OQC)",
  "Name": "Finish Goods Quality Control FQC or Outgoing Quality Control OQC",
  "CertName": "TISI",
  "Country": "THAILAND",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac164"
  },
  "ServiceCode": "TH-TISI",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Factory audit",
  "DocumentType": "Non-Conforming NC or NG",
  "Name": "Non-Conforming NC or NG",
  "CertName": "TISI",
  "Country": "THAILAND",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1a6"
  },
  "ServiceCode": "KH-TRC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "Product Technical Specification",
  "CertName": "TRC",
  "Country": "CAMBODIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1d2"
  },
  "ServiceCode": "KW-CITR",
  "Group": "Supplemental",
  "GroupDescription": "LTE M.2 Module/ 5G WWAN Module",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE-EU  Initial cert and CE-EU DoC",
  "CertName": "CITRA",
  "Country": "KUWAIT",
  "ProjectType": "Renew",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1e1"
  },
  "ServiceCode": "GQ-ORTE",
  "Group": "Generic",
  "GroupDescription": "Wireless (Field Computer)",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product Internal Photos",
  "Name": "Product Internal Photos",
  "CertName": "ORTEL",
  "Country": "EQUATORIAL GUINEA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1f5"
  },
  "ServiceCode": "TZ-TCRA",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Local Representative Letter of Attestation",
  "Name": "LoA",
  "CertName": "TCRA",
  "Country": "TANZANIA",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac207"
  },
  "ServiceCode": "MX-IFET",
  "Group": "Generic",
  "GroupDescription": "Common Certification(NFC Server)",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "Wireless SPEC",
  "CertName": "IFETEL",
  "Country": "MEXICO",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac215"
  },
  "ServiceCode": "US-FCC9",
  "Group": "Supplemental",
  "GroupDescription": "RF Exposure Requirements letter",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Declaration Letters",
  "Name": "RF Exposure Requirements letter",
  "CertName": "FCC",
  "Country": "UNITED STATES",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "",
  "RemarkToClient": "For RF Exposure Requirements",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac21c"
  },
  "ServiceCode": "US-FCC9",
  "Group": "Supplemental",
  "GroupDescription": "UNII Device",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Declaration Letters",
  "Name": "Software Operational Description",
  "CertName": "FCC",
  "Country": "UNITED STATES",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "Declared that requirements of KDB 594280 D02 U-NII Device Security v01r03 have been met already. ",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac284"
  },
  "ServiceCode": "QA-CRA9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "CRA",
  "Country": "QATAR",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac28c"
  },
  "ServiceCode": "RS-KVAL",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "Kvalitet",
  "Country": "SERBIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2db"
  },
  "ServiceCode": "VE-CONA",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "CONATEL",
  "Country": "VENEZUELA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac158"
  },
  "ServiceCode": "EX-EAEU",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Reports",
  "DocumentType": "Factory Audit Report (CIG023",
  "Name": "CIG 023 factory inspection Report ",
  "CertName": "EAEU",
  "Country": "RUSSIAN FEDERATION",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1f4"
  },
  "ServiceCode": "MR-ARE9",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Wireless Computer)",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "PoA",
  "CertName": "ARE",
  "Country": "MAURITANIA",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac253"
  },
  "ServiceCode": "KW-CITR",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Wireless)",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "CITRA",
  "Country": "KUWAIT",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac281"
  },
  "ServiceCode": "PK-PTA9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "PTA",
  "Country": "PAKISTAN",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2d0"
  },
  "ServiceCode": "BH-TRA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "TRA",
  "Country": "BAHRAIN",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2d2"
  },
  "ServiceCode": "BH-TRA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE EMC Test Reports",
  "Name": "EMC report",
  "CertName": "TRA",
  "Country": "BAHRAIN",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac16a"
  },
  "ServiceCode": "TH-NBTC",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Applicant info",
  "DocumentType": "Local Representative Contact Details",
  "Name": "Local rep. contact",
  "CertName": "NBTC",
  "Country": "THAILAND",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "1. Company name\n2. Address\n3.Contact person\n4. Contact number\n5. contact email\n6. website(optional)",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac173"
  },
  "ServiceCode": "EG-NTRA",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Local Representative Letter of Attestation",
  "Name": "LoA (Letter of Authorization) to  SoftConceptAfrica Gabon ",
  "CertName": "NTRA",
  "Country": "EGYPT",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac174"
  },
  "ServiceCode": "EG-NTRA",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product Internal Photos",
  "Name": "Product Internal Photos",
  "CertName": "NTRA",
  "Country": "EGYPT",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "from partner Soft Concept Africa",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac17e"
  },
  "ServiceCode": "BR-ANAT",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "Product Technical Specification",
  "CertName": "ANATEL",
  "Country": "BRAZIL",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac226"
  },
  "ServiceCode": "US-FCC9",
  "Group": "Module C",
  "GroupDescription": "FCC Permissive change",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Declaration Letters",
  "Name": "C2PC-Class II Permissive change",
  "CertName": "FCC",
  "Country": "UNITED STATES",
  "ProjectType": "Renew",
  "DocumentFeature": "Country Specific",
  "CertField": "",
  "RemarkToClient": "Letter for permissive change",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac27e"
  },
  "ServiceCode": "PK-PTA9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Reports",
  "DocumentType": "CE EMC Test Reports",
  "Name": "CE EMC report",
  "CertName": "PTA",
  "Country": "PAKISTAN",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac29c"
  },
  "ServiceCode": "SA-CITC",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "CST",
  "Country": "SAUDI ARABIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2aa"
  },
  "ServiceCode": "VN-ICT9",
  "Group": "Renewal",
  "GroupDescription": "Renewal(Server)",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Local Representative Letter of Attestation",
  "Name": "LoA",
  "CertName": "ICT",
  "Country": "VIET NAM",
  "ProjectType": "Renew",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "LoA from Manufacturer to real importer",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2cb"
  },
  "ServiceCode": "OM-TRA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DoC",
  "CertName": "TRA",
  "Country": "OMAN",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS",
  "RemarkToClient": "RoHS standard should be listed in the DoC",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2df"
  },
  "ServiceCode": "VE-CONA",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "FCC RF Test Report",
  "Name": "FCC test report",
  "CertName": "CONATEL",
  "Country": "VENEZUELA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac369"
  },
  "ServiceCode": "BS-URCA",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "URCA",
  "Country": "BAHAMAS",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3ac"
  },
  "ServiceCode": "DJ-MCCP",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "MCCPT",
  "Country": "DJIBOUTI",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3b5"
  },
  "ServiceCode": "ET-ETA9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "ETA",
  "Country": "ETHIOPIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3cb"
  },
  "ServiceCode": "GH-NCA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "NCA",
  "Country": "GHANA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3e1"
  },
  "ServiceCode": "KE-CCK9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CB Safety Report and Certificate",
  "Name": "Safety report & cert",
  "CertName": "CCK",
  "Country": "KENYA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3f0"
  },
  "ServiceCode": "LR-LTA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "LTA",
  "Country": "LIBERIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4bf"
  },
  "ServiceCode": "KH-ISC9",
  "Group": "Module A",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Declaration of Modular Report for End Product",
  "Name": "Declaration of modular report for end product",
  "CertName": "ISC",
  "Country": "CAMBODIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac509"
  },
  "ServiceCode": "MY-SIRI",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CB Safety Report and Certificate",
  "Name": "CB/LVD report & cert",
  "CertName": "SIRIM(ST)",
  "Country": "MALAYSIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac527"
  },
  "ServiceCode": "HT-CONA",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "FCC Grant (ID)",
  "Name": "FCC ID",
  "CertName": "CONATEL",
  "Country": "HAITI",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac38e"
  },
  "ServiceCode": "BF-ARTE",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "ARTEL",
  "Country": "BURKINA FASO",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac522"
  },
  "ServiceCode": "HT-CONA",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "CONATEL",
  "Country": "HAITI",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac429"
  },
  "ServiceCode": "NE-ARM9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "USER MANUAL",
  "CertName": "ARM",
  "Country": "NIGER",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac348"
  },
  "ServiceCode": "BJ-ARCE",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Others",
  "DocumentType": "Others Documents",
  "Name": "Business license of manufacturer",
  "CertName": "ARCEP",
  "Country": "BENIN",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac349"
  },
  "ServiceCode": "BJ-ARCE",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "ARCEP",
  "Country": "BENIN",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac37d"
  },
  "ServiceCode": "AW-DTA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "FCC Grant (ID)",
  "Name": "FCC ID",
  "CertName": "DTZ",
  "Country": "ARUBA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac37e"
  },
  "ServiceCode": "BI-ARCT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "ARCT",
  "Country": "BURUNDI",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac38a"
  },
  "ServiceCode": "CV-ANAC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "ANAC",
  "Country": "CAPE VERDE",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac420"
  },
  "ServiceCode": "NA-NCC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "USER MANUAL",
  "CertName": "CRAN",
  "Country": "NAMIBIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac479"
  },
  "ServiceCode": "ZM-ZICT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "ZICTA",
  "Country": "ZAMBIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac487"
  },
  "ServiceCode": "AG-ABTD",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "ABTD",
  "Country": "ANTIGUA AND BARBUDA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4a7"
  },
  "ServiceCode": "BZ-PUC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "PUC",
  "Country": "BELIZE",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac33f"
  },
  "ServiceCode": "MG-CRC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "SAR/MPE Test Reports",
  "Name": "SAR/MPE report",
  "CertName": "CRC",
  "Country": "MONGOLIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac342"
  },
  "ServiceCode": "MG-CRC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CB Safety Report and Certificate",
  "Name": "Safety cert",
  "CertName": "CRC",
  "Country": "MONGOLIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac39a"
  },
  "ServiceCode": "KM-ANTI",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "Product photo",
  "CertName": "ANTIC",
  "Country": "COMOROS",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3a8"
  },
  "ServiceCode": "DJ-MCCP",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "MCCPT",
  "Country": "DJIBOUTI",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3ba"
  },
  "ServiceCode": "GA-ARCE",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "ARCEP",
  "Country": "GABON",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3bc"
  },
  "ServiceCode": "GA-ARCE",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CB Safety Report and Certificate",
  "Name": "Safety report & Cert",
  "CertName": "ARCEP",
  "Country": "GABON",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3df"
  },
  "ServiceCode": "KE-CCK9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE EMC Test Reports",
  "Name": "EMC report",
  "CertName": "CCK",
  "Country": "KENYA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3ea"
  },
  "ServiceCode": "LS-LCA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "LCA",
  "Country": "LESOTHO",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3f3"
  },
  "ServiceCode": "LY-GTA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "GTA",
  "Country": "LIBYA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac407"
  },
  "ServiceCode": "MV-CAM9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "CAM",
  "Country": "MALDIVES",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac46c"
  },
  "ServiceCode": "UG-UCC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "UCC",
  "Country": "UGANDA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4c1"
  },
  "ServiceCode": "KH-ISC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "ISC",
  "Country": "CAMBODIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4fa"
  },
  "ServiceCode": "SV-SIGE",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "SIGET",
  "Country": "EL SALVADOR",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac502"
  },
  "ServiceCode": "MY-SIRI",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "SIRIM(ST)",
  "Country": "MALAYSIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac276"
  },
  "ServiceCode": "MY-MCMC",
  "Group": "Generic",
  "GroupDescription": "Common Certification(BT Speaker)",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Others",
  "Name": "Marketing name",
  "CertName": "SIRIM(MCMC)",
  "Country": "MALAYSIA",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "Marketing name will be listed on the cert",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac14e"
  },
  "ServiceCode": "TW-BSMI",
  "Group": "Generic",
  "GroupDescription": "BSMI RPC Required Documents",
  "DocumentCategory": "Labeling",
  "DocumentType": "Label Sample & Location Drawing",
  "Name": "Label Drawing",
  "CertName": "BSMI",
  "Country": "TAIWAN",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "EMC;SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac150"
  },
  "ServiceCode": "TW-NCC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Keyfobs)",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Application Form",
  "Name": "NCC Application form",
  "CertName": "NCC",
  "Country": "TAIWAN",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "目前規定每一上市銷售之低功率射頻器材皆隨附正體中文使用手冊或說明書，\n　投件時可先以英文版做審核，但仍要記得加註NCC警語\n取得審驗證明之低功率射頻器材，非經核准，公司、商號或使用者均不得擅自變更頻率、加大功率或變更原設計之特性及功能。\n低功率射頻器材之使用不得影響飛航安全及干擾合法通信；經發現有干擾現象時，應立即停用，並改善至無干擾時方得繼續使用。\n前述合法通信，指依電信管理法規定作業之無線電通信。\n低功率射頻器材須忍受合法通信或工業、科學及醫療用電波輻射性電機設備之干擾。\n",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac166"
  },
  "ServiceCode": "TH-TISI",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Factory audit",
  "DocumentType": "Product Identification and Traceability",
  "Name": "Product Identification and Traceability",
  "CertName": "TISI",
  "Country": "THAILAND",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac16f"
  },
  "ServiceCode": "PH-NTC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Reports",
  "DocumentType": "Safety Report",
  "Name": "Safety report",
  "CertName": "NTC",
  "Country": "PHILIPPINES",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "for AC product",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac17d"
  },
  "ServiceCode": "TH-TISI",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Others",
  "Name": "Invoice of shipping",
  "CertName": "TISI",
  "Country": "THAILAND",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "SAFETY",
  "RemarkToClient": "to proof that the local rep is the one who recevie the shipment",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac20a"
  },
  "ServiceCode": "US-FCC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "FCC",
  "Country": "UNITED STATES",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac228"
  },
  "ServiceCode": "CW-BTNP",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Application Form",
  "Name": "Application form radio- and tv-recordings ",
  "CertName": "BTNP",
  "Country": "CURAÇAO",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac23f"
  },
  "ServiceCode": "IL-MOC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "MOC",
  "Country": "ISRAEL",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "For 5725-5850MHz, CE report EN 300 440 is needed. ",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac261"
  },
  "ServiceCode": "EG-NTRA",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC ",
  "CertName": "NTRA",
  "Country": "EGYPT",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2a6"
  },
  "ServiceCode": "SA-CITC",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Others",
  "Name": "Product photo",
  "CertName": "CST",
  "Country": "SAUDI ARABIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2bc"
  },
  "ServiceCode": "SY-SYTR",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "SYTRA",
  "Country": "SYRIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS;TELECOM",
  "RemarkToClient": "Product specification",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2da"
  },
  "ServiceCode": "VE-CONA",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "Product Photo",
  "CertName": "CONATEL",
  "Country": "VENEZUELA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac160"
  },
  "ServiceCode": "TH-TISI",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Factory audit",
  "DocumentType": "Organization management and staff competency",
  "Name": "Organization management and staff competency",
  "CertName": "TISI",
  "Country": "THAILAND",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac16c"
  },
  "ServiceCode": "PH-NTC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Application Form",
  "Name": "NTC application form",
  "CertName": "NTC",
  "Country": "PHILIPPINES",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac175"
  },
  "ServiceCode": "EG-NTRA",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "Product External Photos",
  "CertName": "NTRA",
  "Country": "EGYPT",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac17f"
  },
  "ServiceCode": "BR-ANAT",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Applicant info",
  "DocumentType": "Company Profile",
  "Name": "Local Rep. /Manufacture Information ",
  "CertName": "ANATEL",
  "Country": "BRAZIL",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "1. Manufacturer\n2. Brazilian applicant (local rep)",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1ae"
  },
  "ServiceCode": "ZA-ICAS",
  "Group": "Generic",
  "GroupDescription": "Common Certification(WLAN/WWAN)",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "Datasheet",
  "CertName": "ICASA",
  "Country": "SOUTH AFRICA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1e2"
  },
  "ServiceCode": "GQ-ORTE",
  "Group": "Generic",
  "GroupDescription": "Wireless (Field Computer)",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "Product External Photos",
  "CertName": "ORTEL",
  "Country": "EQUATORIAL GUINEA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1f0"
  },
  "ServiceCode": "MR-ARE9",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Wireless Computer)",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "ARE",
  "Country": "MAURITANIA",
  "ProjectType": "New",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1fc"
  },
  "ServiceCode": "TZ-TCRA",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Reports",
  "DocumentType": "CE EMC Test Reports",
  "Name": "CE EMC Test Reports stated in DoC",
  "CertName": "TCRA",
  "Country": "TANZANIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac239"
  },
  "ServiceCode": "AE-TRA9",
  "Group": "Supplemental",
  "GroupDescription": "WWAN Device",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "TAC (GSMA) Letter",
  "Name": "GSMA letter",
  "CertName": "TRA",
  "Country": "UNITED ARAB EMIRATES",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "",
  "RemarkToClient": "If the product is end device, then GSMA letter should be for end device. (for WWAN device only)",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac268"
  },
  "ServiceCode": "IN-WPC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Wireless Server)",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Application Form",
  "Name": "Appilication form",
  "CertName": "WPC",
  "Country": "INDIA",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "Application form",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac28a"
  },
  "ServiceCode": "QA-CRA9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "CRA",
  "Country": "QATAR",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2c0"
  },
  "ServiceCode": "SY-SYTR",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "RF report",
  "CertName": "SYTRA",
  "Country": "SYRIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2c1"
  },
  "ServiceCode": "SY-SYTR",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "Safety Report",
  "Name": "Safety report",
  "CertName": "SYTRA",
  "Country": "SYRIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2c8"
  },
  "ServiceCode": "OM-TRA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CB Safety Report and Certificate",
  "Name": "Safety report",
  "CertName": "TRA",
  "Country": "OMAN",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2f4"
  },
  "ServiceCode": "AZ-AZS9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CB Safety Report and Certificate",
  "Name": "CB/LVD report & Cert",
  "CertName": "AZS",
  "Country": "AZERBAIJAN",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac30c"
  },
  "ServiceCode": "CL-SUBT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Applicant info",
  "DocumentType": "Local Representative Contact Details",
  "Name": "Local rep contact details",
  "CertName": "SUBTEL",
  "Country": "CHILE",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac32c"
  },
  "ServiceCode": "PL-MTIT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "MTIT",
  "Country": "PALESTINE",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac307"
  },
  "ServiceCode": "CO-CRC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE SAR/MPE Test Reports",
  "Name": "SAR/MPE report",
  "CertName": "CRC",
  "Country": "COLOMBIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac178"
  },
  "ServiceCode": "EG-NTRA",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Reports",
  "DocumentType": "CE EMC Test Reports",
  "Name": "CE EMC Test Reports ",
  "CertName": "NTRA",
  "Country": "EGYPT",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac187"
  },
  "ServiceCode": "BR-ANAT",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Product External photos",
  "DocumentType": "Product External Photos",
  "Name": "Product External Photos",
  "CertName": "ANATEL",
  "Country": "BRAZIL",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "External must show all sides, top and bottom of the device",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1f6"
  },
  "ServiceCode": "TZ-TCRA",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DoC",
  "CertName": "TCRA",
  "Country": "TANZANIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac22a"
  },
  "ServiceCode": "BO-ATT9",
  "Group": "Generic",
  "GroupDescription": "Wireless LAN Interface",
  "DocumentCategory": "Product Internal Photos",
  "DocumentType": "Product Internal Photos",
  "Name": "Product Internal Photos",
  "CertName": "ATT",
  "Country": "BOLIVIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac233"
  },
  "ServiceCode": "AE-TRA9",
  "Group": "Generic",
  "GroupDescription": "WLAN Device",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Declaration Letters",
  "Name": "UAE DOC",
  "CertName": "TRA",
  "Country": "UNITED ARAB EMIRATES",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "Should be signed & stamped by manufacturer",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2c6"
  },
  "ServiceCode": "OM-TRA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "TRA",
  "Country": "OMAN",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2fc"
  },
  "ServiceCode": "CG-ARPT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "ARPTC",
  "Country": "CONGO",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac318"
  },
  "ServiceCode": "CM-ART9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CB Safety Report and Certificate",
  "Name": "CB/LVD report & Cert",
  "CertName": "ART",
  "Country": "CAMEROON",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac327"
  },
  "ServiceCode": "PL-MTIT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "MTIT",
  "Country": "PALESTINE",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac29f"
  },
  "ServiceCode": "SA-CITC",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Reports",
  "DocumentType": "CE EMC Test Reports",
  "Name": "CE EMC report",
  "CertName": "CST",
  "Country": "SAUDI ARABIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2f9"
  },
  "ServiceCode": "AZ-AZS9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "AZS",
  "Country": "AZERBAIJAN",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac350"
  },
  "ServiceCode": "TD-ARCE",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "ARCEP",
  "Country": "CHAD",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac403"
  },
  "ServiceCode": "MW-MACR",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "Product photo",
  "CertName": "MACRA",
  "Country": "MALAWI",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac44e"
  },
  "ServiceCode": "SC-MISD",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "MISD",
  "Country": "SEYCHELLES",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac45a"
  },
  "ServiceCode": "EA-ESCC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report ",
  "CertName": "ESCCOM",
  "Country": "ESWATINI",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac508"
  },
  "ServiceCode": "MY-SIRI",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE SAR/MPE Test Reports",
  "Name": "SAR/MPE report",
  "CertName": "SIRIM(ST)",
  "Country": "MALAYSIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac52a"
  },
  "ServiceCode": "HN-CONA",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "CONATEL",
  "Country": "HONDURAS",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4c7"
  },
  "ServiceCode": "KH-ISC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CB Safety Report and Certificate",
  "Name": "CB report & cert",
  "CertName": "ISC",
  "Country": "CAMBODIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac356"
  },
  "ServiceCode": "DZ-ARPC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "ARPCE",
  "Country": "ALGERIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac36c"
  },
  "ServiceCode": "BS-URCA",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "Product photo",
  "CertName": "URCA",
  "Country": "BAHAMAS",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac383"
  },
  "ServiceCode": "BI-ARCT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE EMC Test Reports",
  "Name": "EMC report",
  "CertName": "ARCT",
  "Country": "BURUNDI",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac384"
  },
  "ServiceCode": "BI-ARCT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE SAR/MPE Test Reports",
  "Name": "SAR/MPE report",
  "CertName": "ARCT",
  "Country": "BURUNDI",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3c7"
  },
  "ServiceCode": "GH-NCA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "NCA",
  "Country": "GHANA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3d4"
  },
  "ServiceCode": "GY-NATA",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "NATA",
  "Country": "GUYANA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3f1"
  },
  "ServiceCode": "LR-LTA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "FCC RF Test Report",
  "Name": "FCC report",
  "CertName": "LTA",
  "Country": "LIBERIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3f5"
  },
  "ServiceCode": "LY-GTA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "GTA",
  "Country": "LIBYA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac461"
  },
  "ServiceCode": "TG-ARTP",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "ART&P",
  "Country": "TOGO",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac48e"
  },
  "ServiceCode": "AR-ENAC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "ENACOM",
  "Country": "ARGENTINA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4ae"
  },
  "ServiceCode": "BM-DOT9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "DOT",
  "Country": "BERMUDA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac50e"
  },
  "ServiceCode": "GD-NTRC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "NTRC",
  "Country": "GRENADA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac519"
  },
  "ServiceCode": "GN-ARPT",
  "Group": "Generic",
  "GroupDescription": "common",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "ARPT",
  "Country": "GUINEA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac526"
  },
  "ServiceCode": "HT-CONA",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "FCC RF Test Report",
  "Name": "FCC report",
  "CertName": "CONATEL",
  "Country": "HAITI",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac352"
  },
  "ServiceCode": "TD-ARCE",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "Product photo",
  "CertName": "ARCEP",
  "Country": "CHAD",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac168"
  },
  "ServiceCode": "TH-NBTC",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product Internal Photos",
  "Name": "Sample photo",
  "CertName": "NBTC",
  "Country": "THAILAND",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac19b"
  },
  "ServiceCode": "KR-MSIP",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User Manual(English)",
  "CertName": "MSIP",
  "Country": "SOUTH KOREA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1aa"
  },
  "ServiceCode": "KH-TRC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "Safety Certificate for Power Adapter",
  "Name": "Safety Certificate for Power Adapter-ISC Certificate",
  "CertName": "TRC",
  "Country": "CAMBODIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1c1"
  },
  "ServiceCode": "CN-CCC9",
  "Group": "Generic",
  "GroupDescription": "Panel PC",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "Component Certificate",
  "Name": "Connector cert",
  "CertName": "CCC",
  "Country": "CHINA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1c8"
  },
  "ServiceCode": "CN-CCC9",
  "Group": "Generic",
  "GroupDescription": "Panel PC",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "Product Technical Specification",
  "CertName": "CCC",
  "Country": "CHINA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2a8"
  },
  "ServiceCode": "TH-NBTC",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Declaration Letters",
  "Name": "",
  "CertName": "NBTC",
  "Country": "THAILAND",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "Exemption letter template",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2ea"
  },
  "ServiceCode": "MA-ANRT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "ANRT",
  "Country": "MOROCCO",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac31f"
  },
  "ServiceCode": "AM-PSRC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "PSRC",
  "Country": "ARMENIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac244"
  },
  "ServiceCode": "IL-MOC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "MOC",
  "Country": "ISRAEL",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac256"
  },
  "ServiceCode": "KW-CITR",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Wireless)",
  "DocumentCategory": "Reports",
  "DocumentType": "CE EMC Test Reports",
  "Name": "CE EMC report",
  "CertName": "CITRA",
  "Country": "KUWAIT",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac221"
  },
  "ServiceCode": "US-FCC9",
  "Group": "Module B",
  "GroupDescription": "FCC ID Change /授權",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Authorization letter",
  "Name": "Change in ID",
  "CertName": "FCC",
  "Country": "UNITED STATES",
  "ProjectType": "Renew",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": " Request to change in identification per section 2.933 of FCC rules",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2ac"
  },
  "ServiceCode": "AU-SAA9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Other Applicant Information",
  "Name": "Serial model form",
  "CertName": "SAA",
  "Country": "AUSTRALIA",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac176"
  },
  "ServiceCode": "EG-NTRA",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Reports",
  "DocumentType": "SAR/MPE Test Reports",
  "Name": "CE SAR/MPE Test Reports",
  "CertName": "NTRA",
  "Country": "EGYPT",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac186"
  },
  "ServiceCode": "BR-ANAT",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Product Internal photos",
  "DocumentType": "Product Internal Photos",
  "Name": "Product Internal Photos",
  "CertName": "ANATEL",
  "Country": "BRAZIL",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": " Internal must show Top and Bottom of all boards, with and without shielding ",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac18c"
  },
  "ServiceCode": "MY-MCMC",
  "Group": "Generic",
  "GroupDescription": "Common Certification(BT Speaker)",
  "DocumentCategory": "Applicant info",
  "DocumentType": "Local Representative Contact Details",
  "Name": "Local rep details",
  "CertName": "SIRIM(MCMC)",
  "Country": "MALAYSIA",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "1. Company name\n2. Address\n3. Contact no.\n4. contact person (name/ position)",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1a8"
  },
  "ServiceCode": "KH-TRC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product Internal Photos",
  "Name": "Product Internal Photos",
  "CertName": "TRC",
  "Country": "CAMBODIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1a9"
  },
  "ServiceCode": "KH-TRC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "Product External Photos",
  "CertName": "TRC",
  "Country": "CAMBODIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1d6"
  },
  "ServiceCode": "BW-BTA9",
  "Group": "Generic",
  "GroupDescription": "Wireless (Field Computer)",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "Product Technical Specification",
  "CertName": "BTA",
  "Country": "BOTSWANA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac214"
  },
  "ServiceCode": "US-FCC9",
  "Group": "Supplemental",
  "GroupDescription": "modular approval",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Declaration Letters",
  "Name": "Declaration Letter for modular approval",
  "CertName": "FCC",
  "Country": "UNITED STATES",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "If the equipment is module ",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac241"
  },
  "ServiceCode": "IL-MOC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Reports",
  "DocumentType": "CB Safety Report and Certificate",
  "Name": "CB /CE Safety report & cert",
  "CertName": "MOC",
  "Country": "ISRAEL",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "CB report or LVD report is ok",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac247"
  },
  "ServiceCode": "JO-TRC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification(WLAN Device)",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "TRC",
  "Country": "JORDAN",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac25d"
  },
  "ServiceCode": "IL-SII9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Labeling",
  "DocumentType": "Label Sample & Location Drawing",
  "Name": "Label (English or Hebrew)",
  "CertName": "SII",
  "Country": "ISRAEL",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "",
  "RemarkToClient": "英文或希伯來文產品標籤 (無LOGO要求) (SII 認證階段提供英文標籤一樣可發證, 只是證書標籤欄目會寫 ’不合規’)",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac288"
  },
  "ServiceCode": "QA-CRA9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "CRA",
  "Country": "QATAR",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2ab"
  },
  "ServiceCode": "AU-SAA9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Authorization letter",
  "Name": "LoA ",
  "CertName": "SAA",
  "Country": "AUSTRALIA",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "SAFETY",
  "RemarkToClient": "LoA from clients to Glodacert to submit on behalf",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac18b"
  },
  "ServiceCode": "BR-ANAT",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Others",
  "Name": "Sample traceability",
  "CertName": "ANATEL",
  "Country": "BRAZIL",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3f8"
  },
  "ServiceCode": "MG-ARTE",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "ARTEC",
  "Country": "MADAGASCAR",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac367"
  },
  "ServiceCode": "AO-INAC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "INACOM",
  "Country": "ANGOLA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac377"
  },
  "ServiceCode": "AW-DTA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "DTZ",
  "Country": "ARUBA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac392"
  },
  "ServiceCode": "BF-ARTE",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "ARTEL",
  "Country": "BURKINA FASO",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3b9"
  },
  "ServiceCode": "GA-ARCE",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "Product photo",
  "CertName": "ARCEP",
  "Country": "GABON",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3d1"
  },
  "ServiceCode": "GW-ICGB",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "ICGB",
  "Country": "GUINEA-BISSAU",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac406"
  },
  "ServiceCode": "MV-CAM9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "CAM",
  "Country": "MALDIVES",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac464"
  },
  "ServiceCode": "TN-CERT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "CERT",
  "Country": "TUNISIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac49f"
  },
  "ServiceCode": "BY-UEG9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Others",
  "DocumentType": "Others Documents",
  "Name": "ISO Cert",
  "CertName": "UEG",
  "Country": "BELARUS",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac51c"
  },
  "ServiceCode": "GN-ARPT",
  "Group": "Generic",
  "GroupDescription": "common",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "ARPT",
  "Country": "GUINEA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac34e"
  },
  "ServiceCode": "BJ-ARCE",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Applicant info",
  "DocumentType": "Manufacture Information",
  "Name": "Manufacturer contect information",
  "CertName": "ARCEP",
  "Country": "BENIN",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac36a"
  },
  "ServiceCode": "BS-URCA",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "URCA",
  "Country": "BAHAMAS",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac379"
  },
  "ServiceCode": "AW-DTA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "DTZ",
  "Country": "ARUBA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac380"
  },
  "ServiceCode": "BI-ARCT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "ARCT",
  "Country": "BURUNDI",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3ce"
  },
  "ServiceCode": "GH-NCA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "FCC Grant (ID)",
  "Name": "FCC ID",
  "CertName": "NCA",
  "Country": "GHANA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac401"
  },
  "ServiceCode": "MW-MACR",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "MACRA",
  "Country": "MALAWI",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac402"
  },
  "ServiceCode": "MW-MACR",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "MACRA",
  "Country": "MALAWI",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac417"
  },
  "ServiceCode": "MZ-INCM",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "INCM",
  "Country": "MOZAMBIQUE",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac41d"
  },
  "ServiceCode": "MZ-INCM",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "FCC Grant (ID)",
  "Name": "FCC ID",
  "CertName": "INCM",
  "Country": "MOZAMBIQUE",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac455"
  },
  "ServiceCode": "SL-NATC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "NATCOM",
  "Country": "SIERRA LEONE",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac476"
  },
  "ServiceCode": "ZM-ZICT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "ZICTA",
  "Country": "ZAMBIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac478"
  },
  "ServiceCode": "ZM-ZICT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "ZICTA",
  "Country": "ZAMBIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac488"
  },
  "ServiceCode": "AG-ABTD",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "ABTD",
  "Country": "ANTIGUA AND BARBUDA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4ad"
  },
  "ServiceCode": "BM-DOT9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "DOT",
  "Country": "BERMUDA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4e6"
  },
  "ServiceCode": "DO-INDO",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "INDOTEL",
  "Country": "DOMINICAN REPUBLIC",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac524"
  },
  "ServiceCode": "HT-CONA",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "CONATEL",
  "Country": "HAITI",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac40a"
  },
  "ServiceCode": "MV-CAM9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "CAM",
  "Country": "MALDIVES",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac398"
  },
  "ServiceCode": "KM-ANTI",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "ANTIC",
  "Country": "COMOROS",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3dc"
  },
  "ServiceCode": "KE-CCK9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "Product photo",
  "CertName": "CCK",
  "Country": "KENYA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac416"
  },
  "ServiceCode": "MU-ICTA",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "ICTA",
  "Country": "MAURITIUS",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac43d"
  },
  "ServiceCode": "RW-RURU",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "RURU",
  "Country": "RWANDA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac441"
  },
  "ServiceCode": "RW-RURU",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "RURU",
  "Country": "RWANDA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac49a"
  },
  "ServiceCode": "BB-UNIT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "FCC RF Test Report",
  "Name": "FCC report",
  "CertName": "TU",
  "Country": "BARBADOS",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4c2"
  },
  "ServiceCode": "KH-ISC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Technical files",
  "DocumentType": "Block Diagram",
  "Name": "BLOCK",
  "CertName": "ISC",
  "Country": "CAMBODIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac50b"
  },
  "ServiceCode": "MY-SIRI",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "FCC RF Test Report",
  "Name": "FCC report",
  "CertName": "SIRIM(ST)",
  "Country": "MALAYSIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3a1"
  },
  "ServiceCode": "CI-ARTC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "ARTCI",
  "Country": "COTE D'IOVIRE(IOVRY COAST)",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac21b"
  },
  "ServiceCode": "US-FCC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "EUT Photos",
  "CertName": "FCC",
  "Country": "UNITED STATES",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "External and Internal Photo ",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac21d"
  },
  "ServiceCode": "US-FCC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Technical files",
  "DocumentType": "Product Hardware and/software version",
  "Name": "Software Operational Description",
  "CertName": "FCC",
  "Country": "UNITED STATES",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "Declared that requirements of KDB 594280 D02 U-NII Device Security v01r03 have been met already. ",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac22f"
  },
  "ServiceCode": "BO-ATT9",
  "Group": "Generic",
  "GroupDescription": "Wireless LAN Interface",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "ATT",
  "Country": "BOLIVIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac249"
  },
  "ServiceCode": "JO-TRC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification(WLAN Device)",
  "DocumentCategory": "Reports",
  "DocumentType": "CE EMC Test Reports",
  "Name": "CE EMC report",
  "CertName": "TRC",
  "Country": "JORDAN",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac25e"
  },
  "ServiceCode": "IL-SII9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual (English or Hebrew)",
  "CertName": "SII",
  "Country": "ISRAEL",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;SAFETY",
  "RemarkToClient": "英文或希伯來文使用手冊 (SII 認證階段提供英文手冊一樣可發證, 只是證書相關欄目會寫 ’不合規’)",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac25f"
  },
  "ServiceCode": "IL-SII9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Labeling",
  "DocumentType": "Label Sample & Location Drawing",
  "Name": "Adapter label",
  "CertName": "SII",
  "Country": "ISRAEL",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "EMC;SAFETY",
  "RemarkToClient": "產品若搭配Adapter 出貨, adapter 標籤也要提供",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac273"
  },
  "ServiceCode": "TW-NCC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Keyfobs)",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "Photos",
  "CertName": "NCC",
  "Country": "TAIWAN",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac28d"
  },
  "ServiceCode": "RS-KVAL",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "Kvalitet",
  "Country": "SERBIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2cd"
  },
  "ServiceCode": "OM-TRA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "TRA",
  "Country": "OMAN",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac303"
  },
  "ServiceCode": "CO-CRC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "RF report",
  "CertName": "CRC",
  "Country": "COLOMBIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac315"
  },
  "ServiceCode": "CM-ART9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "ART",
  "Country": "CAMEROON",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac22d"
  },
  "ServiceCode": "BO-ATT9",
  "Group": "Generic",
  "GroupDescription": "Wireless LAN Interface",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User's Manual (English)",
  "CertName": "ATT",
  "Country": "BOLIVIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac280"
  },
  "ServiceCode": "PK-PTA9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "SPEC",
  "CertName": "PTA",
  "Country": "PAKISTAN",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2b9"
  },
  "ServiceCode": "IL-MEPS",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Labeling",
  "DocumentType": "Label Sample & Location Drawing",
  "Name": "EE label",
  "CertName": "MEPS",
  "Country": "ISRAEL",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "ENERGY EFFICIENCY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1ad"
  },
  "ServiceCode": "ZA-ICAS",
  "Group": "Generic",
  "GroupDescription": "Common Certification(WLAN/WWAN)",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "DoC",
  "CertName": "ICASA",
  "Country": "SOUTH AFRICA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1de"
  },
  "ServiceCode": "GQ-ORTE",
  "Group": "Generic",
  "GroupDescription": "Wireless (Field Computer)",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DoC",
  "CertName": "ORTEL",
  "Country": "EQUATORIAL GUINEA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac23d"
  },
  "ServiceCode": "ZA-ICAS",
  "Group": "Generic",
  "GroupDescription": "Common Certification(WLAN/WWAN)",
  "DocumentCategory": "Technical files",
  "DocumentType": "Circuit Diagram",
  "Name": "Circuit Diagram",
  "CertName": "ICASA",
  "Country": "SOUTH AFRICA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "Model name should be mentioned in the Circuit Diagram.",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac255"
  },
  "ServiceCode": "KW-CITR",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Wireless)",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "CITRA",
  "Country": "KUWAIT",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2ee"
  },
  "ServiceCode": "MA-ANRT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "ANRT",
  "Country": "MOROCCO",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2b0"
  },
  "ServiceCode": "HK-OFCA",
  "Group": "Generic",
  "GroupDescription": "Common Certification (AP/ROUTER)",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "Technical / operating manual giving a detailed description of the equipment and its operation ",
  "CertName": "OFCA",
  "Country": "HONG KONG",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "EMC;WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2b1"
  },
  "ServiceCode": "HK-OFCA",
  "Group": "Generic",
  "GroupDescription": "Common Certification (AP/ROUTER)",
  "DocumentCategory": "Applicant info",
  "DocumentType": "Business Registration Certificate",
  "Name": "Business Registration of Certificate Holder",
  "CertName": "OFCA",
  "Country": "HONG KONG",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "EMC;WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac15a"
  },
  "ServiceCode": "TH-TISI",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "Factory/Manufacturer ISO Certificate",
  "Name": "ISO 9001 cert",
  "CertName": "TISI",
  "Country": "THAILAND",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac172"
  },
  "ServiceCode": "PH-NTC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Authorization letter",
  "Name": "Authorization Letter",
  "CertName": "NTC",
  "Country": "PHILIPPINES",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "Glodacert authorized agent",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac192"
  },
  "ServiceCode": "MY-MCMC",
  "Group": "Generic",
  "GroupDescription": "Common Certification(BT Speaker)",
  "DocumentCategory": "Applicant info",
  "DocumentType": "Trademark Authorization",
  "Name": "Trademark authorization letter",
  "CertName": "SIRIM(MCMC)",
  "Country": "MALAYSIA",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "Brand owner authorized applicant (local rep)",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac19f"
  },
  "ServiceCode": "KR-MSIP",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Applicant info",
  "DocumentType": "Company Profile",
  "Name": "製造商公司名稱/地址",
  "CertName": "MSIP",
  "Country": "SOUTH KOREA",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1a1"
  },
  "ServiceCode": "SG-IMDA",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Declaration Letters",
  "Name": "SDoC form",
  "CertName": "IMDA",
  "Country": "SINGAPORE",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "SDoC form",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1be"
  },
  "ServiceCode": "IN-BIS9",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Earbuds with Li-ion Battery)",
  "DocumentCategory": "Reports",
  "DocumentType": "Li-ion Battery Pack (with cell detail) Safety Report",
  "Name": "BIS report and cert for battery and cell",
  "CertName": "BIS",
  "Country": "INDIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1ec"
  },
  "ServiceCode": "MR-ARE9",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Wireless Computer)",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF Test report stated In DoC",
  "CertName": "ARE",
  "Country": "MAURITANIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac236"
  },
  "ServiceCode": "AE-TRA9",
  "Group": "Generic",
  "GroupDescription": "WLAN Device",
  "DocumentCategory": "Reports",
  "DocumentType": "CE EMC Test Reports",
  "Name": "CE EMC report",
  "CertName": "TRA",
  "Country": "UNITED ARAB EMIRATES",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac243"
  },
  "ServiceCode": "IL-MOC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "Product Technical Specification",
  "CertName": "MOC",
  "Country": "ISRAEL",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "operating frequency, EIRP and product spec should be included.",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac28e"
  },
  "ServiceCode": "RS-KVAL",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Reports",
  "DocumentType": "CB Safety Report and Certificate",
  "Name": "CB report & cert",
  "CertName": "Kvalitet",
  "Country": "SERBIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac31b"
  },
  "ServiceCode": "CM-ART9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "ART",
  "Country": "CAMEROON",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac386"
  },
  "ServiceCode": "BI-ARCT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Applicant info",
  "DocumentType": "Manufacture Information",
  "Name": "Manufacturer information",
  "CertName": "ARCT",
  "Country": "BURUNDI",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac389"
  },
  "ServiceCode": "CV-ANAC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "ANAC",
  "Country": "CAPE VERDE",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3b1"
  },
  "ServiceCode": "ET-ETA9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "ETA",
  "Country": "ETHIOPIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3b3"
  },
  "ServiceCode": "ET-ETA9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "ETA",
  "Country": "ETHIOPIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3c8"
  },
  "ServiceCode": "GH-NCA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "NCA",
  "Country": "GHANA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3de"
  },
  "ServiceCode": "KE-CCK9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "CCK",
  "Country": "KENYA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac457"
  },
  "ServiceCode": "EA-ESCC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "ESCCOM",
  "Country": "ESWATINI",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3a7"
  },
  "ServiceCode": "CI-ARTC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "ARTCI",
  "Country": "COTE D'IOVIRE(IOVRY COAST)",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3a9"
  },
  "ServiceCode": "DJ-MCCP",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "MCCPT",
  "Country": "DJIBOUTI",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3e8"
  },
  "ServiceCode": "LS-LCA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE EMC Test Reports",
  "Name": "CE EMC report",
  "CertName": "LCA",
  "Country": "LESOTHO",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3ec"
  },
  "ServiceCode": "LR-LTA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "LTA",
  "Country": "LIBERIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac44a"
  },
  "ServiceCode": "SN-ARTP",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "ARTP",
  "Country": "SENEGAL",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4b9"
  },
  "ServiceCode": "BN-AITI",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CB Safety Report and Certificate",
  "Name": "Safety report & cert",
  "CertName": "AITI",
  "Country": "BRUNEI DARUSSALAM",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4bb"
  },
  "ServiceCode": "BN-AITI",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Other Applicant Information",
  "Name": "Selling price of product",
  "CertName": "AITI",
  "Country": "BRUNEI DARUSSALAM",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4fc"
  },
  "ServiceCode": "SV-SIGE",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report ",
  "CertName": "SIGET",
  "Country": "EL SALVADOR",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4ff"
  },
  "ServiceCode": "SV-SIGE",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "FCC Grant (ID)",
  "Name": "FCC ID",
  "CertName": "SIGET",
  "Country": "EL SALVADOR",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3fe"
  },
  "ServiceCode": "MG-ARTE",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "FCC RF Test Report",
  "Name": "FCC report",
  "CertName": "ARTEC",
  "Country": "MADAGASCAR",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac44c"
  },
  "ServiceCode": "SC-MISD",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "MISD",
  "Country": "SEYCHELLES",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac511"
  },
  "ServiceCode": "GD-NTRC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "FCC RF Test Report",
  "Name": "FCC report ",
  "CertName": "NTRC",
  "Country": "GRENADA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac353"
  },
  "ServiceCode": "TD-ARCE",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "ARCEP",
  "Country": "CHAD",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3d0"
  },
  "ServiceCode": "GW-ICGB",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "ICGB",
  "Country": "GUINEA-BISSAU",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3f9"
  },
  "ServiceCode": "MG-ARTE",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "ARTEC",
  "Country": "MADAGASCAR",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac422"
  },
  "ServiceCode": "NA-NCC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "CRAN",
  "Country": "NAMIBIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac470"
  },
  "ServiceCode": "UG-UCC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "UCC",
  "Country": "UGANDA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac47b"
  },
  "ServiceCode": "ZM-ZICT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE EMC Test Reports",
  "Name": "EMC report ",
  "CertName": "ZICTA",
  "Country": "ZAMBIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac49e"
  },
  "ServiceCode": "BY-UEG9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "UEG",
  "Country": "BELARUS",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4c0"
  },
  "ServiceCode": "KH-ISC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "ISC",
  "Country": "CAMBODIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4ea"
  },
  "ServiceCode": "EC-ARCO",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "ARCOTEL",
  "Country": "ECUADOR",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac52b"
  },
  "ServiceCode": "HN-CONA",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "PHOTO",
  "CertName": "CONATEL",
  "Country": "HONDURAS",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac155"
  },
  "ServiceCode": "EX-EAEU",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (Local)",
  "Name": "User Manual in Russian",
  "CertName": "EAEU",
  "Country": "RUSSIAN FEDERATION",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "EMC;SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac15f"
  },
  "ServiceCode": "TH-TISI",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Factory audit",
  "DocumentType": "Procedure (QP) or work instruction (WI)",
  "Name": "Procedure (QP) or work instruction (WI)",
  "CertName": "TISI",
  "Country": "THAILAND",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac16e"
  },
  "ServiceCode": "PH-NTC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "External Photo of Equipment",
  "CertName": "NTC",
  "Country": "PHILIPPINES",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac177"
  },
  "ServiceCode": "EG-NTRA",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF Test Report",
  "CertName": "NTRA",
  "Country": "EGYPT",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac189"
  },
  "ServiceCode": "BR-ANAT",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Labeling",
  "DocumentType": "Label Sample & Location Drawing",
  "Name": "Label Sample & Location Drawing",
  "CertName": "ANATEL",
  "Country": "BRAZIL",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "Draft of the ANATEL ID placed on the product label:ANATEL: HHHHH-YY-FFFFF\nNotes: (1) ANATEL logo on the label is optional.\n(2) QR code or e-label is also possible in some cases ",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac196"
  },
  "ServiceCode": "TW-NCC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Keyfobs)",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Application Form",
  "Name": "電信管制射頻器材型式認證申請書",
  "CertName": "NCC",
  "Country": "TAIWAN",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac19d"
  },
  "ServiceCode": "KR-MSIP",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Applicant info",
  "DocumentType": "Company Profile",
  "Name": "報告申請公司名稱/地址",
  "CertName": "MSIP",
  "Country": "SOUTH KOREA",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1a3"
  },
  "ServiceCode": "SG-IMDA",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "Product SPEC",
  "CertName": "IMDA",
  "Country": "SINGAPORE",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1b5"
  },
  "ServiceCode": "ZA-ICAS",
  "Group": "Generic",
  "GroupDescription": "Common Certification(WLAN/WWAN)",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "EUT External Photos",
  "CertName": "ICASA",
  "Country": "SOUTH AFRICA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1b7"
  },
  "ServiceCode": "IN-BIS9",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Earbuds with Li-ion Battery)",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "Product Technical Specification",
  "CertName": "BIS",
  "Country": "INDIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1bd"
  },
  "ServiceCode": "IN-BIS9",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Earbuds with Li-ion Battery)",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "Component Certificate",
  "Name": "BIS report and cert for battery and cell",
  "CertName": "BIS",
  "Country": "INDIA",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1d4"
  },
  "ServiceCode": "BW-BTA9",
  "Group": "Generic",
  "GroupDescription": "Wireless (Field Computer)",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Local Representative Letter of Attestation",
  "Name": "LoA",
  "CertName": "BTA",
  "Country": "BOTSWANA",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1e3"
  },
  "ServiceCode": "GQ-ORTE",
  "Group": "Generic",
  "GroupDescription": "Wireless (Field Computer)",
  "DocumentCategory": "Reports",
  "DocumentType": "RoHS Report",
  "Name": "ROHS Test report stated on DoC",
  "CertName": "ORTEL",
  "Country": "EQUATORIAL GUINEA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1e5"
  },
  "ServiceCode": "GQ-ORTE",
  "Group": "Generic",
  "GroupDescription": "Wireless (Field Computer)",
  "DocumentCategory": "Reports",
  "DocumentType": "Safety Report",
  "Name": "Safety Test report stated on DoC",
  "CertName": "ORTEL",
  "Country": "EQUATORIAL GUINEA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1ed"
  },
  "ServiceCode": "MR-ARE9",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Wireless Computer)",
  "DocumentCategory": "Reports",
  "DocumentType": "CE EMC Test Reports",
  "Name": "CE EMC  Test report stated In DoC",
  "CertName": "ARE",
  "Country": "MAURITANIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1f1"
  },
  "ServiceCode": "MR-ARE9",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Wireless Computer)",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product Internal Photos",
  "Name": "Product Internal Photos",
  "CertName": "ARE",
  "Country": "MAURITANIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1f7"
  },
  "ServiceCode": "TZ-TCRA",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "TCRA",
  "Country": "TANZANIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac1fa"
  },
  "ServiceCode": "TZ-TCRA",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "TCRA",
  "Country": "TANZANIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac21a"
  },
  "ServiceCode": "US-FCC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product Internal Photos",
  "Name": "EUT Photos",
  "CertName": "FCC",
  "Country": "UNITED STATES",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "External and Internal Photo ",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac238"
  },
  "ServiceCode": "AE-TRA9",
  "Group": "Generic",
  "GroupDescription": "WLAN Device",
  "DocumentCategory": "Reports",
  "DocumentType": "CE SAR/MPE Test Reports",
  "Name": "CE SAR/MPE report",
  "CertName": "TRA",
  "Country": "UNITED ARAB EMIRATES",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac257"
  },
  "ServiceCode": "KW-CITR",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Wireless)",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User's Manual (English)",
  "CertName": "CITRA",
  "Country": "KUWAIT",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac270"
  },
  "ServiceCode": "TW-NCC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Keyfobs)",
  "DocumentCategory": "Technical files",
  "DocumentType": "Block Diagram",
  "Name": "Block diagram",
  "CertName": "NCC",
  "Country": "TAIWAN",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac286"
  },
  "ServiceCode": "QA-CRA9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Reports",
  "DocumentType": "CE EMC Test Reports",
  "Name": "CE EMC report",
  "CertName": "CRA",
  "Country": "QATAR",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac290"
  },
  "ServiceCode": "RS-KVAL",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Reports",
  "DocumentType": "SAR/MPE Test Reports",
  "Name": "SAR / MPE report",
  "CertName": "Kvalitet",
  "Country": "SERBIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac297"
  },
  "ServiceCode": "RS-RATE",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Reports",
  "DocumentType": "CE EMC Test Reports",
  "Name": "CE EMC report",
  "CertName": "RATEL",
  "Country": "SERBIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2ad"
  },
  "ServiceCode": "HK-OFCA",
  "Group": "Generic",
  "GroupDescription": "Common Certification (AP/ROUTER)",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Application Form",
  "Name": "HKSTC Application form(s) (REV J),",
  "CertName": "OFCA",
  "Country": "HONG KONG",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "EMC;WIRELESS;TELECOM",
  "RemarkToClient": "HKSTC Application form(s) (REV J), which could be download at this link: http://www.stc.group/en/services/detail/telecom-equipment-certification-scheme-for-hk",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2b6"
  },
  "ServiceCode": "IL-MEPS",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "MEPS",
  "Country": "ISRAEL",
  "ProjectType": "New",
  "DocumentFeature": "Country Specific",
  "CertField": "ENERGY EFFICIENCY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2ef"
  },
  "ServiceCode": "MA-ANRT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "ANRT",
  "Country": "MOROCCO",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac2fe"
  },
  "ServiceCode": "CG-ARPT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "ARPTC",
  "Country": "CONGO",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac304"
  },
  "ServiceCode": "CO-CRC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "FCC RF Test Report",
  "Name": "RF report",
  "CertName": "CRC",
  "Country": "COLOMBIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac312"
  },
  "ServiceCode": "CL-SUBT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "SAR/MPE Test Reports",
  "Name": "SAR/MPE report",
  "CertName": "SUBTEL",
  "Country": "CHILE",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac31a"
  },
  "ServiceCode": "CM-ART9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE SAR/MPE Test Reports",
  "Name": "SAR/MPE report",
  "CertName": "ART",
  "Country": "CAMEROON",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac47f"
  },
  "ServiceCode": "AI-PUC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "PUC",
  "Country": "ANGUILLA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac518"
  },
  "ServiceCode": "GN-ARPT",
  "Group": "Generic",
  "GroupDescription": "common",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "ARPT",
  "Country": "GUINEA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac34a"
  },
  "ServiceCode": "BJ-ARCE",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CB Safety Report and Certificate",
  "Name": "Safety report & cert",
  "CertName": "ARCEP",
  "Country": "BENIN",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac355"
  },
  "ServiceCode": "TD-ARCE",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Application Form",
  "Name": "Application form * 3",
  "CertName": "ARCEP",
  "Country": "CHAD",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac359"
  },
  "ServiceCode": "DZ-ARPC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Applicant info",
  "DocumentType": "Local Representative Contact Details",
  "Name": "local rep contact details",
  "CertName": "ARPCE",
  "Country": "ALGERIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac36d"
  },
  "ServiceCode": "BS-URCA",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "FCC RF Test Report",
  "Name": "FCC Report",
  "CertName": "URCA",
  "Country": "BAHAMAS",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac373"
  },
  "ServiceCode": "ZW-POTR",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CB Safety Report and Certificate",
  "Name": "CB/LVD report & Cert",
  "CertName": "POTRAZ",
  "Country": "ZIMBABWE",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac37c"
  },
  "ServiceCode": "AW-DTA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "FCC RF Test Report",
  "Name": "FCC RF report",
  "CertName": "DTZ",
  "Country": "ARUBA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3da"
  },
  "ServiceCode": "KE-CCK9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "CCK",
  "Country": "KENYA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3e4"
  },
  "ServiceCode": "LS-LCA9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "LCA",
  "Country": "LESOTHO",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac41f"
  },
  "ServiceCode": "NA-NCC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "CRAN",
  "Country": "NAMIBIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac421"
  },
  "ServiceCode": "NA-NCC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "PRODUCT PHOTO",
  "CertName": "CRAN",
  "Country": "NAMIBIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac424"
  },
  "ServiceCode": "NA-NCC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CB Safety Report and Certificate",
  "Name": "CB report & Cert",
  "CertName": "CRAN",
  "Country": "NAMIBIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac435"
  },
  "ServiceCode": "NG-NCC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Applicant info",
  "DocumentType": "Local Representative Contact Details",
  "Name": "Local rep contact details",
  "CertName": "NCC",
  "Country": "NIGERIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac45f"
  },
  "ServiceCode": "TG-ARTP",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Application Form",
  "Name": "Application form",
  "CertName": "ART&P",
  "Country": "TOGO",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac469"
  },
  "ServiceCode": "TN-CERT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "CERT",
  "Country": "TUNISIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac47a"
  },
  "ServiceCode": "ZM-ZICT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CB Safety Report and Certificate",
  "Name": "Safety report & cert",
  "CertName": "ZICTA",
  "Country": "ZAMBIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac47d"
  },
  "ServiceCode": "ZM-ZICT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "FCC RF Test Report",
  "Name": "FCC report",
  "CertName": "ZICTA",
  "Country": "ZAMBIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac47e"
  },
  "ServiceCode": "ZM-ZICT",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "FCC Grant (ID)",
  "Name": "FCC ID",
  "CertName": "ZICTA",
  "Country": "ZAMBIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac48c"
  },
  "ServiceCode": "AG-ABTD",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "FCC Grant (ID)",
  "Name": "FCC ID",
  "CertName": "ABTD",
  "Country": "ANTIGUA AND BARBUDA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac490"
  },
  "ServiceCode": "AR-ENAC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Technical files",
  "DocumentType": "Block Diagram",
  "Name": "BLOCK",
  "CertName": "ENACOM",
  "Country": "ARGENTINA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac492"
  },
  "ServiceCode": "AR-ENAC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Applicant info",
  "DocumentType": "Local Representative Contact Details",
  "Name": "Local rep contact details",
  "CertName": "ENACOM",
  "Country": "ARGENTINA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4a8"
  },
  "ServiceCode": "BZ-PUC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "PUC",
  "Country": "BELIZE",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4b0"
  },
  "ServiceCode": "BM-DOT9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "DOT",
  "Country": "BERMUDA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4f9"
  },
  "ServiceCode": "SV-SIGE",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "SIGET",
  "Country": "EL SALVADOR",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac515"
  },
  "ServiceCode": "GT-SIT9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "SIT",
  "Country": "GUATEMALA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac51b"
  },
  "ServiceCode": "GN-ARPT",
  "Group": "Generic",
  "GroupDescription": "common",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "PHOTO",
  "CertName": "ARPT",
  "Country": "GUINEA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac52d"
  },
  "ServiceCode": "HN-CONA",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "CONATEL",
  "Country": "HONDURAS",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac458"
  },
  "ServiceCode": "EA-ESCC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "ESCCOM",
  "Country": "ESWATINI",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4b1"
  },
  "ServiceCode": "BM-DOT9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "FCC RF Test Report",
  "Name": "FCC report",
  "CertName": "DOT",
  "Country": "BERMUDA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac347"
  },
  "ServiceCode": "BJ-ARCE",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "Product photo",
  "CertName": "ARCEP",
  "Country": "BENIN",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac354"
  },
  "ServiceCode": "TD-ARCE",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "ARCEP",
  "Country": "CHAD",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac397"
  },
  "ServiceCode": "KM-ANTI",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "ANTIC",
  "Country": "COMOROS",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac438"
  },
  "ServiceCode": "NG-NCC9",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Reports",
  "DocumentType": "CE EMC Test Reports",
  "Name": "EMC REPORT",
  "CertName": "NCC",
  "Country": "NIGERIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac462"
  },
  "ServiceCode": "TG-ARTP",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "ART&P",
  "Country": "TOGO",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4a9"
  },
  "ServiceCode": "BZ-PUC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "PUC",
  "Country": "BELIZE",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4be"
  },
  "ServiceCode": "KH-ISC9",
  "Group": "Module A",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "Authorization letter for using module report",
  "CertName": "ISC",
  "Country": "CAMBODIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac39b"
  },
  "ServiceCode": "KM-ANTI",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "ANTIC",
  "Country": "COMOROS",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4c5"
  },
  "ServiceCode": "KH-ISC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE EMC Test Reports",
  "Name": "EMC report",
  "CertName": "ISC",
  "Country": "CAMBODIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac3c3"
  },
  "ServiceCode": "GM-PURA",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "CE DOC",
  "CertName": "PURA",
  "Country": "GAMBIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac40c"
  },
  "ServiceCode": "MR-ARE9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "ARE",
  "Country": "MAURITANIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac42b"
  },
  "ServiceCode": "NE-ARM9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Technical files",
  "DocumentType": "Circuit Diagram",
  "Name": "CIRCUIT",
  "CertName": "ARM",
  "Country": "NIGER",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "EMC;WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac484"
  },
  "ServiceCode": "AI-PUC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "FCC RF Test Report",
  "Name": "FCC report",
  "CertName": "PUC",
  "Country": "ANGUILLA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4c6"
  },
  "ServiceCode": "KH-ISC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE SAR/MPE Test Reports",
  "Name": "SAR/MPE report",
  "CertName": "ISC",
  "Country": "CAMBODIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac528"
  },
  "ServiceCode": "HN-CONA",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "CONATEL",
  "Country": "HONDURAS",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac50f"
  },
  "ServiceCode": "GD-NTRC",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "NTRC",
  "Country": "GRENADA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac51a"
  },
  "ServiceCode": "GN-ARPT",
  "Group": "Generic",
  "GroupDescription": "common",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "SPEC",
  "CertName": "ARPT",
  "Country": "GUINEA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac530"
  },
  "ServiceCode": "ID-SDPP",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "SDPPI",
  "Country": "INDONESIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4aa"
  },
  "ServiceCode": "BZ-PUC9",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "FCC RF Test Report",
  "Name": "FCC report",
  "CertName": "PUC",
  "Country": "BELIZE",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4b7"
  },
  "ServiceCode": "BN-AITI",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report ",
  "CertName": "AITI",
  "Country": "BRUNEI DARUSSALAM",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4cc"
  },
  "ServiceCode": "CR-SUTE",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User manual",
  "CertName": "SUTEL",
  "Country": "COSTA RICA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac4ef"
  },
  "ServiceCode": "EC-ARCO",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "ARCOTEL",
  "Country": "ECUADOR",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac501"
  },
  "ServiceCode": "MY-SIRI",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Power of Attorney",
  "Name": "POA",
  "CertName": "SIRIM(ST)",
  "Country": "MALAYSIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac50a"
  },
  "ServiceCode": "MY-SIRI",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "Safety Certificate for Additional Power Adapter",
  "Name": "Adapter safety report & cert",
  "CertName": "SIRIM(ST)",
  "Country": "MALAYSIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "SAFETY",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6588866b8dae0cd6c0"
  },
  "ServiceCode": "CB-ITAV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(ITAV)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Application Form",
  "Name": "",
  "CertName": "CB-ITE/AV",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:17.336Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:17.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6488866b8dae0cd6b4"
  },
  "ServiceCode": "CB-ITAV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(ITAV)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Business Registration Certificate",
  "Name": "",
  "CertName": "CB-ITE/AV",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:16.630Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:16.630Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac544"
  },
  "ServiceCode": "",
  "Group": "Common",
  "GroupDescription": "Common`s Template",
  "DocumentCategory": "Labeling",
  "DocumentType": "Packing Drawing",
  "Name": "Labeling Drawing ,Location ",
  "CertName": "",
  "Country": "",
  "ProjectType": "New",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5888866b8dae0cd5f3"
  },
  "ServiceCode": "DN-MDNV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Marine)",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "Component Certificate",
  "Name": "",
  "CertName": "Marine-DNV",
  "Country": "DNV",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:04.429Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:04.429Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6188866b8dae0cd684"
  },
  "ServiceCode": "CB-BAT0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(BAT0)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Declaration Letters",
  "Name": "",
  "CertName": "CB-Battery",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:13.817Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:13.817Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6388866b8dae0cd69c"
  },
  "ServiceCode": "CB-BAT0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(BAT0)",
  "DocumentCategory": "Technical files",
  "DocumentType": "Li-ion Battery Pack (with cell detail) Safety Report",
  "Name": "",
  "CertName": "CB-Battery",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:15.263Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:15.263Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b8288866b8dae0cd8a9"
  },
  "ServiceCode": "UL-ITAV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(ITAV)",
  "DocumentCategory": "Technical files",
  "DocumentType": "Circuit Diagram",
  "Name": "",
  "CertName": "UL-ITE/AV",
  "Country": "UL",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:46.443Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:46.443Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b8a88866b8dae0cd932"
  },
  "ServiceCode": "UL-UMED",
  "Group": "Generic",
  "GroupDescription": "Common Certification(MED0)",
  "DocumentCategory": "Technical files",
  "DocumentType": "PCB Layout",
  "Name": "",
  "CertName": "UL-Medical",
  "Country": "UL",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:54.688Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:54.688Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6488866b8dae0cd6ba"
  },
  "ServiceCode": "CB-ITAV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(ITAV)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Manufacture Information",
  "Name": "",
  "CertName": "CB-ITE/AV",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:16.996Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:16.996Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5c88866b8dae0cd62d"
  },
  "ServiceCode": "PU-PU85",
  "Group": "Generic",
  "GroupDescription": "Common Certification(61850)",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Application Form",
  "Name": "",
  "CertName": "61850",
  "Country": "61850",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:08.486Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:08.486Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6e88866b8dae0cd750"
  },
  "ServiceCode": "CB-IDS0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(IDS0)",
  "DocumentCategory": "Labeling",
  "DocumentType": "Label Sample & Location Drawing",
  "Name": "",
  "CertName": "CB-Industrial",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:26.516Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:26.516Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b8788866b8dae0cd902"
  },
  "ServiceCode": "UL-UMED",
  "Group": "Generic",
  "GroupDescription": "Common Certification(MED0)",
  "DocumentCategory": "Labeling",
  "DocumentType": "Label Sample & Location Drawing",
  "Name": "",
  "CertName": "UL-Medical",
  "Country": "UL",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:51.604Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:51.604Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5888866b8dae0cd5f9"
  },
  "ServiceCode": "DN-MDNV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Marine)",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product Internal Photos",
  "Name": "",
  "CertName": "Marine-DNV",
  "Country": "DNV",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:04.781Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:04.781Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7c88866b8dae0cd834"
  },
  "ServiceCode": "UL-BAT0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(BAT0)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Company Profile",
  "Name": "",
  "CertName": "UL-Battery",
  "Country": "UL",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:40.341Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:40.341Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5788866b8dae0cd5de"
  },
  "ServiceCode": "RA-RAIL",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Railway)",
  "DocumentCategory": "Technical files",
  "DocumentType": "Component Dimension",
  "Name": "",
  "CertName": "RailWay-50155",
  "Country": "50155",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:03.183Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:03.183Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5e88866b8dae0cd64e"
  },
  "ServiceCode": "PU-PU85",
  "Group": "Generic",
  "GroupDescription": "Common Certification(61850)",
  "DocumentCategory": "Technical files",
  "DocumentType": "Circuit Diagram",
  "Name": "",
  "CertName": "61850",
  "Country": "61850",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:10.399Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:10.399Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6d88866b8dae0cd743"
  },
  "ServiceCode": "CB-IDS0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(IDS0)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Other Applicant Information",
  "Name": "",
  "CertName": "CB-Industrial",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:25.723Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:25.723Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7088866b8dae0cd77a"
  },
  "ServiceCode": "CB-ATEX",
  "Group": "Generic",
  "GroupDescription": "Common Certification(ATEX)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Business Registration Certificate",
  "Name": "",
  "CertName": "CB-ATEX",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:28.925Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:28.925Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b8b88866b8dae0cd93b"
  },
  "ServiceCode": "UL-UMED",
  "Group": "Generic",
  "GroupDescription": "Common Certification(MED0)",
  "DocumentCategory": "Technical files",
  "DocumentType": "Risk Assessment",
  "Name": "",
  "CertName": "UL-Medical",
  "Country": "UL",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:55.276Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:55.276Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7c88866b8dae0cd837"
  },
  "ServiceCode": "UL-BAT0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(BAT0)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Business Registration Certificate",
  "Name": "",
  "CertName": "UL-Battery",
  "Country": "UL",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:40.515Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:40.515Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5388866b8dae0cd5a5"
  },
  "ServiceCode": "RA-RAIL",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Railway)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Manufacture Information",
  "Name": "",
  "CertName": "RailWay-50155",
  "Country": "50155",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:26:59.811Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:26:59.811Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5688866b8dae0cd5d5"
  },
  "ServiceCode": "RA-RAIL",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Railway)",
  "DocumentCategory": "Technical files",
  "DocumentType": "Product Hardware and/software version",
  "Name": "",
  "CertName": "RailWay-50155",
  "Country": "50155",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:02.671Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:02.671Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5888866b8dae0cd5f6"
  },
  "ServiceCode": "DN-MDNV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Marine)",
  "DocumentCategory": "Labeling",
  "DocumentType": "Label Sample & Location Drawing",
  "Name": "",
  "CertName": "Marine-DNV",
  "Country": "DNV",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:04.604Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:04.604Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7588866b8dae0cd7c8"
  },
  "ServiceCode": "CB-IECE",
  "Group": "Generic",
  "GroupDescription": "Common Certification(IECE)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Declaration Letters",
  "Name": "",
  "CertName": "CB-IECEx",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:34.019Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:34.019Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7b88866b8dae0cd828"
  },
  "ServiceCode": "CB-C1D2",
  "Group": "Generic",
  "GroupDescription": "Common Certification(C1D2)",
  "DocumentCategory": "Technical files",
  "DocumentType": "CDF/CCL",
  "Name": "",
  "CertName": "CB-CIDII",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:39.640Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:39.640Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7c88866b8dae0cd840"
  },
  "ServiceCode": "UL-BAT0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(BAT0)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Other Applicant Information",
  "Name": "",
  "CertName": "UL-Battery",
  "Country": "UL",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:41.031Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:41.031Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7d88866b8dae0cd84f"
  },
  "ServiceCode": "UL-BAT0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(BAT0)",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product Internal Photos",
  "Name": "",
  "CertName": "UL-Battery",
  "Country": "UL",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:41.896Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:41.896Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b8688866b8dae0cd8ef"
  },
  "ServiceCode": "UL-UMED",
  "Group": "Generic",
  "GroupDescription": "Common Certification(MED0)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Trademark Authorization",
  "Name": "",
  "CertName": "UL-Medical",
  "Country": "UL",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:50.578Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:50.578Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac53d"
  },
  "ServiceCode": "",
  "Group": "Common",
  "GroupDescription": "Common`s Template",
  "DocumentCategory": "Applicant info",
  "DocumentType": "Local Representative Contact Details",
  "Name": "Local rep contact details",
  "CertName": "",
  "Country": "",
  "ProjectType": "New",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6088866b8dae0cd66c"
  },
  "ServiceCode": "CB-BAT0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(BAT0)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Trademark Authorization",
  "Name": "",
  "CertName": "CB-Battery",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:12.167Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:12.167Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7888866b8dae0cd7f5"
  },
  "ServiceCode": "CB-C1D2",
  "Group": "Generic",
  "GroupDescription": "Common Certification(C1D2)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Company Profile",
  "Name": "",
  "CertName": "CB-CIDII",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:36.657Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:36.657Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7c88866b8dae0cd831"
  },
  "ServiceCode": "",
  "Group": "",
  "GroupDescription": "",
  "DocumentCategory": "",
  "DocumentType": "",
  "Name": "",
  "CertName": "",
  "Country": "",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:40.168Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:40.168Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5488866b8dae0cd5b1"
  },
  "ServiceCode": "RA-RAIL",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Railway)",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "Component Certificate",
  "Name": "",
  "CertName": "RailWay-50155",
  "Country": "50155",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:00.564Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:00.564Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5988866b8dae0cd60b"
  },
  "ServiceCode": "DN-MDNV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Marine)",
  "DocumentCategory": "Reports",
  "DocumentType": "Safety Report",
  "Name": "",
  "CertName": "Marine-DNV",
  "Country": "DNV",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:05.886Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:05.886Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6688866b8dae0cd6cf"
  },
  "ServiceCode": "CB-ITAV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(ITAV)",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "",
  "CertName": "CB-ITE/AV",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:18.196Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:18.196Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6788866b8dae0cd6ed"
  },
  "ServiceCode": "CB-MED0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(MED0)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Company Profile",
  "Name": "",
  "CertName": "CB-Medical",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:19.956Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:19.956Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6888866b8dae0cd6fc"
  },
  "ServiceCode": "CB-MED0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(MED0)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Application Form",
  "Name": "",
  "CertName": "CB-Medical",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:20.816Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:20.816Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6b88866b8dae0cd726"
  },
  "ServiceCode": "CB-MED0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(MED0)",
  "DocumentCategory": "Technical files",
  "DocumentType": "Risk Assessment",
  "Name": "",
  "CertName": "CB-Medical",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:23.241Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:23.241Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7088866b8dae0cd777"
  },
  "ServiceCode": "CB-ATEX",
  "Group": "Generic",
  "GroupDescription": "Common Certification(ATEX)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Company Profile",
  "Name": "",
  "CertName": "CB-ATEX",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:28.755Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:28.755Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7f88866b8dae0cd864"
  },
  "ServiceCode": "UL-BAT0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(BAT0)",
  "DocumentCategory": "Technical files",
  "DocumentType": "BOM Placement",
  "Name": "",
  "CertName": "UL-Battery",
  "Country": "UL",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:43.135Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:43.135Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac534"
  },
  "ServiceCode": "ID-SDPP",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Technical files",
  "DocumentType": "Circuit Diagram",
  "Name": "CIRCUIT",
  "CertName": "SDPPI",
  "Country": "INDONESIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5588866b8dae0cd5c9"
  },
  "ServiceCode": "RA-RAIL",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Railway)",
  "DocumentCategory": "Technical files",
  "DocumentType": "Block Diagram",
  "Name": "",
  "CertName": "RailWay-50155",
  "Country": "50155",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:01.951Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:01.951Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5f88866b8dae0cd663"
  },
  "ServiceCode": "",
  "Group": "",
  "GroupDescription": "",
  "DocumentCategory": "",
  "DocumentType": "",
  "Name": "",
  "CertName": "",
  "Country": "",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:11.607Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:11.607Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6788866b8dae0cd6de"
  },
  "ServiceCode": "CB-ITAV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(ITAV)",
  "DocumentCategory": "Technical files",
  "DocumentType": "BOM Placement",
  "Name": "",
  "CertName": "CB-ITE/AV",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:19.088Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:19.088Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6788866b8dae0cd6e1"
  },
  "ServiceCode": "CB-ITAV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(ITAV)",
  "DocumentCategory": "Technical files",
  "DocumentType": "PCB Layout",
  "Name": "",
  "CertName": "CB-ITE/AV",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:19.261Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:19.261Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6f88866b8dae0cd768"
  },
  "ServiceCode": "CB-IDS0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(IDS0)",
  "DocumentCategory": "Technical files",
  "DocumentType": "PCB Layout",
  "Name": "",
  "CertName": "CB-Industrial",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:27.894Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:27.894Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b8688866b8dae0cd8ea"
  },
  "ServiceCode": "UL-UMED",
  "Group": "Generic",
  "GroupDescription": "Common Certification(MED0)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Business Registration Certificate",
  "Name": "",
  "CertName": "UL-Medical",
  "Country": "UL",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:50.117Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:50.117Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac548"
  },
  "ServiceCode": "",
  "Group": "Common",
  "GroupDescription": "Common`s Template",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "User Manual",
  "CertName": "",
  "Country": "",
  "ProjectType": "New",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b8088866b8dae0cd885"
  },
  "ServiceCode": "UL-ITAV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(ITAV)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Trademark Authorization",
  "Name": "",
  "CertName": "UL-ITE/AV",
  "Country": "UL",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:44.515Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:44.515Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6e88866b8dae0cd753"
  },
  "ServiceCode": "CB-IDS0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(IDS0)",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product Internal Photos",
  "Name": "",
  "CertName": "CB-Industrial",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:26.690Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:26.690Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6488866b8dae0cd6ae"
  },
  "ServiceCode": "",
  "Group": "",
  "GroupDescription": "",
  "DocumentCategory": "",
  "DocumentType": "",
  "Name": "",
  "CertName": "",
  "Country": "",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:16.292Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:16.292Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7188866b8dae0cd780"
  },
  "ServiceCode": "CB-ATEX",
  "Group": "Generic",
  "GroupDescription": "Common Certification(ATEX)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Manufacture Information",
  "Name": "",
  "CertName": "CB-ATEX",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:29.361Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:29.361Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b8988866b8dae0cd921"
  },
  "ServiceCode": "UL-UMED",
  "Group": "Generic",
  "GroupDescription": "Common Certification(MED0)",
  "DocumentCategory": "Technical files",
  "DocumentType": "BOM Placement",
  "Name": "",
  "CertName": "UL-Medical",
  "Country": "UL",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:53.729Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:53.729Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac54b"
  },
  "ServiceCode": "",
  "Group": "Common",
  "GroupDescription": "Common`s Template",
  "DocumentCategory": "Technical files",
  "DocumentType": "Schematic and Layout",
  "Name": "Schematic and Layout",
  "CertName": "",
  "Country": "",
  "ProjectType": "New",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5788866b8dae0cd5e7"
  },
  "ServiceCode": "DN-MDNV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Marine)",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Application Form",
  "Name": "",
  "CertName": "Marine-DNV",
  "Country": "DNV",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:03.722Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:03.722Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5988866b8dae0cd608"
  },
  "ServiceCode": "DN-MDNV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Marine)",
  "DocumentCategory": "Reports",
  "DocumentType": "CE EMC Test Reports",
  "Name": "",
  "CertName": "Marine-DNV",
  "Country": "DNV",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:05.656Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:05.656Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5c88866b8dae0cd627"
  },
  "ServiceCode": "PU-PU85",
  "Group": "Generic",
  "GroupDescription": "Common Certification(61850)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Manufacture Information",
  "Name": "",
  "CertName": "61850",
  "Country": "61850",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:08.146Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:08.146Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6888866b8dae0cd6f3"
  },
  "ServiceCode": "CB-MED0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(MED0)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Trademark Authorization",
  "Name": "",
  "CertName": "CB-Medical",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:20.300Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:20.300Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7588866b8dae0cd7bc"
  },
  "ServiceCode": "CB-IECE",
  "Group": "Generic",
  "GroupDescription": "Common Certification(IECE)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Trademark Authorization",
  "Name": "",
  "CertName": "CB-IECEx",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:33.304Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:33.304Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7888866b8dae0cd7ef"
  },
  "ServiceCode": "CB-IECE",
  "Group": "Generic",
  "GroupDescription": "Common Certification(IECE)",
  "DocumentCategory": "Technical files",
  "DocumentType": "Risk Assessment",
  "Name": "",
  "CertName": "CB-IECEx",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:36.306Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:36.306Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b8188866b8dae0cd8a0"
  },
  "ServiceCode": "UL-ITAV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(ITAV)",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "",
  "CertName": "UL-ITE/AV",
  "Country": "UL",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:45.974Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:45.974Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b8388866b8dae0cd8b5"
  },
  "ServiceCode": "UL-ITAV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(ITAV)",
  "DocumentCategory": "Technical files",
  "DocumentType": "Product Dimension",
  "Name": "",
  "CertName": "UL-ITE/AV",
  "Country": "UL",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:47.077Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:47.077Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5d88866b8dae0cd63f"
  },
  "ServiceCode": "PU-PU85",
  "Group": "Generic",
  "GroupDescription": "Common Certification(61850)",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "",
  "CertName": "61850",
  "Country": "61850",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:09.530Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:09.530Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6b88866b8dae0cd729"
  },
  "ServiceCode": "",
  "Group": "",
  "GroupDescription": "",
  "DocumentCategory": "",
  "DocumentType": "",
  "Name": "",
  "CertName": "",
  "Country": "",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:23.442Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:23.442Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6b88866b8dae0cd72c"
  },
  "ServiceCode": "CB-IDS0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(IDS0)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Company Profile",
  "Name": "",
  "CertName": "CB-Industrial",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:23.623Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:23.623Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6f88866b8dae0cd75f"
  },
  "ServiceCode": "CB-IDS0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(IDS0)",
  "DocumentCategory": "Technical files",
  "DocumentType": "Li-ion Battery Pack (with cell detail) Safety Report",
  "Name": "",
  "CertName": "CB-Industrial",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:27.374Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:27.374Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7388866b8dae0cd7a4"
  },
  "ServiceCode": "CB-ATEX",
  "Group": "Generic",
  "GroupDescription": "Common Certification(ATEX)",
  "DocumentCategory": "Technical files",
  "DocumentType": "BOM Placement",
  "Name": "",
  "CertName": "CB-ATEX",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:31.866Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:31.866Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7688866b8dae0cd7ce"
  },
  "ServiceCode": "CB-IECE",
  "Group": "Generic",
  "GroupDescription": "Common Certification(IECE)",
  "DocumentCategory": "Labeling",
  "DocumentType": "Label Sample & Location Drawing",
  "Name": "",
  "CertName": "CB-IECEx",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:34.368Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:34.368Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b8288866b8dae0cd8a6"
  },
  "ServiceCode": "UL-ITAV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(ITAV)",
  "DocumentCategory": "Technical files",
  "DocumentType": "Li-ion Battery Pack (with cell detail) Safety Report",
  "Name": "",
  "CertName": "UL-ITE/AV",
  "Country": "UL",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:46.290Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:46.290Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5688866b8dae0cd5cc"
  },
  "ServiceCode": "RA-RAIL",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Railway)",
  "DocumentCategory": "Technical files",
  "DocumentType": "Circuit Diagram",
  "Name": "",
  "CertName": "RailWay-50155",
  "Country": "50155",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:02.126Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:02.126Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6388866b8dae0cd6a5"
  },
  "ServiceCode": "CB-BAT0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(BAT0)",
  "DocumentCategory": "Technical files",
  "DocumentType": "PCB Layout",
  "Name": "",
  "CertName": "CB-Battery",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:15.777Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:15.777Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6888866b8dae0cd6f0"
  },
  "ServiceCode": "CB-MED0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(MED0)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Business Registration Certificate",
  "Name": "",
  "CertName": "CB-Medical",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:20.129Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:20.129Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7b88866b8dae0cd82e"
  },
  "ServiceCode": "CB-C1D2",
  "Group": "Generic",
  "GroupDescription": "Common Certification(C1D2)",
  "DocumentCategory": "Technical files",
  "DocumentType": "Risk Assessment",
  "Name": "",
  "CertName": "CB-CIDII",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:39.994Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:39.994Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7e88866b8dae0cd85e"
  },
  "ServiceCode": "UL-BAT0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(BAT0)",
  "DocumentCategory": "Technical files",
  "DocumentType": "Li-ion Battery Pack (with cell detail) Safety Report",
  "Name": "",
  "CertName": "UL-Battery",
  "Country": "UL",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:42.774Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:42.774Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac54a"
  },
  "ServiceCode": "",
  "Group": "Common",
  "GroupDescription": "Common`s Template",
  "DocumentCategory": "Technical files",
  "DocumentType": "Circuit Diagram",
  "Name": "Circuit Diagram",
  "CertName": "",
  "Country": "",
  "ProjectType": "New",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5a88866b8dae0cd614"
  },
  "ServiceCode": "DN-MDNV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Marine)",
  "DocumentCategory": "Technical files",
  "DocumentType": "BOM Placement",
  "Name": "",
  "CertName": "Marine-DNV",
  "Country": "DNV",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:06.410Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:06.410Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6988866b8dae0cd711"
  },
  "ServiceCode": "CB-MED0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(MED0)",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "",
  "CertName": "CB-Medical",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:22.021Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:22.021Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5688866b8dae0cd5cf"
  },
  "ServiceCode": "RA-RAIL",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Railway)",
  "DocumentCategory": "Technical files",
  "DocumentType": "BOM Placement",
  "Name": "",
  "CertName": "RailWay-50155",
  "Country": "50155",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:02.301Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:02.301Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6288866b8dae0cd68a"
  },
  "ServiceCode": "CB-BAT0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(BAT0)",
  "DocumentCategory": "Labeling",
  "DocumentType": "Label Sample & Location Drawing",
  "Name": "",
  "CertName": "CB-Battery",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:14.223Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:14.223Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6a88866b8dae0cd714"
  },
  "ServiceCode": "CB-MED0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(MED0)",
  "DocumentCategory": "Technical files",
  "DocumentType": "Li-ion Battery Pack (with cell detail) Safety Report",
  "Name": "",
  "CertName": "CB-Medical",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:22.193Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:22.193Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6e88866b8dae0cd756"
  },
  "ServiceCode": "CB-IDS0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(IDS0)",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "",
  "CertName": "CB-Industrial",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:26.865Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:26.865Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7088866b8dae0cd76e"
  },
  "ServiceCode": "CB-IDS0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(IDS0)",
  "DocumentCategory": "Technical files",
  "DocumentType": "Product Dimension",
  "Name": "",
  "CertName": "CB-Industrial",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:28.239Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:28.239Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7388866b8dae0cd7a1"
  },
  "ServiceCode": "CB-ATEX",
  "Group": "Generic",
  "GroupDescription": "Common Certification(ATEX)",
  "DocumentCategory": "Technical files",
  "DocumentType": "Circuit Diagram",
  "Name": "",
  "CertName": "CB-ATEX",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:31.684Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:31.684Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7488866b8dae0cd7b6"
  },
  "ServiceCode": "CB-IECE",
  "Group": "Generic",
  "GroupDescription": "Common Certification(IECE)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Company Profile",
  "Name": "",
  "CertName": "CB-IECEx",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:32.957Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:32.957Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7688866b8dae0cd7d1"
  },
  "ServiceCode": "CB-IECE",
  "Group": "Generic",
  "GroupDescription": "Common Certification(IECE)",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product Internal Photos",
  "Name": "",
  "CertName": "CB-IECEx",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:34.555Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:34.555Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7e88866b8dae0cd852"
  },
  "ServiceCode": "UL-BAT0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(BAT0)",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "",
  "CertName": "UL-Battery",
  "Country": "UL",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:42.069Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:42.069Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b8888866b8dae0cd90b"
  },
  "ServiceCode": "UL-UMED",
  "Group": "Generic",
  "GroupDescription": "Common Certification(MED0)",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "",
  "CertName": "UL-Medical",
  "Country": "UL",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:52.117Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:52.117Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5988866b8dae0cd602"
  },
  "ServiceCode": "DN-MDNV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Marine)",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "",
  "CertName": "Marine-DNV",
  "Country": "DNV",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:05.305Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:05.305Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5e88866b8dae0cd657"
  },
  "ServiceCode": "PU-PU85",
  "Group": "Generic",
  "GroupDescription": "Common Certification(61850)",
  "DocumentCategory": "Technical files",
  "DocumentType": "Product Hardware and/software version",
  "Name": "",
  "CertName": "61850",
  "Country": "61850",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:10.915Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:10.915Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6a88866b8dae0cd717"
  },
  "ServiceCode": "CB-MED0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(MED0)",
  "DocumentCategory": "Technical files",
  "DocumentType": "Circuit Diagram",
  "Name": "",
  "CertName": "CB-Medical",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:22.373Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:22.373Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7e88866b8dae0cd858"
  },
  "ServiceCode": "UL-BAT0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(BAT0)",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "",
  "CertName": "UL-Battery",
  "Country": "UL",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:42.418Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:42.418Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b8688866b8dae0cd8f6"
  },
  "ServiceCode": "UL-UMED",
  "Group": "Generic",
  "GroupDescription": "Common Certification(MED0)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Other Applicant Information",
  "Name": "",
  "CertName": "UL-Medical",
  "Country": "UL",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:50.922Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:50.922Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7288866b8dae0cd78c"
  },
  "ServiceCode": "CB-ATEX",
  "Group": "Generic",
  "GroupDescription": "Common Certification(ATEX)",
  "DocumentCategory": "Factory audit",
  "DocumentType": "Factory/Manufacturer ISO Certificate",
  "Name": "",
  "CertName": "CB-ATEX",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:30.301Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:30.301Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac542"
  },
  "ServiceCode": "",
  "Group": "Common",
  "GroupDescription": "Common`s Template",
  "DocumentCategory": "Reports",
  "DocumentType": "Safety Report",
  "Name": "Safety: CB/LVD Test reports & cert",
  "CertName": "",
  "Country": "",
  "ProjectType": "New",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5588866b8dae0cd5ba"
  },
  "ServiceCode": "RA-RAIL",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Railway)",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "",
  "CertName": "RailWay-50155",
  "Country": "50155",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:01.082Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:01.082Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5b88866b8dae0cd61d"
  },
  "ServiceCode": "DN-MDNV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Marine)",
  "DocumentCategory": "Technical files",
  "DocumentType": "CDF/CCL",
  "Name": "",
  "CertName": "Marine-DNV",
  "Country": "DNV",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:07.151Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:07.151Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6188866b8dae0cd687"
  },
  "ServiceCode": "CB-BAT0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(BAT0)",
  "DocumentCategory": "Factory audit",
  "DocumentType": "Factory/Manufacturer ISO Certificate",
  "Name": "",
  "CertName": "CB-Battery",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:14.048Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:14.048Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6288866b8dae0cd693"
  },
  "ServiceCode": "CB-BAT0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(BAT0)",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "",
  "CertName": "CB-Battery",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:14.751Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:14.751Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6488866b8dae0cd6b1"
  },
  "ServiceCode": "CB-ITAV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(ITAV)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Company Profile",
  "Name": "",
  "CertName": "CB-ITE/AV",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:16.460Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:16.460Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7788866b8dae0cd7e9"
  },
  "ServiceCode": "CB-IECE",
  "Group": "Generic",
  "GroupDescription": "Common Certification(IECE)",
  "DocumentCategory": "Technical files",
  "DocumentType": "CDF/CCL",
  "Name": "",
  "CertName": "CB-IECEx",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:35.958Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:35.958Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6788866b8dae0cd6e4"
  },
  "ServiceCode": "CB-ITAV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(ITAV)",
  "DocumentCategory": "Technical files",
  "DocumentType": "CDF/CCL",
  "Name": "",
  "CertName": "CB-ITE/AV",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:19.439Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:19.439Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7388866b8dae0cd7a7"
  },
  "ServiceCode": "CB-ATEX",
  "Group": "Generic",
  "GroupDescription": "Common Certification(ATEX)",
  "DocumentCategory": "Technical files",
  "DocumentType": "PCB Layout",
  "Name": "",
  "CertName": "CB-ATEX",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:32.042Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:32.042Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7f88866b8dae0cd870"
  },
  "ServiceCode": "UL-BAT0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(BAT0)",
  "DocumentCategory": "Technical files",
  "DocumentType": "CDF/CCL",
  "Name": "",
  "CertName": "UL-Battery",
  "Country": "UL",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:43.615Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:43.615Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7f88866b8dae0cd873"
  },
  "ServiceCode": "UL-BAT0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(BAT0)",
  "DocumentCategory": "Technical files",
  "DocumentType": "Product Dimension",
  "Name": "",
  "CertName": "UL-Battery",
  "Country": "UL",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:43.854Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:43.854Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5688866b8dae0cd5d8"
  },
  "ServiceCode": "RA-RAIL",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Railway)",
  "DocumentCategory": "Technical files",
  "DocumentType": "CDF/CCL",
  "Name": "",
  "CertName": "RailWay-50155",
  "Country": "50155",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:02.839Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:02.839Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6688866b8dae0cd6d5"
  },
  "ServiceCode": "CB-ITAV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(ITAV)",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "",
  "CertName": "CB-ITE/AV",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:18.550Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:18.550Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b8288866b8dae0cd8ac"
  },
  "ServiceCode": "UL-ITAV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(ITAV)",
  "DocumentCategory": "Technical files",
  "DocumentType": "BOM Placement",
  "Name": "",
  "CertName": "UL-ITE/AV",
  "Country": "UL",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:46.603Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:46.603Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5d88866b8dae0cd648"
  },
  "ServiceCode": "PU-PU85",
  "Group": "Generic",
  "GroupDescription": "Common Certification(61850)",
  "DocumentCategory": "Reports",
  "DocumentType": "Safety Report",
  "Name": "",
  "CertName": "61850",
  "Country": "61850",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:10.046Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:10.046Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7188866b8dae0cd786"
  },
  "ServiceCode": "CB-ATEX",
  "Group": "Generic",
  "GroupDescription": "Common Certification(ATEX)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Application Form",
  "Name": "",
  "CertName": "CB-ATEX",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:29.954Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:29.954Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7688866b8dae0cd7cb"
  },
  "ServiceCode": "CB-IECE",
  "Group": "Generic",
  "GroupDescription": "Common Certification(IECE)",
  "DocumentCategory": "Factory audit",
  "DocumentType": "Factory/Manufacturer ISO Certificate",
  "Name": "",
  "CertName": "CB-IECEx",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:34.198Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:34.198Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6988866b8dae0cd705"
  },
  "ServiceCode": "CB-MED0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(MED0)",
  "DocumentCategory": "Labeling",
  "DocumentType": "Label Sample & Location Drawing",
  "Name": "",
  "CertName": "CB-Medical",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:21.328Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:21.328Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5788866b8dae0cd5e1"
  },
  "ServiceCode": "DN-MDNV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Marine)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Manufacture Information",
  "Name": "",
  "CertName": "Marine-DNV",
  "Country": "DNV",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:03.371Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:03.371Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5988866b8dae0cd5ff"
  },
  "ServiceCode": "DN-MDNV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Marine)",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "",
  "CertName": "Marine-DNV",
  "Country": "DNV",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:05.130Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:05.130Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5988866b8dae0cd605"
  },
  "ServiceCode": "DN-MDNV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Marine)",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "",
  "CertName": "Marine-DNV",
  "Country": "DNV",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:05.483Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:05.483Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5b88866b8dae0cd621"
  },
  "ServiceCode": "DN-MDNV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Marine)",
  "DocumentCategory": "Technical files",
  "DocumentType": "Product Dimension",
  "Name": "",
  "CertName": "Marine-DNV",
  "Country": "DNV",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:07.565Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:07.565Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5c88866b8dae0cd62a"
  },
  "ServiceCode": "PU-PU85",
  "Group": "Generic",
  "GroupDescription": "Common Certification(61850)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Other Applicant Information",
  "Name": "",
  "CertName": "61850",
  "Country": "61850",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:08.315Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:08.315Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5e88866b8dae0cd64b"
  },
  "ServiceCode": "PU-PU85",
  "Group": "Generic",
  "GroupDescription": "Common Certification(61850)",
  "DocumentCategory": "Technical files",
  "DocumentType": "Block Diagram",
  "Name": "",
  "CertName": "61850",
  "Country": "61850",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:10.224Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:10.224Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5f88866b8dae0cd65d"
  },
  "ServiceCode": "PU-PU85",
  "Group": "Generic",
  "GroupDescription": "Common Certification(61850)",
  "DocumentCategory": "Technical files",
  "DocumentType": "Product Dimension",
  "Name": "",
  "CertName": "61850",
  "Country": "61850",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:11.257Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:11.257Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6088866b8dae0cd675"
  },
  "ServiceCode": "CB-BAT0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(BAT0)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Manufacture Information",
  "Name": "",
  "CertName": "CB-Battery",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:12.397Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:12.397Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6588866b8dae0cd6c9"
  },
  "ServiceCode": "CB-ITAV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(ITAV)",
  "DocumentCategory": "Labeling",
  "DocumentType": "Label Sample & Location Drawing",
  "Name": "",
  "CertName": "CB-ITE/AV",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:17.849Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:17.849Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7288866b8dae0cd789"
  },
  "ServiceCode": "CB-ATEX",
  "Group": "Generic",
  "GroupDescription": "Common Certification(ATEX)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Declaration Letters",
  "Name": "",
  "CertName": "CB-ATEX",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:30.129Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:30.129Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7888866b8dae0cd7f2"
  },
  "ServiceCode": "",
  "Group": "",
  "GroupDescription": "",
  "DocumentCategory": "",
  "DocumentType": "",
  "Name": "",
  "CertName": "",
  "Country": "",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:36.478Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:36.478Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7988866b8dae0cd804"
  },
  "ServiceCode": "CB-C1D2",
  "Group": "Generic",
  "GroupDescription": "Common Certification(C1D2)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Application Form",
  "Name": "",
  "CertName": "CB-CIDII",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:37.556Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:37.556Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7d88866b8dae0cd846"
  },
  "ServiceCode": "UL-BAT0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(BAT0)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Declaration Letters",
  "Name": "",
  "CertName": "UL-Battery",
  "Country": "UL",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:41.380Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:41.380Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b8888866b8dae0cd911"
  },
  "ServiceCode": "UL-UMED",
  "Group": "Generic",
  "GroupDescription": "Common Certification(MED0)",
  "DocumentCategory": "Technical files",
  "DocumentType": "Li-ion Battery Pack (with cell detail) Safety Report",
  "Name": "",
  "CertName": "UL-Medical",
  "Country": "UL",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:52.498Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:52.498Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b8b88866b8dae0cd93f"
  },
  "ServiceCode": "",
  "Group": "",
  "GroupDescription": "",
  "DocumentCategory": "",
  "DocumentType": "",
  "Name": "",
  "CertName": "",
  "Country": "",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:55.594Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:55.594Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b8288866b8dae0cd8b2"
  },
  "ServiceCode": "UL-ITAV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(ITAV)",
  "DocumentCategory": "Technical files",
  "DocumentType": "CDF/CCL",
  "Name": "",
  "CertName": "UL-ITE/AV",
  "Country": "UL",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:46.924Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:46.924Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac53e"
  },
  "ServiceCode": "",
  "Group": "Common",
  "GroupDescription": "Common`s Template",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Local Representative Letter of Attestation",
  "Name": "LoA",
  "CertName": "",
  "Country": "",
  "ProjectType": "New",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac547"
  },
  "ServiceCode": "",
  "Group": "Common",
  "GroupDescription": "Common`s Template",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "Datasheet",
  "CertName": "",
  "Country": "",
  "ProjectType": "New",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5388866b8dae0cd5a8"
  },
  "ServiceCode": "RA-RAIL",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Railway)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Other Applicant Information",
  "Name": "",
  "CertName": "RailWay-50155",
  "Country": "50155",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:00.006Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:00.006Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5588866b8dae0cd5c0"
  },
  "ServiceCode": "RA-RAIL",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Railway)",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "",
  "CertName": "RailWay-50155",
  "Country": "50155",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:01.432Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:01.432Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5788866b8dae0cd5ea"
  },
  "ServiceCode": "DN-MDNV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Marine)",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Declaration Letters",
  "Name": "",
  "CertName": "Marine-DNV",
  "Country": "DNV",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:03.895Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:03.895Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6488866b8dae0cd6ab"
  },
  "ServiceCode": "CB-BAT0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(BAT0)",
  "DocumentCategory": "Technical files",
  "DocumentType": "Product Dimension",
  "Name": "",
  "CertName": "CB-Battery",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:16.119Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:16.119Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6788866b8dae0cd6ea"
  },
  "ServiceCode": "",
  "Group": "",
  "GroupDescription": "",
  "DocumentCategory": "",
  "DocumentType": "",
  "Name": "",
  "CertName": "",
  "Country": "",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:19.780Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:19.780Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6a88866b8dae0cd71d"
  },
  "ServiceCode": "CB-MED0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(MED0)",
  "DocumentCategory": "Technical files",
  "DocumentType": "PCB Layout",
  "Name": "",
  "CertName": "CB-Medical",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:22.723Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:22.723Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7b88866b8dae0cd81f"
  },
  "ServiceCode": "CB-C1D2",
  "Group": "Generic",
  "GroupDescription": "Common Certification(C1D2)",
  "DocumentCategory": "Technical files",
  "DocumentType": "Circuit Diagram",
  "Name": "",
  "CertName": "CB-CIDII",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:39.120Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:39.120Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7d88866b8dae0cd849"
  },
  "ServiceCode": "UL-BAT0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(BAT0)",
  "DocumentCategory": "Factory audit",
  "DocumentType": "Factory/Manufacturer ISO Certificate",
  "Name": "",
  "CertName": "UL-Battery",
  "Country": "UL",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:41.555Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:41.555Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac546"
  },
  "ServiceCode": "",
  "Group": "Common",
  "GroupDescription": "Common`s Template",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product Internal Photos",
  "Name": "EUT Internal Photos",
  "CertName": "",
  "Country": "",
  "ProjectType": "New",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5c88866b8dae0cd633"
  },
  "ServiceCode": "PU-PU85",
  "Group": "Generic",
  "GroupDescription": "Common Certification(61850)",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "Component Certificate",
  "Name": "",
  "CertName": "61850",
  "Country": "61850",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:08.833Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:08.833Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5d88866b8dae0cd642"
  },
  "ServiceCode": "PU-PU85",
  "Group": "Generic",
  "GroupDescription": "Common Certification(61850)",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "",
  "CertName": "61850",
  "Country": "61850",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:09.704Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:09.704Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5f88866b8dae0cd666"
  },
  "ServiceCode": "CB-BAT0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(BAT0)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Company Profile",
  "Name": "",
  "CertName": "CB-Battery",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:11.782Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:11.782Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6588866b8dae0cd6c6"
  },
  "ServiceCode": "CB-ITAV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(ITAV)",
  "DocumentCategory": "Factory audit",
  "DocumentType": "Factory/Manufacturer ISO Certificate",
  "Name": "",
  "CertName": "CB-ITE/AV",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:17.681Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:17.681Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6988866b8dae0cd702"
  },
  "ServiceCode": "CB-MED0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(MED0)",
  "DocumentCategory": "Factory audit",
  "DocumentType": "Factory/Manufacturer ISO Certificate",
  "Name": "",
  "CertName": "CB-Medical",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:21.160Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:21.160Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7588866b8dae0cd7c5"
  },
  "ServiceCode": "CB-IECE",
  "Group": "Generic",
  "GroupDescription": "Common Certification(IECE)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Application Form",
  "Name": "",
  "CertName": "CB-IECEx",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:33.846Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:33.846Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b8188866b8dae0cd89a"
  },
  "ServiceCode": "UL-ITAV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(ITAV)",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product Internal Photos",
  "Name": "",
  "CertName": "UL-ITE/AV",
  "Country": "UL",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:45.656Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:45.656Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b8788866b8dae0cd8ff"
  },
  "ServiceCode": "UL-UMED",
  "Group": "Generic",
  "GroupDescription": "Common Certification(MED0)",
  "DocumentCategory": "Factory audit",
  "DocumentType": "Factory/Manufacturer ISO Certificate",
  "Name": "",
  "CertName": "UL-Medical",
  "Country": "UL",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:51.432Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:51.432Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7f88866b8dae0cd868"
  },
  "ServiceCode": "UL-BAT0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(BAT0)",
  "DocumentCategory": "Technical files",
  "DocumentType": "PCB Layout",
  "Name": "",
  "CertName": "UL-Battery",
  "Country": "UL",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:43.404Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:43.404Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b8788866b8dae0cd8f9"
  },
  "ServiceCode": "UL-UMED",
  "Group": "Generic",
  "GroupDescription": "Common Certification(MED0)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Application Form",
  "Name": "",
  "CertName": "UL-Medical",
  "Country": "UL",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:51.091Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:51.091Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac536"
  },
  "ServiceCode": "ID-SDPP",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "TAC (GSMA) Letter",
  "Name": "GSMA letter",
  "CertName": "SDPPI",
  "Country": "INDONESIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5488866b8dae0cd5b7"
  },
  "ServiceCode": "RA-RAIL",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Railway)",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product Internal Photos",
  "Name": "",
  "CertName": "RailWay-50155",
  "Country": "50155",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:00.909Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:00.909Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5888866b8dae0cd5fc"
  },
  "ServiceCode": "DN-MDNV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Marine)",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "",
  "CertName": "Marine-DNV",
  "Country": "DNV",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:04.954Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:04.954Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7088866b8dae0cd771"
  },
  "ServiceCode": "CB-IDS0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(IDS0)",
  "DocumentCategory": "Technical files",
  "DocumentType": "Risk Assessment",
  "Name": "",
  "CertName": "CB-Industrial",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:28.407Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:28.407Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7488866b8dae0cd7ad"
  },
  "ServiceCode": "CB-ATEX",
  "Group": "Generic",
  "GroupDescription": "Common Certification(ATEX)",
  "DocumentCategory": "Technical files",
  "DocumentType": "Product Dimension",
  "Name": "",
  "CertName": "CB-ATEX",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:32.390Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:32.390Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7588866b8dae0cd7c2"
  },
  "ServiceCode": "CB-IECE",
  "Group": "Generic",
  "GroupDescription": "Common Certification(IECE)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Other Applicant Information",
  "Name": "",
  "CertName": "CB-IECEx",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:33.670Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:33.670Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6488866b8dae0cd6b7"
  },
  "ServiceCode": "CB-ITAV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(ITAV)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Trademark Authorization",
  "Name": "",
  "CertName": "CB-ITE/AV",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:16.826Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:16.826Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b8688866b8dae0cd8f3"
  },
  "ServiceCode": "UL-UMED",
  "Group": "Generic",
  "GroupDescription": "Common Certification(MED0)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Manufacture Information",
  "Name": "",
  "CertName": "UL-Medical",
  "Country": "UL",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:50.752Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:50.752Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6188866b8dae0cd680"
  },
  "ServiceCode": "CB-BAT0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(BAT0)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Application Form",
  "Name": "",
  "CertName": "CB-Battery",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:13.506Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:13.506Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6c88866b8dae0cd73b"
  },
  "ServiceCode": "CB-IDS0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(IDS0)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Manufacture Information",
  "Name": "",
  "CertName": "CB-Industrial",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:24.670Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:24.670Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7c88866b8dae0cd83d"
  },
  "ServiceCode": "UL-BAT0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(BAT0)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Manufacture Information",
  "Name": "",
  "CertName": "UL-Battery",
  "Country": "UL",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:40.856Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:40.856Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7e88866b8dae0cd85b"
  },
  "ServiceCode": "UL-BAT0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(BAT0)",
  "DocumentCategory": "Technical files",
  "DocumentType": "UN38.3 Report",
  "Name": "",
  "CertName": "UL-Battery",
  "Country": "UL",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:42.596Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:42.596Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6b88866b8dae0cd723"
  },
  "ServiceCode": "CB-MED0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(MED0)",
  "DocumentCategory": "Technical files",
  "DocumentType": "Product Dimension",
  "Name": "",
  "CertName": "CB-Medical",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:23.074Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:23.074Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6c88866b8dae0cd737"
  },
  "ServiceCode": "CB-IDS0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(IDS0)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Trademark Authorization",
  "Name": "",
  "CertName": "CB-Industrial",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:24.441Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:24.441Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7088866b8dae0cd76b"
  },
  "ServiceCode": "CB-IDS0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(IDS0)",
  "DocumentCategory": "Technical files",
  "DocumentType": "CDF/CCL",
  "Name": "",
  "CertName": "CB-Industrial",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:28.066Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:28.066Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7488866b8dae0cd7aa"
  },
  "ServiceCode": "CB-ATEX",
  "Group": "Generic",
  "GroupDescription": "Common Certification(ATEX)",
  "DocumentCategory": "Technical files",
  "DocumentType": "CDF/CCL",
  "Name": "",
  "CertName": "CB-ATEX",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:32.218Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:32.218Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b8088866b8dae0cd882"
  },
  "ServiceCode": "UL-ITAV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(ITAV)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Business Registration Certificate",
  "Name": "",
  "CertName": "UL-ITE/AV",
  "Country": "UL",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:44.352Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:44.352Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac53b"
  },
  "ServiceCode": "ID-SDPP",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Applicant info",
  "DocumentType": "Manufacture Information",
  "Name": "Manufacture information",
  "CertName": "SDPPI",
  "Country": "INDONESIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6a88866b8dae0cd71a"
  },
  "ServiceCode": "CB-MED0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(MED0)",
  "DocumentCategory": "Technical files",
  "DocumentType": "BOM Placement",
  "Name": "",
  "CertName": "CB-Medical",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:22.551Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:22.551Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac545"
  },
  "ServiceCode": "",
  "Group": "Common",
  "GroupDescription": "Common`s Template",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "EUT External Photos",
  "CertName": "",
  "Country": "",
  "ProjectType": "New",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6e88866b8dae0cd759"
  },
  "ServiceCode": "CB-IDS0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(IDS0)",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "",
  "CertName": "CB-Industrial",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:27.035Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:27.035Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7288866b8dae0cd795"
  },
  "ServiceCode": "CB-ATEX",
  "Group": "Generic",
  "GroupDescription": "Common Certification(ATEX)",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "",
  "CertName": "CB-ATEX",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:30.820Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:30.820Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7588866b8dae0cd7bf"
  },
  "ServiceCode": "CB-IECE",
  "Group": "Generic",
  "GroupDescription": "Common Certification(IECE)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Manufacture Information",
  "Name": "",
  "CertName": "CB-IECEx",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:33.477Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:33.477Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5488866b8dae0cd5ab"
  },
  "ServiceCode": "RA-RAIL",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Railway)",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Application Form",
  "Name": "",
  "CertName": "RailWay-50155",
  "Country": "50155",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:00.181Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:00.181Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5a88866b8dae0cd617"
  },
  "ServiceCode": "DN-MDNV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Marine)",
  "DocumentCategory": "Technical files",
  "DocumentType": "PCB Layout",
  "Name": "",
  "CertName": "Marine-DNV",
  "Country": "DNV",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:06.588Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:06.588Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6788866b8dae0cd6e7"
  },
  "ServiceCode": "CB-ITAV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(ITAV)",
  "DocumentCategory": "Technical files",
  "DocumentType": "Product Dimension",
  "Name": "",
  "CertName": "CB-ITE/AV",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:19.609Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:19.609Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7088866b8dae0cd774"
  },
  "ServiceCode": "",
  "Group": "",
  "GroupDescription": "",
  "DocumentCategory": "",
  "DocumentType": "",
  "Name": "",
  "CertName": "",
  "Country": "",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:28.583Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:28.583Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7288866b8dae0cd798"
  },
  "ServiceCode": "CB-ATEX",
  "Group": "Generic",
  "GroupDescription": "Common Certification(ATEX)",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "",
  "CertName": "CB-ATEX",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:31.165Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:31.165Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7188866b8dae0cd77d"
  },
  "ServiceCode": "CB-ATEX",
  "Group": "Generic",
  "GroupDescription": "Common Certification(ATEX)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Trademark Authorization",
  "Name": "",
  "CertName": "CB-ATEX",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:29.096Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:29.096Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac549"
  },
  "ServiceCode": "",
  "Group": "Common",
  "GroupDescription": "Common`s Template",
  "DocumentCategory": "Technical files",
  "DocumentType": "Block Diagram",
  "Name": "Block",
  "CertName": "",
  "Country": "",
  "ProjectType": "New",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5488866b8dae0cd5ae"
  },
  "ServiceCode": "RA-RAIL",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Railway)",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "Factory/Manufacturer ISO Certificate",
  "Name": "",
  "CertName": "RailWay-50155",
  "Country": "50155",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:00.354Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:00.354Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5888866b8dae0cd5f0"
  },
  "ServiceCode": "DN-MDNV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Marine)",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "Factory/Manufacturer ISO Certificate",
  "Name": "",
  "CertName": "Marine-DNV",
  "Country": "DNV",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:04.250Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:04.250Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5a88866b8dae0cd611"
  },
  "ServiceCode": "DN-MDNV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Marine)",
  "DocumentCategory": "Technical files",
  "DocumentType": "Circuit Diagram",
  "Name": "",
  "CertName": "Marine-DNV",
  "Country": "DNV",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:06.239Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:06.239Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7488866b8dae0cd7b3"
  },
  "ServiceCode": "",
  "Group": "",
  "GroupDescription": "",
  "DocumentCategory": "",
  "DocumentType": "",
  "Name": "",
  "CertName": "",
  "Country": "",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:32.742Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:32.742Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7888866b8dae0cd7f8"
  },
  "ServiceCode": "CB-C1D2",
  "Group": "Generic",
  "GroupDescription": "Common Certification(C1D2)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Business Registration Certificate",
  "Name": "",
  "CertName": "CB-CIDII",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:36.831Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:36.831Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b8188866b8dae0cd894"
  },
  "ServiceCode": "UL-ITAV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(ITAV)",
  "DocumentCategory": "Factory audit",
  "DocumentType": "Factory/Manufacturer ISO Certificate",
  "Name": "",
  "CertName": "UL-ITE/AV",
  "Country": "UL",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:45.339Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:45.339Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b8888866b8dae0cd914"
  },
  "ServiceCode": "UL-UMED",
  "Group": "Generic",
  "GroupDescription": "Common Certification(MED0)",
  "DocumentCategory": "Technical files",
  "DocumentType": "Circuit Diagram",
  "Name": "",
  "CertName": "UL-Medical",
  "Country": "UL",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:52.814Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:52.814Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5a88866b8dae0cd61a"
  },
  "ServiceCode": "DN-MDNV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Marine)",
  "DocumentCategory": "Technical files",
  "DocumentType": "Product Hardware and/software version",
  "Name": "",
  "CertName": "Marine-DNV",
  "Country": "DNV",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:06.757Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:06.757Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5d88866b8dae0cd645"
  },
  "ServiceCode": "PU-PU85",
  "Group": "Generic",
  "GroupDescription": "Common Certification(61850)",
  "DocumentCategory": "Reports",
  "DocumentType": "CE EMC Test Reports",
  "Name": "",
  "CertName": "61850",
  "Country": "61850",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:09.874Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:09.874Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6588866b8dae0cd6c3"
  },
  "ServiceCode": "CB-ITAV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(ITAV)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Declaration Letters",
  "Name": "",
  "CertName": "CB-ITE/AV",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:17.509Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:17.509Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7b88866b8dae0cd822"
  },
  "ServiceCode": "CB-C1D2",
  "Group": "Generic",
  "GroupDescription": "Common Certification(C1D2)",
  "DocumentCategory": "Technical files",
  "DocumentType": "BOM Placement",
  "Name": "",
  "CertName": "CB-CIDII",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:39.291Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:39.291Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b8088866b8dae0cd88b"
  },
  "ServiceCode": "UL-ITAV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(ITAV)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Other Applicant Information",
  "Name": "",
  "CertName": "UL-ITE/AV",
  "Country": "UL",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:44.824Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:44.824Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7e88866b8dae0cd855"
  },
  "ServiceCode": "UL-BAT0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(BAT0)",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "",
  "CertName": "UL-Battery",
  "Country": "UL",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:42.242Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:42.242Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac53c"
  },
  "ServiceCode": "ID-SDPP",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Other Applicant Information",
  "Name": "TEST SOP",
  "CertName": "SDPPI",
  "Country": "INDONESIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5888866b8dae0cd5ed"
  },
  "ServiceCode": "DN-MDNV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Marine)",
  "DocumentCategory": "Application Form/declaration letter",
  "DocumentType": "Authorization letter",
  "Name": "",
  "CertName": "Marine-DNV",
  "Country": "DNV",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:04.078Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:04.078Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5f88866b8dae0cd669"
  },
  "ServiceCode": "CB-BAT0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(BAT0)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Business Registration Certificate",
  "Name": "",
  "CertName": "CB-Battery",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:11.956Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:11.956Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6088866b8dae0cd678"
  },
  "ServiceCode": "CB-BAT0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(BAT0)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Other Applicant Information",
  "Name": "",
  "CertName": "CB-Battery",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:12.593Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:12.593Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6988866b8dae0cd70b"
  },
  "ServiceCode": "CB-MED0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(MED0)",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "",
  "CertName": "CB-Medical",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:21.674Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:21.674Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6f88866b8dae0cd762"
  },
  "ServiceCode": "CB-IDS0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(IDS0)",
  "DocumentCategory": "Technical files",
  "DocumentType": "Circuit Diagram",
  "Name": "",
  "CertName": "CB-Industrial",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:27.549Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:27.549Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7688866b8dae0cd7d7"
  },
  "ServiceCode": "CB-IECE",
  "Group": "Generic",
  "GroupDescription": "Common Certification(IECE)",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "",
  "CertName": "CB-IECEx",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:34.905Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:34.905Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b8388866b8dae0cd8b8"
  },
  "ServiceCode": "",
  "Group": "",
  "GroupDescription": "",
  "DocumentCategory": "",
  "DocumentType": "",
  "Name": "",
  "CertName": "",
  "Country": "",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:47.236Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:47.236Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5688866b8dae0cd5d2"
  },
  "ServiceCode": "RA-RAIL",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Railway)",
  "DocumentCategory": "Technical files",
  "DocumentType": "PCB Layout",
  "Name": "",
  "CertName": "RailWay-50155",
  "Country": "50155",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:02.471Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:02.471Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7588866b8dae0cd7b9"
  },
  "ServiceCode": "CB-IECE",
  "Group": "Generic",
  "GroupDescription": "Common Certification(IECE)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Business Registration Certificate",
  "Name": "",
  "CertName": "CB-IECEx",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:33.131Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:33.131Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7288866b8dae0cd78f"
  },
  "ServiceCode": "CB-ATEX",
  "Group": "Generic",
  "GroupDescription": "Common Certification(ATEX)",
  "DocumentCategory": "Labeling",
  "DocumentType": "Label Sample & Location Drawing",
  "Name": "",
  "CertName": "CB-ATEX",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:30.470Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:30.470Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6a88866b8dae0cd720"
  },
  "ServiceCode": "CB-MED0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(MED0)",
  "DocumentCategory": "Technical files",
  "DocumentType": "CDF/CCL",
  "Name": "",
  "CertName": "CB-Medical",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:22.893Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:22.893Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6388866b8dae0cd69f"
  },
  "ServiceCode": "CB-BAT0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(BAT0)",
  "DocumentCategory": "Technical files",
  "DocumentType": "Circuit Diagram",
  "Name": "",
  "CertName": "CB-Battery",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:15.433Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:15.433Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7788866b8dae0cd7e3"
  },
  "ServiceCode": "CB-IECE",
  "Group": "Generic",
  "GroupDescription": "Common Certification(IECE)",
  "DocumentCategory": "Technical files",
  "DocumentType": "BOM Placement",
  "Name": "",
  "CertName": "CB-IECEx",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:35.599Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:35.599Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7a88866b8dae0cd813"
  },
  "ServiceCode": "CB-C1D2",
  "Group": "Generic",
  "GroupDescription": "Common Certification(C1D2)",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "",
  "CertName": "CB-CIDII",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:38.430Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:38.430Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7b88866b8dae0cd82b"
  },
  "ServiceCode": "CB-C1D2",
  "Group": "Generic",
  "GroupDescription": "Common Certification(C1D2)",
  "DocumentCategory": "Technical files",
  "DocumentType": "Product Dimension",
  "Name": "",
  "CertName": "CB-CIDII",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:39.819Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:39.819Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b8088866b8dae0cd888"
  },
  "ServiceCode": "UL-ITAV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(ITAV)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Manufacture Information",
  "Name": "",
  "CertName": "UL-ITE/AV",
  "Country": "UL",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:44.671Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:44.671Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b8588866b8dae0cd8dc"
  },
  "ServiceCode": "UL-UMED",
  "Group": "Generic",
  "GroupDescription": "Common Certification(MED0)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Company Profile",
  "Name": "",
  "CertName": "UL-Medical",
  "Country": "UL",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:49.582Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:49.582Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac543"
  },
  "ServiceCode": "",
  "Group": "Common",
  "GroupDescription": "Common`s Template",
  "DocumentCategory": "Reports",
  "DocumentType": "SAR/MPE Test Reports",
  "Name": "CE Health (SAR) Test reports",
  "CertName": "",
  "Country": "",
  "ProjectType": "New",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5588866b8dae0cd5c6"
  },
  "ServiceCode": "RA-RAIL",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Railway)",
  "DocumentCategory": "Reports",
  "DocumentType": "Safety Report",
  "Name": "",
  "CertName": "RailWay-50155",
  "Country": "50155",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:01.779Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:01.779Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5f88866b8dae0cd660"
  },
  "ServiceCode": "PU-PU85",
  "Group": "Generic",
  "GroupDescription": "Common Certification(61850)",
  "DocumentCategory": "Technical files",
  "DocumentType": "Component Dimension",
  "Name": "",
  "CertName": "61850",
  "Country": "61850",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:11.434Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:11.434Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6388866b8dae0cd699"
  },
  "ServiceCode": "CB-BAT0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(BAT0)",
  "DocumentCategory": "Technical files",
  "DocumentType": "UN38.3 Report",
  "Name": "",
  "CertName": "CB-Battery",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:15.091Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:15.091Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6588866b8dae0cd6bd"
  },
  "ServiceCode": "CB-ITAV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(ITAV)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Other Applicant Information",
  "Name": "",
  "CertName": "CB-ITE/AV",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:17.167Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:17.167Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6988866b8dae0cd70e"
  },
  "ServiceCode": "CB-MED0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(MED0)",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "",
  "CertName": "CB-Medical",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:21.847Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:21.847Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7788866b8dae0cd7dd"
  },
  "ServiceCode": "CB-IECE",
  "Group": "Generic",
  "GroupDescription": "Common Certification(IECE)",
  "DocumentCategory": "Technical files",
  "DocumentType": "Li-ion Battery Pack (with cell detail) Safety Report",
  "Name": "",
  "CertName": "CB-IECEx",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:35.255Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:35.255Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7988866b8dae0cd7fe"
  },
  "ServiceCode": "CB-C1D2",
  "Group": "Generic",
  "GroupDescription": "Common Certification(C1D2)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Manufacture Information",
  "Name": "",
  "CertName": "CB-CIDII",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:37.191Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:37.191Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7a88866b8dae0cd810"
  },
  "ServiceCode": "CB-C1D2",
  "Group": "Generic",
  "GroupDescription": "Common Certification(C1D2)",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product Internal Photos",
  "Name": "",
  "CertName": "CB-CIDII",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:38.251Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:38.251Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7a88866b8dae0cd816"
  },
  "ServiceCode": "CB-C1D2",
  "Group": "Generic",
  "GroupDescription": "Common Certification(C1D2)",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "",
  "CertName": "CB-CIDII",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:38.604Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:38.604Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7d88866b8dae0cd843"
  },
  "ServiceCode": "UL-BAT0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(BAT0)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Application Form",
  "Name": "",
  "CertName": "UL-Battery",
  "Country": "UL",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:41.203Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:41.203Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b8288866b8dae0cd8a3"
  },
  "ServiceCode": "UL-ITAV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(ITAV)",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "",
  "CertName": "UL-ITE/AV",
  "Country": "UL",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:46.134Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:46.134Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b8788866b8dae0cd908"
  },
  "ServiceCode": "UL-UMED",
  "Group": "Generic",
  "GroupDescription": "Common Certification(MED0)",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "",
  "CertName": "UL-Medical",
  "Country": "UL",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:51.945Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:51.945Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7188866b8dae0cd783"
  },
  "ServiceCode": "CB-ATEX",
  "Group": "Generic",
  "GroupDescription": "Common Certification(ATEX)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Other Applicant Information",
  "Name": "",
  "CertName": "CB-ATEX",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:29.785Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:29.785Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7888866b8dae0cd7ec"
  },
  "ServiceCode": "CB-IECE",
  "Group": "Generic",
  "GroupDescription": "Common Certification(IECE)",
  "DocumentCategory": "Technical files",
  "DocumentType": "Product Dimension",
  "Name": "",
  "CertName": "CB-IECEx",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:36.132Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:36.132Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7988866b8dae0cd807"
  },
  "ServiceCode": "CB-C1D2",
  "Group": "Generic",
  "GroupDescription": "Common Certification(C1D2)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Declaration Letters",
  "Name": "",
  "CertName": "CB-CIDII",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:37.733Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:37.733Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7a88866b8dae0cd81c"
  },
  "ServiceCode": "CB-C1D2",
  "Group": "Generic",
  "GroupDescription": "Common Certification(C1D2)",
  "DocumentCategory": "Technical files",
  "DocumentType": "Li-ion Battery Pack (with cell detail) Safety Report",
  "Name": "",
  "CertName": "CB-CIDII",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:38.948Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:38.948Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5788866b8dae0cd5e4"
  },
  "ServiceCode": "DN-MDNV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Marine)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Other Applicant Information",
  "Name": "",
  "CertName": "Marine-DNV",
  "Country": "DNV",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:03.545Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:03.545Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5b88866b8dae0cd624"
  },
  "ServiceCode": "DN-MDNV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Marine)",
  "DocumentCategory": "Technical files",
  "DocumentType": "Component Dimension",
  "Name": "",
  "CertName": "Marine-DNV",
  "Country": "DNV",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:07.856Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:07.856Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac538"
  },
  "ServiceCode": "ID-SDPP",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF report",
  "CertName": "SDPPI",
  "Country": "INDONESIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5488866b8dae0cd5b4"
  },
  "ServiceCode": "RA-RAIL",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Railway)",
  "DocumentCategory": "Labeling",
  "DocumentType": "Label Sample & Location Drawing",
  "Name": "",
  "CertName": "RailWay-50155",
  "Country": "50155",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:00.739Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:00.739Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7688866b8dae0cd7d4"
  },
  "ServiceCode": "CB-IECE",
  "Group": "Generic",
  "GroupDescription": "Common Certification(IECE)",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "",
  "CertName": "CB-IECEx",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:34.731Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:34.731Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7b88866b8dae0cd825"
  },
  "ServiceCode": "CB-C1D2",
  "Group": "Generic",
  "GroupDescription": "Common Certification(C1D2)",
  "DocumentCategory": "Technical files",
  "DocumentType": "PCB Layout",
  "Name": "",
  "CertName": "CB-CIDII",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:39.470Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:39.470Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac540"
  },
  "ServiceCode": "",
  "Group": "Common",
  "GroupDescription": "Common`s Template",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "CE DoC",
  "Name": "DoC",
  "CertName": "",
  "Country": "",
  "ProjectType": "New",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac541"
  },
  "ServiceCode": "",
  "Group": "Common",
  "GroupDescription": "Common`s Template",
  "DocumentCategory": "Reports",
  "DocumentType": "CE EMC Test Reports",
  "Name": "CE EMC Test report",
  "CertName": "",
  "Country": "",
  "ProjectType": "New",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5688866b8dae0cd5db"
  },
  "ServiceCode": "RA-RAIL",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Railway)",
  "DocumentCategory": "Technical files",
  "DocumentType": "Product Dimension",
  "Name": "",
  "CertName": "RailWay-50155",
  "Country": "50155",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:03.010Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:03.010Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5c88866b8dae0cd636"
  },
  "ServiceCode": "PU-PU85",
  "Group": "Generic",
  "GroupDescription": "Common Certification(61850)",
  "DocumentCategory": "Labeling",
  "DocumentType": "Label Sample & Location Drawing",
  "Name": "",
  "CertName": "61850",
  "Country": "61850",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:09.009Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:09.009Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6288866b8dae0cd696"
  },
  "ServiceCode": "CB-BAT0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(BAT0)",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "",
  "CertName": "CB-Battery",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:14.920Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:14.920Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6e88866b8dae0cd74d"
  },
  "ServiceCode": "CB-IDS0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(IDS0)",
  "DocumentCategory": "Factory audit",
  "DocumentType": "Factory/Manufacturer ISO Certificate",
  "Name": "",
  "CertName": "CB-Industrial",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:26.341Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:26.341Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7288866b8dae0cd792"
  },
  "ServiceCode": "CB-ATEX",
  "Group": "Generic",
  "GroupDescription": "Common Certification(ATEX)",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product Internal Photos",
  "Name": "",
  "CertName": "CB-ATEX",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:30.643Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:30.643Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7788866b8dae0cd7da"
  },
  "ServiceCode": "CB-IECE",
  "Group": "Generic",
  "GroupDescription": "Common Certification(IECE)",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "",
  "CertName": "CB-IECEx",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:35.080Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:35.080Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7788866b8dae0cd7e0"
  },
  "ServiceCode": "CB-IECE",
  "Group": "Generic",
  "GroupDescription": "Common Certification(IECE)",
  "DocumentCategory": "Technical files",
  "DocumentType": "Circuit Diagram",
  "Name": "",
  "CertName": "CB-IECEx",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:35.425Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:35.425Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7788866b8dae0cd7e6"
  },
  "ServiceCode": "CB-IECE",
  "Group": "Generic",
  "GroupDescription": "Common Certification(IECE)",
  "DocumentCategory": "Technical files",
  "DocumentType": "PCB Layout",
  "Name": "",
  "CertName": "CB-IECEx",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:35.776Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:35.776Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7988866b8dae0cd801"
  },
  "ServiceCode": "CB-C1D2",
  "Group": "Generic",
  "GroupDescription": "Common Certification(C1D2)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Other Applicant Information",
  "Name": "",
  "CertName": "CB-CIDII",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:37.362Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:37.362Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7c88866b8dae0cd83a"
  },
  "ServiceCode": "UL-BAT0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(BAT0)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Trademark Authorization",
  "Name": "",
  "CertName": "UL-Battery",
  "Country": "UL",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:40.686Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:40.686Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b8188866b8dae0cd891"
  },
  "ServiceCode": "UL-ITAV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(ITAV)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Declaration Letters",
  "Name": "",
  "CertName": "UL-ITE/AV",
  "Country": "UL",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:45.185Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:45.185Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6288866b8dae0cd690"
  },
  "ServiceCode": "CB-BAT0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(BAT0)",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "",
  "CertName": "CB-Battery",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:14.579Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:14.579Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6688866b8dae0cd6d8"
  },
  "ServiceCode": "CB-ITAV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(ITAV)",
  "DocumentCategory": "Technical files",
  "DocumentType": "Li-ion Battery Pack (with cell detail) Safety Report",
  "Name": "",
  "CertName": "CB-ITE/AV",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:18.720Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:18.720Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6d88866b8dae0cd747"
  },
  "ServiceCode": "CB-IDS0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(IDS0)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Application Form",
  "Name": "",
  "CertName": "CB-Industrial",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:25.975Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:25.975Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7888866b8dae0cd7fb"
  },
  "ServiceCode": "CB-C1D2",
  "Group": "Generic",
  "GroupDescription": "Common Certification(C1D2)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Trademark Authorization",
  "Name": "",
  "CertName": "CB-CIDII",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:37.011Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:37.011Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b8888866b8dae0cd90e"
  },
  "ServiceCode": "UL-UMED",
  "Group": "Generic",
  "GroupDescription": "Common Certification(MED0)",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "",
  "CertName": "UL-Medical",
  "Country": "UL",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:52.286Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:52.286Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b8b88866b8dae0cd938"
  },
  "ServiceCode": "UL-UMED",
  "Group": "Generic",
  "GroupDescription": "Common Certification(MED0)",
  "DocumentCategory": "Technical files",
  "DocumentType": "Product Dimension",
  "Name": "",
  "CertName": "UL-Medical",
  "Country": "UL",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:55.080Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:55.080Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac533"
  },
  "ServiceCode": "ID-SDPP",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Technical files",
  "DocumentType": "Block Diagram",
  "Name": "BLOCK",
  "CertName": "SDPPI",
  "Country": "INDONESIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5a88866b8dae0cd60e"
  },
  "ServiceCode": "DN-MDNV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Marine)",
  "DocumentCategory": "Technical files",
  "DocumentType": "Block Diagram",
  "Name": "",
  "CertName": "Marine-DNV",
  "Country": "DNV",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:06.064Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:06.064Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac537"
  },
  "ServiceCode": "ID-SDPP",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Applicant info",
  "DocumentType": "Local Representative Contact Details",
  "Name": "Local rep contact details",
  "CertName": "SDPPI",
  "Country": "INDONESIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac539"
  },
  "ServiceCode": "ID-SDPP",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "CB Safety Report and Certificate",
  "Name": "Safety report & cert",
  "CertName": "SDPPI",
  "Country": "INDONESIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5e88866b8dae0cd651"
  },
  "ServiceCode": "PU-PU85",
  "Group": "Generic",
  "GroupDescription": "Common Certification(61850)",
  "DocumentCategory": "Technical files",
  "DocumentType": "BOM Placement",
  "Name": "",
  "CertName": "61850",
  "Country": "61850",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:10.572Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:10.572Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6388866b8dae0cd6a2"
  },
  "ServiceCode": "CB-BAT0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(BAT0)",
  "DocumentCategory": "Technical files",
  "DocumentType": "BOM Placement",
  "Name": "",
  "CertName": "CB-Battery",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:15.603Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:15.603Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6688866b8dae0cd6d2"
  },
  "ServiceCode": "CB-ITAV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(ITAV)",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "",
  "CertName": "CB-ITE/AV",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:18.372Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:18.372Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6888866b8dae0cd6ff"
  },
  "ServiceCode": "CB-MED0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(MED0)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Declaration Letters",
  "Name": "",
  "CertName": "CB-Medical",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:20.992Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:20.992Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6988866b8dae0cd708"
  },
  "ServiceCode": "CB-MED0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(MED0)",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product Internal Photos",
  "Name": "",
  "CertName": "CB-Medical",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:21.508Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:21.508Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6e88866b8dae0cd74a"
  },
  "ServiceCode": "CB-IDS0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(IDS0)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Declaration Letters",
  "Name": "",
  "CertName": "CB-Industrial",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:26.167Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:26.167Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7488866b8dae0cd7b0"
  },
  "ServiceCode": "CB-ATEX",
  "Group": "Generic",
  "GroupDescription": "Common Certification(ATEX)",
  "DocumentCategory": "Technical files",
  "DocumentType": "Risk Assessment",
  "Name": "",
  "CertName": "CB-ATEX",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:32.566Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:32.566Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5f88866b8dae0cd65a"
  },
  "ServiceCode": "PU-PU85",
  "Group": "Generic",
  "GroupDescription": "Common Certification(61850)",
  "DocumentCategory": "Technical files",
  "DocumentType": "CDF/CCL",
  "Name": "",
  "CertName": "61850",
  "Country": "61850",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:11.088Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:11.088Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6c88866b8dae0cd72f"
  },
  "ServiceCode": "CB-IDS0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(IDS0)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Business Registration Certificate",
  "Name": "",
  "CertName": "CB-Industrial",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:24.250Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:24.250Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7988866b8dae0cd80a"
  },
  "ServiceCode": "CB-C1D2",
  "Group": "Generic",
  "GroupDescription": "Common Certification(C1D2)",
  "DocumentCategory": "Factory audit",
  "DocumentType": "Factory/Manufacturer ISO Certificate",
  "Name": "",
  "CertName": "CB-CIDII",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:37.904Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:37.904Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac53a"
  },
  "ServiceCode": "ID-SDPP",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Reports",
  "DocumentType": "FCC RF Test Report",
  "Name": "FCC report",
  "CertName": "SDPPI",
  "Country": "INDONESIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5d88866b8dae0cd639"
  },
  "ServiceCode": "PU-PU85",
  "Group": "Generic",
  "GroupDescription": "Common Certification(61850)",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product Internal Photos",
  "Name": "",
  "CertName": "61850",
  "Country": "61850",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:09.180Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:09.180Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac535"
  },
  "ServiceCode": "ID-SDPP",
  "Group": "Generic",
  "GroupDescription": "A",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "PHOTO",
  "CertName": "SDPPI",
  "Country": "INDONESIA",
  "ProjectType": "New",
  "DocumentFeature": "Shared For Worldwide",
  "CertField": "WIRELESS;TELECOM",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5588866b8dae0cd5c3"
  },
  "ServiceCode": "RA-RAIL",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Railway)",
  "DocumentCategory": "Reports",
  "DocumentType": "CE EMC Test Reports",
  "Name": "",
  "CertName": "RailWay-50155",
  "Country": "50155",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:01.605Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:01.605Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6688866b8dae0cd6db"
  },
  "ServiceCode": "CB-ITAV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(ITAV)",
  "DocumentCategory": "Technical files",
  "DocumentType": "Circuit Diagram",
  "Name": "",
  "CertName": "CB-ITE/AV",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:18.900Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:18.900Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6888866b8dae0cd6f9"
  },
  "ServiceCode": "CB-MED0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(MED0)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Other Applicant Information",
  "Name": "",
  "CertName": "CB-Medical",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:20.645Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:20.645Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7d88866b8dae0cd84c"
  },
  "ServiceCode": "UL-BAT0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(BAT0)",
  "DocumentCategory": "Labeling",
  "DocumentType": "Label Sample & Location Drawing",
  "Name": "",
  "CertName": "UL-Battery",
  "Country": "UL",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:41.723Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:41.723Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7f88866b8dae0cd877"
  },
  "ServiceCode": "",
  "Group": "",
  "GroupDescription": "",
  "DocumentCategory": "",
  "DocumentType": "",
  "Name": "",
  "CertName": "",
  "Country": "",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:44.019Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:44.019Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b8088866b8dae0cd88e"
  },
  "ServiceCode": "UL-ITAV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(ITAV)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Application Form",
  "Name": "",
  "CertName": "UL-ITE/AV",
  "Country": "UL",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:44.983Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:44.983Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b8188866b8dae0cd897"
  },
  "ServiceCode": "UL-ITAV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(ITAV)",
  "DocumentCategory": "Labeling",
  "DocumentType": "Label Sample & Location Drawing",
  "Name": "",
  "CertName": "UL-ITE/AV",
  "Country": "UL",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:45.498Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:45.498Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b8188866b8dae0cd89d"
  },
  "ServiceCode": "UL-ITAV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(ITAV)",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "",
  "CertName": "UL-ITE/AV",
  "Country": "UL",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:45.811Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:45.811Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b8788866b8dae0cd905"
  },
  "ServiceCode": "UL-UMED",
  "Group": "Generic",
  "GroupDescription": "Common Certification(MED0)",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product Internal Photos",
  "Name": "",
  "CertName": "UL-Medical",
  "Country": "UL",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:51.770Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:51.770Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b8a88866b8dae0cd935"
  },
  "ServiceCode": "UL-UMED",
  "Group": "Generic",
  "GroupDescription": "Common Certification(MED0)",
  "DocumentCategory": "Technical files",
  "DocumentType": "CDF/CCL",
  "Name": "",
  "CertName": "UL-Medical",
  "Country": "UL",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:54.884Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:54.884Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5c88866b8dae0cd630"
  },
  "ServiceCode": "PU-PU85",
  "Group": "Generic",
  "GroupDescription": "Common Certification(61850)",
  "DocumentCategory": "Certificates/DoC",
  "DocumentType": "Factory/Manufacturer ISO Certificate",
  "Name": "",
  "CertName": "61850",
  "Country": "61850",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:08.659Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:08.659Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6288866b8dae0cd68d"
  },
  "ServiceCode": "CB-BAT0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(BAT0)",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product Internal Photos",
  "Name": "",
  "CertName": "CB-Battery",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:14.398Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:14.398Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6388866b8dae0cd6a8"
  },
  "ServiceCode": "CB-BAT0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(BAT0)",
  "DocumentCategory": "Technical files",
  "DocumentType": "CDF/CCL",
  "Name": "",
  "CertName": "CB-Battery",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:15.947Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:15.947Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6588866b8dae0cd6cc"
  },
  "ServiceCode": "CB-ITAV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(ITAV)",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product Internal Photos",
  "Name": "",
  "CertName": "CB-ITE/AV",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:18.020Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:18.020Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6888866b8dae0cd6f6"
  },
  "ServiceCode": "CB-MED0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(MED0)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Manufacture Information",
  "Name": "",
  "CertName": "CB-Medical",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:20.471Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:20.471Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6f88866b8dae0cd765"
  },
  "ServiceCode": "CB-IDS0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(IDS0)",
  "DocumentCategory": "Technical files",
  "DocumentType": "BOM Placement",
  "Name": "",
  "CertName": "CB-Industrial",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:27.723Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:27.723Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7e88866b8dae0cd861"
  },
  "ServiceCode": "UL-BAT0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(BAT0)",
  "DocumentCategory": "Technical files",
  "DocumentType": "Circuit Diagram",
  "Name": "",
  "CertName": "UL-Battery",
  "Country": "UL",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:42.952Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:42.952Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b8088866b8dae0cd87a"
  },
  "ServiceCode": "UL-ITAV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(ITAV)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Company Profile",
  "Name": "",
  "CertName": "UL-ITE/AV",
  "Country": "UL",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:44.184Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:44.184Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b6f88866b8dae0cd75c"
  },
  "ServiceCode": "CB-IDS0",
  "Group": "Generic",
  "GroupDescription": "Common Certification(IDS0)",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "",
  "CertName": "CB-Industrial",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:27.206Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:27.206Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7a88866b8dae0cd80d"
  },
  "ServiceCode": "CB-C1D2",
  "Group": "Generic",
  "GroupDescription": "Common Certification(C1D2)",
  "DocumentCategory": "Labeling",
  "DocumentType": "Label Sample & Location Drawing",
  "Name": "",
  "CertName": "CB-CIDII",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:38.078Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:38.078Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b8288866b8dae0cd8af"
  },
  "ServiceCode": "UL-ITAV",
  "Group": "Generic",
  "GroupDescription": "Common Certification(ITAV)",
  "DocumentCategory": "Technical files",
  "DocumentType": "PCB Layout",
  "Name": "",
  "CertName": "UL-ITE/AV",
  "Country": "UL",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:46.765Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:46.765Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5588866b8dae0cd5bd"
  },
  "ServiceCode": "RA-RAIL",
  "Group": "Generic",
  "GroupDescription": "Common Certification(Railway)",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "User's Manual (English)",
  "Name": "",
  "CertName": "RailWay-50155",
  "Country": "50155",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:01.258Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:01.258Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7388866b8dae0cd79e"
  },
  "ServiceCode": "CB-ATEX",
  "Group": "Generic",
  "GroupDescription": "Common Certification(ATEX)",
  "DocumentCategory": "Technical files",
  "DocumentType": "Li-ion Battery Pack (with cell detail) Safety Report",
  "Name": "",
  "CertName": "CB-ATEX",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:31.509Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:31.509Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7a88866b8dae0cd819"
  },
  "ServiceCode": "CB-C1D2",
  "Group": "Generic",
  "GroupDescription": "Common Certification(C1D2)",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "",
  "CertName": "CB-CIDII",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:38.775Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:38.775Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6683bfc3b9790d73cb8ac53f"
  },
  "ServiceCode": "",
  "Group": "Common",
  "GroupDescription": "Common`s Template",
  "DocumentCategory": "CE RF Reports",
  "DocumentType": "CE RF Test Reports",
  "Name": "CE RF Test reports",
  "CertName": "",
  "Country": "",
  "ProjectType": "New",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2024-06-27T08:21:37.336Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5d88866b8dae0cd63c"
  },
  "ServiceCode": "PU-PU85",
  "Group": "Generic",
  "GroupDescription": "Common Certification(61850)",
  "DocumentCategory": "Product photos",
  "DocumentType": "Product External Photos",
  "Name": "",
  "CertName": "61850",
  "Country": "61850",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:09.353Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:09.353Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b5e88866b8dae0cd654"
  },
  "ServiceCode": "PU-PU85",
  "Group": "Generic",
  "GroupDescription": "Common Certification(61850)",
  "DocumentCategory": "Technical files",
  "DocumentType": "PCB Layout",
  "Name": "",
  "CertName": "61850",
  "Country": "61850",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:10.747Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:10.747Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b7388866b8dae0cd79b"
  },
  "ServiceCode": "CB-ATEX",
  "Group": "Generic",
  "GroupDescription": "Common Certification(ATEX)",
  "DocumentCategory": "Product SPEC/ Product Information",
  "DocumentType": "Product Technical Specification",
  "Name": "",
  "CertName": "CB-ATEX",
  "Country": "CB",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:31.335Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:31.335Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "66850b8788866b8dae0cd8fc"
  },
  "ServiceCode": "UL-UMED",
  "Group": "Generic",
  "GroupDescription": "Common Certification(MED0)",
  "DocumentCategory": "Applicant Info",
  "DocumentType": "Declaration Letters",
  "Name": "",
  "CertName": "UL-Medical",
  "Country": "UL",
  "ProjectType": "",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2024-07-03T08:27:51.261Z"
  },
  "updatedAt": {
    "$date": "2024-07-03T08:27:51.261Z"
  },
  "__v": 0
},
{
  "_id": {
    "$oid": "6864f7e29a44690726f13660"
  },
  "ServiceCode": "",
  "Group": "Generic",
  "GroupDescription": "Common Certification",
  "DocumentCategory": "Product SPEC/Product Information",
  "DocumentType": "User Manual",
  "Name": "",
  "CertName": "",
  "Country": "",
  "ProjectType": "New",
  "DocumentFeature": "",
  "CertField": "",
  "RemarkToClient": "",
  "createdAt": {
    "$date": "2025-07-02T08:21:37.336Z"
  },
  "updatedAt": {
    "$date": "2025-07-02T08:21:37.336Z"
  },
  "__v": 0
}]$subproject_documents$::jsonb) AS src(payload)
  WHERE COALESCE(
    NULLIF(BTRIM(payload->>'ServiceCode'), ''),
    NULLIF(BTRIM(payload->>'DocumentCategory'), ''),
    NULLIF(BTRIM(payload->>'DocumentType'), ''),
    NULLIF(BTRIM(payload->>'Name'), ''),
    NULLIF(BTRIM(payload->>'Country'), '')
  ) IS NOT NULL
)
INSERT INTO sub_project_document_templates (
  id,
  source_oid,
  service_code,
  group_name,
  group_description,
  document_category,
  document_type,
  name,
  cert_name,
  country,
  project_type,
  document_feature,
  cert_field,
  remark_to_client,
  source_payload,
  created_by,
  created_at,
  updated_by,
  updated_at
)
SELECT
  gen_nano_id('sub_project_document_templates'),
  source_oid,
  service_code,
  group_name,
  group_description,
  document_category,
  document_type,
  name,
  cert_name,
  country,
  project_type,
  document_feature,
  cert_field,
  remark_to_client,
  source_payload,
  'system',
  COALESCE(source_created_at, now()),
  'system',
  COALESCE(source_updated_at, now())
FROM document_rows
ON CONFLICT (source_oid) DO UPDATE SET
  service_code = EXCLUDED.service_code,
  group_name = EXCLUDED.group_name,
  group_description = EXCLUDED.group_description,
  document_category = EXCLUDED.document_category,
  document_type = EXCLUDED.document_type,
  name = EXCLUDED.name,
  cert_name = EXCLUDED.cert_name,
  country = EXCLUDED.country,
  project_type = EXCLUDED.project_type,
  document_feature = EXCLUDED.document_feature,
  cert_field = EXCLUDED.cert_field,
  remark_to_client = EXCLUDED.remark_to_client,
  source_payload = EXCLUDED.source_payload,
  updated_by = 'system',
  updated_at = COALESCE(EXCLUDED.updated_at, now()),
  isDeleted = FALSE,
  deleted_at = NULL,
  deleted_by = NULL;

COMMIT;
