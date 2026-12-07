// リファレンス重要度レベル（L1／L2／L3）の実行時ヘルパー（バッチ52）。
//
// レベルの定義（ユーザー決定 2026-11-22）:
//   L1 … 基礎カタログの項目（基礎16種の base 合計 1,407件）
//   L2 … 高度カタログの項目のうち、テンプレート・例文で実際に使われている主要項目
//   L3 … それ以外の高度カタログ項目
// レベルの対応表は scripts/build-ref-levels.mjs が機械抽出して生成した
// ref-levels-data.js を正とする（手選別はしない）。データに無い名前は
// L3 として扱う（新規の高度項目は、再生成までは最も目立たない側に倒す）。
import { REF_LEVELS } from "./ref-levels-data.js";

const levelMaps = new Map();

function levelMapFor(typeId) {
  if (!levelMaps.has(typeId)) {
    const entry = REF_LEVELS[typeId] || {};
    const map = new Map();
    for (const name of entry.l1 || []) map.set(name, 1);
    for (const name of entry.l2 || []) if (!map.has(name)) map.set(name, 2);
    levelMaps.set(typeId, map);
  }
  return levelMaps.get(typeId);
}

// 項目のレベル（1／2／3）を返す。typeId は種類定義の id。
export function referenceLevel(typeId, item) {
  const name = typeof item === "string" ? item : item?.name;
  if (typeof name !== "string") return 3;
  return levelMapFor(typeId).get(name) ?? 3;
}

// 現在のカタログ（項目配列）に対するレベル別件数。
export function countByLevel(typeId, reference) {
  const counts = { total: 0, 1: 0, 2: 0, 3: 0 };
  for (const item of reference || []) {
    counts.total += 1;
    counts[referenceLevel(typeId, item)] += 1;
  }
  return counts;
}
