# 収束判定ラウンド第6試行 統合報告書（修正バッチ49）

土台：584332a（修正バッチ48）。対象：収束判定ラウンド第6試行の16レーン（角度カタログ全角度を初回から並行実施する全面監査。各レーン報告書は docs/audit/CONV-R7-<LANE>.md）。台帳登録は RG-787〜RG-803（累計 28,532件／803グループ）。

## 取り込み構成

コミット済み13レーンを DOCS→XDATA→XPLAT→BROWSER→STORAGE→XPATH→CATALOG→VBA-IJ→CFAM→PY-REF→PY-ENGINE→XPARSE→XFUNC の順で cherry-pick し、未コミット3レーン（XSEM／R-JS／SMALL、EPERM 期の成果物）はツリーからファイルを取り込んで各1コミットにした（計16コミット）。競合は次の2件のみだった。

- js/core/script.js（R-JS の A／B 是正 × SMALL の AHK 是正）：SMALL 側が R-JS 是正を含む作業ツリーを持っていたため3方向マージ（git merge-file）で併合し、両レーンの合同テスト66件で検証した。
- js/types/python/impl-advanced-vfs.js（PY-REF Fix C × CATALOG の peek 是正）：調停して解決した（裁定4）。

PY-ENGINE レーンは前任が無言停止したため、フィニッシャーが部分作業を実 CPython 3.12.3 で全件再実測して検証のうえ採用し、引き継ぎ裁定 (a)(b)(c) と追加欠陥（例外値への属性代入・削除）を是正してコミットした（98f8177）。統合側は engine.js の blob 内容（326行の適用差分がレーン差分と一致すること）を検証した。

## 裁定リストの結論

1. **AHK `??=` の実在裁定（最優先）→ 実在しない。SMALL の撤回が正しい。** 統合側が AutoHotkey v2 公式ドキュメントを直接取得して照合した：Variables.htm の代入演算子一覧（`:= += -= *= /= //= .= |= &= ^= >>= <<= >>>=`）に `??=` は無く、同ページ全文でも出現0件、ChangeLog.htm 全文でも出現0件だった。`??` 自体は同ページに "or-maybe" として実在し、「left operand (which must be a variable)」と明記されている（SMALL 是正(2) の根拠と一致）。XSEM の反対読解はバッチ48で実装されたアプリ自身の挙動のプローブに基づいており一次情報に劣後する。CATALOG のスポット観測も同様。到達状態は SMALL の是正どおり（prescan の名前指し停止）。バッチ48裁定 (D) の記録は、本報告書の (D) 節・台帳 RG-785・RG-786 へ訂正注記を追記して訂正した。
2. **DOCS 記録2件**：(a) 台帳基礎部 RG-01〜115 の累計 ±1（申告 28,452 vs 項目レベル再導出 28,453）は、DOCS 報告書 §6 の証拠（RG-116 以降の全区間は申告どおり閉じ、−1 は基礎部の定数として伝播）のとおり帰属を確定できないため、捏造せず未解決の ±1 として台帳 RG-787 に記録した。累計は申告ベースで算術を閉じる（本バッチの累計 28,532件は申告ベース。底上げ再導出では 28,533件）。(b) README の参照先は是正した（基礎カタログ分は REQUIREMENTS.md、合成 30,177件の内訳は PROGRESS.md と各統合報告書、と明記）。
3. **XDATA 文面是正**：ImageJ 高度リファレンスの caution 18件とテンプレート ij-adv-3 の intro を、モデルFS前提の正しい文面へ統合側で是正した（File.length はテキスト項目のみ UTF-8 バイト数を返し、それ以外は未確定になる実装に合わせて範囲を正確に記述）。reference-r2.json に当該18件は含まれないことを確認した（File.open／File.append の汎用文面のみで sha256 同期は不要）。文面のみで F-02 への影響はない。第5試行 XDATA の「項目側も未対応表示で一致」という裁定が誤りだった旨は台帳 RG-788 に記録した。
4. **peek 調停**：最終状態を「tempfile.SpooledTemporaryFile.peek は全表面（クラス参照・インスタンス参照のロールオーバー前後・呼び出し・hasattr）で解決しない」に統一した。メソッド表（impl-advanced-builtin-methods.js）には登録せず（CATALOG 側）、読み取りは attrs の送出ゲッター（impl-advanced-vfs.js）が AttributeError を送出する（PY-REF 側）。統合ツリーで全表面プローブ9件を実 CPython 3.12.3 と突合し全件一致を確認した。両レーンの回帰テスト（muse-conv-r7-pyref／muse-conv-r6-pyref／conv-r7-catalog、計39件）は調停状態で全合格した。対照の io.BufferedReader.peek は従来どおり解決する。
5. **minidom 参照表面の観察（CATALOG §8）→ 台帳残件として理由つきで保持。** 共有エンジンの参照時種別ゲートの新設は Element の正当なメソッド登録に触れる広域変更であり、呼び出し面は実物一致している。バッチ47裁定で許容された残存の参照面精密化として、台帳 RG-803 に裁定材料とともに記録した（当該属性は Element の正当なインスタンスでは実在し、登録自体に正当な対象がある）。
6. **O-3 結合確認（必須）→ 実測で成立を確認。** 統合ツリーで、use-before-global（`x=1` の後に `global x`）と assign-before-global はいずれも SyntaxError（実 CPython の "used prior to global declaration"／"assigned to before global declaration" に対応する文面）になり、引数と global の競合も SyntaxError、import 先行＋global 宣言の正面ケースは実物と同じ出力（2｜3）になった。PY-ENGINE 是正 (c)（宣言名の実行前登録）と XPARSE の validateScopeDecls の結合が機能している。
7. **PY-REF 申し送り**：re.RegexFlag の IntFlag 化は re エンジン全体への波及リスクが高く、機能的意味論と項目例題は現行で一致するため実施せず次期バッチの候補として台帳に記録した。arity 例外型忠実度65件はゼロ引数誤用時に限る観察として記録するに留めた。typing.NamedTuple のクラス構文と typing.IO／TextIO／BinaryIO のゼロ引数構築はエンジンのクラス機構の領域の残件として記録した（いずれも正直な停止）。typing.Generic 基底は PY-ENGINE 是正 (b) で実装済みのため、PY-ENGINE 観察 O-D（項目文面の陳腐化）は統合側で是正した：impl-advanced-typing.js の Generic 登録の理由文を「Generic 自体の直接生成（Generic()／Generic[T]()）は再現できない。ジェネリッククラスの基底としての利用・添字・パラメータ化したクラスの生成は対応済み」へ更新し（登録自体は直接生成が未確定に倒れる現行の扱いを維持）、統合ツリーのプローブで print(typing.Generic)／Generic[T]／class Box(Generic[T])／Box[int]／Box[int](42)／パラメータ化されていない Generic の継承の TypeError が全て実物と一致することを確認した。カタログ項目（reference-advanced-typing.js）の文面に陳腐化は無かった。
8. **CFAM 台帳申し送り**：DateTime.IsLeapYear は項目が無く未知名で停止する。項目追加は拡張判断のため、台帳 RG-796 に申し送りとして記録するに留め、追加はしない。
9. **VBA-IJ 観察**：AscW／ChrW がカタログ自体に無い件を、被覆範囲の事項として台帳 RG-795 に範囲注記した。
10. **blob 完全性検証**：EPERM 期の全コミットについて、取り込んだ全ファイルの blob をレーン側コミットと突合した。コミット済み13レーンは全ファイルがバイト一致（CATALOG の impl-advanced-vfs.js と PY-ENGINE／XPARSE の engine.js は調停・併合の内容で検証し、適用差分の内容一致を確認）。未コミット3レーンはファイル一覧が各報告書と一致し、script.js を除く全ファイルがツリーとバイト一致、script.js は3方向マージの内容（両レーンの変更マーカー＋合同テスト66件）で検証した。空 blob は全レーンで0件だった（XPATH の前例は再発なし）。
11. **PY-ENGINE 観察 O-A〜O-C** を台帳 RG-799 に記録した（O-A __slots__ 意味論の未モデル化、O-B ネイティブ値への属性代入の attrsBag 簡略化、O-C object.__delattr__ の一律未対応停止。いずれも土台以前からの既存事象で、未是正であることを明記）。O-D は裁定7で是正した。
12. **記録**：台帳へ RG-787〜RG-803 を登録した。PROGRESS.md／DEVELOPMENT.md にバッチ49節を追加した。PRG-5 ピンは 49 へ追随させた（下記の期待値是正を参照）。

## テスト期待値の是正（いずれも一次情報＋実測の証拠があり、弱体化ではない）

統合後の初回スイートで5件の失敗が出た。内訳は DEV-H1（DEVELOPMENT.md の RG 範囲の追随漏れで、本統合の記録更新で解消）と、次の4件の「是正済みの正しい到達状態に追随していない期待値」だった。各レーンは自レーンの是正しか見ていないため、他レーンの是正で陳腐化した期待値が残ったものである。

- tests/conv-r7-xsem.test.js の AHK 3件：(i) `??` 非変数左辺の期待（未定義の名前エラー → SMALL 是正(2) の名前指し構文エラー）、(ii) `??=` の期待（バッチ48の実装どおり代入 → 裁定1の prescan 名前指し停止）、(iii) Mod 符号の期待（除数符号 → 公式ドキュメントの被除数符号）。いずれもテスト内に証拠コメントを残して是正した。なお XSEM レーン自身の判定（??／??= は公式と一致）は裁定1で置き換えた。
- tests/muse-conv-r7-pyref.test.js の Generic 裁定テスト：基底使用の期待（TypeError で停止 → PY-ENGINE 是正 (b) で実装済みのためクラス定義が成立）。申し送り時点の状態を固定していた期待値を、統合後の到達状態へ証拠コメントつきで追随させた。
- tests/muse-fix-batch9-docs.test.js の PRG-5 ピン：最後の現在の状態 bullet のバッチ番号を 47 → 49 へ追随させた（数値列のピンは基礎側の実測のままで変更なし）。なおバッチ48の統合ではこのピンが 47 のままだったが、バッチ48 bullet が差分記述の中で「修正バッチ47時点」に言及していたため部分文字列の一致で偶然合格していた。本バッチで正規に追随させた。

## F-02 再実測

統合後の合成リファレンスは総数 **30,177件**（対応 **11,878**／未対応 **18,067**／未検証 **232**、その他0、merge problems 0、load failed 0）で、予測と完全一致した。バッチ48からの差分（対応 −15／未対応 +15）は PY-REF の版ゲート家族15件の反転で全て説明できる。Python 分は 11,125＝対応 4,914／未対応 6,011／未検証 200（予測どおり）。ImageJ は 566＝516／48／2 で不変（裁定3は文面のみ）。

## ゲート結果（全て統合ツリーで実走）

- 全体テスト `npm test`：**UTC＝tests 9,050／pass 9,049／fail 0／skipped 1**、**JST（Asia/Tokyo）＝tests 9,050／pass 9,049／fail 0／skipped 1**。skip 1 は従来どおり adv-b4-r-data2 の物理照合（RG-684）。
- native-audit：**all_passed: true**（checks 356、C# ネイティブ実行 59/59、C/C++ の stdout はシミュレータと一致、python_execution 217）。
- precache：再生成し `--check` 合格。

## 収束判定

本ラウンド（第6試行）は12レーンで新規の実質欠陥があったため、**収束とは判定しない**。次は本統合ビルド（修正バッチ49）を対象に収束判定ラウンド第7試行を行い、新規の実質欠陥ゼロを確認した後に最終配信する。二重監査の収束は未宣言。

GitHub 書き込みコール数：0件（本統合はローカルのみ）。
