<script lang="ts">
	import clsx from 'clsx';
	import type { Locale } from '$lib/signature/types';
	import type { SignatureState } from '$lib/state/signature-state.svelte';

	interface Props {
		state: SignatureState;
		label: string;
	}

	let { state, label }: Props = $props();

	const locales: Array<{ id: Locale; short: string }> = [
		{ id: 'zh-TW', short: '繁中' },
		{ id: 'en', short: 'EN' }
	];
</script>

<section class="space-y-2">
	<h3 class="text-sm font-semibold tracking-[0.16em] text-(--teal) uppercase">{label}</h3>
	<div class="inline-flex rounded-lg border border-(--line) bg-white/85 p-1">
		{#each locales as locale}
			<button
				type="button"
				class={clsx(
					'rounded-md px-3 py-1.5 text-sm transition',
					state.locale === locale.id
						? 'bg-(--warm) text-white shadow'
						: 'text-(--ink) hover:bg-[color-mix(in_srgb,var(--warm-soft),white_75%)]'
				)}
				onclick={() => state.setLocale(locale.id)}
				aria-pressed={state.locale === locale.id}
				aria-label={`${label}: ${locale.short}`}
			>
				{locale.short}
			</button>
		{/each}
	</div>
</section>
