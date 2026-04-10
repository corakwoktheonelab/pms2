function genTestItemSQL(doc: any) {
  return `
INSERT INTO test_item (
  id,
  standard_id,
  standard_code,
  standard_version,
  clause,
  test_item_name,
  document_key,
  equipment_available,
  created_at,
  updated_at,
  created_by
)
VALUES (
  gen_nano_id('test_item'),
  (
    SELECT id FROM test_standard
    WHERE standard_code = ${escape(doc.StandardCode)}
      AND standard_version = ${escape(doc.StandardVersion)}
    LIMIT 1
  ),
  ${escape(doc.StandardCode)},
  ${escape(doc.StandardVersion)},
  ${escape(doc.Clause)},
  ${escape(doc.TestItemName)},
  ${escape(doc.DocumentKey)},
  '${JSON.stringify(doc.EquipmentAvailable || [])}'::jsonb,
  ${escape(doc.createdAt?.$date)},
  ${escape(doc.updatedAt?.$date)},
  'auth_admin'
)
ON CONFLICT DO NOTHING;
`;
}
