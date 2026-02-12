<script lang="ts">
	import clsx from 'clsx';
	import type { Locale } from '$lib/signature/types';
	import type { SignatureState } from '$lib/state/signature-state.svelte';

	interface Props {
		state: SignatureState;
		label: string;
		locale: Locale;
	}

	let { state, label, locale }: Props = $props();
</script>

<section class="space-y-2">
	<div class="flex items-center justify-between">
		<h3 class="text-sm font-semibold tracking-[0.16em] text-(--teal) uppercase">{label}</h3>
		<span class="text-xs text-[color-mix(in_srgb,var(--ink),white_30%)]"
			>{state.brushes.length}</span
		>
	</div>
	<div class="grid grid-cols-2 gap-2 sm:grid-cols-3">
		{#each state.brushes as brush}
			<button
				type="button"
				class={clsx(
					'rounded-lg border px-2.5 py-2 text-left text-sm transition duration-200',
					state.brushId === brush.id
						? 'border-(--warm) bg-[color-mix(in_srgb,var(--warm-soft),white_80%)] shadow-sm'
						: 'border-(--line) bg-white/75 hover:border-(--warm-soft) hover:bg-white'
				)}
				onclick={() => state.setBrush(brush.id)}
				aria-pressed={state.brushId === brush.id}
				aria-label={`${label}: ${brush.label[locale]}`}
			>
				<div class="flex items-center justify-between gap-2">
					<span>{brush.label[locale]}</span>
					<span
						class="inline-block h-3.5 w-3.5 rounded-full border border-black/10"
						style={`background:${brush.color}`}
					></span>
				</div>
			</button>
		{/each}
	</div>
</section>
