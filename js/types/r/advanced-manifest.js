// 高度モード B4：R の高度ファイル構成宣言（契約 第5章(a)）。
// 修正バッチ135（U1／RG-1611）で新設。本ファイルが無い間はローダーの
// 既定構成（DEFAULT_MANIFEST）が適用され、manifest 探査自体が 404＋
// コンソールエラーになっていた。宣言内容は既定構成と等価であり、
// 読み込まれる高度ファイルの集合は新設前と変わらない。
// referenceParts は集約ファイル reference-advanced.js の単一要素とする
// （part1〜part16 と referenceOverrides は同ファイルが静的に集約する）。
// engineFile は null：遅延読み込みするエンジンファイルは無く、
// 高度エンジン拡張は index.js 側から静的に合成される。
export const advancedManifest = {
  referenceParts: ["reference-advanced.js"],
  templatesFile: "templates-advanced.js",
  glossaryFile: "glossary-advanced.js",
  engineFile: null,
};
