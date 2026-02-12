import type { Locale } from '$lib/signature/types';

export const MESSAGES = {
	'zh-TW': {
		title: '手寫簽名 SVG 動畫產生器',
		subtitle: '在左側手寫你的名字，右側即時產生可回放的簽名 SVG。',
		language: '語言',
		canvasTitle: '手寫板',
		canvasHint: '用手指、滑鼠或觸控筆寫下你的名字',
		brushStyle: '筆刷風格',
		smoothing: '平滑程度',
		bleed: '墨暈強度',
		bleedIntensity: '墨暈',
		previewTitle: 'SVG 動畫預覽',
		emptyPreview: '先在手寫板簽名後才會生成 SVG 動畫。',
		duration: '播放長度',
		undo: '復原',
		redo: '重做',
		clear: '清除',
		replay: '重播',
		downloadSvg: '下載 SVG',
		signatureSaved: '已自動保存',
		brush: '筆刷',
		percentage: '%',
		downloadAria: '下載簽名 SVG',
		replayAria: '重播 SVG 動畫',
		undoAria: '復原最後一筆',
		redoAria: '重做最後一筆',
		clearAria: '清除全部筆畫',
		bleedAria: '調整墨暈強度'
	},
	en: {
		title: 'Handwritten Signature SVG Animator',
		subtitle: 'Write your name on the left and get a replayable animated SVG on the right.',
		language: 'Language',
		canvasTitle: 'Handwriting Pad',
		canvasHint: 'Use finger, mouse, or stylus to sign your name',
		brushStyle: 'Brush Style',
		smoothing: 'Smoothing',
		bleed: 'Ink Bleed',
		bleedIntensity: 'Bleed',
		previewTitle: 'SVG Animation Preview',
		emptyPreview: 'Start writing in the pad to generate an animated SVG.',
		duration: 'Duration',
		undo: 'Undo',
		redo: 'Redo',
		clear: 'Clear',
		replay: 'Replay',
		downloadSvg: 'Download SVG',
		signatureSaved: 'Auto-saved locally',
		brush: 'Brush',
		percentage: '%',
		downloadAria: 'Download signature SVG',
		replayAria: 'Replay SVG animation',
		undoAria: 'Undo last stroke',
		redoAria: 'Redo last undone stroke',
		clearAria: 'Clear all strokes',
		bleedAria: 'Adjust ink bleed intensity'
	}
} as const;

export type UiMessages = (typeof MESSAGES)[Locale];

export function getMessages(locale: Locale): UiMessages {
	return MESSAGES[locale] ?? MESSAGES['zh-TW'];
}
