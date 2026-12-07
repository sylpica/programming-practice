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
//     bottomHeightPx: number | null           // 下スロット高さ（px）。null は標準
//   }
// パネルは trace（コードの動き）／used（使用中の項目）／
// final（終わったときの状態）の3つ。標準配置は現行レイアウト
// （used が横、trace と final が下で trace → final の順）。
// 大きさが null の間は CSS 側の標準値（横 348px／300px、下は比率配分）が
// そのまま効く。範囲外・型不正の保存値は項目ごとに標準へフォールバックする。

export const LAYOUT_STORAGE_KEY = "programming-practice-layout-v1";

export const LAYOUT_PANELS = ["trace", "used", "final"];

export const SIDE_WIDTH_RANGE = { min: 15, max: 50 };
export const BOTTOM_HEIGHT_RANGE = { min: 240, max: 900 };

const DEFAULT_SLOT_OF = { trace: "bottom", used: "side", final: "bottom" };

export function defaultLayoutSettings() {
  return {
    slots: { side: ["used"], bottom: ["trace", "final"] },
    sideWidthPct: null,
    bottomHeightPx: null,
  };
}

// プリセットはいずれも normalizeLayoutSettings を通して不変な形にする。
export const LAYOUT_PRESETS = {
  standard: defaultLayoutSettings(),
  editor: {
    slots: { side: ["used"], bottom: ["trace", "final"] },
    sideWidthPct: 20,
    bottomHeightPx: 280,
  },
  trace: {
    slots: { side: ["used", "final"], bottom: ["trace"] },
    sideWidthPct: null,
    bottomHeightPx: 560,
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

export function normalizeLayoutSettings(input) {
  if (!input || typeof input !== "object" || Array.isArray(input))
    return defaultLayoutSettings();
  return {
    slots: normalizeSlots(input.slots),
    sideWidthPct: normalizeSize(input.sideWidthPct, SIDE_WIDTH_RANGE),
    bottomHeightPx: normalizeSize(input.bottomHeightPx, BOTTOM_HEIGHT_RANGE),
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
