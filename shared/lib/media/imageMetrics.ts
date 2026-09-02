type ImageMetrics = {
  isPortrait: boolean;
  width: number;
  height: number;
};

const metricsBySrc = new Map<string, ImageMetrics>();

export function rememberImageMetrics(
  src: string,
  width: number,
  height: number,
) {
  if (!src || !width || !height) return;
  metricsBySrc.set(src, {
    isPortrait: height > width,
    width,
    height,
  });
}

export function getImageMetrics(src: string): ImageMetrics | null {
  return metricsBySrc.get(src) ?? null;
}
