export interface IconPart {
  kind: 'path' | 'circle' | 'rect';
  d: string;
  values: number[];
}
