<script lang="ts">
	import ControlPanel from '$lib/components/ControlPanel.svelte';
	import HandwritingCanvas from '$lib/components/HandwritingCanvas.svelte';
	import SvgPreview from '$lib/components/SvgPreview.svelte';
	import { getMessages } from '$lib/i18n/messages';
	import { createSignatureState } from '$lib/state/signature-state.svelte';

	const signatureState = createSignatureState();
	const messages = $derived(getMessages(signatureState.locale));
</script>

<main class="page-shell mx-auto max-w-7xl px-4 pt-6 pb-10 md:px-8 md:pt-8">
	<header
		class="mb-5 rounded-2xl border border-(--line) bg-[linear-gradient(125deg,rgba(255,255,255,0.88),rgba(255,246,229,0.95))] p-5 shadow-(--shadow) md:p-7"
	>
		<h1 class="mt-2 text-3xl leading-tight font-bold md:text-4xl">{messages.title}</h1>
		<p class="mt-3 max-w-3xl text-sm text-[color-mix(in_srgb,var(--ink),white_28%)] md:text-base">
			{messages.subtitle}
		</p>
	</header>

	<div class="space-y-4">
		<ControlPanel state={signatureState} {messages} />
		<div class="grid gap-4 lg:grid-cols-[1.08fr_0.92fr]">
			<HandwritingCanvas
				signature={signatureState}
				title={messages.canvasTitle}
				hint={messages.canvasHint}
			/>
			<SvgPreview state={signatureState} {messages} />
		</div>
	</div>
</main>
