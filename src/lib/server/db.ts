import sql from 'mssql';
import { env } from '$env/dynamic/private';

const config: sql.config = {
    user: env.MSSQL_USER || 'sa',
    password: env.MSSQL_PASSWORD || '',
    server: env.MSSQL_SERVER || 'localhost',
    database: env.MSSQL_DATABASE || 'MusicianDB',
    port: parseInt(env.MSSQL_PORT || '1433'),
    options: {
        encrypt: false,
        trustServerCertificate: true
    }
};

let pool: sql.ConnectionPool | null = null;

export async function getDbPool(): Promise<sql.ConnectionPool> {
    if (!pool) {
        pool = await sql.connect(config);
    }
    return pool;
}

export { sql };