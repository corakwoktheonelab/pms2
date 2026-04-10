export type SoftDeleteTable =
  | 'project'
  | 'project_request_form'
  | 'sub_project'
  | 'document';

const SOFT_DELETE_TABLES: Record<SoftDeleteTable, true> = {
  project: true,
  project_request_form: true,
  sub_project: true,
  document: true,
};

interface RawUnsafeClient {
  $queryRawUnsafe<T = unknown>(query: string, ...values: any[]): Promise<T>;
}

export function activeRowFilter(alias?: string): string {
  const prefix = alias ? `${alias}.` : '';
  return `COALESCE(${prefix}isdeleted, FALSE) = FALSE`;
}

export async function softDeleteById(
  prisma: RawUnsafeClient,
  table: SoftDeleteTable,
  id: string,
  deletedBy?: string,
): Promise<Record<string, any> | null> {
  if (!SOFT_DELETE_TABLES[table]) {
    throw new Error(`Unsupported soft-delete table: ${table}`);
  }

  const rows = await prisma.$queryRawUnsafe<Array<Record<string, any>>>(
    `
      UPDATE ${table}
      SET
        isdeleted = TRUE,
        deleted_by = $1,
        deleted_at = NOW()
      WHERE id = $2
      RETURNING *
    `,
    deletedBy || null,
    id,
  );

  return rows[0] || null;
}