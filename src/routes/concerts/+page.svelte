<script lang="ts">
    import { m } from '$lib/paraglide/messages.js';
    import { getLocale } from '$lib/paraglide/runtime.js';
    import AddConcertForm from '$lib/components/ui/AddConcertForm.svelte';
    import type { ActionData, PageData } from './$types';

    let { data, form }: { data: PageData; form: ActionData } = $props();
</script>

<svelte:head>
    <title>Tous les concerts - Bogdan Nesterenko</title>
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

<main class="relative z-10 mx-auto w-full max-w-4xl px-8 pt-32 pb-24 font-sans sm:px-4">
    
    <div class="mb-8 flex items-center justify-center gap-4 opacity-70">
        <h2 class="text-center text-lg font-normal tracking-[0.5em] uppercase">
            {m.all_upcoming_concerts()}
        </h2>
    </div>

    <div class="space-y-4">
        {#each data.concerts as concert (concert.id)}
            <div class="flex min-h-[120px] w-full items-center justify-between gap-3 rounded-lg border border-white/10 bg-black/30 p-4 transition-all hover:bg-black/40 md:gap-6 md:p-6">
                <div class=" flex min-w-[50px] flex-col items-center justify-center border-r border-base-content/10 pr-2 md:pr-8 text-white">
                    <span class="text-3xl leading-none font-medium tracking-tighter opacity-90">
                        {concert.date.split('-')[2]}
                    </span>
                    <span class="mt-1 text-xs font-medium tracking-wider uppercase opacity-70">
                        {new Date(concert.date).toLocaleString(getLocale(), { month: 'short' }).replace('.', '')}
                    </span>
                    {#if concert.time}
                        <span class="mt-1 font-sans text-xs tracking-wide opacity-60">
                            {concert.time}
                        </span>
                    {/if}
                </div>

                <div class="flex flex-1 grow flex-col justify-center text-white">
                    <h4 class="text-base leading-tight font-normal tracking-wide opacity-90 md:text-lg">
                        {concert.city}{#if concert.country}, {concert.country}{/if}
                    </h4>

                    {#if concert.title}
                        <p class="mt-2 text-[9px] tracking-widest opacity-50 transition-all duration-700 group-hover:opacity-80">
                            {concert.title}
                        </p>
                    {/if}
                </div>

                <div class="flex w-auto items-center gap-3 justify-end">
                    {#if concert.price !== null && concert.price !== undefined}
                        <span class="text-xs font-light tracking-widest text-white/60">
                            {concert.price.toFixed(2)} €
                        </span>
                    {/if}
                    {#if concert.ticketLink}
                        <a href={concert.ticketLink} target="_blank" rel="noopener noreferrer" class="btn rounded-2xl border-none bg-transparent px-2 text-xs font-normal tracking-widest text-white/80 shadow-none transition-all duration-300 hover:bg-white/5 hover:text-primary focus:outline-none md:px-6 md:btn-sm">
                            INFO
                        </a>
                    {/if}
                </div>
            </div>
        {/each}
    </div>

    <section class="mt-20 w-full border-t border-white/10 pt-12">
        <div class="mb-8 flex items-center justify-center gap-4 opacity-70">
            <h2 class="text-center text-lg font-normal tracking-[0.5em] uppercase">
                {m.add_concert_title()}
            </h2>
        </div>

        <AddConcertForm {form} projects={data.projects} idPrefix="concerts-page" />
    </section>
</main>