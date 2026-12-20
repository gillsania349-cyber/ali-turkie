import type { Page } from "@playwright/test";

declare global {
  interface Window {
    __socialPerf?: {
      lcp: number;
      cls: number;
      inp: number;
    };
  }
}

export async function installPerfObservers(page: Page): Promise<void> {
  await page.addInitScript(() => {
    window.__socialPerf = {
      lcp: 0,
      cls: 0,
      inp: 0,
    };

    const lcpObserver = new PerformanceObserver((entryList) => {
      for (const entry of entryList.getEntries()) {
        if (entry.startTime > (window.__socialPerf?.lcp ?? 0)) {
          if (window.__socialPerf) {
            window.__socialPerf.lcp = entry.startTime;
          }
        }
      }
    });
    lcpObserver.observe({
      type: "largest-contentful-paint",
      buffered: true,
    } as unknown as PerformanceObserverInit);

    let clsScore = 0;
    const clsObserver = new PerformanceObserver((entryList) => {
      for (const entry of entryList.getEntries() as Array<
        PerformanceEntry & { value?: number; hadRecentInput?: boolean }
      >) {
        if (!entry.hadRecentInput) {
          clsScore += entry.value ?? 0;
        }
      }
      if (window.__socialPerf) {
        window.__socialPerf.cls = clsScore;
      }
    });
    clsObserver.observe({
      type: "layout-shift",
      buffered: true,
    } as unknown as PerformanceObserverInit);

    const inpObserver = new PerformanceObserver((entryList) => {
      for (const entry of entryList.getEntries() as Array<
        PerformanceEntry & { duration?: number }
      >) {
        const duration = entry.duration ?? 0;
        if (duration > (window.__socialPerf?.inp ?? 0)) {
          if (window.__socialPerf) {
            window.__socialPerf.inp = duration;
          }
        }
      }
    });
    inpObserver.observe({
      type: "event",
      buffered: true,
      durationThreshold: 16,
    } as unknown as PerformanceObserverInit);
  });
}

export async function readPerfMetrics(page: Page): Promise<{
  lcp: number;
  cls: number;
  inp: number;
}> {
  const metrics = await page.evaluate(() => {
    return {
      lcp: window.__socialPerf?.lcp ?? 0,
      cls: window.__socialPerf?.cls ?? 0,
      inp: window.__socialPerf?.inp ?? 0,
    };
  });
  return metrics;
}
