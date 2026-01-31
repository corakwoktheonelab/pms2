function escape(v?: string) {
  if (!v) return 'NULL';
  return `'${v.replace(/'/g, "''")}'`;
}

function toBool(v: boolean) {
  return v ? 'TRUE' : 'FALSE';
}

function genTestStandardSQL(doc: any) {
  return `
INSERT INTO test_standard (
  id,
  service_code,
  standard_code,
  sd_code,
  standard_name,
  standard_version,
  standard_year,
  standard_category,
  standard_field,
  remark,
  status,
  document_key,
  info_to_external,
  cert_fields,
  cert_name,
  short_name,
  standard_scope,
  country,
  country_code,
  country_region,
  isDeleted,
  created_at,
  updated_at,
  created_by
) VALUES (
  gen_nano_id('test_standard'),
  ${escape(doc.ServiceCode)},
  ${escape(doc.StandardCode)},
  ${escape(doc.SDCode)},
  ${escape(doc.StandardName)},
  ${escape(doc.StandardVersion)},
  ${escape(doc.StandardYear)},
  ${escape(doc.StandardCategory)},
  ${escape(doc.StandardField)},
  ${escape(doc.Remark)},
  ${escape(doc.Status)},
  ${escape(doc.DocumentKey)},
  ${escape(doc.InformationToExternal)},
  '${JSON.stringify(doc.CertField || [])}'::jsonb,
  ${escape(doc.CertName)},
  ${escape(doc.ShortName)},
  ${escape(doc.StandardScope)},
  ${escape(doc.Country)},
  ${escape(doc.CountryCode)},
  ${escape(doc.CountryRegion)},
  ${toBool(doc.Recycled)},
  ${escape(doc.createdAt?.$date)},
  ${escape(doc.updatedAt?.$date)},
  'auth_admin'
)
ON CONFLICT (standard_code, standard_version) DO NOTHING;
`;
}
