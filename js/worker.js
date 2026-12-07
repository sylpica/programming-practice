import { getDefinition } from "./types/registry.js";
import { loadAdvanced } from "./core/advanced-loader.js";
import { mergeCatalog } from "./core/catalog.js";

// 統合第1弾: Worker は実行ごとに作り直されるため、メインスレッドで
// 行った高度エンジンの有効化（applyAdvancedEngine）は引き継がれない。
// 実行では、メインスレッドと同じ手順（loadAdvanced →
// mergeCatalog → フック）で Worker 内の定義に対しても有効化してから
// simulate する。有効化に失敗した場合は基礎の挙動のまま実行する
// （黙って高度のふりをしない。カタログ側の失敗表示はメインスレッド
// の coverageNote が担う）。
// 戻り値: 高度データの読み込みに失敗が無く有効化できた場合のみ true。
// 失敗した場合は false を返し、呼び出し側は有効化済みとして記録しない
// （次回実行で再試行する。loadAdvanced 側も failed を含む結果は
// キャッシュしないため、再試行は失敗分だけに効く）。
async function activateAdvanced(definition) {
  const loaded = await loadAdvanced(definition);
  if (!loaded || (loaded.failed && loaded.failed.length)) return false;
  const merged = mergeCatalog(
    {
      reference: definition.reference,
      templates: definition.templates,
      glossary: definition.glossary || [],
    },
    loaded,
  );
  definition.__catalogReference = merged.reference;
  const engineModule = loaded.engineModule;
  if (engineModule && typeof engineModule.applyAdvancedEngine === "function") {
    const hooked = engineModule.applyAdvancedEngine(definition, merged);
    if (hooked && hooked !== definition) {
      if (typeof hooked.scan === "function") definition.scan = hooked.scan;
      if (typeof hooked.simulate === "function")
        definition.simulate = hooked.simulate;
    }
  }
  return true;
}

// FIX-PYTHON-FLOW: Worker はメインスレッド側で再利用される（種類が
// 同じ間は作り直されない）ため、有効化済みのキー（typeId）を覚えて、
// 同じ実行の繰り返しでは有効化をやり直さない。有効化は part 数の多い
// 種別（Python は186ファイル）で数秒かかる一度きりの作業であり、
// 実行のたびに払い直すと実行本体のウォッチドッグ（2,500ms）に
// 達してしまう。キーが変わる実行（種類の切替）ではメインスレッドが
// Worker を作り直すため、ここでの記録は同一 Worker 内の同一キーに
// だけ効く。
// バッチ52: 簡易／高度のモード分岐は廃止し、常に有効化する（単一モード）。
let activatedKey = null;

self.onmessage = async ({ data }) => {
  try {
    const definition = getDefinition(data.typeId);
    const key = data.typeId + "|advanced";
    if (activatedKey !== key) {
      try {
        if (await activateAdvanced(definition)) activatedKey = key;
      } catch {
        // 有効化の失敗は基礎挙動での実行に倒す（理由は上記コメント）。
      }
    }
    // 有効化（読み込み）が終わり、ここからは実行本体だけが残ることを
    // メインスレッドへ知らせる。メインスレッドはこの合図で
    // ウォッチドッグを実行本体用の上限へ切り替える。
    self.postMessage({ id: data.id, phase: "activated" });
    self.postMessage({
      id: data.id,
      result: await definition.simulate(data.code, data.model),
    });
  } catch (e) {
    self.postMessage({
      id: data.id,
      result: { paths: [], error: { line: 1, message: e.message } },
    });
  }
};
