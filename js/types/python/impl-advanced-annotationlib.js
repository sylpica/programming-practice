/* 高度モード B7 G8：annotationlib モジュール（全14件）。
 * 一次情報：公式ドキュメント 3.15（library/annotationlib）と CPython
 * 本体 Lib/annotationlib.py。
 *
 * 拡張フェーズ3 Y4 の実測裁定（2026-11-20）：annotationlib は 3.14 で追加された
 * モジュールで、モデル対象の CPython 3.12.3 には存在しない（実 CPython 3.12.3 で
 * ModuleNotFoundError を実測）。プラットフォーム事実は 3.12.3 実測値に固定する
 * 既存裁定（統合バッチ38の B6 4件反転と同系）に従い、B7 時点の登録（Format 列挙と
 * ForwardRef の実装を含む）を全て解除し、全14件を未対応に改めた。登録が無いため
 * import 自体が名指しで停止する（エンジンの未登録モジュール扱い）。3.14 以降を
 * モデル対象に切り替える際は、B7 の実装を本ファイルの git 履歴から復元できる。 */
