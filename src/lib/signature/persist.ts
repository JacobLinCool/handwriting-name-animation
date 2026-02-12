import { clamp } from './capture';
import type {
	BrushId,
	Locale,
	PersistedSignatureState,
	RawPoint,
	SignatureDocument,
	Stroke
} from './types';

export const STORAGE_KEY = 'handwriting-signature-state-v1';
export const DEFAULT_BLEED_INTENSITY = 0.55;

interface StorageLike {
	getItem(key: string): string | null;
	setItem(key: string, value: string): void;
}

const LOCALES: Locale[] = ['zh-TW', 'en'];
const BRUSH_IDS: BrushId[] = ['fountain', 'brushpen', 'marker', 'pencil', 'chalk', 'neon'];

function isFiniteNumber(value: unknown): value is number {
	return typeof value === 'number' && Number.isFinite(value);
}

function sanitizePoint(value: unknown): RawPoint | null {
	if (!value || typeof value !== 'object') {
		return null;
	}

	const candidate = value as Partial<RawPoint>;
	if (
		!isFiniteNumber(candidate.x) ||
		!isFiniteNumber(candidate.y) ||
		!isFiniteNumber(candidate.t) ||
		!isFiniteNumber(candidate.pressure)
	) {
		return null;
	}

	return {
		x: candidate.x,
		y: candidate.y,
		t: candidate.t,
		pressure: clamp(candidate.pressure, 0.15, 1)
	};
}

function sanitizeStroke(value: unknown): Stroke | null {
	if (!value || typeof value !== 'object') {
		return null;
	}

	const candidate = value as Partial<Stroke>;
	if (typeof candidate.id !== 'string' || !Array.isArray(candidate.points)) {
		return null;
	}

	const points = candidate.points
		.map((point) => sanitizePoint(point))
		.filter((point): point is RawPoint => point !== null);
	if (points.length === 0) {
		return null;
	}

	return {
		id: candidate.id,
		points
	};
}

function sanitizeDocument(value: unknown): SignatureDocument | null {
	if (!value || typeof value !== 'object') {
		return null;
	}

	const candidate = value as Partial<SignatureDocument>;
	if (
		candidate.version !== 1 ||
		!isFiniteNumber(candidate.width) ||
		!isFiniteNumber(candidate.height)
	) {
		return null;
	}

	if (!Array.isArray(candidate.strokes)) {
		return null;
	}

	const strokes = candidate.strokes
		.map((stroke) => sanitizeStroke(stroke))
		.filter((stroke): stroke is Stroke => stroke !== null);

	return {
		version: 1,
		width: candidate.width,
		height: candidate.height,
		strokes
	};
}

export function serializePersistedState(state: PersistedSignatureState): string {
	return JSON.stringify(state);
}

export function parsePersistedState(raw: string): PersistedSignatureState | null {
	try {
		const parsed = JSON.parse(raw) as Partial<PersistedSignatureState>;
		if (!parsed || parsed.version !== 1) {
			return null;
		}

		const document = sanitizeDocument(parsed.document);
		if (!document) {
			return null;
		}

		if (typeof parsed.brushId !== 'string' || !BRUSH_IDS.includes(parsed.brushId as BrushId)) {
			return null;
		}

		if (typeof parsed.locale !== 'string' || !LOCALES.includes(parsed.locale as Locale)) {
			return null;
		}

		if (!isFiniteNumber(parsed.smoothing)) {
			return null;
		}

		const bleedIntensity = isFiniteNumber(parsed.bleedIntensity)
			? clamp(parsed.bleedIntensity, 0, 1)
			: DEFAULT_BLEED_INTENSITY;

		return {
			version: 1,
			document,
			brushId: parsed.brushId as BrushId,
			smoothing: clamp(parsed.smoothing, 0, 1),
			bleedIntensity,
			locale: parsed.locale as Locale
		};
	} catch {
		return null;
	}
}

export function loadPersistedState(
	storage: StorageLike = localStorage
): PersistedSignatureState | null {
	const raw = storage.getItem(STORAGE_KEY);
	if (!raw) {
		return null;
	}
	return parsePersistedState(raw);
}

export function savePersistedState(
	state: PersistedSignatureState,
	storage: StorageLike = localStorage
): void {
	storage.setItem(STORAGE_KEY, serializePersistedState(state));
}
