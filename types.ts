export enum GenerationStatus {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
}

export interface QueueItem {
  id: string;
  prompt: string;
  status: GenerationStatus;
  imageUrl?: string;
  error?: string;
  timestamp: number;
}

export interface AppConfig {
  model: string;
  concurrency: number;
  aspectRatio: string;
  isHighQuality: boolean; // Determines if we use gemini-3-pro-image-preview
  stylePrompt: string; // Global style text (e.g. "Cyberpunk, neon lights")
  referenceImage: string | null; // Base64 string of reference image
  videoDuration?: number;
  videoResolution?: '720p' | '1080p';
  videoAspectRatio?: '16:9' | '9:16';
  ttsVoice?: string;
  imageSize?: '1K' | '2K';
  seed?: number;
}

export const MODELS = {
  FAST: 'gemini-2.5-flash-image',
  HQ: 'gemini-3-pro-image-preview',
  TTS: 'gemini-2.5-flash-preview-tts',
  VIDEO: 'veo-3.1-fast-generate-preview',
};

export const ASPECT_RATIOS = [
  { label: 'Square (1:1)', value: '1:1' },
  { label: 'Landscape (16:9)', value: '16:9' },
  { label: 'Portrait (9:16)', value: '9:16' },
  { label: 'Wide (4:3)', value: '4:3' },
  { label: 'Tall (3:4)', value: '3:4' },
];

export const VIDEO_ASPECT_RATIOS = [
  { label: 'Landscape (16:9)', value: '16:9' },
  { label: 'Portrait (9:16)', value: '9:16' },
];

export const TTS_VOICES = [
  { name: 'Puck', value: 'Puck', gender: 'Male', style: 'Deep & Resonant' },
  { name: 'Charon', value: 'Charon', gender: 'Male', style: 'Bold & Authoritative' },
  { name: 'Kore', value: 'Kore', gender: 'Female', style: 'Calm & Soothing' },
  { name: 'Fenrir', value: 'Fenrir', gender: 'Male', style: 'Energetic & Fast' },
  { name: 'Zephyr', value: 'Zephyr', gender: 'Female', style: 'Bright & Cheerful' },
  { name: 'Aoede', value: 'Aoede', gender: 'Female', style: 'Experienced & Composed' },
];

export type PlanType = 'WEEKLY' | 'MONTHLY';

export interface Subscription {
  plan: PlanType;
  expiry: number; // timestamp
}