import type { PageServerLoad } from './$types';
import { getDbPool } from '$lib/server/db';
import {
	bufferToDataUri,
	getMaxTicketByDate,
	mapConcertRow,
	mapVideoRow,
	type DbConcert,
	type DbProject,
	type DbVideo,
	type MaxTicketResult
} from '$lib/server/queries';

export const load: PageServerLoad = async ({ url }) => {
	let concerts: DbConcert[] = [];
	let allConcertsCount = 0;
	let projects: DbProject[] = [];
	let videos: DbVideo[] = [];

	const ticketDate = url.searchParams.get('ticketDate')?.trim() || '';
	let maxTicketResult: MaxTicketResult | null = null;
	let maxTicketError: string | null = null;

	try {
		const pool = await getDbPool();

		const [concertsRes, projectsRes, videosRes] = await Promise.all([
			pool.request().query(`
				SELECT Concert_id, Project_id, Title, Date, Time, City, Country, Ticket_link, Price
				FROM Concert
				ORDER BY Date ASC, Time ASC
			`),
			pool.request().query(`
				SELECT Project_id, Name, Description, Cover_image
				FROM Project
				ORDER BY Project_id ASC
			`),
			pool.request().query(`
				SELECT Video_id, Project_id, Title, Youtube_link, Preview_image
				FROM Video
				ORDER BY Video_id ASC
			`)
		]);

		const allConcerts = concertsRes.recordset.map(mapConcertRow);
		allConcertsCount = allConcerts.length;

		const todayStr = new Date().toISOString().split('T')[0];
		const future = allConcerts.filter((c) => c.date >= todayStr);
		const past = allConcerts.filter((c) => c.date < todayStr).reverse();

		if (future.length >= 3) {
			concerts = future.slice(0, 5);
		} else {
			const needed = 3 - future.length;
			concerts = [...future, ...past.slice(0, needed)];
			concerts.sort((a, b) => a.date.localeCompare(b.date));
		}

		projects = projectsRes.recordset.map((row: Record<string, unknown>) => ({
			id: Number(row.Project_id),
			name: String(row.Name ?? ''),
			description: String(row.Description ?? ''),
			coverImage: bufferToDataUri(row.Cover_image as Buffer | null)
		}));

		videos = videosRes.recordset.map(mapVideoRow);
	} catch (err: unknown) {
		const error = err as Error;
		console.error('Home page DB load error:', error?.message);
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
		concerts,
		hasMoreConcerts: allConcertsCount > concerts.length,
		projects,
		videos,
		ticketDate,
		maxTicketResult,
		maxTicketError
	};
};
