import type { Actions, PageServerLoad } from './$types';
import { getDbPool } from '$lib/server/db';
import {
	getMaxTicketByDate,
	handleAddConcertAction,
	mapConcertRow,
	mapPartnerRow,
	mapVideoRow,
	type DbConcert,
	type DbPartner,
	type DbVideo,
	type MaxTicketResult
} from '$lib/server/queries';

export interface FullProjectData {
	id: number;
	name: string;
	description: string;
	concerts: DbConcert[];
	partners: DbPartner[];
	videos: DbVideo[];
}

export const load: PageServerLoad = async ({ url }) => {
	let projects: FullProjectData[] = [];
	let dbError: string | null = null;

	const ticketDate = url.searchParams.get('ticketDate')?.trim() || '2026-12-26';
	let maxTicketResult: MaxTicketResult | null = null;
	let maxTicketError: string | null = null;

	try {
		const pool = await getDbPool();

		const [projectsRes, concertsRes, videosRes, partnersRes] = await Promise.all([
			pool.request().query(`
				SELECT Project_id, Name, Description
				FROM Project
				ORDER BY Project_id ASC
			`),
			pool.request().query(`
				SELECT Concert_id, Project_id, Title, Date, Time, City, Country, Ticket_link, Price
				FROM Concert
				ORDER BY Date ASC, Time ASC
			`),
			pool.request().query(`
				SELECT Video_id, Project_id, Title, Youtube_link, Preview_image
				FROM Video
				ORDER BY Video_id ASC
			`),
			pool.request().query(`
				SELECT pp.Project_id, p.Partner_id, p.Name, p.Instrument, p.Social_link
				FROM Partner p
				INNER JOIN Project_Partner pp ON p.Partner_id = pp.Partner_id
				ORDER BY p.Partner_id ASC
			`)
		]);

		const allConcerts = concertsRes.recordset.map(mapConcertRow);
		const allVideos = videosRes.recordset.map(mapVideoRow);
		const allPartners = partnersRes.recordset.map(mapPartnerRow);

		projects = projectsRes.recordset.map((row: Record<string, unknown>) => {
			const pid = Number(row.Project_id);
			return {
				id: pid,
				name: String(row.Name ?? ''),
				description: String(row.Description ?? ''),
				concerts: allConcerts.filter((c) => c.projectId === pid),
				partners: allPartners.filter((p) => p.projectId === pid),
				videos: allVideos.filter((v) => v.projectId === pid)
			};
		});
	} catch (err: unknown) {
		const error = err as Error;
		dbError = error?.message || 'Failed to load data from SQL Server.';
	}

	if (ticketDate) {
		try {
			maxTicketResult = await getMaxTicketByDate(ticketDate);
		} catch (err: unknown) {
			const error = err as {
				message?: string;
				originalError?: { info?: { message?: string } };
			};
			maxTicketError =
				error?.originalError?.info?.message ||
				error?.message ||
				'Failed to query max ticket functions.';
		}
	}

	return {
		projects,
		dbError,
		ticketDate,
		maxTicketResult,
		maxTicketError
	};
};

export const actions: Actions = {
	addConcert: async ({ request }) => {
		const formData = await request.formData();
		return handleAddConcertAction(formData);
	}
};
