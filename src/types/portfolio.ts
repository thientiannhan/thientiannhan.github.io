export type Lang = 'en' | 'vi';

export type ChapterId = 'yard' | 'craft' | 'road' | 'sea' | 'horizon' | 'cases';

export type CaseStudyId =
  | 'efms-erp'
  | 'wefy-ai'
  | 'ai-center-harness'
  | 'tianlane-os'
  | 'logistics-ecosystem';

export interface LocalizedText {
  en: string;
  vi: string;
}

export interface MetricItem {
  value: string;
  label: LocalizedText;
}

export interface CaseStudy {
  id: CaseStudyId;
  code: string;
  image: string;
  imageFit?: 'cover' | 'contain';
  imagePosition?: string;
  imageAlt: LocalizedText;
  title: LocalizedText;
  summary: LocalizedText;
  role: LocalizedText;
  scope: LocalizedText;
  products: string[];
  context: LocalizedText;
  approach: LocalizedText;
  metrics: MetricItem[];
  highlights: LocalizedText[];
}

export interface EcosystemRow {
  name: string;
  description: LocalizedText;
}

export interface StoryBeat {
  title: LocalizedText;
  body: LocalizedText;
  metric?: MetricItem;
  caseId: CaseStudyId;
}

export interface CraftCardItem {
  mode: LocalizedText;
  title: LocalizedText;
  body: LocalizedText;
  image: string;
  imageFit?: 'cover' | 'contain';
  imagePosition?: string;
  imageAlt: LocalizedText;
  cta: LocalizedText;
  caseId: CaseStudyId;
}

export interface ChapterMeta {
  id: ChapterId;
  label: LocalizedText;
  progress: number;
}

export interface MediaCredit {
  file: string;
  title: string;
  author: string;
  license: string;
  licenseUrl: string;
  sourceUrl: string;
  usage: LocalizedText;
  modified: LocalizedText;
}

export interface VoyageStats {
  progress: number;
  drawCalls: number;
  triangles: number;
  geometries: number;
  textures: number;
  pixelRatio: number;
  isMobile: boolean;
  rendererName: string;
  cameraMode: string;
  containerHost: string;
  horizonScreenY?: number;
  loadedModels?: string[];
}
