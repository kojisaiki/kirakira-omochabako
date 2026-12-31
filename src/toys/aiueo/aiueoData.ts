export type KanaTabId = 'seion' | 'dakuon' | 'komoji';

export interface KanaTabConfig {
  id: KanaTabId;
  label: string;
  columns: number;
  /** Columns ordered right-to-left (index 0 = rightmost column when rendered in RTL or reversed) */
  rows: Array<Array<string | null>>;
}

// Traditional right-to-left 50-on layout:
// Row 0 (あ段): わ ら や ま は な た さ か あ
export const SEION_ROWS: Array<Array<string | null>> = [
  ['わ', 'ら', 'や', 'ま', 'は', 'な', 'た', 'さ', 'か', 'あ'],
  ['を', 'り', null, 'み', 'ひ', 'に', 'ち', 'し', 'き', 'い'],
  ['ん', 'る', 'ゆ', 'む', 'ふ', 'ぬ', 'つ', 'す', 'く', 'う'],
  ['ー', 'れ', null, 'め', 'へ', 'ね', 'て', 'せ', 'け', 'え'],
  [null, 'ろ', 'よ', 'も', 'ほ', 'の', 'と', 'そ', 'こ', 'お'],
];

// Dakuon + Handakuon (6 columns x 5 rows, right-to-left: が, ざ, だ, ば, ぱ, ー)
export const DAKUON_ROWS: Array<Array<string | null>> = [
  ['ー', 'ぱ', 'ば', 'だ', 'ざ', 'が'],
  [null, 'ぴ', 'び', 'ぢ', 'じ', 'ぎ'],
  [null, 'ぷ', 'ぶ', 'づ', 'ず', 'ぐ'],
  [null, 'ぺ', 'べ', 'で', 'ぜ', 'げ'],
  [null, 'ぽ', 'ぼ', 'ど', 'ぞ', 'ご'],
];

// Small kana + long vowel mark (4 columns x 3 rows, large chunky buttons)
export const KOMOJI_ROWS: Array<Array<string | null>> = [
  ['ー', 'っ', 'ゃ', 'ぁ'],
  ['！', 'ぃ', 'ゅ', 'ぅ'],
  ['？', 'ぇ', 'ょ', 'ぉ'],
];

export const KANA_TABS: KanaTabConfig[] = [
  {
    id: 'seion',
    label: 'あいう',
    columns: 10,
    rows: SEION_ROWS,
  },
  {
    id: 'dakuon',
    label: 'がぎぐ・ぱぴぷ',
    columns: 6,
    rows: DAKUON_ROWS,
  },
  {
    id: 'komoji',
    label: 'ゃゅょ・ー',
    columns: 4,
    rows: KOMOJI_ROWS,
  },
];

// Harmonious pastel key styles per column
export const COLUMN_STYLES = [
  { bg: 'linear-gradient(180deg, #ffe2f2 0%, #ffb6dc 100%)', border: '#f48ec1', text: '#7a2556' },
  { bg: 'linear-gradient(180deg, #e7e1ff 0%, #c8b8ff 100%)', border: '#a38ef0', text: '#4a2d7d' },
  { bg: 'linear-gradient(180deg, #fae0ff 0%, #e7b5ff 100%)', border: '#c98ae8', text: '#66287d' },
  { bg: 'linear-gradient(180deg, #ffe5ef 0%, #ffc0d9 100%)', border: '#f08db5', text: '#7a2552' },
  { bg: 'linear-gradient(180deg, #ebe3ff 0%, #d2c1ff 100%)', border: '#a991f0', text: '#4d2f80' },
  { bg: 'linear-gradient(180deg, #ffe3e6 0%, #ffbbc6 100%)', border: '#eb8799', text: '#7c253c' },
  { bg: 'linear-gradient(180deg, #ffe7dc 0%, #ffc5ae 100%)', border: '#ec9c7e', text: '#7a3520' },
  { bg: 'linear-gradient(180deg, #fae2ff 0%, #e4b8ff 100%)', border: '#c28de8', text: '#5c287a' },
  { bg: 'linear-gradient(180deg, #ffe1ee 0%, #ffb5d6 100%)', border: '#eb88b5', text: '#7a2352' },
  { bg: 'linear-gradient(180deg, #ffdfec 0%, #ffadd1 100%)', border: '#ef7eb2', text: '#7d1f4e' },
];

export const WORD_TILE_COLORS = [
  '#f9a8d4',
  '#c4b5fd',
  '#93c5fd',
  '#fde68a',
  '#fbcfe8',
  '#a7f3d0',
  '#fed7aa',
];
