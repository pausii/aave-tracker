// Labels for the days money moved. Every such day keeps its own line on the
// chart, but days too close to label separately share one label with their net
// total, so the text never piles up.

export interface Flow {
  index: number;
  amount: number;
}

export function formatFlow(amount: number): string {
  const sign = amount > 0 ? '+' : amount < 0 ? '−' : '±';
  return `${sign}${Math.abs(amount).toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
}

// An estimate is enough here: 11px digits are about 6.5px wide.
const labelWidth = (amount: number) => formatFlow(amount).length * 6.5;
const GAP = 6;

/**
 * Map from point index to label text. A group's label sits on the line of its
 * largest movement. `step` is the distance in pixels between adjacent points.
 */
export function flowLabels(flows: Flow[], step: number): Map<number, string> {
  const groups = flows.map((f) => ({ total: f.amount, anchor: f }));
  // Merging changes a label's width and position, so check the neighbour on the
  // left again after each merge.
  for (let i = 1; i < groups.length; ) {
    const a = groups[i - 1], b = groups[i];
    const room = (b.anchor.index - a.anchor.index) * step;
    if (room >= (labelWidth(a.total) + labelWidth(b.total)) / 2 + GAP) {
      i++;
      continue;
    }
    groups.splice(i - 1, 2, {
      total: a.total + b.total,
      anchor: Math.abs(b.anchor.amount) > Math.abs(a.anchor.amount) ? b.anchor : a.anchor,
    });
    i = Math.max(1, i - 1);
  }
  return new Map(groups.map((g) => [g.anchor.index, formatFlow(g.total)]));
}

// Past this many rows the labels would crowd out the chart itself.
const MAX_LEVELS = 6;

/**
 * Map from point index to its own label and row, 0 being the lowest. A label
 * takes the lowest row with room; with every row full it is left to the tooltip.
 */
export function stackedLabels(flows: Flow[], step: number): Map<number, { text: string; level: number }> {
  const rowEnds: number[] = [];
  const out = new Map<number, { text: string; level: number }>();
  for (const f of flows) {
    const x = f.index * step, half = labelWidth(f.amount) / 2;
    let level = rowEnds.findIndex((end) => x - half >= end + GAP);
    if (level === -1) level = rowEnds.length;
    if (level >= MAX_LEVELS) continue;
    rowEnds[level] = x + half;
    out.set(f.index, { text: formatFlow(f.amount), level });
  }
  return out;
}
