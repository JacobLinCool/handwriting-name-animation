import {
	DEFAULT_BLEED_INTENSITY,
	loadPersistedState,
	parsePersistedState,
	savePersistedState,
	serializePersistedState
} from '$lib/signature/persist';
import type { PersistedSignatureState } from '$lib/signature/types';
import { describe, expect, it } from 'vitest';

class MockStorage {
	private store = new Map<string, string>();

	getItem(key: string): string | null {
		return this.store.get(key) ?? null;
	}

	setItem(key: string, value: string): void {
		this.store.set(key, value);
	}
}

describe('state persistence', () => {
	it('returns null on invalid payload', () => {
		expect(parsePersistedState('not-json')).toBeNull();
		expect(
			parsePersistedState(
				JSON.stringify({
					version: 2
				})
			)
		).toBeNull();
	});

	it('serializes and restores valid payload', () => {
		const sample: PersistedSignatureState = {
			version: 1,
			brushId: 'marker',
			smoothing: 0.54,
			bleedIntensity: 0.66,
			locale: 'en',
			document: {
				version: 1,
				width: 960,
				height: 320,
				strokes: [
					{
						id: 'stroke-1',
						points: [
							{ x: 0, y: 0, t: 0, pressure: 0.4 },
							{ x: 20, y: 10, t: 10, pressure: 0.5 }
						]
					}
				]
			}
		};

		const storage = new MockStorage();
		savePersistedState(sample, storage);
		const restored = loadPersistedState(storage);

		expect(restored).toEqual(sample);
		expect(serializePersistedState(sample)).toContain('"version":1');
	});

	it('uses default bleed intensity when loading legacy payload', () => {
		const legacyPayload = {
			version: 1,
			brushId: 'fountain',
			smoothing: 0.51,
			locale: 'zh-TW',
			document: {
				version: 1,
				width: 600,
				height: 200,
				strokes: [
					{
						id: 'legacy-stroke',
						points: [
							{ x: 10, y: 20, t: 10, pressure: 0.4 },
							{ x: 20, y: 24, t: 20, pressure: 0.5 }
						]
					}
				]
			}
		};

		const restored = parsePersistedState(JSON.stringify(legacyPayload));
		expect(restored?.bleedIntensity).toBe(DEFAULT_BLEED_INTENSITY);
	});
});
