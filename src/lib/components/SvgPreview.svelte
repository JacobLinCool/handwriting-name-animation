<script lang="ts">
	import type { UiMessages } from '$lib/i18n/messages';
	import type { SignatureState } from '$lib/state/signature-state.svelte';

	interface Props {
		state: SignatureState;
		messages: UiMessages;
	}

	let { state, messages }: Props = $props();

	const durationInSeconds = $derived((state.svgAnimation.totalDurationMs / 1000).toFixed(2));
</script>

<section class="panel stagger p-4 md:p-5">
	<header class="mb-3 flex items-center justify-between gap-4">
		<h2 class="text-lg font-semibold">{messages.previewTitle}</h2>
		{#if state.hasStrokes}
			<span class="text-xs tracking-[0.16em] text-(--teal) uppercase"
				>{messages.duration} {durationInSeconds}s</span
			>
		{/if}
	</header>

	{#if state.hasStrokes}
		<div class="overflow-hidden rounded-xl border border-(--line) bg-[#fffefb] p-3">
			<div class="signature-preview" data-testid="svg-preview">
				{@html state.svgAnimation.svgText}
			</div>
		</div>
	{:else}
		<div
			class="grid min-h-32 place-items-center rounded-xl border border-dashed border-(--line) bg-white/60 px-6 text-center text-sm text-[color-mix(in_srgb,var(--ink),white_32%)]"
		>
			<p>{messages.emptyPreview}</p>
		</div>
	{/if}
</section>

<style>
	.signature-preview :global(svg) {
		display: block;
		width: 100%;
		height: auto;
	}
</style>
