/* 高度モード B7 R3 追補：xml パッケージ本体。
 * is_valid_name／is_valid_text は Python 3.15 で追加された関数で、モデル対象の
 * CPython 3.12.3 の xml パッケージには存在しない。収束判定ラウンド第6試行
 * （R7-V）で実 CPython 3.12.3 の不在を実測し、実装を除去して項目を未対応へ
 * 改めた。パッケージ自体は実物どおり import できるよう、関数なしで登録する
 * （旧実装は CPython 3.15 ブランチの Lib/xml/utils.py を移植したものだった）。 */
import { registerStdlibModule } from './stdlib-registry.js';

registerStdlibModule('xml', {
  functions: {},
});
