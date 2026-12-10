import type { ExportReport } from './types';
export function escapeHtml(value: unknown): string;
export function isSafeUrl(value: string, image?: boolean): boolean;
export function assertCurrentRevision(proposed: number, current: number): void;
export function matchesTemplate(template: unknown, query: string): boolean;
export function compactEditorAttributes(html: string): string;
export function assertSafeProject<T>(draft: T): T;
export function collectReport(html: string, templateId: string, revision: number, demoContent?: boolean): ExportReport;
