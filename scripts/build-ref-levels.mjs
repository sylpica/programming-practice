// リファレンス重要度レベル（L1／L2／L3）の L2 集合を機械的に抽出する
// ビルドスクリプト（バッチ52）。
//
// レベルの定義（ユーザー決定 2026-11-22）:
//   L1 … 基礎カタログの項目（基礎16種の種類定義の reference に含まれる項目。1,407件）
//   L2 … 高度カタログの項目のうち、テンプレート・例文で実際に使われている主要項目
//   L3 … それ以外の高度カタログ項目
// 注: Power Automate（クラウド）は旧・高度モード専用種別（U-47）であり、
// その項目は mergeCatalog 技術的には当該種別の base だが、基礎カタログの
// 集計（1,407件＝基礎16種の base 合計）には含まれないため、全件を高度側
// として扱い、使用実績のあるものを L2、残りを L3 とする。
//
// L2 の抽出方法（恣意的な手選別をしないための機械的手続き）:
//   1. アプリ正規経路（loadAdvanced → mergeCatalog → エンジンフック適用）で
//      種類ごとの合成カタログを得る。
//   2. 次のコード群を種類自身の scan（アプリの「使用した関数」抽出と同一機構）
//      にかけ、得られた名前をアプリと同じ規則（resolveReferenceName：完全一致、
//      無ければドット接頭辞を落として再照合）＋束ね項目の inventoryNames で
//      合成カタログの項目へ解決する。
//        (a) 全テンプレートの code、およびテンプレートの refs（明示参照）
//        (b) リファレンス項目の example（例文）。ただし「その項目自身の例文が
//            自分自身を指す」だけの自己言及は数えない（例文が他項目を
//            使っている場合の横断参照だけを数える）。
//   3. 解決できた高度項目（基礎カタログに無い項目）の名前集合が L2。
//
// 使い方:
//   node scripts/build-ref-levels.mjs           … js/core/ref-levels-data.js を生成
//   node scripts/build-ref-levels.mjs --measure … 件数だけを標準出力へ（生成しない）
import { writeFileSync } from "node:fs";
import {
  definitions,
  advancedOnlyDefinitions,
  getDefinition,
} from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";

// app.js の resolveReferenceName と同一規則（ドット接頭辞を順に落とす）。
function resolveReferenceName(name, referenceNames) {
  if (referenceNames.indexOf(name) >= 0) return name;
  let parts = name.split(".");
  for (let i = 1; i < parts.length; i++) {
    let candidate = parts.slice(i).join(".");
    if (referenceNames.indexOf(candidate) >= 0) return candidate;
  }
  return null;
}

async function buildForType(def) {
  const loaded = await loadAdvanced(def);
  if (loaded?.failed && loaded.failed.length)
    throw Error(`${def.id}: 高度データの読み込みに失敗があります`);
  const merged = mergeCatalog(def, loaded);
  // Worker／メインスレッドと同じエンジンフック適用（scan の差し替えを含む）。
  def.__catalogReference = merged.reference;
  const engineModule = loaded?.engineModule;
  if (engineModule && typeof engineModule.applyAdvancedEngine === "function") {
    const hooked = engineModule.applyAdvancedEngine(def, merged);
    if (hooked && hooked !== def) {
      if (typeof hooked.scan === "function") def.scan = hooked.scan;
      if (typeof hooked.simulate === "function") def.simulate = hooked.simulate;
    }
  }

  const names = merged.reference.map((r) => r.name);
  // 旧・高度専用種別は全項目が高度側（L1 には数えない。上記注記参照）。
  const isAdvancedOnlyType = advancedOnlyDefinitions.some((d) => d.id === def.id);
  const baseNames = new Set(
    isAdvancedOnlyType ? [] : (def.reference || []).map((r) => r.name),
  );
  // 束ね項目の棚卸し名 → 自項目名（scan が棚卸し名を返した場合の解決用）。
  const inventoryOwner = new Map();
  for (const item of merged.reference)
    if (Array.isArray(item.inventoryNames))
      for (const inv of item.inventoryNames)
        if (!inventoryOwner.has(inv)) inventoryOwner.set(inv, item.name);

  const resolve = (raw) => {
    if (typeof raw !== "string" || !raw) return null;
    const direct = resolveReferenceName(raw, names);
    if (direct) return direct;
    if (inventoryOwner.has(raw)) return inventoryOwner.get(raw);
    let parts = raw.split(".");
    for (let i = 1; i < parts.length; i++) {
      const candidate = parts.slice(i).join(".");
      if (inventoryOwner.has(candidate)) return inventoryOwner.get(candidate);
    }
    return null;
  };

  const used = new Set();
  let scanErrors = 0;
  const scanInto = (code, excludeName) => {
    if (typeof code !== "string" || !code) return;
    let rawNames;
    try {
      rawNames = def.scan(code);
    } catch {
      scanErrors++;
      return;
    }
    if (!Array.isArray(rawNames)) return;
    for (const raw of rawNames) {
      const resolved = resolve(raw);
      if (resolved && resolved !== excludeName) used.add(resolved);
    }
  };

  // (a) テンプレートのコードと明示参照。
  for (const t of merged.templates) {
    scanInto(t.code, null);
    if (Array.isArray(t.refs))
      for (const ref of t.refs) {
        const resolved = resolve(ref);
        if (resolved) used.add(resolved);
      }
  }
  // (b) 例文（自己言及を除く横断参照）。
  for (const item of merged.reference) scanInto(item.example, item.name);

  const l2 = [...used].filter((name) => !baseNames.has(name)).sort();
  return {
    id: def.id,
    base: baseNames.size,
    l1: [...baseNames].sort(),
    total: merged.reference.length,
    l2,
    scanErrors,
  };
}

const measureOnly = process.argv.includes("--measure");
const all = [...definitions, ...advancedOnlyDefinitions];
const perType = {};
let totalBase = 0,
  totalAll = 0,
  totalL2 = 0;
for (const stub of all) {
  const def = getDefinition(stub.id);
  const result = await buildForType(def);
  perType[result.id] = { l1: result.l1, l2: result.l2 };
  totalBase += result.base;
  totalAll += result.total;
  totalL2 += result.l2.length;
  console.log(
    `${result.id}: 基礎 ${result.base}／合成 ${result.total}／L2 ${result.l2.length}／L3 ${result.total - result.base - result.l2.length}` +
      (result.scanErrors ? `（scan 例外 ${result.scanErrors} 件）` : ""),
  );
}
console.log(
  `合計: L1 ${totalBase}／L2 ${totalL2}／L3 ${totalAll - totalBase - totalL2}／全 ${totalAll}`,
);

if (!measureOnly) {
  const body =
    "// 自動生成（scripts/build-ref-levels.mjs）。手で編集しないこと。\n" +
    "// リファレンス重要度レベル: l1＝基礎カタログ項目名、l2＝高度カタログのうち\n" +
    "// テンプレート・例文で実際に使われている項目名。どちらにも無い高度項目が L3。\n" +
    `export const REF_LEVELS = ${JSON.stringify(perType, null, 1)};\n`;
  writeFileSync(new URL("../js/core/ref-levels-data.js", import.meta.url), body);
  console.log("js/core/ref-levels-data.js を生成しました。");
}
