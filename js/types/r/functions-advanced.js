// 高度モード B4：R 追加組み込み関数の集約（高度差分）。
// r/index.js から import される。本ファイル群は r/index.js を import しない。
// ハンドラ契約は docs/audit/ADV-B4-SPEC.md 第4章。
// 名前一覧（advancedNames）は names-advanced.js の集約を使う。
import { advancedNames } from "./names-advanced.js";
import { builtins as mathBuiltins } from "./functions-advanced-math.js";
import { builtins as charBuiltins } from "./functions-advanced-char.js";
import { builtins as dataBuiltins } from "./functions-advanced-data.js";
import { builtins as mopupBuiltins } from "./functions-advanced-mopup.js";
// B4S（stats／utils 補完）：班別グループ。
import { builtins as statsdistBuiltins } from "./functions-advanced-statsdist.js";
import { builtins as statsdescBuiltins } from "./functions-advanced-statsdesc.js";
import { builtins as statstestBuiltins } from "./functions-advanced-statstest.js";
import { builtins as statsmodelBuiltins } from "./functions-advanced-statsmodel.js";
import { builtins as statstsBuiltins } from "./functions-advanced-statsts.js";
import { builtins as statsmiscBuiltins } from "./functions-advanced-statsmisc.js";
import { builtins as utilsdataBuiltins } from "./functions-advanced-utilsdata.js";
import { builtins as utilsmiscBuiltins } from "./functions-advanced-utilsmisc.js";
// E6（未対応の対応化）：小物関数・整形・数値移植と組み込み定数。
import {
  builtins as e6Builtins,
  e6Constants,
  e6NAConstants,
} from "./functions-advanced-e6.js";
// E9（パッケージ追加）：MASS／KernSmooth／spatial／boot／cluster の純粋計算。
import { builtins as e9Builtins } from "./functions-advanced-e9.js";
// EXP2-X5（行列値モデル＋未項目化パッケージ）：行列・線形代数・色・tools。
import { builtins as e10Builtins } from "./functions-advanced-e10.js";
// EXP3-Y1（リスト／data.frame 値モデル）：QR・複素数・リスト・属性・splines。
import { e11Builtins } from "./functions-advanced-e11.js";

export const advancedBuiltins = new Map([
  ...mathBuiltins,
  ...charBuiltins,
  ...dataBuiltins,
  ...mopupBuiltins,
  ...statsdistBuiltins,
  ...statsdescBuiltins,
  ...statstestBuiltins,
  ...statsmodelBuiltins,
  ...statstsBuiltins,
  ...statsmiscBuiltins,
  ...utilsdataBuiltins,
  ...utilsmiscBuiltins,
  ...e6Builtins,
  ...e9Builtins,
  ...e10Builtins,
  ...e11Builtins,
]);

// E6：裸の名前で解決される組み込み定数（index.js の read フックが使う）。
export const advancedConstants = e6Constants;
export const advancedNAConstants = e6NAConstants;

export { advancedNames };
