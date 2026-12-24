// 画面レイアウト設定（コード練習のパネル配置とスロットの大きさ）の永続化。
// 既存の進捗キー programming-practice-v3 とモードキー
// programming-practice-mode-v1 には一切触らない専用キーを使う。
// storage が無い環境（Node テスト等）や storage が例外を投げる環境でも
// 例外を外に投げず、メモリ上の値で動作する（mode.js と同じ作法）。
//
// 設定の形：
//   {
//     slots: { side: [...], bottom: [...] },  // パネル ID の表示順リスト
//     sideWidthPct: number | null,            // 横スロット幅（%）。null は標準
//     panelHeightsPx: {                       // パネルごとの高さ（px）。null は標準
//       editor: number | null,                // .editor-wrap（コード入力欄）の高さ
//       trace: number | null,                 // コードの動きパネル全体の高さ
//       final: number | null,                 // 終わったときの状態パネル全体の高さ
//       chart: number | null,                 // グラフパネル全体の高さ（バッチ185）
//       image: number | null                  // 画像パネル全体の高さ（バッチ191）
//     }
//   }
// パネルのスロット移動対象は trace（コードの動き）／used（使用中の項目）／
// final（終わったときの状態）の3つ。エディタはスロット移動の対象ではなく、
// 高さだけを panelHeightsPx.editor で持つ。グラフ（chart）もスロット移動の
// 対象ではなく（下スロットの final の後ろに固定）、高さだけを持つ。
// 画像（image）も同様にスロット移動の対象ではなく（グラフの後ろに固定）、
// 高さだけを持つ。旧設定（image キー無し）は正規化で image: null になる。
// used は個別高さを持たない
// （中身のチップ一覧に max-height の頭打ちがあり、内容追随が設計）。
// 標準配置は現行レイアウト（used が横、trace と final が下で trace → final の順）。
// 大きさが null の間は CSS 側の標準配分がそのまま効く。範囲外・型不正の
// 保存値は項目ごとに標準へフォールバックする。
//
// 移行: 旧形式の bottomHeightPx（下スロット共有の高さ）は読み取り時にだけ
// 受け付け、現行の下スロット内配分（trace : final = 1 : 0.65、gap 12px）で
// panelHeightsPx.trace / final へ按分する。正規化後の形には含めない。

export const LAYOUT_STORAGE_KEY = "programming-practice-layout-v1";

export const LAYOUT_PANELS = ["trace", "used", "final"];

// 高さを持つ項目（スロット移動対象の LAYOUT_PANELS とは別系統）。
export const PANEL_HEIGHT_KEYS = ["editor", "trace", "final", "chart", "image"];

export const SIDE_WIDTH_RANGE = { min: 15, max: 50 };
// 旧形式（移行元）の範囲。移行の入力検証にのみ使う。
export const BOTTOM_HEIGHT_RANGE = { min: 240, max: 900 };
export const PANEL_HEIGHT_RANGES = {
  editor: { min: 200, max: 2000 },
  trace: { min: 200, max: 2000 },
  final: { min: 160, max: 2000 },
  chart: { min: 160, max: 2000 },
  image: { min: 160, max: 2000 },
};

// 下スロット内の gap と、旧 bottomHeightPx 按分時の比率（trace 1 : final 0.65）。
const BOTTOM_SLOT_GAP_PX = 12;
const LEGACY_SPLIT_TOTAL = 1.65;

const DEFAULT_SLOT_OF = { trace: "bottom", used: "side", final: "bottom" };

export function defaultLayoutSettings() {
  return {
    slots: { side: ["used"], bottom: ["trace", "final"] },
    sideWidthPct: null,
    panelHeightsPx: { editor: null, trace: null, final: null, chart: null, image: null },
  };
}

// プリセットはいずれも normalizeLayoutSettings を通して不変な形にする。
export const LAYOUT_PRESETS = {
  standard: defaultLayoutSettings(),
  editor: {
    slots: { side: ["used"], bottom: ["trace", "final"] },
    sideWidthPct: 20,
    panelHeightsPx: { editor: 560, trace: 200, final: 160, chart: null, image: null },
  },
  trace: {
    slots: { side: ["used", "final"], bottom: ["trace"] },
    sideWidthPct: null,
    panelHeightsPx: { editor: null, trace: 640, final: null, chart: null, image: null },
  },
};

function normalizeSize(value, range) {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  const rounded = Math.round(value);
  return rounded >= range.min && rounded <= range.max ? rounded : null;
}

function normalizeSlots(input) {
  const side = [],
    bottom = [],
    seen = new Set();
  const take = (list, out) => {
    if (!Array.isArray(list)) return;
    for (const id of list) {
      if (!LAYOUT_PANELS.includes(id) || seen.has(id)) continue;
      seen.add(id);
      out.push(id);
    }
  };
  take(input?.side, side);
  take(input?.bottom, bottom);
  // 欠けたパネルは標準のスロットの末尾へ戻す（画面から消える配置を作らない）。
  for (const id of LAYOUT_PANELS)
    if (!seen.has(id))
      (DEFAULT_SLOT_OF[id] === "side" ? side : bottom).push(id);
  return { side, bottom };
}

// 旧 bottomHeightPx B を trace : final = 1 : 0.65（合計 1.65）と gap 12px で
// 按分した生値。範囲判定は呼び出し側でキーごとの範囲に対して行う
// （下限未満のキーはそのキーだけ標準へ畳まれる）。
function legacyBottomSplit(bottomHeightPx) {
  const usable = bottomHeightPx - BOTTOM_SLOT_GAP_PX;
  const trace = Math.round(usable / LEGACY_SPLIT_TOTAL);
  return { trace, final: usable - trace };
}

function normalizePanelHeights(input, legacyBottomHeightPx) {
  const source =
    input && typeof input === "object" && !Array.isArray(input) ? input : {};
  const legacy =
    legacyBottomHeightPx == null ? null : legacyBottomSplit(legacyBottomHeightPx);
  const out = {};
  for (const key of PANEL_HEIGHT_KEYS) {
    const own = normalizeSize(source[key], PANEL_HEIGHT_RANGES[key]);
    if (own != null) {
      out[key] = own;
    } else if (legacy && (key === "trace" || key === "final")) {
      // 新値が無い／無効なキーだけ旧値を按分して引き継ぐ（新値優先）。
      out[key] = normalizeSize(legacy[key], PANEL_HEIGHT_RANGES[key]);
    } else {
      out[key] = null;
    }
  }
  return out;
}

export function normalizeLayoutSettings(input) {
  if (!input || typeof input !== "object" || Array.isArray(input))
    return defaultLayoutSettings();
  return {
    slots: normalizeSlots(input.slots),
    sideWidthPct: normalizeSize(input.sideWidthPct, SIDE_WIDTH_RANGE),
    panelHeightsPx: normalizePanelHeights(
      input.panelHeightsPx,
      normalizeSize(input.bottomHeightPx, BOTTOM_HEIGHT_RANGE),
    ),
  };
}

// storage が使えない場合のフォールバック（プロセス内のみ保持）。
let memoryLayout = null;

function resolveStorage(storage) {
  if (storage !== undefined) return storage;
  try {
    return globalThis.localStorage ?? null;
  } catch {
    // localStorage へのアクセス自体が例外になる環境（プライバシー設定等）。
    return null;
  }
}

export function getLayoutSettings(storage) {
  const store = resolveStorage(storage);
  if (!store) return normalizeLayoutSettings(memoryLayout);
  try {
    const raw = store.getItem(LAYOUT_STORAGE_KEY);
    if (raw == null) return defaultLayoutSettings();
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return defaultLayoutSettings();
    }
    return normalizeLayoutSettings(parsed);
  } catch {
    return defaultLayoutSettings();
  }
}

export function setLayoutSettings(settings, storage) {
  const normalized = normalizeLayoutSettings(settings);
  memoryLayout = normalized;
  const store = resolveStorage(storage);
  if (!store) return normalized;
  try {
    store.setItem(LAYOUT_STORAGE_KEY, JSON.stringify(normalized));
  } catch {
    // 保存できなくても例外は投げない（メモリ上の値で継続する）。
  }
  return normalized;
}
