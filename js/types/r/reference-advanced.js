// 高度モード B4：R 高度リファレンス項目の集約（高度差分）。
// 項目形式は docs/audit/ADV-B4-SPEC.md 第2章。
// referenceOverrides は基礎項目のステータス上書き（同名はそちらが優先）。
import { referenceAdvanced as part1 } from "./reference-advanced-part1.js";
import { referenceAdvanced as part2 } from "./reference-advanced-part2.js";
// B4S（stats／utils 補完）：part3=分布、part4=記述、part5=検定、part6=モデル、
// part7=時系列、part8=多変量他、part9=utilsデータ、part10=utils一般。
import { referenceAdvanced as part3 } from "./reference-advanced-part3.js";
import { referenceAdvanced as part4 } from "./reference-advanced-part4.js";
import { referenceAdvanced as part5 } from "./reference-advanced-part5.js";
import { referenceAdvanced as part6 } from "./reference-advanced-part6.js";
import { referenceAdvanced as part7 } from "./reference-advanced-part7.js";
import { referenceAdvanced as part8 } from "./reference-advanced-part8.js";
import { referenceAdvanced as part9 } from "./reference-advanced-part9.js";
import { referenceAdvanced as part10 } from "./reference-advanced-part10.js";
// E9（パッケージ追加）：part11 = 同梱パッケージ（MASS 等13パッケージ）。
import { referenceAdvanced as part11 } from "./reference-advanced-part11.js";
// EXP2-X5（E9 後回し12パッケージの項目化）：part12 = Matrix、part13 =
// nlme／survival、part14 = mgcv／lattice／grid、part15 = methods／tcltk、
// part16 = grDevices／tools／graphics／datasets。
import { referenceAdvanced as part12 } from "./reference-advanced-part12.js";
import { referenceAdvanced as part13 } from "./reference-advanced-part13.js";
import { referenceAdvanced as part14 } from "./reference-advanced-part14.js";
import { referenceAdvanced as part15 } from "./reference-advanced-part15.js";
import { referenceAdvanced as part16 } from "./reference-advanced-part16.js";
import { referenceOverrides } from "./reference-advanced-overrides.js";

export const referenceAdvanced = [
  ...part1,
  ...part2,
  ...part3,
  ...part4,
  ...part5,
  ...part6,
  ...part7,
  ...part8,
  ...part9,
  ...part10,
  ...part11,
  ...part12,
  ...part13,
  ...part14,
  ...part15,
  ...part16,
];
export { referenceOverrides };
