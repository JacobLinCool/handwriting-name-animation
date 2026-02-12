<script lang="ts">
	import BrushPicker from '$lib/components/BrushPicker.svelte';
	import LanguageToggle from '$lib/components/LanguageToggle.svelte';
	import type { UiMessages } from '$lib/i18n/messages';
	import type { SignatureState } from '$lib/state/signature-state.svelte';

	interface Props {
		state: SignatureState;
		messages: UiMessages;
	}

	let { state, messages }: Props = $props();
	const smoothingPercentage = $derived(Math.round(state.smoothing * 100));
	const bleedPercentage = $derived(Math.round(state.bleedIntensity * 100));
</script>

<section class="panel stagger space-y-5 p-4 md:p-5" data-testid="control-panel">
	<div class="flex flex-wrap items-start justify-between gap-4">
		<LanguageToggle {state} label={messages.language} />
		<p
			class="pt-1 text-xs tracking-[0.17em] text-[color-mix(in_srgb,var(--ink),white_30%)] uppercase"
		>
			{messages.signatureSaved}
		</p>
	</div>

	<BrushPicker {state} locale={state.locale} label={messages.brushStyle} />

	<div class="space-y-3">
		<div class="space-y-2">
			<div class="flex items-center justify-between">
				<h3 class="text-sm font-semibold tracking-[0.16em] text-(--teal) uppercase">
					{messages.smoothing}
				</h3>
				<span class="text-xs text-[color-mix(in_srgb,var(--ink),white_34%)]"
					>{smoothingPercentage}{messages.percentage}</span
				>
			</div>
			<input
				type="range"
				min="0"
				max="1"
				step="0.01"
				value={state.smoothing}
				oninput={(event) =>
					state.setSmoothing(Number((event.currentTarget as HTMLInputElement).value))}
				class="h-2 w-full cursor-pointer appearance-none rounded-lg bg-[color-mix(in_srgb,var(--warm-soft),white_60%)]"
				aria-label={messages.smoothing}
			/>
		</div>

		<div class="space-y-2">
			<div class="flex items-center justify-between">
				<h3 class="text-sm font-semibold tracking-[0.16em] text-(--teal) uppercase">
					{messages.bleed}
				</h3>
				<span class="text-xs text-[color-mix(in_srgb,var(--ink),white_34%)]"
					>{bleedPercentage}{messages.percentage}</span
				>
			</div>
			<input
				type="range"
				min="0"
				max="1"
				step="0.01"
				value={state.bleedIntensity}
				oninput={(event) =>
					state.setBleedIntensity(Number((event.currentTarget as HTMLInputElement).value))}
				class="h-2 w-full cursor-pointer appearance-none rounded-lg bg-[color-mix(in_srgb,var(--teal),white_72%)]"
				aria-label={messages.bleedAria}
			/>
		</div>
	</div>

	<div class="grid grid-cols-2 gap-2 sm:grid-cols-5">
		<button
			type="button"
			onclick={() => state.undo()}
			disabled={!state.canUndo}
			class="rounded-lg border border-(--line) bg-white px-3 py-2 text-sm transition hover:border-(--warm-soft) disabled:cursor-not-allowed disabled:opacity-40"
			aria-label={messages.undoAria}
		>
			{messages.undo}
		</button>
		<button
			type="button"
			onclick={() => state.redo()}
			disabled={!state.canRedo}
			class="rounded-lg border border-(--line) bg-white px-3 py-2 text-sm transition hover:border-(--warm-soft) disabled:cursor-not-allowed disabled:opacity-40"
			aria-label={messages.redoAria}
		>
			{messages.redo}
		</button>
		<button
			type="button"
			onclick={() => state.clear()}
			disabled={!state.hasStrokes}
			class="rounded-lg border border-(--line) bg-white px-3 py-2 text-sm transition hover:border-(--warm-soft) disabled:cursor-not-allowed disabled:opacity-40"
			aria-label={messages.clearAria}
		>
			{messages.clear}
		</button>
		<button
			type="button"
			onclick={() => state.replay()}
			disabled={!state.hasStrokes}
			class="rounded-lg border border-(--line) bg-white px-3 py-2 text-sm transition hover:border-(--warm-soft) disabled:cursor-not-allowed disabled:opacity-40"
			aria-label={messages.replayAria}
		>
			{messages.replay}
		</button>
		<button
			type="button"
			onclick={() => state.downloadSvg()}
			disabled={!state.hasStrokes}
			class="rounded-lg border border-transparent bg-(--warm) px-3 py-2 text-sm font-semibold text-white transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-40"
			aria-label={messages.downloadAria}
		>
			{messages.downloadSvg}
		</button>
	</div>
</section>
