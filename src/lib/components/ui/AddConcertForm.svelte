<script lang="ts">
	import Icon from '@iconify/svelte';
	import { enhance } from '$app/forms';
	import { m } from '$lib/paraglide/messages.js';

	interface ProjectOption {
		id: number;
		name: string;
	}

	interface FormState {
		errorMessage?: string;
		success?: boolean;
		message?: string;
		values?: {
			projectId?: string;
			title?: string;
			date?: string;
			time?: string;
			city?: string;
			country?: string;
			ticketLink?: string;
			price?: string;
		};
	}

	let {
		form = null,
		fixedProjectId = undefined,
		projects = [],
		idPrefix = 'concert'
	}: {
		form?: FormState | null;
		fixedProjectId?: number;
		projects?: ProjectOption[];
		idPrefix?: string;
	} = $props();

	let isSubmitting = $state(false);
	let isDropdownOpen = $state(false);
	let selectedProjectId = $state('');
	let dropdownRef = $state<HTMLDivElement | null>(null);

	let selectedProjectLabel = $derived.by(() => {
		if (!selectedProjectId) return m.form_project_standalone();
		const found = projects.find((p) => String(p.id) === selectedProjectId);
		return found ? `#${found.id} — ${found.name}` : m.form_project_standalone();
	});

	$effect(() => {
		if (form?.success) {
			selectedProjectId = '';
		} else if (form?.values?.projectId !== undefined) {
			selectedProjectId = form.values.projectId;
		}
	});

	function selectProject(id: string) {
		selectedProjectId = id;
		isDropdownOpen = false;
	}

	function handleWindowClick(event: MouseEvent) {
		if (isDropdownOpen && dropdownRef && !dropdownRef.contains(event.target as Node)) {
			isDropdownOpen = false;
		}
	}

	function handleWindowKeydown(event: KeyboardEvent) {
		if (isDropdownOpen && event.key === 'Escape') {
			isDropdownOpen = false;
		}
	}
</script>

<svelte:window onclick={handleWindowClick} onkeydown={handleWindowKeydown} />

{#if form?.errorMessage}
	<div
		role="alert"
		class="mb-6 flex items-start gap-3 rounded-xl border border-white/35 border-l-2 border-l-white bg-[#0a0a0a]/90 p-5 text-sm text-white/90 backdrop-blur-md"
	>
		<Icon icon="mdi:alert-circle-outline" width="18" height="18" class="mt-0.5 shrink-0 text-white/80" />
		<div>
			<p class="text-[10px] font-medium tracking-[0.25em] text-white uppercase">
				{m.status_error_sql()}
			</p>
			<p class="mt-1.5 text-xs font-light leading-relaxed text-white/80">{form.errorMessage}</p>
		</div>
	</div>
{:else if form?.success}
	<div
		role="status"
		class="mb-6 flex items-center gap-3 rounded-xl border border-white/20 bg-[#141414]/90 p-4 text-xs text-white/80 backdrop-blur-md"
	>
		<Icon icon="mdi:check" width="18" height="18" class="shrink-0 text-white/80" />
		<div>
			<span class="mr-2 text-[10px] font-medium tracking-[0.25em] text-white/60 uppercase">
				{m.status_confirmed()}
			</span>
			<span class="font-light text-white/90">{m.status_concert_added()}</span>
		</div>
	</div>
{/if}

<form
	method="POST"
	action="?/addConcert"
	novalidate
	use:enhance={() => {
		isSubmitting = true;
		return async ({ update }) => {
			await update();
			isSubmitting = false;
		};
	}}
	class="space-y-6 rounded-2xl border border-white/10 bg-black/40 p-8 shadow-2xl backdrop-blur-md"
>
	{#if fixedProjectId !== undefined}
		<input type="hidden" name="projectId" value={form?.values?.projectId ?? fixedProjectId} />
	{/if}

	<div class="grid grid-cols-1 gap-6 md:grid-cols-2">
		{#if fixedProjectId === undefined}
			<div class="form-control md:col-span-2">
				<label class="label pt-0" for="{idPrefix}-project">
					<span class="label-text pb-1 pl-1 text-xs tracking-[0.15em] text-base-content/80 uppercase">
						{m.form_project_label()}
					</span>
				</label>

				<input type="hidden" name="projectId" value={selectedProjectId} />

				<div class="relative" bind:this={dropdownRef}>
					<button
						type="button"
						id="{idPrefix}-project"
						aria-haspopup="listbox"
						aria-expanded={isDropdownOpen}
						onclick={() => (isDropdownOpen = !isDropdownOpen)}
						class="flex h-10 w-full items-center justify-between rounded-none border border-white/15 bg-white/5 px-3 text-left text-xs text-base-content/80 transition-colors duration-200 hover:bg-white/[0.08] focus:border-white/30 focus:outline-none"
					>
						<span class="truncate">{selectedProjectLabel}</span>
						<Icon
							icon="mdi:chevron-down"
							width="16"
							height="16"
							class="ml-2 shrink-0 text-white/60 transition-transform duration-200 {isDropdownOpen
								? 'rotate-180'
								: ''}"
						/>
					</button>

					{#if isDropdownOpen}
						<ul
							role="listbox"
							aria-labelledby="{idPrefix}-project"
							class="absolute left-0 z-40 mt-1 max-h-60 w-full overflow-y-auto rounded-none border border-white/20 bg-[#0a0a0a] divide-y divide-white/[0.12] shadow-2xl"
						>
							<li role="option" aria-selected={selectedProjectId === ''}>
								<button
									type="button"
									onclick={() => selectProject('')}
									class="flex w-full items-center justify-between rounded-none px-3 py-2.5 text-left text-xs transition-colors duration-150 hover:bg-white/[0.08] {selectedProjectId ===
									''
										? 'bg-white/[0.05] text-white'
										: 'text-white/75'}"
								>
									<span class="truncate">{m.form_project_standalone()}</span>
									{#if selectedProjectId === ''}
										<Icon icon="mdi:check" width="14" height="14" class="ml-2 shrink-0 text-white" />
									{/if}
								</button>
							</li>

							{#each projects as p (p.id)}
								{@const val = String(p.id)}
								<li role="option" aria-selected={selectedProjectId === val}>
									<button
										type="button"
										onclick={() => selectProject(val)}
										class="flex w-full items-center justify-between rounded-none px-3 py-2.5 text-left text-xs transition-colors duration-150 hover:bg-white/[0.08] {selectedProjectId ===
										val
											? 'bg-white/[0.05] text-white'
											: 'text-white/75'}"
									>
										<span class="truncate">#{p.id} — {p.name}</span>
										{#if selectedProjectId === val}
											<Icon icon="mdi:check" width="14" height="14" class="ml-2 shrink-0 text-white" />
										{/if}
									</button>
								</li>
							{/each}
						</ul>
					{/if}
				</div>
			</div>
		{/if}

		<div class="form-control">
			<label class="label pt-0" for="{idPrefix}-title">
				<span class="label-text pb-1 pl-1 text-xs tracking-[0.15em] text-base-content/80 uppercase">
					{m.form_title_label()}
				</span>
			</label>
			<input
				type="text"
				id="{idPrefix}-title"
				name="title"
				value={form?.values?.title ?? ''}
				placeholder={m.form_title_placeholder()}
				class="input w-full rounded-none border-none input-ghost bg-white/5 text-xs text-base-content/80 transition-all duration-300 placeholder:text-base-content/20 focus:bg-white/10 focus:outline-none"
			/>
		</div>

		<div class="form-control">
			<label class="label pt-0" for="{idPrefix}-price">
				<span class="label-text pb-1 pl-1 text-xs tracking-[0.15em] text-base-content/80 uppercase">
					{m.form_price_label()}
				</span>
			</label>
			<input
				type="number"
				step="0.01"
				id="{idPrefix}-price"
				name="price"
				value={form?.values?.price ?? ''}
				placeholder="50.00"
				class="input w-full rounded-none border-none input-ghost bg-white/5 text-xs text-base-content/80 transition-all duration-300 placeholder:text-base-content/20 focus:bg-white/10 focus:outline-none"
			/>
		</div>

		<div class="form-control">
			<label class="label pt-0" for="{idPrefix}-date">
				<span class="label-text pb-1 pl-1 text-xs tracking-[0.15em] text-base-content/80 uppercase">
					{m.form_date_label()}
				</span>
			</label>
			<input
				type="date"
				id="{idPrefix}-date"
				name="date"
				value={form?.values?.date ?? ''}
				class="input w-full rounded-none border-none input-ghost bg-white/5 text-xs text-base-content/80 transition-all duration-300 focus:bg-white/10 focus:outline-none"
			/>
		</div>

		<div class="form-control">
			<label class="label pt-0" for="{idPrefix}-time">
				<span class="label-text pb-1 pl-1 text-xs tracking-[0.15em] text-base-content/80 uppercase">
					{m.form_time_label()}
				</span>
			</label>
			<input
				type="time"
				id="{idPrefix}-time"
				name="time"
				value={form?.values?.time ?? '20:00'}
				class="input w-full rounded-none border-none input-ghost bg-white/5 text-xs text-base-content/80 transition-all duration-300 focus:bg-white/10 focus:outline-none"
			/>
		</div>

		<div class="form-control">
			<label class="label pt-0" for="{idPrefix}-city">
				<span class="label-text pb-1 pl-1 text-xs tracking-[0.15em] text-base-content/80 uppercase">
					{m.form_city_label()}
				</span>
			</label>
			<input
				type="text"
				id="{idPrefix}-city"
				name="city"
				value={form?.values?.city ?? ''}
				placeholder="Lille"
				class="input w-full rounded-none border-none input-ghost bg-white/5 text-xs text-base-content/80 transition-all duration-300 placeholder:text-base-content/20 focus:bg-white/10 focus:outline-none"
			/>
		</div>

		<div class="form-control">
			<label class="label pt-0" for="{idPrefix}-country">
				<span class="label-text pb-1 pl-1 text-xs tracking-[0.15em] text-base-content/80 uppercase">
					{m.form_country_label()}
				</span>
			</label>
			<input
				type="text"
				id="{idPrefix}-country"
				name="country"
				value={form?.values?.country ?? 'France'}
				placeholder="France"
				class="input w-full rounded-none border-none input-ghost bg-white/5 text-xs text-base-content/80 transition-all duration-300 placeholder:text-base-content/20 focus:bg-white/10 focus:outline-none"
			/>
		</div>

		<div class="form-control md:col-span-2">
			<label class="label pt-0" for="{idPrefix}-ticket-link">
				<span class="label-text pb-1 pl-1 text-xs tracking-[0.15em] text-base-content/80 uppercase">
					{m.form_ticket_link_label()}
				</span>
			</label>
			<input
				type="url"
				id="{idPrefix}-ticket-link"
				name="ticketLink"
				value={form?.values?.ticketLink ?? ''}
				placeholder="https://www.bogdan-nesterenko.com/en"
				class="input w-full rounded-none border-none input-ghost bg-white/5 text-xs text-base-content/80 transition-all duration-300 placeholder:text-base-content/20 focus:bg-white/10 focus:outline-none"
			/>
		</div>
	</div>

	<div class="flex justify-center pt-4">
		<button
			type="submit"
			disabled={isSubmitting}
			class="btn rounded-2xl border border-white/10 bg-white/5 px-6 py-2 text-xs font-normal tracking-widest text-white/80 uppercase shadow-none transition-all duration-300 hover:bg-white/10 hover:text-primary focus:outline-none disabled:opacity-50 md:btn-sm"
		>
			{isSubmitting ? m.form_saving() : m.form_submit_add_concert()}
		</button>
	</div>
</form>
