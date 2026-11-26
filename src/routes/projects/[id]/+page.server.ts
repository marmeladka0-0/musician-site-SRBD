import { error } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { getDbPool, sql } from '$lib/server/db';
import {
	bufferToDataUri,
	handleAddConcertAction,
	mapConcertRow,
	mapPartnerRow,
	mapVideoRow,
	type DbConcert,
	type DbPartner,
	type DbProject,
	type DbVideo
} from '$lib/server/queries';

export const load: PageServerLoad = async ({ params }) => {
	const projectId = parseInt(params.id, 10);
	if (isNaN(projectId) || projectId <= 0) {
		throw error(404, 'Project not found');
	}

	const pool = await getDbPool();

	// 1. Fetch main project record once (no joins -> no duplication)
	const projectRes = await pool
		.request()
		.input('ProjectId', sql.Int, projectId)
		.query(`
			SELECT Project_id, Name, Description, Cover_image
			FROM Project
			WHERE Project_id = @ProjectId
		`);

	const projectRow = projectRes.recordset[0];
	if (!projectRow) {
		throw error(404, 'Project not found');
	}

	const project: DbProject = {
		id: Number(projectRow.Project_id),
		name: String(projectRow.Name ?? ''),
		description: String(projectRow.Description ?? ''),
		coverImage: bufferToDataUri(projectRow.Cover_image as Buffer | null)
	};

	// 2. Fetch related entities via separate queries
	const [partnersRes, concertsRes, videosRes] = await Promise.all([
		pool
			.request()
			.input('ProjectId', sql.Int, projectId)
			.query(`
				SELECT p.Partner_id, p.Name, p.Instrument, p.Social_link
				FROM Partner p
				INNER JOIN Project_Partner pp ON p.Partner_id = pp.Partner_id
				WHERE pp.Project_id = @ProjectId
				ORDER BY p.Partner_id ASC
			`),
		pool
			.request()
			.input('ProjectId', sql.Int, projectId)
			.query(`
				SELECT Concert_id, Project_id, Title, Date, Time, City, Country, Ticket_link, Price
				FROM Concert
				WHERE Project_id = @ProjectId
				ORDER BY Date ASC, Time ASC
			`),
		pool
			.request()
			.input('ProjectId', sql.Int, projectId)
			.query(`
				SELECT Video_id, Project_id, Title, Youtube_link, Preview_image
				FROM Video
				WHERE Project_id = @ProjectId
				ORDER BY Video_id ASC
			`)
	]);

	const partners: DbPartner[] = partnersRes.recordset.map(mapPartnerRow);
	const concerts: DbConcert[] = concertsRes.recordset.map(mapConcertRow);
	const videos: DbVideo[] = videosRes.recordset.map(mapVideoRow);

	return {
		project,
		partners,
		concerts,
		videos
	};
};

export const actions: Actions = {
	addConcert: async ({ request }) => {
		const formData = await request.formData();
		return handleAddConcertAction(formData);
	}
};
