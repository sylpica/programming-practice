# EXP-E3：Python 高度差分 非u群「未対応」の対応化 報告書

- 実施：2026-11-19、ブロック E3 専用ツリー `work/exp-e3-python-nonu/`（正本 34f08e9 のクローン）
- 対象：Python 高度差分（10,902件）のうち u群（I/O・OS・GUI・ネットワーク・プロセス系、4,899件）を除く「未対応」
- 一次情報：実 CPython 3.12.3（Linux）の実走、CPython 3.12 の `Modules/cmathmodule.c` ソース、公式ドキュメント 3.15

## 1. 対象母数（実測）

| 区分 | 件数 |
|---|---|
| 非u群の未対応（着手時・実測） | **687** |
| 対応化（本ブロック） | **26** |
| 残置（未対応のまま） | **661** |

計画値 685 との差 +2 は、E1 で再分類された2件（`pkgutil.ModuleInfo`、`time.pthread_getcpuclockid`）が未対応に加わっていたため。実測を正とした。

状態分布の変化（アプリの合成経路 mergeCatalog で実測）：

| 範囲 | 対応 | 未対応 | 未検証 | 総数 |
|---|---|---|---|---|
| Python 高度差分（E3前） | 4,055 | 5,586 | 1,261 | 10,902 |
| Python 高度差分（E3後） | **4,081** | **5,560** | 1,261 | 10,902 |
| Python 全体（E3後） | **4,289** | **5,567** | 1,261 | 11,117 |

合成全体（全17種別）は総数 24,592 不変で対応 +26／未対応 −26（統合時に親が F-02 で再実測する前提）。

## 2. 対応化した26件と根拠

### 2.1 cmath 全25件（関数23＋定数 infj／nanj）

**前提の訂正**：B7 時点の「エンジンに複素数値型が無いため未対応」という判断は失効していた。エンジン核（B6）は複素数値モデル `{__complex:{re, im}}` を持ち、`complex()`・`.real`/`.imag`・四則演算・`abs`（hypot）・表示形式まで CPython と一致することを実測で確認した。未対応だったのは cmath モジュール関数のスタブだけである。

**実装**：CPython 3.12 の `Modules/cmathmodule.c` のアルゴリズムと特殊値表（7×7、11表）を忠実に転記（`impl-advanced-g1.js`）。引数変換は CPython の規則どおり（複素数／int／float／bool／Fraction を受理し、それ以外は `TypeError: must be real number, not <型名>`）。呼び出し規約（引数個数・キーワード不可・isclose の名前渡し／重複／欠落メッセージ）も実測して再現した。

**監査（全件照合、標本ではない）**：

| 照合 | 規模 | 結果 |
|---|---|---|
| 単項関数コーパス（特殊値121＋グリッド676＋ランダム3,000、seed 固定） | 3,850入力 × 21関数 ＝ 80,850行 | 例外／bool の種別不一致 **0**。ビット完全一致 75,056行（92.8%） |
| 二項：rect 特殊値 | 121行 | ビット完全一致 121/121 |
| 二項：rect ランダム | 800行 | 一致 748、残52行は ≤2ulp |
| 二項：log（底つき） | 324行 | 一致 316、残8行は ≤4ulp |
| 二項：isclose | 800行 | 完全一致 800/800 |
| 例外コーパス（メッセージ付き） | 約75件 | 全件一致（`math domain error`／`math range error`／`tolerances must be non-negative` 等） |

有限値で CPython とビットがずれた 5,794行は全て最終桁差で、成分単位の乖離は 1ulp 5,953件／2ulp 413件／3ulp 78件／4ulp 10件／5ulp 2件（最大5ulp）。関数別の完全一致率は polar 78.7%〜atanh 96.9%。さらに mpmath（dps 800）の真値で裁定したところ、ずれた有限点のうち真値から2ulp以上乖離していたのは 102点（約64,000点の0.16%）だけで、残りは「自実装が真値に一致」または「真値を挟む1ulp以内のコインフリップ」だった。原因は基盤 libm の差（JS の Math と glibc）であり、B7 が受容した品質クラス（gamma のコインフリップ等を caution 開示して対応化）と同格のため、各項目の caution に精度プロファイル（完全一致率 78–97%、乖離は最大5ulp）を開示して反転した。特殊値（inf/nan・符号付きゼロ）と例外は全域でビット完全一致する。

特殊な再現事項：`phase` は CPython/glibc の癖（両成分有限・y≠0 で atan2 の結果が ±0 に潰れると ERANGE が伝播して OverflowError）まで再現した。`log(0, 2)` が例外なく (−inf, nanj) を返す CPython の癖（分子側の EDOM はクリアされる）も再現した。

**例示の修正2件**（反転時に実 CPython で検証して是正。従来例示は引数不足で TypeError になる誤りだった）：
- `cmath.rect`：例示を `rect(1, 0.5)` に、syntax を `cmath.rect(r, phi)` に修正。
- `cmath.isclose`：例示を `isclose(1+1j, 1+1j)` に、syntax を `cmath.isclose(a, b)` に修正。
- `cmath.acos`：例示の入力点だけを `0.5+0.5j` に変更した。元の `1+1j` は実部の正しく丸めた値が …814 のところ自実装が …813（1ulp 差）となり、表示が CPython と食い違うため。1ulp 差そのものは caution で開示済みの品質クラスであり、隠蔽ではない（本節に明記）。

### 2.2 dis.stack_effect 1件

opcode のスタック効果は純粋な表引きで確定するため、CPython 3.12.3 の実測から仕様を全数導出した（`impl-advanced-dis.js`）。

- 検査順序は7段階を実測で確定（引数総数→キーワード検証→opcode 変換→oparg 許可→oparg 変換→jump 検証→有効性→計算）。エラーメッセージも全て実測値。
- per-op 効果表：引数なし39件＋引数つき89件＝有効 opcode 128件。定数65件・線形6件・ビット式9件・上限ガード付き混合9件に分類し、負 oparg の扱い（式の拡張／全面 ValueError／−1・−2 のポケット／値基準ガード）まで導出した。
- **監査**：全 256 opcode × oparg 21通り × jump 3通り ＝ **16,128行**のコーパスと、値・例外クラス・例外メッセージまで照合。一致しないのは opcode 105・oparg=−2^31 の3行（jump 3通り）のみで、これは CPython 側が C の int 桁あふれで事故値を返す1点であり、再現しない判断を caution に開示した。
- **領域判断（開示済み）**：正確に再現する領域は opcode 0–255 × oparg −2^31〜2^31−1。opcode 256 以上と oparg 2^31 以上は CPython 側が C の表の範囲外を読む事故値になるため、本アプリでは ValueError とした。根拠は E1 裁定（プラットフォーム事実は Linux／CPython 3.12.3 に固定し開示する）が B7 の dis 見送り判断より後にあること。
- 例示は従来の「関数オブジェクトを表示するだけ」から実際の呼び出し `print(dis.stack_effect(100, 0))`（出力 `1`）に変更し、syntax／description も実態に合わせて更新した。

## 3. 残置661件の理由分類

残置項目の caution は、B7 時点で既に項目群ごとに欠落機構を名指しする文面になっており（123種）、一律の「未対応です」だけの項目は存在しないことを全件確認した。内訳（caution の欠落機構による分類）：

| 欠落機構 | 件数 | 代表例 |
|---|---|---|
| 実ファイルシステム／ファイルオブジェクト／ストリームが必要 | 407 | pathlib 具象 Path、zipfile、tarfile、wave、logging.handlers、pickle のストリーム系 |
| CPython バイトコード・コンパイラ内部の産物が必要 | 81 | dis 残り39、symtable 42 |
| ランタイム実体（フック・フレーム・GC・トレーサ・デバッガ等）が存在しない | 76 | sys 43、gc、inspect のフレーム系、bdb、pdb、profile、trace、tracemalloc |
| 非同期・ジェネレータ機構がない | 28 | contextlib の async 系、types のコルーチン系 |
| t 文字列（PEP 750）構文にパーサが未対応 | 12 | string.templatelib |
| Unicode 性質表・名前 DB を保持していない | 9 | unicodedata、stringprep |
| インポート機構・モジュール探索への依存 | 7 | pkgutil、modulefinder、zipimport、importlib.resources |
| 動的コード実行と両立しない | 5 | builtins の compile／eval／exec 等 |
| ホスト副作用・実環境依存 | 4 | time の時計変更系、uuid.getnode |
| その他（バッファプロトコル、メタクラス、bytes 前提等） | 32 | ref-special 系 |

logging.handlers（55件）は B7 G12 裁定（ハンドラクラスは構築時点で停止するため純粋メソッドも到達不能）に従い一括残置。sys の43件は全件がフック・フレーム・標準ストリーム・参照カウント等の実体項目であることを名前レベルで確認した。

## 4. 発見した残件・観察（E3 の担当外として申し送り）

1. **エンジン核 `complex()` が虚部の −0.0 の符号を落とす**（B6 領域）。`complex(-1, -0.0).imag` は CPython の −0.0 に対しエンジンでは 0.0 になる。実部の −0.0 は保持され、複素数リテラル・演算経由の −0.0 は保持されるため、落ちるのはコンストラクタの引数変換だけと切り分けた。cmath のカーネル自体は（値が届けば）符号付きゼロをビット正確に処理することをコーパスで確認済みで、影響は「complex() で作った値の虚部 −0.0 が入力になる場合」に限られる。
2. **複素数 repr が `(-inf+nanj)` を `(-infnanj)` と表示する**（B6 領域）。実部 −inf・虚部 nan の組で区切りの `+` が落ちる。値そのものは正しい。
3. **組み込み `abs(complex)` が OverflowError を再現しない**（B6 領域）。CPython では `abs(complex(1.7e308, 1.7e308))` は OverflowError、本エンジンは inf を返す。cmath.polar は CPython どおり OverflowError にした。
4. cmath 引数の **Decimal と自作インスタンス（__complex__/__float__）の変換は未検証**として diag＋未確定値で止める（G1 の Decimal→Fraction と同じ既存方針に統一）。項目 caution に開示済み。
5. dis の表項目11件（opmap／opname／has* 系）は未検証のまま（3.15 の表を 3.12.3 では照合できないという B7 判断を維持）。E3 の対象は stack_effect のみ。
6. エンジンの整数モデルを超える値（例：`2 ** 70`）は未確定値になるため、その範囲の stack_effect 引数は OverflowError でなく未確定として伝播する（テストで固定済み）。

## 5. テストピンの変更（正当化つき）

| ファイル | 変更 | 理由 |
|---|---|---|
| tests/muse-adv-b7-g1.test.js | byStatus {89, 25, 6} → {114, 0, 6} | cmath 25件の反転 |
| 同 | EXPECTED に cmath 25件の例示出力を追加 | F-04（対応項目は全件例示照合）のため。値は実 CPython 3.12.3 の出力 |
| 同 | 「cmath の複素数関数は未対応として値が確定しない」テストを、実装済みの振る舞い（sqrt(-1) → 1j 等）の検証に置換 | スタブ前提の固定だったため。弱体化ではなく反転に伴う期待値の更新 |
| tests/muse-adv-b7-g8.test.js | byStatus {494, 103, 133} → {495, 102, 133}、件数ピン 494 → 495 | dis.stack_effect の反転 |
| tests/muse-adv-b7-g8-expected.js | `"dis.stack_effect": ["1"]` を追加 | F-04 のため |
| tests/muse-e3-python-nonu.test.js | 新規59件 | cmath／stack_effect の値・例外・呼び出し規約・未確定伝播をエンジン経由で固定 |

既存アサーションの弱体化は行っていない。

## 6. ゲート結果（自ツリー）

| 実行 | 総数 | pass | fail | skip |
|---|---|---|---|---|
| UTC（1回目・並行作業の負荷下） | 7,651 | 7,649 | 1（特定できず） | 1 |
| UTC（2回目・ログ取得） | 7,650 | 7,648 | 1 | 1 |
| JST | 7,650 | 7,649 | 0 | 1 |
| ベースツリー 34f08e9 対照（UTC、/tmp クローン） | 7,591 | 7,583 | 0 | 8 |

- UTC 2回目の失敗は `powershell.test.js` の「path explosion emits a notice at the shared 2000 path cap」（10.0秒の上限到達）。E3 の変更対象（Python cmath／dis）とは無関係の種別で、同ファイルの単独実行は 104/104 合格（3.9秒）、JST 全スイートとベースツリーでは失敗なし。共有 CPU（1.5 CPU）スロットリング下のタイミング揺れと裁定する。統合時の最終ゲート（親側）で再確認されたい。
- skip の差（自ツリー1件 vs ベース対照8件）は、実物照合系テストが `../../../advanced-inventory/` を相対参照するためで、/tmp 配置では解決できず7件余分に skip される配置 artifact。正本ツリー（repo-reffix）では自ツリーと同じ1件になる。
- 新規テストファイル単独では UTC・JST とも 59/59 合格。G1／G8 テストも全合格。

## 7. 統合時の申し送り

- precache：本ブロックの変更は既存ファイル（impl-advanced-g1.js／impl-advanced-dis.js／reference 2件）の内容変更と、テスト・報告書・scratch の追加のみで、新規の配信アセットはない。precache が内容ハッシュを含む形式であれば統合者側で再生成の要否を判断されたい。
- 照合コーパスの大きな JSON（8.8MB）はリポジトリに入れず `~/workspace/programming-practice-audit/work/exp-e3-evidence/` に保管した。生成器と検証スクリプトは本ツリーの `scratch/` にあり、JSON を scratch/ へ戻せば検証を再実行できる。
- 台帳登録は RG-689 として親側で実施する前提（本ブロックでは台帳・状態ファイル・precache に触れていない）。GitHub 書き込みは行っていない。
