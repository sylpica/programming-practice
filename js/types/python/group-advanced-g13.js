/* 高度モード B7 G13（パス・アドレス等の純粋ロジック系）の集約。
 * コーディネーターが高度エンジンへ組み込む際は、このファイルを
 * import すれば G13 の全モジュールが登録される。
 * X8 以降、pathlib／glob／filecmp の例題と実装は仮想 FS と os 実装
 * （os.stat_result 等）に依存するため impl-advanced-os.js も読み込む。 */
import './impl-advanced-os.js';
import './impl-advanced-ipaddress.js';
import './impl-advanced-pathlib.js';
import './impl-advanced-filecmp.js';
import './impl-advanced-glob.js';
import './impl-advanced-copyreg.js';
import './impl-advanced-secrets.js';
import './impl-advanced-math-integer.js';
import './impl-advanced-string-templatelib.js';
import './impl-advanced-wsgiref-headers.js';
import './impl-advanced-wsgiref-util.js';
