import HandwritingCanvas from '$lib/components/HandwritingCanvas.svelte';
import { createSignatureState } from '$lib/state/signature-state.svelte';
import { fireEvent, render } from '@testing-library/svelte';
import { beforeEach, describe, expect, it, vi } from 'vitest';

describe('HandwritingCanvas', () => {
	beforeEach(() => {
		localStorage.clear();
	});

	it('captures pointer strokes and renders dual-layer ink without throwing', async () => {
		const signature = createSignatureState();
		signature.setBleedIntensity(0.92);

		const { getByTestId } = render(HandwritingCanvas, {
			props: {
				signature,
				title: 'Pad',
				hint: 'hint'
			}
		});

		const canvas = getByTestId('handwriting-canvas') as HTMLCanvasElement;
		vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue({
			x: 0,
			y: 0,
			left: 0,
			top: 0,
			right: 960,
			bottom: 320,
			width: 960,
			height: 320,
			toJSON: () => ({})
		} as DOMRect);

		await fireEvent.pointerDown(canvas, {
			pointerId: 1,
			pointerType: 'mouse',
			button: 0,
			clientX: 20,
			clientY: 40,
			pressure: 0.4
		});
		await fireEvent.pointerMove(canvas, {
			pointerId: 1,
			clientX: 120,
			clientY: 96,
			pressure: 0.5
		});
		await fireEvent.pointerUp(canvas, {
			pointerId: 1,
			clientX: 180,
			clientY: 120,
			pressure: 0.45
		});

		expect(signature.strokes).toHaveLength(1);
		expect(signature.strokes[0].points.length).toBeGreaterThanOrEqual(2);
	});
});
