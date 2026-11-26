import { fail } from '@sveltejs/kit';
import { getDbPool, sql } from '$lib/server/db';

export interface DbProject {
	id: number;
	name: string;
	description: string;
	coverImage: string | null;
}

export interface DbConcert {
	id: number;
	projectId: number | null;
	title: string;
	date: string;
	time: string;
	city: string;
	country: string;
	ticketLink: string | null;
	price: number | null;
}

export interface DbPartner {
	id: number;
	projectId?: number;
	name: string;
	instrument: string | null;
	socialLink: string | null;
}

export interface DbVideo {
	id: number;
	projectId: number;
	title: string;
	youtubeLink: string;
	youtubeId: string | null;
	embedUrl: string | null;
	watchUrl: string;
	previewImage: string | null;
}

export interface MaxTicketResult {
	date: string;
	maxPrice: number | null;
	details: Array<{
		title: string;
		city: string;
		country: string | null;
		time: string;
		price: number | null;
	}>;
}

/**
 * Converts a SQL Server varbinary Buffer to a base64 Data URI.
 */
export function bufferToDataUri(buf: Buffer | Uint8Array | null | undefined): string | null {
	if (!buf || buf.length === 0) return null;
	const b = Buffer.isBuffer(buf) ? buf : Buffer.from(buf);
	// Detect WebP: RIFF....WEBP
	const isWebp =
		b.length >= 12 &&
		b[0] === 0x52 &&
		b[1] === 0x49 &&
		b[2] === 0x46 &&
		b[3] === 0x46 &&
		b[8] === 0x57 &&
		b[9] === 0x45 &&
		b[10] === 0x42 &&
		b[11] === 0x50;
	// Detect PNG magic bytes (89 50 4E 47) vs JPEG (FF D8)
	const isPng = b.length >= 4 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
	const mime = isWebp ? 'image/webp' : isPng ? 'image/png' : 'image/jpeg';
	return `data:${mime};base64,${b.toString('base64')}`;
}

/**
 * Formats a SQL DATE or Date object into YYYY-MM-DD.
 */
export function formatSqlDate(val: Date | string | null | undefined): string {
	if (!val) return '';
	if (val instanceof Date) {
		if (isNaN(val.getTime())) return '';
		return val.toISOString().split('T')[0];
	}
	const str = String(val).trim();
	if (/^\d{4}-\d{2}-\d{2}/.test(str)) return str.slice(0, 10);
	const parsed = new Date(str);
	return isNaN(parsed.getTime()) ? str : parsed.toISOString().split('T')[0];
}

/**
 * Formats a SQL TIME (returned by mssql as 1970-01-01THH:MM:SS.000Z) into HH:MM.
 */
export function formatSqlTime(val: Date | string | null | undefined): string {
	if (!val) return '';
	if (val instanceof Date) {
		if (isNaN(val.getTime())) return '';
		const hh = String(val.getUTCHours()).padStart(2, '0');
		const mm = String(val.getUTCMinutes()).padStart(2, '0');
		return `${hh}:${mm}`;
	}
	const str = String(val).trim();
	const match = str.match(/(\d{2}):(\d{2})/);
	return match ? `${match[1]}:${match[2]}` : str;
}

/**
 * Extracts a standard 11-character YouTube video ID if present.
 */
export function extractYouTubeId(url: string | null | undefined): string | null {
	if (!url) return null;
	const trimmed = url.trim();
	if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
	const match = trimmed.match(
		/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([a-zA-Z0-9_-]{11})(?:[&?#]|$)/
	);
	return match ? match[1] : null;
}

/**
 * Maps a raw Concert recordset row to a serializable DbConcert.
 */
export function mapConcertRow(row: Record<string, unknown>): DbConcert {
	return {
		id: Number(row.Concert_id),
		projectId:
			row.Project_id !== null && row.Project_id !== undefined ? Number(row.Project_id) : null,
		title: String(row.Title ?? ''),
		date: formatSqlDate(row.Date as Date | string | null),
		time: formatSqlTime(row.Time as Date | string | null),
		city: String(row.City ?? ''),
		country: String(row.Country ?? ''),
		ticketLink: row.Ticket_link ? String(row.Ticket_link) : null,
		price: row.Price !== null && row.Price !== undefined ? Number(row.Price) : null
	};
}

/**
 * Formats a YouTube embed URL from any YouTube link or ID.
 */
export function getYouTubeEmbedUrl(url: string | null | undefined): string | null {
	const id = extractYouTubeId(url);
	return id ? `https://www.youtube.com/embed/${id}` : null;
}

/**
 * Formats a canonical YouTube watch URL from any YouTube link or ID.
 */
export function getYouTubeWatchUrl(url: string | null | undefined): string {
	const id = extractYouTubeId(url);
	return id ? `https://www.youtube.com/watch?v=${id}` : String(url ?? '');
}

/**
 * Maps a raw Video recordset row to a serializable DbVideo.
 */
export function mapVideoRow(row: Record<string, unknown>): DbVideo {
	const link = String(row.Youtube_link ?? '');
	const youtubeId = extractYouTubeId(link);
	return {
		id: Number(row.Video_id),
		projectId: Number(row.Project_id),
		title: String(row.Title ?? ''),
		youtubeLink: link,
		youtubeId,
		embedUrl: getYouTubeEmbedUrl(link),
		watchUrl: getYouTubeWatchUrl(link),
		previewImage: bufferToDataUri(row.Preview_image as Buffer | null)
	};
}

/**
 * Maps a raw Partner recordset row to a serializable DbPartner.
 */
export function mapPartnerRow(row: Record<string, unknown>): DbPartner {
	return {
		id: Number(row.Partner_id),
		projectId: row.Project_id !== undefined ? Number(row.Project_id) : undefined,
		name: String(row.Name ?? ''),
		instrument: row.Instrument ? String(row.Instrument) : null,
		socialLink: row.Social_link ? String(row.Social_link) : null
	};
}

/**
 * Queries SQL Server scalar and table-valued functions for the most expensive ticket on a date.
 */
export async function getMaxTicketByDate(dateStr: string): Promise<MaxTicketResult> {
	const pool = await getDbPool();

	const scalarRes = await pool
		.request()
		.input('Date', sql.Date, dateStr)
		.query('SELECT dbo.fn_GetMaxTicketPriceByDate(@Date) AS maxPrice');

	const rawMax = scalarRes.recordset[0]?.maxPrice;
	const maxPrice = rawMax !== null && rawMax !== undefined ? Number(rawMax) : null;

	const tableRes = await pool
		.request()
		.input('Date', sql.Date, dateStr)
		.query('SELECT * FROM dbo.fn_GetMaxTicketDetailsByDate(@Date)');

	const details = tableRes.recordset.map((row: Record<string, unknown>) => ({
		title: String(row.Title ?? row.Concert_title ?? ''),
		city: String(row.City ?? ''),
		country: row.Country ? String(row.Country) : null,
		time: formatSqlTime(row.Time as Date | string | null),
		price: row.Price !== null && row.Price !== undefined ? Number(row.Price) : maxPrice
	}));

	return {
		date: dateStr,
		maxPrice,
		details
	};
}

/**
 * Shared Form Action handler for executing dbo.sp_AddConcert and catching SQL Server THROW errors.
 */
export async function handleAddConcertAction(formData: FormData) {
	const values = {
		projectId: String(formData.get('projectId') ?? '').trim(),
		title: String(formData.get('title') ?? '').trim(),
		date: String(formData.get('date') ?? '').trim(),
		time: String(formData.get('time') ?? '').trim(),
		city: String(formData.get('city') ?? '').trim(),
		country: String(formData.get('country') ?? '').trim(),
		ticketLink: String(formData.get('ticketLink') ?? '').trim(),
		price: String(formData.get('price') ?? '').trim()
	};

	try {
		const pool = await getDbPool();
		const projectIdNum = parseInt(values.projectId, 10);
		const priceNum = values.price !== '' ? parseFloat(values.price) : null;

		await pool
			.request()
			.input('Project_id', sql.Int, isNaN(projectIdNum) ? null : projectIdNum)
			.input('Title', sql.NVarChar(255), values.title || null)
			.input('Date', sql.Date, values.date || null)
			.input('Time', sql.VarChar(16), values.time || null)
			.input('City', sql.NVarChar(100), values.city || null)
			.input('Country', sql.NVarChar(100), values.country || null)
			.input('Ticket_link', sql.NVarChar(500), values.ticketLink || null)
			.input('Price', sql.Decimal(10, 2), priceNum !== null && !isNaN(priceNum) ? priceNum : null)
			.query(`
				EXEC dbo.sp_AddConcert
					@Project_id,
					@Title,
					@Date,
					@Time,
					@City,
					@Country,
					@Ticket_link,
					@Price
			`);

		return {
			success: true,
			message: 'Concert added successfully.'
		};
	} catch (err: unknown) {
		const error = err as {
			message?: string;
			originalError?: { info?: { message?: string } };
		};
		const dbMessage =
			error?.originalError?.info?.message ||
			error?.message ||
			'Failed to add concert to SQL Server.';

		return fail(400, {
			errorMessage: dbMessage,
			values
		});
	}
}
