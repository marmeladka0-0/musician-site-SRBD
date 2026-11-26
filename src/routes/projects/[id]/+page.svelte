<script lang="ts">
	import Icon from '@iconify/svelte';
	import AddConcertForm from '$lib/components/ui/AddConcertForm.svelte';
	import { m } from '$lib/paraglide/messages.js';
	import { getLocale, localizeHref } from '$lib/paraglide/runtime.js';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	let playingVideoId = $state<number | null>(null);

	$effect(() => {
		void data.project.id;
		playingVideoId = null;
	});
</script>

<svelte:head>
	<title>{data.project.name} - Bogdan Nesterenko</title>
	<meta name="description" content={data.project.description} />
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
	class="pointer-events-none fixed top-0 left-0 z-10 h-screen w-full bg-black/60 backdrop-blur-md"
	aria-hidden="true"
></div>

<main
	class="relative z-20 mx-auto flex min-h-screen w-full max-w-4xl flex-col px-8 pt-36 pb-24 font-sans sm:px-4"
>
	<article class="flex w-full flex-col">
		<div class="mb-8 flex justify-center">
			<a
				href={localizeHref('/#projects')}
				class="group inline-flex items-center gap-2 text-xs font-normal tracking-widest text-white/40 uppercase transition-colors hover:text-primary"
			>
				<Icon icon="mdi:arrow-left" width="14" height="14" />
				<span>{m.back_to_projects()}</span>
			</a>
		</div>

		<!-- Main Project Header (rendered once) -->
		<div
			class="mb-16 flex w-full flex-col items-center justify-center border-b border-white/10 pb-12 text-center"
		>
			<h1
				class="mb-10 text-center font-sans text-xl font-normal tracking-[0.2em] text-white/90 uppercase md:text-3xl"
			>
				{data.project.name}
			</h1>

			<!-- Section 1: Members / Partners -->
			{#if data.partners.length > 0}
				<p class="mb-4 text-[10px] tracking-[0.25em] text-white/40 uppercase">
					{m.project_members_partners()}
				</p>
				<div class="flex flex-wrap items-center justify-center gap-6 md:gap-10">
					{#each data.partners as partner, index (partner.id)}
						<div class="flex flex-col items-center gap-1.5">
							{#if partner.socialLink}
								<a
									href={partner.socialLink}
									target="_blank"
									rel="noopener noreferrer"
									class="text-base font-light tracking-widest text-white/80 transition-colors hover:text-primary"
								>
									{partner.name}
								</a>
							{:else}
								<span class="text-base font-light tracking-widest text-white/80">
									{partner.name}
								</span>
							{/if}
							{#if partner.instrument}
								<span class="text-[10px] tracking-[0.2em] text-white/40 uppercase">
									{partner.instrument}
								</span>
							{/if}
						</div>

						{#if index < data.partners.length - 1}
							<div class="hidden h-8 w-[1px] bg-white/10 md:block"></div>
						{/if}
					{/each}
				</div>
			{/if}
		</div>

		<!-- Project Cover Image & Description (rendered once) -->
		<div class="flex w-full flex-col items-start gap-12 md:flex-row md:gap-16">
			<div class="group/slider relative w-full shrink-0 md:w-5/12 lg:w-[380px]">
				<div
					class="relative aspect-3/4 w-full overflow-hidden rounded-2xl border border-white/10 bg-black/30 shadow-2xl"
				>
					<img
						src={data.project.coverImage || '/poster.webp'}
						alt={data.project.name}
						onerror={(e) => {
							const img = e.currentTarget as HTMLImageElement;
							if (!img.dataset.fallback) {
								img.dataset.fallback = '1';
								img.src = '/poster.webp';
							}
						}}
						class="h-full w-full object-cover brightness-70 transition-all duration-700 group-hover/slider:scale-105 group-hover/slider:brightness-100"
					/>
				</div>
			</div>

			<div class="flex w-full flex-col pt-2 md:w-7/12">
				{#if data.project.description}
					<div
						class="space-y-6 text-justify font-sans text-sm leading-loose font-light tracking-wide text-white/80"
					>
						<p>{data.project.description}</p>
					</div>
				{:else}
					<div
						class="flex h-40 w-full items-center justify-center rounded-2xl border border-white/5 bg-white/5"
					>
						<p class="text-center text-[10px] font-normal tracking-[0.3em] text-white/30 uppercase">
							{m.no_description()}
						</p>
					</div>
				{/if}
			</div>
		</div>

		<!-- Section 2: Upcoming Concerts for this Project -->
		<section class="mt-16 w-full border-t border-white/10 pt-12">
			<h3 class="mb-10 text-center text-[10px] font-normal tracking-[0.2em] text-white/40 uppercase">
				{m.project_upcoming_concerts()}
			</h3>

			{#if data.concerts.length > 0}
				<div class="space-y-4">
					{#each data.concerts as concert (concert.id)}
						<div
							class="flex min-h-[100px] w-full items-center justify-between gap-3 rounded-lg border border-white/10 bg-black/30 p-4 transition-all hover:bg-black/40 md:gap-6 md:p-6"
						>
							<div
								class="flex min-w-[60px] flex-col items-center justify-center border-r border-white/10 pr-4 md:pr-6"
							>
								<span class="text-3xl leading-none font-medium tracking-tighter text-white/80">
									{concert.date.split('-')[2]}
								</span>
								<span class="mt-1 text-xs font-medium tracking-wider text-white/60 uppercase">
									{new Date(concert.date)
										.toLocaleString(getLocale(), { month: 'short' })
										.replace('.', '')}
								</span>
								{#if concert.time}
									<span class="mt-1 font-sans text-xs tracking-wide text-white/50">
										{concert.time}
									</span>
								{/if}
							</div>

							<div class="flex flex-1 grow flex-col justify-center">
								<h4 class="text-base font-normal tracking-wide text-white/90">
									{concert.city}{#if concert.country}, {concert.country}{/if}
								</h4>
								{#if concert.title}
									<p class="mt-1.5 text-[10px] tracking-widest text-white/45 uppercase">
										{concert.title}
									</p>
								{/if}
							</div>

							<div class="flex items-center gap-3">
								{#if concert.price !== null && concert.price !== undefined}
									<span class="text-xs font-light tracking-widest text-white/60">
										{concert.price.toFixed(2)} €
									</span>
								{/if}
								{#if concert.ticketLink}
									<a
										href={concert.ticketLink}
										target="_blank"
										rel="noopener noreferrer"
										class="btn rounded-2xl border-none bg-transparent px-3 text-xs font-normal tracking-widest text-white/80 shadow-none transition-all duration-300 hover:bg-white/5 hover:text-primary md:btn-sm"
									>
										INFO
									</a>
								{/if}
							</div>
						</div>
					{/each}
				</div>
			{:else}
				<p class="text-center text-xs tracking-widest text-white/30 uppercase">
					{m.no_concerts_scheduled()}
				</p>
			{/if}
		</section>

		<!-- Section 3: Project Videos -->
		{#if data.videos.length > 0}
			<section class="mt-20 w-full border-t border-white/10 pt-12">
				<h3 class="mb-10 text-center text-[10px] font-normal tracking-[0.2em] text-white/40 uppercase">
					{m.project_videos()}
				</h3>
				<div class="flex flex-wrap justify-center gap-8 lg:gap-12">
					{#each data.videos as video (video.id)}
						<div class="flex w-full max-w-[480px] flex-col sm:w-[calc(50%-1rem)] lg:w-[calc(50%-1.5rem)]">
							<div
								class="group relative aspect-video w-full overflow-hidden rounded-xl border border-white/10 shadow-lg transition-all duration-700 hover:border-white/30 hover:shadow-2xl"
							>
								{#if playingVideoId === video.id && video.youtubeId}
									<iframe
										class="h-full w-full"
										src="https://www.youtube.com/embed/{video.youtubeId}?autoplay=1&enablejsapi=1&playsinline=1&rel=0"
										title={video.title}
										frameborder="0"
										allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
										allowfullscreen
									></iframe>
								{:else}
									<img
										src={video.previewImage ||
											(video.youtubeId
												? `https://img.youtube.com/vi/${video.youtubeId}/hqdefault.jpg`
												: '/poster.webp')}
										alt={video.title}
										onerror={(e) => {
											const img = e.currentTarget as HTMLImageElement;
											if (img.dataset.fallback === 'done') return;
											if (video.youtubeId && !img.dataset.fallback) {
												img.dataset.fallback = 'yt';
												img.src = `https://img.youtube.com/vi/${video.youtubeId}/hqdefault.jpg`;
											} else {
												img.dataset.fallback = 'done';
												img.src = '/poster.webp';
											}
										}}
										class="h-full w-full object-cover brightness-60 transition-all duration-700 group-hover:scale-105 group-hover:brightness-90"
										loading="lazy"
									/>
									{#if video.youtubeId}
										<button
											onclick={() => (playingVideoId = video.id)}
											class="group absolute inset-0 z-30 flex items-center justify-center border-none bg-transparent transition-all outline-none"
											type="button"
											aria-label="Play {video.title}"
										>
											<div
												class="rounded-full bg-white/5 p-1 backdrop-blur-md transition-all duration-300 ease-out group-hover:scale-110 group-hover:bg-white/20"
											>
												<svg
													class="mr-3 ml-3 h-6 w-6 fill-current text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.2)] transition-all duration-300 ease-in-out"
													viewBox="0 0 24 24"
												>
													<path d="M8 5v14l11-7z" />
												</svg>
											</div>
										</button>
									{:else}
										<a
											href={video.youtubeLink}
											target="_blank"
											rel="noopener noreferrer"
											class="group absolute inset-0 z-30 flex items-center justify-center border-none bg-transparent transition-all outline-none"
											aria-label="Watch {video.title}"
										>
											<div
												class="rounded-full bg-white/5 p-1 backdrop-blur-md transition-all duration-300 ease-out group-hover:scale-110 group-hover:bg-white/20"
											>
												<svg
													class="mr-3 ml-3 h-6 w-6 fill-current text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.2)] transition-all duration-300 ease-in-out"
													viewBox="0 0 24 24"
												>
													<path d="M8 5v14l11-7z" />
												</svg>
											</div>
										</a>
									{/if}
								{/if}
							</div>

							<p class="mt-5 text-center font-sans text-[10px] tracking-widest text-white/50 uppercase">
								{video.title}
							</p>
						</div>
					{/each}
				</div>
			</section>
		{/if}

		<!-- Add Concert Form -->
		<section class="mt-20 w-full border-t border-white/10 pt-12">
			<h3 class="mb-8 text-center text-[10px] font-normal tracking-[0.2em] text-white/40 uppercase">
				{m.add_concert_title()}
			</h3>

			<AddConcertForm {form} fixedProjectId={data.project.id} idPrefix="project-detail" />
		</section>
	</article>
</main>
