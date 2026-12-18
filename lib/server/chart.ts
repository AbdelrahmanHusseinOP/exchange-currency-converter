import type { ChartModel, ChartTick, Range, SeriesPoint } from '@/lib/types';

const WIDTH = 800;
const HEIGHT = 260;
const MAX_POINTS = 240;
const Y_TICKS = 3;
const X_TICKS = 5;

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

export function downsample(points: SeriesPoint[], max = MAX_POINTS): SeriesPoint[] {
  if (points.length <= max) return points;
  const step = (points.length - 1) / (max - 1);
  return Array.from({ length: max }, (_, index) => points[Math.round(index * step)]!);
}

function formatDateLabel(date: string, range: Range): string {
  const parsed = new Date(`${date}T00:00:00Z`);
  const options: Intl.DateTimeFormatOptions =
    range === '1Y' || range === '5Y'
      ? { month: 'short', year: '2-digit', timeZone: 'UTC' }
      : { month: 'short', day: 'numeric', timeZone: 'UTC' };
  return new Intl.DateTimeFormat('en-US', options).format(parsed);
}

export function buildChart(series: SeriesPoint[], range: Range): ChartModel | null {
  if (series.length === 0) return null;
  const points = downsample(series);
  const first = points[0]!;
  const lastPoint = points.at(-1)!;

  const rates = points.map((point) => point.rate);
  const min = Math.min(...rates);
  const max = Math.max(...rates);
  const span = max - min || Math.abs(max) * 0.01 || 1;

  const x = (index: number) =>
    points.length === 1 ? WIDTH / 2 : (index / (points.length - 1)) * WIDTH;
  const y = (rate: number) => HEIGHT - ((rate - min) / span) * HEIGHT;

  const coords = points.map((point, index) => `${round(x(index))},${round(y(point.rate))}`);
  const line = `M${coords.join('L')}`;
  const area = `${line}L${round(x(points.length - 1))},${HEIGHT}L${round(x(0))},${HEIGHT}Z`;

  const yTicks: ChartTick[] = Array.from({ length: Y_TICKS }, (_, index) => {
    const value = max - (span * index) / (Y_TICKS - 1);
    return { label: value.toFixed(4), position: round(y(value)) };
  });

  const xCount = Math.min(X_TICKS, points.length);
  const xTicks: ChartTick[] = Array.from({ length: xCount }, (_, index) => {
    const pointIndex = xCount === 1 ? 0 : Math.round((index * (points.length - 1)) / (xCount - 1));
    return {
      label: formatDateLabel(points[pointIndex]!.date, range),
      position: round(x(pointIndex)),
    };
  });

  const change = lastPoint.rate - first.rate;
  return {
    width: WIDTH,
    height: HEIGHT,
    line,
    area,
    min,
    max,
    open: first.rate,
    last: lastPoint.rate,
    change,
    changePct: first.rate === 0 ? 0 : (change / first.rate) * 100,
    lastDate: lastPoint.date,
    yTicks,
    xTicks,
  };
}
