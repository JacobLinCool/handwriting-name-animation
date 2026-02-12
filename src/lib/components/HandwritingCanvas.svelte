<script lang="ts">
	import { buildPointDynamics, buildSegmentDynamics, limitSegments } from '$lib/signature/dynamics';
	import { extractRawPointsFromEvent } from '$lib/signature/capture';
	import type { RawPoint } from '$lib/signature/types';
	import type { SignatureState } from '$lib/state/signature-state.svelte';

	const MAX_CORE_SEGMENTS = 320;
	const MAX_BLEED_SEGMENTS = 120;

	interface Props {
		signature: SignatureState;
		title: string;
		hint: string;
	}

	let { signature, title, hint }: Props = $props();

	let canvasEl = $state<HTMLCanvasElement | null>(null);
	let activePointerId = $state<number | null>(null);
	let previousPoint = $state<RawPoint | null>(null);
	let redrawFrame = $state<number | null>(null);

	function drawCoreLayer(ctx: CanvasRenderingContext2D, points: RawPoint[]): void {
		const dynamics = buildPointDynamics(points, signature.brush, signature.bleedIntensity);
		if (dynamics.length === 0) {
			return;
		}

		ctx.save();
		ctx.filter = 'none';
		ctx.strokeStyle = signature.brush.color;
		ctx.fillStyle = signature.brush.color;
		ctx.lineCap = 'round';
		ctx.lineJoin = 'round';
		ctx.globalAlpha = signature.brush.opacity ?? 0.95;

		if (dynamics.length === 1) {
			const width = dynamics[0].coreWidth;
			ctx.beginPath();
			ctx.arc(dynamics[0].point.x, dynamics[0].point.y, width / 2, 0, Math.PI * 2);
			ctx.fill();
			ctx.restore();
			return;
		}

		const segments = limitSegments(buildSegmentDynamics(dynamics), MAX_CORE_SEGMENTS);
		for (const segment of segments) {
			ctx.lineWidth = segment.coreWidth;
			ctx.beginPath();
			ctx.moveTo(segment.start.x, segment.start.y);
			ctx.lineTo(segment.end.x, segment.end.y);
			ctx.stroke();
		}
		ctx.restore();
	}

	function drawBleedLayer(ctx: CanvasRenderingContext2D, points: RawPoint[]): void {
		if (signature.bleedIntensity <= 0 || signature.brush.realism.bleedGain <= 0.01) {
			return;
		}

		const dynamics = buildPointDynamics(points, signature.brush, signature.bleedIntensity);
		if (dynamics.length === 0) {
			return;
		}

		ctx.save();
		ctx.strokeStyle = signature.brush.color;
		ctx.fillStyle = signature.brush.color;
		ctx.lineCap = 'round';
		ctx.lineJoin = 'round';

		if (dynamics.length === 1) {
			ctx.filter = `blur(${dynamics[0].blurPx.toFixed(2)}px)`;
			ctx.globalAlpha = (signature.brush.opacity ?? 0.95) * 0.2;
			ctx.beginPath();
			ctx.arc(dynamics[0].point.x, dynamics[0].point.y, dynamics[0].bleedWidth / 2, 0, Math.PI * 2);
			ctx.fill();
			ctx.restore();
			return;
		}

		const segments = limitSegments(buildSegmentDynamics(dynamics), MAX_BLEED_SEGMENTS);

		for (const segment of segments) {
			ctx.filter = `blur(${segment.blurPx.toFixed(2)}px)`;
			ctx.globalAlpha = (signature.brush.opacity ?? 0.95) * 0.18 * segment.opacity;
			ctx.lineWidth = segment.bleedWidth;
			ctx.beginPath();
			ctx.moveTo(segment.start.x, segment.start.y);
			ctx.lineTo(segment.end.x, segment.end.y);
			ctx.stroke();
		}

		ctx.restore();
	}

	function drawStroke(ctx: CanvasRenderingContext2D, points: RawPoint[]): void {
		if (points.length === 0) {
			return;
		}

		drawBleedLayer(ctx, points);
		drawCoreLayer(ctx, points);
	}

	function redrawCanvas(): void {
		if (!canvasEl) {
			return;
		}

		const context = canvasEl.getContext('2d');
		if (!context) {
			return;
		}

		context.clearRect(0, 0, canvasEl.width, canvasEl.height);
		for (const stroke of signature.strokes) {
			drawStroke(context, stroke.points);
		}
	}

	function scheduleRedraw(): void {
		if (redrawFrame !== null || typeof requestAnimationFrame !== 'function') {
			if (redrawFrame === null && typeof requestAnimationFrame !== 'function') {
				redrawCanvas();
			}
			return;
		}

		redrawFrame = requestAnimationFrame(() => {
			redrawFrame = null;
			redrawCanvas();
		});
	}

	function pushPointsFromEvent(event: PointerEvent): void {
		if (!canvasEl) {
			return;
		}

		const rect = canvasEl.getBoundingClientRect();
		const scaleX = rect.width === 0 ? 1 : canvasEl.width / rect.width;
		const scaleY = rect.height === 0 ? 1 : canvasEl.height / rect.height;
		const samples = extractRawPointsFromEvent(event, rect, previousPoint, scaleX, scaleY);

		for (const point of samples) {
			signature.addPoint(point);
		}

		previousPoint = samples.at(-1) ?? previousPoint;
		scheduleRedraw();
	}

	function onPointerDown(event: PointerEvent): void {
		if (event.button !== 0 && event.pointerType === 'mouse') {
			return;
		}

		event.preventDefault();
		activePointerId = event.pointerId;
		signature.startStroke();
		pushPointsFromEvent(event);
		if (canvasEl && typeof canvasEl.setPointerCapture === 'function') {
			canvasEl.setPointerCapture(event.pointerId);
		}
	}

	function onPointerMove(event: PointerEvent): void {
		if (activePointerId === null || event.pointerId !== activePointerId) {
			return;
		}

		event.preventDefault();
		pushPointsFromEvent(event);
	}

	function finalizeStroke(event: PointerEvent): void {
		if (activePointerId === null || event.pointerId !== activePointerId) {
			return;
		}

		event.preventDefault();
		pushPointsFromEvent(event);
		signature.endStroke();
		activePointerId = null;
		previousPoint = null;
		scheduleRedraw();
	}

	$effect(() => {
		signature.brushId;
		signature.bleedIntensity;
		signature.strokes;
		scheduleRedraw();
	});
</script>

<section class="panel stagger p-4 md:p-5">
	<header class="mb-3 flex items-center justify-between">
		<h2 class="text-lg font-semibold">{title}</h2>
		<span class="text-xs tracking-[0.22em] text-(--teal) uppercase">Live Input</span>
	</header>
	<div class="relative overflow-hidden rounded-xl border border-(--line) bg-[#fffcf5]">
		<canvas
			bind:this={canvasEl}
			data-testid="handwriting-canvas"
			width={signature.canvasSize.width}
			height={signature.canvasSize.height}
			class="block h-auto w-full touch-none bg-transparent"
			onpointerdown={onPointerDown}
			onpointermove={onPointerMove}
			onpointerup={finalizeStroke}
			onpointercancel={finalizeStroke}
		></canvas>
		{#if !signature.hasStrokes}
			<p
				class="pointer-events-none absolute inset-x-4 bottom-4 text-center text-sm text-[color-mix(in_srgb,var(--ink),white_35%)]"
			>
				{hint}
			</p>
		{/if}
	</div>
</section>
