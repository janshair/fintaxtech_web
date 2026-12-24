export type ServiceId = 'branding' | 'websites' | 'mobile-apps' | 'ai-automation' | 'seo';
/** Services that also have a page for each location. */
export type LocalServiceId = Exclude<ServiceId, 'seo'>;
export type Answer = string | string[];
export type Answers = Record<string, Answer>;
export interface Question {
  id: string;
  label: string;
  type: 'single' | 'multi' | 'text' | 'contact';
  optional: boolean;
  stage: number;
  options?: string[];
  examples?: Record<
    string,
    {
      image: string;
      alt: string;
      description: string;
      credit: string;
      source: string;
      guide?: string;
    }
  >;
  max?: number;
  help?: string;
  when?: { id: string; includes: string | string[] };
}
export interface Journey {
  service: ServiceId;
  stage: '1' | '2';
  answers: Answers;
  promo: boolean;
  short: boolean;
}
export interface SummaryRow {
  label: string;
  value: string;
}
