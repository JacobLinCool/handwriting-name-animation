import LanguageToggle from '$lib/components/LanguageToggle.svelte';
import { createSignatureState } from '$lib/state/signature-state.svelte';
import { fireEvent, render } from '@testing-library/svelte';
import { beforeEach, describe, expect, it } from 'vitest';

describe('LanguageToggle', () => {
	beforeEach(() => {
		localStorage.clear();
	});

	it('switches locale between zh-TW and en', async () => {
		const signature = createSignatureState();
		const { getByRole } = render(LanguageToggle, {
			props: {
				state: signature,
				label: 'Language'
			}
		});

		await fireEvent.click(getByRole('button', { name: 'Language: EN' }));
		expect(signature.locale).toBe('en');

		await fireEvent.click(getByRole('button', { name: 'Language: 繁中' }));
		expect(signature.locale).toBe('zh-TW');
	});
});
