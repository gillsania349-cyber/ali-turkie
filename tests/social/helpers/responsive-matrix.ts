import type { Page } from "@playwright/test";

export interface ResponsiveViewport {
  name: string;
  width: number;
  height: number;
}

export const SOCIAL_RESPONSIVE_MATRIX: ResponsiveViewport[] = [
  { name: "mobile-360x800", width: 360, height: 800 },
  { name: "mobile-390x844", width: 390, height: 844 },
  { name: "tablet-768x1024", width: 768, height: 1024 },
  { name: "tablet-1024x1366", width: 1024, height: 1366 },
  { name: "desktop-1280x800", width: 1280, height: 800 },
  { name: "desktop-1440x900", width: 1440, height: 900 },
  { name: "desktop-1920x1080", width: 1920, height: 1080 },
];

export async function runResponsiveMatrix(
  page: Page,
  runner: (viewport: ResponsiveViewport) => Promise<void>,
): Promise<void> {
  for (const viewport of SOCIAL_RESPONSIVE_MATRIX) {
    await page.setViewportSize({
      width: viewport.width,
      height: viewport.height,
    });
    await runner(viewport);
  }
}
