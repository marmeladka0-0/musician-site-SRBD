<script lang="ts">
	import Icon from '@iconify/svelte';
	import AddConcertForm from '$lib/components/ui/AddConcertForm.svelte';
	import { m } from '$lib/paraglide/messages.js';
	import { localizeHref } from '$lib/paraglide/runtime.js';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	let searchQuery = $state('');
	let activeVideoModal = $state<{ title: string; videoId: string } | null>(null);

	let filteredProjects = $derived(
		data.projects.filter((p) => {
			const query = searchQuery.trim().toLowerCase();
			if (!query) return true;
			return (
				p.name.toLowerCase().includes(query) ||
				p.description.toLowerCase().includes(query) ||
				p.concerts.some(
					(c) =>
						c.title.toLowerCase().includes(query) ||
						c.city.toLowerCase().includes(query) ||
						c.country.toLowerCase().includes(query)
				) ||
				p.partners.some(
					(m) =>
						m.name.toLowerCase().includes(query) ||
						(m.instrument && m.instrument.toLowerCase().includes(query))
				) ||
				p.videos.some((v) => v.title.toLowerCase().includes(query))
			);
		})
	);

	let totalConcerts = $derived(data.projects.reduce((acc, p) => acc + p.concerts.length, 0));
	let totalPartners = $derived(data.projects.reduce((acc, p) => acc + p.partners.length, 0));
	let totalVideos = $derived(data.projects.reduce((acc, p) => acc + p.videos.length, 0));

	function formatDate(val: string | null | undefined): string {
		if (!val) return '—';
		const parts = val.split('-');
		if (parts.length === 3) return `${parts[2]}.${parts[1]}.${parts[0]}`;
		return val;
	}

	function formatPrice(price: number | null | undefined): string {
		if (price === null || price === undefined) return '—';
		if (price === 0) return m.db_free();
		return `${price.toFixed(2)} €`;
	}

	function openVideo(title: string, youtubeId: string | null, youtubeLink: string) {
		if (youtubeId) {
			activeVideoModal = { title, videoId: youtubeId };
		} else {
			window.open(youtubeLink, '_blank');
		}
	}

	function closeVideoModal() {
		activeVideoModal = null;
	}
</script>

<svelte:head>
	<title>Projects Database - Bogdan Nesterenko</title>
	<meta name="description" content="SQL Server database explorer for projects, concerts, partners and videos" />
</svelte:head>

<video
	src="/video.webm"
	poster="/poster.webp"
	autoplay
	loop
	muted
	playsinline
	class="pointer-events-none fixed top-0 left-0 z-0 h-screen w-full object-cover brightness-50 contrast-[0.85] hue-rotate-[-5deg]"
	aria-hidden="true"
></video>
<div
	class="pointer-events-none fixed top-0 left-0 z-10 h-screen w-full bg-black/65 backdrop-blur-md"
	aria-hidden="true"
></div>

<main class="relative z-20 mx-auto min-h-screen w-full max-w-6xl px-4 pt-28 pb-24 font-sans sm:px-6 lg:px-8">
	<div class="mb-8 flex flex-wrap items-center justify-between gap-4">
		<a
			href={localizeHref('/')}
			class="group inline-flex items-center gap-2 rounded-xl border border-white/10 bg-black/40 px-4 py-2 text-xs font-normal tracking-widest text-white/70 uppercase backdrop-blur-md transition-all duration-300 hover:border-white/30 hover:bg-black/60 hover:text-white"
		>
			<Icon icon="mdi:arrow-left" width="16" height="16" class="transition-transform duration-300 group-hover:-translate-x-1" />
			<span>{m.back_long()}</span>
		</a>
	</div>

	<header class="mb-12 border-b border-white/10 pb-8">
		<div class="mb-3 flex items-center gap-3">
			<span class="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-[10px] font-medium tracking-[0.2em] text-primary uppercase">
				<Icon icon="mdi:database" width="14" height="14" />
				SQL Server
			</span>
		</div>

		<h1 class="text-3xl font-light tracking-[0.15em] text-white uppercase sm:text-4xl md:text-5xl">
			{m.db_title()}
		</h1>
		<p class="mt-3 max-w-2xl text-sm font-light leading-relaxed text-white/60">
			{m.db_subtitle()}
		</p>

		{#if !data.dbError && data.projects.length > 0}
			<div class="mt-6 flex flex-wrap items-center gap-3">
				<div class="flex items-center gap-2 rounded-lg border border-white/10 bg-black/30 px-3 py-1.5 text-xs text-white/80">
					<Icon icon="mdi:folder-music-outline" class="text-primary" width="16" height="16" />
					<span>{m.db_stat_projects()}: <strong class="font-medium text-white">{data.projects.length}</strong></span>
				</div>
				<div class="flex items-center gap-2 rounded-lg border border-white/10 bg-black/30 px-3 py-1.5 text-xs text-white/80">
					<Icon icon="mdi:calendar-blank-outline" class="text-secondary" width="16" height="16" />
					<span>{m.db_stat_concerts()}: <strong class="font-medium text-white">{totalConcerts}</strong></span>
				</div>
				<div class="flex items-center gap-2 rounded-lg border border-white/10 bg-black/30 px-3 py-1.5 text-xs text-white/80">
					<Icon icon="mdi:account-group-outline" class="text-accent" width="16" height="16" />
					<span>{m.db_stat_partners()}: <strong class="font-medium text-white">{totalPartners}</strong></span>
				</div>
				<div class="flex items-center gap-2 rounded-lg border border-white/10 bg-black/30 px-3 py-1.5 text-xs text-white/80">
					<Icon icon="mdi:youtube" class="text-white/70" width="16" height="16" />
					<span>{m.db_stat_videos()}: <strong class="font-medium text-white">{totalVideos}</strong></span>
				</div>
			</div>
		{/if}
	</header>

	<!-- Find Most Expensive Ticket by Date (Scalar + Table-Valued Functions) -->
	<section class="mb-12 rounded-2xl border border-white/10 bg-black/40 p-6 sm:p-8 shadow-2xl backdrop-blur-md">
		<div class="flex flex-col justify-between gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-center">
			<div>
				<span class="text-[10px] tracking-[0.25em] text-primary uppercase">
					{m.max_ticket_subtitle()}
				</span>
				<h2 class="mt-1 text-lg font-normal tracking-[0.15em] text-white uppercase">
					{m.max_ticket_title()}
				</h2>
			</div>

			<form method="GET" data-sveltekit-noscroll data-sveltekit-keepfocus class="flex items-center gap-3">
				<input
					type="date"
					name="ticketDate"
					aria-label={m.max_ticket_date_label()}
					value={data.ticketDate}
					class="input input-sm rounded-none border-none input-ghost bg-white/5 text-xs text-base-content/80 focus:bg-white/10 focus:outline-none"
				/>
				<button
					type="submit"
					class="btn btn-sm rounded-2xl border border-white/10 bg-white/5 px-5 text-xs font-normal tracking-widest text-white/80 uppercase shadow-none transition-all duration-300 hover:bg-white/10 hover:text-primary"
				>
					{m.max_ticket_search_btn()}
				</button>
			</form>
		</div>

		{#if data.maxTicketError}
			<div
				role="alert"
				class="mt-6 rounded-xl border border-white/35 border-l-2 border-l-white bg-[#0a0a0a]/90 p-5 text-xs text-white/90 backdrop-blur-md"
			>
				<span class="block text-[10px] font-medium tracking-[0.25em] text-white uppercase">
					{m.status_error()}
				</span>
				<p class="mt-1.5 font-light leading-relaxed text-white/80">{data.maxTicketError}</p>
			</div>
		{:else if data.maxTicketResult}
			<div class="mt-6">
				{#if data.maxTicketResult.maxPrice !== null}
					<div class="text-center py-4">
						<p class="text-[10px] tracking-[0.3em] text-white/40 uppercase">
							{m.max_ticket_highest_price()} ({formatDate(data.maxTicketResult.date)})
						</p>
						<p class="mt-2 text-5xl font-light tracking-tight text-white">
							{data.maxTicketResult.maxPrice.toFixed(2)} €
						</p>
					</div>

					{#if data.maxTicketResult.details.length > 0}
						<div class="mt-4 space-y-3">
							{#each data.maxTicketResult.details as item (item.title + item.time)}
								<div class="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-black/30 p-4">
									<div>
										<h3 class="text-sm font-normal tracking-wide text-white/90">
											{item.title}
										</h3>
										<p class="mt-1 text-xs tracking-wider text-white/60">
											{item.city}{#if item.country}, {item.country}{/if}{#if item.time} • {item.time}{/if}
										</p>
									</div>
									{#if item.price !== null}
										<span class="font-mono text-sm text-primary">
											{item.price.toFixed(2)} €
										</span>
									{/if}
								</div>
							{/each}
						</div>
					{/if}
				{:else}
					<p class="py-4 text-center text-xs tracking-widest text-white/40 uppercase">
						{m.max_ticket_empty()} ({formatDate(data.maxTicketResult.date)})
					</p>
				{/if}
			</div>
		{/if}
	</section>

	<!-- Add Concert Form (Stored Procedure + THROW 50002 Catching) -->
	<section class="mb-12">
		<div class="mb-6">
			<span class="text-[10px] tracking-[0.25em] text-secondary uppercase">
				Stored Procedure • dbo.sp_AddConcert
			</span>
			<h2 class="mt-1 text-lg font-normal tracking-[0.15em] text-white uppercase">
				{m.add_concert_title()}
			</h2>
		</div>

		<AddConcertForm {form} projects={data.projects} idPrefix="projects-db" />
	</section>

	{#if data.dbError}
		<section
			role="alert"
			class="rounded-2xl border border-white/35 border-l-2 border-l-white bg-[#0a0a0a]/90 p-6 sm:p-8 shadow-2xl backdrop-blur-md"
		>
			<div class="flex items-start gap-4">
				<Icon icon="mdi:alert-circle-outline" width="24" height="24" class="mt-0.5 shrink-0 text-white/80" />
				<div>
					<span class="text-[10px] font-medium tracking-[0.25em] text-white/60 uppercase">
						{m.status_error_sql()}
					</span>
					<h2 class="mt-1 text-lg font-normal text-white">{m.db_connection_error()}</h2>
					<p class="mt-1.5 text-sm font-light text-white/75">{data.dbError}</p>
				</div>
			</div>
		</section>
	{:else}
		{#if data.projects.length > 0}
			<div class="mb-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
				<div class="relative w-full max-w-md">
					<Icon
						icon="mdi:magnify"
						width="18"
						height="18"
						class="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40"
					/>
					<input
						type="text"
						bind:value={searchQuery}
						placeholder={m.db_search_placeholder()}
						class="w-full rounded-xl border border-white/10 bg-black/40 py-2.5 pl-10 pr-10 text-xs text-white placeholder-white/30 backdrop-blur-md transition-all duration-300 focus:border-white/30 focus:bg-black/60 focus:outline-none"
					/>
					{#if searchQuery}
						<button
							onclick={() => (searchQuery = '')}
							class="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white"
							aria-label="Clear search"
						>
							<Icon icon="mdi:close-circle" width="16" height="16" />
						</button>
					{/if}
				</div>

				<div class="text-xs text-white/50">
					{m.db_showing()} <span class="font-medium text-white">{filteredProjects.length}</span> {m.db_of()} {data.projects.length}
				</div>
			</div>
		{/if}

		<div class="space-y-12">
			{#each filteredProjects as project (project.id)}
				<article
					class="group/project rounded-2xl border border-white/10 bg-black/40 p-6 sm:p-8 shadow-2xl backdrop-blur-md transition-all duration-300 hover:border-white/20"
				>
					<div class="border-b border-white/10 pb-6">
						<div class="flex flex-wrap items-center justify-between gap-3">
							<div class="flex items-center gap-2">
								<span class="inline-flex items-center rounded-md border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-mono font-medium tracking-wider text-primary">
									ID: #{project.id}
								</span>
								<a
									href={localizeHref(`/projects/${project.id}`)}
									class="text-[10px] tracking-widest text-white/50 uppercase transition-colors hover:text-primary"
								>
									{m.db_open_project()} →
								</a>
							</div>

							<div class="flex flex-wrap items-center gap-2 text-xs text-white/60">
								<span class="inline-flex items-center gap-1 rounded-full bg-white/5 px-2.5 py-1">
									<Icon icon="mdi:calendar-blank" width="12" height="12" class="text-secondary" />
									{project.concerts.length} {m.db_stat_concerts().toLowerCase()}
								</span>
								<span class="inline-flex items-center gap-1 rounded-full bg-white/5 px-2.5 py-1">
									<Icon icon="mdi:account-group" width="12" height="12" class="text-accent" />
									{project.partners.length} {m.db_stat_partners().toLowerCase()}
								</span>
								<span class="inline-flex items-center gap-1 rounded-full bg-white/5 px-2.5 py-1">
									<Icon icon="mdi:video" width="12" height="12" class="text-white/70" />
									{project.videos.length} {m.db_stat_videos().toLowerCase()}
								</span>
							</div>
						</div>

						<h2 class="mt-4 text-2xl font-normal tracking-[0.1em] text-white uppercase sm:text-3xl">
							<a href={localizeHref(`/projects/${project.id}`)} class="transition-colors hover:text-primary">
								{project.name}
							</a>
						</h2>

						{#if project.description}
							<p class="mt-3 text-sm font-light leading-relaxed text-white/75 text-justify">
								{project.description}
							</p>
						{/if}
					</div>

					<div class="mt-8 space-y-8">
						<!-- Concerts Table -->
						<div>
							<div class="mb-3 flex items-center gap-2 text-sm font-normal tracking-wider text-white uppercase">
								<Icon icon="mdi:calendar-month-outline" width="18" height="18" class="text-secondary" />
								<span>{m.db_stat_concerts()}</span>
								<span class="ml-1 text-xs font-light text-white/40">({project.concerts.length})</span>
							</div>

							{#if project.concerts.length > 0}
								<div class="overflow-x-auto rounded-xl border border-white/10 bg-black/20">
									<table class="table w-full text-left text-xs sm:text-sm">
										<thead class="border-b border-white/10 bg-white/[0.02] text-[10px] sm:text-xs uppercase tracking-wider text-white/50">
											<tr>
												<th class="py-3 px-4 font-normal">{m.db_col_id()}</th>
												<th class="py-3 px-4 font-normal">{m.db_col_title()}</th>
												<th class="py-3 px-4 font-normal">{m.db_col_date_time()}</th>
												<th class="py-3 px-4 font-normal">{m.db_col_city()}</th>
												<th class="py-3 px-4 font-normal">{m.db_col_country()}</th>
												<th class="py-3 px-4 text-right font-normal">{m.db_col_price()}</th>
											</tr>
										</thead>
										<tbody class="divide-y divide-white/5 font-light text-white/80">
											{#each project.concerts as concert (concert.id)}
												<tr class="transition-colors hover:bg-white/5">
													<td class="py-3.5 px-4 font-mono text-xs text-white/40">#{concert.id}</td>
													<td class="py-3.5 px-4 font-medium text-white">{concert.title}</td>
													<td class="py-3.5 px-4 whitespace-nowrap">
														<div class="flex flex-col">
															<span>{formatDate(concert.date)}</span>
															{#if concert.time}
																<span class="text-[11px] text-white/50">{concert.time}</span>
															{/if}
														</div>
													</td>
													<td class="py-3.5 px-4">{concert.city}</td>
													<td class="py-3.5 px-4 text-white/70">{concert.country || '—'}</td>
													<td class="py-3.5 px-4 text-right whitespace-nowrap">
														<span class="inline-block rounded-md border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-mono text-white/90">
															{formatPrice(concert.price)}
														</span>
													</td>
												</tr>
											{/each}
										</tbody>
									</table>
								</div>
							{:else}
								<div class="flex items-center justify-center rounded-xl border border-dashed border-white/10 bg-black/10 py-6 text-center">
									<p class="text-xs font-light tracking-wider text-white/40 uppercase">{m.no_concerts_scheduled()}</p>
								</div>
							{/if}
						</div>

						<!-- Partners Table -->
						<div>
							<div class="mb-3 flex items-center gap-2 text-sm font-normal tracking-wider text-white uppercase">
								<Icon icon="mdi:account-group-outline" width="18" height="18" class="text-accent" />
								<span>{m.project_members_partners()}</span>
								<span class="ml-1 text-xs font-light text-white/40">({project.partners.length})</span>
							</div>

							{#if project.partners.length > 0}
								<div class="overflow-x-auto rounded-xl border border-white/10 bg-black/20">
									<table class="table w-full text-left text-xs sm:text-sm">
										<thead class="border-b border-white/10 bg-white/[0.02] text-[10px] sm:text-xs uppercase tracking-wider text-white/50">
											<tr>
												<th class="py-3 px-4 font-normal">{m.db_col_id()}</th>
												<th class="py-3 px-4 font-normal">{m.db_col_name()}</th>
												<th class="py-3 px-4 font-normal">{m.db_col_instrument()}</th>
												<th class="py-3 px-4 text-right font-normal">{m.db_col_social()}</th>
											</tr>
										</thead>
										<tbody class="divide-y divide-white/5 font-light text-white/80">
											{#each project.partners as partner (partner.id)}
												<tr class="transition-colors hover:bg-white/5">
													<td class="py-3.5 px-4 font-mono text-xs text-white/40">#{partner.id}</td>
													<td class="py-3.5 px-4 font-medium text-white">{partner.name}</td>
													<td class="py-3.5 px-4 text-white/70">{partner.instrument || '—'}</td>
													<td class="py-3.5 px-4 text-right">
														{#if partner.socialLink}
															<a
																href={partner.socialLink}
																target="_blank"
																rel="noopener noreferrer"
																class="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1 text-xs text-white/80 transition-all duration-200 hover:border-white/30 hover:bg-white/10 hover:text-white"
															>
																<span>{m.db_visit()}</span>
																<Icon icon="mdi:open-in-new" width="13" height="13" class="opacity-70" />
															</a>
														{:else}
															<span class="text-xs text-white/30">—</span>
														{/if}
													</td>
												</tr>
											{/each}
										</tbody>
									</table>
								</div>
							{:else}
								<div class="flex items-center justify-center rounded-xl border border-dashed border-white/10 bg-black/10 py-6 text-center">
									<p class="text-xs font-light tracking-wider text-white/40 uppercase">{m.db_no_partners()}</p>
								</div>
							{/if}
						</div>

						<!-- Videos -->
						<div>
							<div class="mb-3 flex items-center gap-2 text-sm font-normal tracking-wider text-white uppercase">
								<Icon icon="mdi:youtube" width="18" height="18" class="text-white/70" />
								<span>{m.project_videos()}</span>
								<span class="ml-1 text-xs font-light text-white/40">({project.videos.length})</span>
							</div>

							{#if project.videos.length > 0}
								<div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
									{#each project.videos as video (video.id)}
										<div class="group/video flex flex-col justify-between rounded-xl border border-white/10 bg-black/25 p-4 transition-all duration-300 hover:border-white/20 hover:bg-black/40">
											<div>
												<div class="relative mb-3 aspect-video w-full overflow-hidden rounded-lg border border-white/10 bg-black/50">
													<img
														src={video.previewImage ||
															(video.youtubeId
																? `https://img.youtube.com/vi/${video.youtubeId}/mqdefault.jpg`
																: '/poster.webp')}
														alt={video.title}
														onerror={(e) => {
															const img = e.currentTarget as HTMLImageElement;
															if (img.dataset.fallback === 'done') return;
															if (video.youtubeId && !img.dataset.fallback) {
																img.dataset.fallback = 'yt';
																img.src = `https://img.youtube.com/vi/${video.youtubeId}/mqdefault.jpg`;
															} else {
																img.dataset.fallback = 'done';
																img.src = '/poster.webp';
															}
														}}
														class="h-full w-full object-cover brightness-75 transition-all duration-500 group-hover/video:scale-105 group-hover/video:brightness-95"
														loading="lazy"
													/>
													<button
														type="button"
														onclick={() => openVideo(video.title, video.youtubeId, video.youtubeLink)}
														class="absolute inset-0 flex items-center justify-center bg-black/30 transition-all duration-300 group-hover/video:bg-black/10"
														aria-label="Play {video.title}"
													>
														<div class="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-md shadow-lg transition-transform duration-300 group-hover/video:scale-110 group-hover/video:bg-white/20">
															<Icon icon="mdi:play" width="22" height="22" />
														</div>
													</button>
												</div>

												<h3 class="line-clamp-2 text-xs font-normal leading-snug text-white/90">
													{video.title}
												</h3>
											</div>

											<div class="mt-4 flex items-center justify-between border-t border-white/5 pt-3">
												<a
													href={video.youtubeLink}
													target="_blank"
													rel="noopener noreferrer"
													class="ml-auto inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-white/60 transition-colors hover:bg-white/10 hover:text-white"
												>
													<span>YouTube</span>
													<Icon icon="mdi:open-in-new" width="12" height="12" />
												</a>
											</div>
										</div>
									{/each}
								</div>
							{:else}
								<div class="flex items-center justify-center rounded-xl border border-dashed border-white/10 bg-black/10 py-6 text-center">
									<p class="text-xs font-light tracking-wider text-white/40 uppercase">{m.db_no_videos()}</p>
								</div>
							{/if}
						</div>
					</div>
				</article>
			{/each}
		</div>
	{/if}
</main>

{#if activeVideoModal}
	<div
		class="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-lg"
		role="dialog"
		aria-modal="true"
		aria-label={activeVideoModal.title}
	>
		<div class="relative w-full max-w-4xl overflow-hidden rounded-2xl border border-white/15 bg-black/90 shadow-2xl">
			<div class="flex items-center justify-between border-b border-white/10 px-5 py-3">
				<h3 class="line-clamp-1 pr-4 text-sm font-normal text-white/90">
					{activeVideoModal.title}
				</h3>
				<button
					type="button"
					onclick={closeVideoModal}
					class="rounded-lg p-1 text-white/60 transition-colors hover:bg-white/10 hover:text-white"
					aria-label="Close"
				>
					<Icon icon="mdi:close" width="22" height="22" />
				</button>
			</div>

			<div class="relative aspect-video w-full bg-black">
				<iframe
					src="https://www.youtube.com/embed/{activeVideoModal.videoId}?autoplay=1&rel=0"
					title={activeVideoModal.title}
					class="h-full w-full border-none"
					allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
					allowfullscreen
				></iframe>
			</div>
		</div>
	</div>
{/if}
