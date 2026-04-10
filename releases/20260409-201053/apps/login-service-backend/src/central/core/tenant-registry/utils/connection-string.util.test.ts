import { 
  parseConnectionString, 
  isValidConnectionString,
  ConnectionStringParseError,
  ParsedConnectionDetails 
} from './connection-string.util';

describe('parseConnectionString', () => {
  describe('valid connection strings', () => {
    it('should parse a valid connection string with all components', () => {
      const connStr = 'postgres://myuser:mypass@localhost:5432/mydb';
      const result = parseConnectionString(connStr);

      expect(result).toEqual({
        host: 'localhost',
        port: 5432,
        database: 'mydb',
        username: 'myuser',
        password: 'mypass'
      });
    });

    it('should parse connection string with IP address as host', () => {
      const connStr = 'postgres://admin:secret@192.168.1.100:5432/production';
      const result = parseConnectionString(connStr);

      expect(result).toEqual({
        host: '192.168.1.100',
        port: 5432,
        database: 'production',
        username: 'admin',
        password: 'secret'
      });
    });

    it('should parse connection string with domain name as host', () => {
      const connStr = 'postgres://dbuser:dbpass@db.example.com:5432/appdb';
      const result = parseConnectionString(connStr);

      expect(result).toEqual({
        host: 'db.example.com',
        port: 5432,
        database: 'appdb',
        username: 'dbuser',
        password: 'dbpass'
      });
    });

    it('should parse connection string with special characters in password', () => {
      const connStr = 'postgres://user:p@ss!w0rd@localhost:5432/testdb';
      const result = parseConnectionString(connStr);

      expect(result).toEqual({
        host: 'localhost',
        port: 5432,
        database: 'testdb',
        username: 'user',
        password: 'p@ss!w0rd'
      });
    });

    it('should parse connection string with minimum port number (1)', () => {
      const connStr = 'postgres://user:pass@localhost:1/db';
      const result = parseConnectionString(connStr);

      expect(result.port).toBe(1);
    });

    it('should parse connection string with maximum port number (65535)', () => {
      const connStr = 'postgres://user:pass@localhost:65535/db';
      const result = parseConnectionString(connStr);

      expect(result.port).toBe(65535);
    });

    it('should trim whitespace from connection string', () => {
      const connStr = '  postgres://user:pass@localhost:5432/db  ';
      const result = parseConnectionString(connStr);

      expect(result).toEqual({
        host: 'localhost',
        port: 5432,
        database: 'db',
        username: 'user',
        password: 'pass'
      });
    });
  });

  describe('invalid connection strings', () => {
    it('should throw error for null connection string', () => {
      expect(() => parseConnectionString(null as any)).toThrow(ConnectionStringParseError);
      expect(() => parseConnectionString(null as any)).toThrow('Connection string is required');
    });

    it('should throw error for undefined connection string', () => {
      expect(() => parseConnectionString(undefined as any)).toThrow(ConnectionStringParseError);
      expect(() => parseConnectionString(undefined as any)).toThrow('Connection string is required');
    });

    it('should throw error for empty connection string', () => {
      expect(() => parseConnectionString('')).toThrow(ConnectionStringParseError);
      expect(() => parseConnectionString('')).toThrow('Connection string is required');
    });

    it('should throw error for whitespace-only connection string', () => {
      expect(() => parseConnectionString('   ')).toThrow(ConnectionStringParseError);
      expect(() => parseConnectionString('   ')).toThrow('Connection string is required');
    });

    it('should throw error for missing protocol', () => {
      expect(() => parseConnectionString('user:pass@localhost:5432/db')).toThrow(ConnectionStringParseError);
      expect(() => parseConnectionString('user:pass@localhost:5432/db')).toThrow('Invalid connection string format');
    });

    it('should throw error for wrong protocol', () => {
      expect(() => parseConnectionString('mysql://user:pass@localhost:5432/db')).toThrow(ConnectionStringParseError);
      expect(() => parseConnectionString('mysql://user:pass@localhost:5432/db')).toThrow('Invalid connection string format');
    });

    it('should throw error for missing username', () => {
      expect(() => parseConnectionString('postgres://:pass@localhost:5432/db')).toThrow(ConnectionStringParseError);
      expect(() => parseConnectionString('postgres://:pass@localhost:5432/db')).toThrow('Invalid connection string format');
    });

    it('should throw error for missing password', () => {
      expect(() => parseConnectionString('postgres://user:@localhost:5432/db')).toThrow(ConnectionStringParseError);
      expect(() => parseConnectionString('postgres://user:@localhost:5432/db')).toThrow('Invalid connection string format');
    });

    it('should throw error for missing host', () => {
      expect(() => parseConnectionString('postgres://user:pass@:5432/db')).toThrow(ConnectionStringParseError);
      expect(() => parseConnectionString('postgres://user:pass@:5432/db')).toThrow('Invalid connection string format');
    });

    it('should throw error for missing port', () => {
      expect(() => parseConnectionString('postgres://user:pass@localhost:/db')).toThrow(ConnectionStringParseError);
      expect(() => parseConnectionString('postgres://user:pass@localhost:/db')).toThrow('Invalid connection string format');
    });

    it('should throw error for missing database', () => {
      expect(() => parseConnectionString('postgres://user:pass@localhost:5432/')).toThrow(ConnectionStringParseError);
      expect(() => parseConnectionString('postgres://user:pass@localhost:5432/')).toThrow('Invalid connection string format');
    });

    it('should throw error for port below valid range (0)', () => {
      expect(() => parseConnectionString('postgres://user:pass@localhost:0/db')).toThrow(ConnectionStringParseError);
      expect(() => parseConnectionString('postgres://user:pass@localhost:0/db')).toThrow('Port must be between 1 and 65535');
    });

    it('should throw error for port above valid range (65536)', () => {
      expect(() => parseConnectionString('postgres://user:pass@localhost:65536/db')).toThrow(ConnectionStringParseError);
      expect(() => parseConnectionString('postgres://user:pass@localhost:65536/db')).toThrow('Port must be between 1 and 65535');
    });

    it('should throw error for negative port', () => {
      expect(() => parseConnectionString('postgres://user:pass@localhost:-1/db')).toThrow(ConnectionStringParseError);
      expect(() => parseConnectionString('postgres://user:pass@localhost:-1/db')).toThrow('Invalid connection string format');
    });

    it('should throw error for non-numeric port', () => {
      expect(() => parseConnectionString('postgres://user:pass@localhost:abc/db')).toThrow(ConnectionStringParseError);
      expect(() => parseConnectionString('postgres://user:pass@localhost:abc/db')).toThrow('Invalid connection string format');
    });

    it('should throw error for malformed format (missing @)', () => {
      expect(() => parseConnectionString('postgres://user:passlocalhost:5432/db')).toThrow(ConnectionStringParseError);
      expect(() => parseConnectionString('postgres://user:passlocalhost:5432/db')).toThrow('Invalid connection string format');
    });

    it('should throw error for malformed format (missing colon before password)', () => {
      expect(() => parseConnectionString('postgres://userpass@localhost:5432/db')).toThrow(ConnectionStringParseError);
      expect(() => parseConnectionString('postgres://userpass@localhost:5432/db')).toThrow('Invalid connection string format');
    });

    it('should throw error for malformed format (missing colon before port)', () => {
      expect(() => parseConnectionString('postgres://user:pass@localhost5432/db')).toThrow(ConnectionStringParseError);
      expect(() => parseConnectionString('postgres://user:pass@localhost5432/db')).toThrow('Invalid connection string format');
    });

    it('should throw error for malformed format (missing slash before database)', () => {
      expect(() => parseConnectionString('postgres://user:pass@localhost:5432db')).toThrow(ConnectionStringParseError);
      expect(() => parseConnectionString('postgres://user:pass@localhost:5432db')).toThrow('Invalid connection string format');
    });
  });

  describe('edge cases', () => {
    it('should handle database name with underscores', () => {
      const connStr = 'postgres://user:pass@localhost:5432/my_database_name';
      const result = parseConnectionString(connStr);

      expect(result.database).toBe('my_database_name');
    });

    it('should handle database name with hyphens', () => {
      const connStr = 'postgres://user:pass@localhost:5432/my-database-name';
      const result = parseConnectionString(connStr);

      expect(result.database).toBe('my-database-name');
    });

    it('should handle username with underscores', () => {
      const connStr = 'postgres://db_user:pass@localhost:5432/db';
      const result = parseConnectionString(connStr);

      expect(result.username).toBe('db_user');
    });

    it('should handle complex password with special characters', () => {
      const connStr = 'postgres://user:P@ssw0rd!#$%@localhost:5432/db';
      const result = parseConnectionString(connStr);

      expect(result.password).toBe('P@ssw0rd!#$%');
    });

    it('should handle hostname with subdomain', () => {
      const connStr = 'postgres://user:pass@db.prod.example.com:5432/db';
      const result = parseConnectionString(connStr);

      expect(result.host).toBe('db.prod.example.com');
    });

    it('should handle IPv6 localhost (note: simplified test, full IPv6 not supported by current regex)', () => {
      // Current implementation doesn't support IPv6 format, this test documents the limitation
      expect(() => parseConnectionString('postgres://user:pass@[::1]:5432/db')).toThrow(ConnectionStringParseError);
    });
  });
});

describe('isValidConnectionString', () => {
  it('should return true for valid connection string', () => {
    expect(isValidConnectionString('postgres://user:pass@localhost:5432/db')).toBe(true);
  });

  it('should return false for invalid connection string', () => {
    expect(isValidConnectionString('invalid')).toBe(false);
  });

  it('should return false for empty string', () => {
    expect(isValidConnectionString('')).toBe(false);
  });

  it('should return false for null', () => {
    expect(isValidConnectionString(null as any)).toBe(false);
  });

  it('should return false for undefined', () => {
    expect(isValidConnectionString(undefined as any)).toBe(false);
  });

  it('should return false for connection string with invalid port', () => {
    expect(isValidConnectionString('postgres://user:pass@localhost:99999/db')).toBe(false);
  });
});
