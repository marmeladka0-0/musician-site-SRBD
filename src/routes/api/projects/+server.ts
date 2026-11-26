import { json, type RequestHandler } from '@sveltejs/kit';
import { getDbPool } from '$lib/server/db';

export const GET: RequestHandler = async () => {
    try {
        const pool = await getDbPool();

        // 1. Отримуємо всі проекти
        const projectsResult = await pool.request().query(`
            SELECT Project_id, Name, Description 
            FROM Project
        `);

        // 2. Отримуємо всі концерти
        const concertsResult = await pool.request().query(`
            SELECT Concert_id, Project_id, Title, Date, Time, City, Country, Price 
            FROM Concert
        `);

        // 3. Отримуємо всі відео
        const videosResult = await pool.request().query(`
            SELECT Video_id, Project_id, Title, Youtube_link 
            FROM Video
        `);

        // 4. Отримуємо партнерів через проміжну таблицю Project_Partner
        const partnersResult = await pool.request().query(`
            SELECT pp.Project_id, p.Partner_id, p.Name, p.Instrument, p.Social_link
            FROM Partner p
            JOIN Project_Partner pp ON p.Partner_id = pp.Partner_id
        `);

        // Формуємо структуру без дублювання: об'єкт проекту містить масиви пов'язаних сутностей
        const fullData = projectsResult.recordset.map((proj) => ({
            ...proj,
            concerts: concertsResult.recordset.filter((c) => c.Project_id === proj.Project_id),
            videos: videosResult.recordset.filter((v) => v.Project_id === proj.Project_id),
            partners: partnersResult.recordset.filter((p) => p.Project_id === proj.Project_id)
        }));

        return json({
            status: 'success',
            data: fullData
        });
    } catch (error: any) {
        return json(
            {
                status: 'error',
                message: 'Помилка при отриманні даних з таблиць',
                details: error.message
            },
            { status: 500 }
        );
    }
};