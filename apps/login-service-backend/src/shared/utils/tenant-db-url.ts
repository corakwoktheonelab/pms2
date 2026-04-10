/* tenant-db-url.ts */

export interface TenantDbConnection {
  dbName: string;
  host: string;
  username: string;
  password: string;
  port?: number;
}

export function buildTenantDbUrl(connection: TenantDbConnection): string {
  const user = encodeURIComponent(connection.username);
  const pass = encodeURIComponent(connection.password);
  const host = connection.host;
  const port = connection.port || 5432;
  const dbName = connection.dbName;

  return `postgresql://${user}:${pass}@${host}:${port}/${dbName}?schema=public`;
}
