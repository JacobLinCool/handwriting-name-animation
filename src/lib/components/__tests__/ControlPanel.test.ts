import ControlPanel from '$lib/components/ControlPanel.svelte';
import { getMessages } from '$lib/i18n/messages';
import { createSignatureState } from '$lib/state/signature-state.svelte';
import { fireEvent, render } from '@testing-library/svelte';
import { beforeEach, describe, expect, it } from 'vitest';

function seedStroke(state: ReturnType<typeof createSignatureState>): void {
	state.startStroke('seed-1');
	state.addPoint({ x: 20, y: 100, t: 0, pressure: 0.5 });
	state.addPoint({ x: 60, y: 110, t: 16, pressure: 0.56 });
	state.addPoint({ x: 120, y: 120, t: 32, pressure: 0.62 });
	state.endStroke();
}

describe('ControlPanel', () => {
	beforeEach(() => {
		localStorage.clear();
	});

	it('changes brush, smoothing, and bleed then updates svg output', async () => {
		const signature = createSignatureState();
		signature.setLocale('en');
		seedStroke(signature);

		const messages = getMessages(signature.locale);
		const beforeSvg = signature.exportSvg().svgText;
		const { getByRole, getByLabelText } = render(ControlPanel, {
			props: {
				state: signature,
				messages
			}
		});

		await fireEvent.click(getByRole('button', { name: 'Brush Style: Marker' }));
		await fireEvent.input(getByLabelText('Smoothing'), {
			target: { value: '0.82' }
		});
		await fireEvent.input(getByLabelText('Adjust ink bleed intensity'), {
			target: { value: '0.71' }
		});

		expect(signature.brushId).toBe('marker');
		expect(signature.smoothing).toBeCloseTo(0.82, 2);
		expect(signature.bleedIntensity).toBeCloseTo(0.71, 2);
		expect(signature.exportSvg().svgText).not.toBe(beforeSvg);
	});
});
