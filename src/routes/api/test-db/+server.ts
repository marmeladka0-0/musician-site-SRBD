import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getDbPool } from '$lib/server/db';

export const GET: RequestHandler = async () => {
    try {
        const pool = await getDbPool();

        // Робимо простий запит: версія сервера та кількість записів у таблиці Project
        const result = await pool.request().query(`
            SELECT 
                @@VERSION AS sql_version,
                (SELECT COUNT(*) FROM Project) AS project_count
        `);

        return json({
            status: 'success',
            message: 'Зв’язок із MS SQL Server встановлено успішно!',
            data: result.recordset[0]
        });
    } catch (error: any) {
        return json(
            {
                status: 'error',
                message: 'Не вдалося підключитися до бази даних',
                details: error.message
            },
            { status: 500 }
        );
    }
};