/** A run of words in a before/after line; `changed` marks words removed (before) or added (after). */
export interface DiffRun {
  text: string;
  changed: boolean;
}

function norm(word: string): string {
  return word.toLowerCase().replace(/[.,;:]+$/, '');
}

/** Word-level diff (longest common subsequence), grouped into runs for display. */
export function diffWords(before: string, after: string): { before: DiffRun[]; after: DiffRun[] } {
  const a = (before || '').split(/\s+/).filter(Boolean);
  const b = (after || '').split(/\s+/).filter(Boolean);
  const n = a.length;
  const m = b.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = norm(a[i]) === norm(b[j]) ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const left: { t: string; c: boolean }[] = [];
  const right: { t: string; c: boolean }[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (norm(a[i]) === norm(b[j])) {
      left.push({ t: a[i], c: false });
      right.push({ t: b[j], c: a[i] !== b[j] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      left.push({ t: a[i++], c: true });
    } else {
      right.push({ t: b[j++], c: true });
    }
  }
  while (i < n) left.push({ t: a[i++], c: true });
  while (j < m) right.push({ t: b[j++], c: true });
  return { before: group(left), after: group(right) };
}

function group(tokens: { t: string; c: boolean }[]): DiffRun[] {
  const runs: DiffRun[] = [];
  for (const token of tokens) {
    const last = runs[runs.length - 1];
    if (last && last.changed === token.c) last.text += ` ${token.t}`;
    else runs.push({ text: token.t, changed: token.c });
  }
  return runs;
}
