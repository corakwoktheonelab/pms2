/**
 * Connection string parsing utility
 * Parses PostgreSQL connection strings and validates components
 */

/**
 * Parsed connection details interface
 */
export interface ParsedConnectionDetails {
  host: string;
  port: number;
  database: string;
  username: string;
  password: string;
}

/**
 * Connection string parsing error
 */
export class ConnectionStringParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ConnectionStringParseError';
  }
}

/**
 * Parse PostgreSQL connection string
 * 
 * Parses connection strings in the format:
 * postgres://username:password@host:port/database
 * 
 * @param connectionString - PostgreSQL connection string
 * @returns Parsed connection details
 * @throws ConnectionStringParseError if format is invalid or components are missing
 * 
 * @example
 * const details = parseConnectionString('postgres://user:pass@localhost:5432/mydb');
 * // Returns: { host: 'localhost', port: 5432, database: 'mydb', username: 'user', password: 'pass' }
 */
export function parseConnectionString(connectionString: string): ParsedConnectionDetails {
  // Validate input
  if (!connectionString || typeof connectionString !== 'string' || connectionString.trim().length === 0) {
    throw new ConnectionStringParseError('Connection string is required');
  }

  const trimmed = connectionString.trim();

  // Parse using regex
  // Format: postgres://username:password@host:port/database
  // Note: This regex captures everything between the first : and last @ as the password
  // to handle special characters including @ in passwords
  const regex = /^postgres:\/\/([^:]+):(.+)@([^:]+):(\d+)\/(.+)$/;
  const match = trimmed.match(regex);

  if (!match) {
    throw new ConnectionStringParseError(
      'Invalid connection string format. Expected format: postgres://username:password@host:port/database'
    );
  }

  // Extract components
  // We need to find the last @ to split password from host correctly
  const protocolEnd = trimmed.indexOf('://') + 3;
  const credentialsAndRest = trimmed.substring(protocolEnd);
  
  // Find the last @ which separates credentials from host
  const lastAtIndex = credentialsAndRest.lastIndexOf('@');
  if (lastAtIndex === -1) {
    throw new ConnectionStringParseError(
      'Invalid connection string format. Expected format: postgres://username:password@host:port/database'
    );
  }

  const credentials = credentialsAndRest.substring(0, lastAtIndex);
  const hostAndRest = credentialsAndRest.substring(lastAtIndex + 1);

  // Parse credentials (username:password)
  const colonIndex = credentials.indexOf(':');
  if (colonIndex === -1) {
    throw new ConnectionStringParseError(
      'Invalid connection string format. Expected format: postgres://username:password@host:port/database'
    );
  }

  const username = credentials.substring(0, colonIndex);
  const password = credentials.substring(colonIndex + 1);

  // Parse host:port/database
  const portMatch = hostAndRest.match(/^([^:]+):(\d+)\/(.+)$/);
  if (!portMatch) {
    throw new ConnectionStringParseError(
      'Invalid connection string format. Expected format: postgres://username:password@host:port/database'
    );
  }

  const [, host, portStr, database] = portMatch;

  // Validate all components are present
  if (!username || username.trim().length === 0) {
    throw new ConnectionStringParseError('Username is required in connection string');
  }

  if (!password || password.trim().length === 0) {
    throw new ConnectionStringParseError('Password is required in connection string');
  }

  if (!host || host.trim().length === 0) {
    throw new ConnectionStringParseError('Host is required in connection string');
  }

  if (!database || database.trim().length === 0) {
    throw new ConnectionStringParseError('Database name is required in connection string');
  }

  // Parse and validate port
  const port = parseInt(portStr, 10);

  if (isNaN(port)) {
    throw new ConnectionStringParseError('Port must be a valid number');
  }

  if (port < 1 || port > 65535) {
    throw new ConnectionStringParseError('Port must be between 1 and 65535');
  }

  return {
    host: host.trim(),
    port,
    database: database.trim(),
    username: username.trim(),
    password: password.trim()
  };
}

/**
 * Validate connection string format without parsing
 * 
 * @param connectionString - PostgreSQL connection string
 * @returns true if format is valid, false otherwise
 */
export function isValidConnectionString(connectionString: string): boolean {
  try {
    parseConnectionString(connectionString);
    return true;
  } catch {
    return false;
  }
}
