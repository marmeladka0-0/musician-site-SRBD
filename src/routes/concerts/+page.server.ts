import type { Actions, PageServerLoad } from './$types';
import { getDbPool } from '$lib/server/db';
import { handleAddConcertAction, mapConcertRow, type DbConcert } from '$lib/server/queries';

export const load: PageServerLoad = async () => {
	let concerts: DbConcert[] = [];
	let projects: Array<{ id: number; name: string }> = [];

	try {
		const pool = await getDbPool();
		const [concertsRes, projectsRes] = await Promise.all([
			pool.request().query(`
				SELECT Concert_id, Project_id, Title, Date, Time, City, Country, Ticket_link, Price
				FROM Concert
				ORDER BY Date ASC, Time ASC
			`),
			pool.request().query(`
				SELECT Project_id, Name
				FROM Project
				ORDER BY Project_id ASC
			`)
		]);

		concerts = concertsRes.recordset.map(mapConcertRow);
		projects = projectsRes.recordset.map((row: Record<string, unknown>) => ({
			id: Number(row.Project_id),
			name: String(row.Name ?? '')
		}));
	} catch (err: unknown) {
		const error = err as Error;
		console.error('Concerts page DB load error:', error?.message);
	}

	return {
		concerts,
		projects
	};
};

export const actions: Actions = {
	addConcert: async ({ request }) => {
		const formData = await request.formData();
		return handleAddConcertAction(formData);
	}
};
