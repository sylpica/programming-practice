// 拡張フェーズ3・ブロックY3：C++ の高度エンジンフック（契約第5章(e)）。
// <cstdio> の意味論拡張（C 側 stdio モデルの再利用）を、エンジン本体へ
// モード分岐を持ち込まずに導入する経路。導入後は単一エンジンの一部と
// なり、実行結果はモードで変わらない（契約第1章）。
// merged は契約上の引数だが現時点では未使用（C 側と同じ）。
import { createCppLibrary } from "./library-advanced.js";

export function applyAdvancedEngine(definition, merged) {
  if (definition && typeof definition.installAdvancedLibrary === "function") {
    definition.installAdvancedLibrary(createCppLibrary);
    return true;
  }
  return false;
}
