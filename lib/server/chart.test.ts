import { describe, expect, it } from 'vitest';
import { buildChart, downsample } from './chart';

const series = [
  { date: '2026-12-01', rate: 0.9 },
  { date: '2026-12-02', rate: 1.0 },
  { date: '2026-12-03', rate: 0.95 },
];

describe('buildChart', () => {
  it('returns null for an empty series', () => {
    expect(buildChart([], '1M')).toBeNull();
  });

  it('computes open, last and change stats', () => {
    const chart = buildChart(series, '1M')!;
    expect(chart.open).toBe(0.9);
    expect(chart.last).toBe(0.95);
    expect(chart.change).toBeCloseTo(0.05);
    expect(chart.changePct).toBeCloseTo(5.5556, 3);
    expect(chart.lastDate).toBe('2026-12-03');
  });

  it('maps the min to the bottom and the max to the top of the chart', () => {
    const chart = buildChart(series, '1M')!;
    expect(chart.line).toBe(`M0,${chart.height}L400,0L800,${chart.height / 2}`);
    expect(chart.area.endsWith('Z')).toBe(true);
  });

  it('handles a flat series without dividing by zero', () => {
    const chart = buildChart(
      [
        { date: '2026-12-01', rate: 1 },
        { date: '2026-12-02', rate: 1 },
      ],
      '1D',
    )!;
    expect(chart.line).not.toContain('NaN');
  });
});

describe('downsample', () => {
  it('keeps the first and last points', () => {
    const points = Array.from({ length: 1000 }, (_, index) => ({
      date: String(index),
      rate: index,
    }));
    const result = downsample(points, 100);
    expect(result).toHaveLength(100);
    expect(result[0]).toEqual(points[0]);
    expect(result.at(-1)).toEqual(points.at(-1));
  });
});
