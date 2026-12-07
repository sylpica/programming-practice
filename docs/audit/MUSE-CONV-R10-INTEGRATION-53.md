# 修正バッチ53 統合報告書（MUSE-CONV-R10-INTEGRATION-53）

- 実施日：2026-11-23 JST
- 土台：7731043（修正バッチ52 到達状態）
- 対象：収束判定ラウンド第9試行（土台に対する22レーンの全面監査＝角度カタログ全角度を初回から並行実施。監査は Gemini（Agy）ラインが担当し、本試行をもって Gemini の本ライン担当は終了）
- 収束判定：**未収束**。全22レーンが新規の実質的欠陥を報告し（DOCS は記録欠陥4件）、各レーンで是正した。本ラウンドは新規の実質欠陥があったため収束とは判定しない（第9試行）。次は本統合ビルドを対象に収束判定ラウンド第10試行を行う。
- 台帳：RG-851〜RG-872 を新設。累計 **29,523件／872グループ（RG-01〜RG-872）**。

## 1. 統合の概要

各修正レーンは土台のコピー（work/fix53-<lane>/）で作業し、所見を一次情報・実ランタイムで裁定してから修正し、ローカルにコミットした。統合は UI→PYENGINE→JS→VBA→SMALL-PS→CFAM-CC→PYREF-A→CFAM-CS→XFUNC-CFN→XSEM→XFUNC-FX→R→SMALL-REST→XPLAT→PYREF-B→XDATA→IJ→XPARSE→XPATH→CATALOG の順に cherry-pick し、競合は19ファイル55領域で、全て両レーンの意図を照合して調停し、関係レーンの回帰テストの合同実行で検証した。監査報告書は work/conv-r10-evidence/ の22件、修正報告書は work/fix53-evidence/ の20件。

最重要欠陥は BROWSER と XFUNC-FX が独立に確認した **P1**：バッチ52で追加したリファレンスのレベルフィルタ既定（L1）が、基礎カタログを持たず L1＝0 の Power Automate（クラウド）でリファレンス一覧を空にし、かつコード練習側の検索が同じフィルタに連動して検索結果の95.34%（実測）を無言で除外していた。練習画面の検索をレベルフィルタから分離し、0件になる種類では理由と対処を明示する案内を表示するよう是正した（RG-852）。

## 2. レーン別結果（修正件数）

| 群 | レーン | 件数 | 備考 |
|---|---|---|---|
| RG-851 | DOCS | 4 | 記録欠陥4件（全て P3） |
| RG-852 | UI（BROWSER＋STORAGE） | 12 | P1 を含む |
| RG-853 | PYENGINE | 25 | 全件実 CPython 3.12.3 で裏取り |
| RG-854 | JS | 31 | 30家族＋未確認候補1件 |
| RG-855 | VBA | 14 | 未確認候補5件は保持 |
| RG-856 | SMALL-PS | 24 | 保持4件 |
| RG-857 | CFAM-CC | 15 | 14件是正、CC-13 の一部を保持。集計は報告書本文の実件数15件に訂正 |
| RG-858 | PYREF-A | 101 | 11家族＋横展開1件。エンジン乖離3件は統合側で是正 |
| RG-859 | CFAM-CS | 23 | 観察1件（DateTime）は既存観察として登録 |
| RG-860 | XFUNC-CFN | 3 | E8 ピン 44,055 不変 |
| RG-861 | XSEM | 8 | 保持9件 |
| RG-862 | XFUNC-FX | 24 | 観察1件（Value／IsNumeric）は次回監査へ |
| RG-863 | R | 10群 | meanabsdev は実在として是正 |
| RG-864 | SMALL-REST | 34 | 棄却2件、保持4件 |
| RG-865 | XPLAT | 10 | 未確認候補4件は保持 |
| RG-866 | PYREF-B | 25 | B9-01＝バッチ51是正自体の誤りを是正 |
| RG-867 | XDATA | 223 | 11グループ222項目＋横断1群。棄却0 |
| RG-868 | IJ | 12 | 部分棄却1件 |
| RG-869 | XPARSE | 18 | 17件＋UC-XPARSE-4。保持は §4 |
| RG-870 | XPATH | 14 | 棄却・保持0 |
| RG-871 | CATALOG | 10 | 棄却・保持0。AHK Error 項目追加で総数 +1 |
| RG-872 | 統合 | 8 | §3 の裁定・是正・登録・検証 |

## 3. 統合裁定

### 3.1 中央裁定（RG-872）

1. **PYREF-A 申し送りのエンジン乖離3件**：実 CPython 3.12.3 で全件プローブし、全件エンジン側の欠陥と確定して是正した。(a) dataclasses.replace の未知フィールドは TypeError、init=False フィールドは ValueError（impl-advanced-dataclasses.js）。(b) hmac.new／HMAC の digestmod 省略は TypeError（従来は 'md5' へ既定化していた）。(c) email.headerregistry.Group の空 kwargs で display_name が '' になっていた truthiness バグ。回帰テストは tests/muse-fix53-central.test.js に新設した。
2. **名指し停止の再裁定**：カタログに項目がある「モデル対象 CPython 3.12.3 に存在しない名前」（types.CapsuleType／FrameLocalsProxyType／LazyImportType、decimal.IEEEContext）は、CATALOG と PYREF-B が独立に名指し未対応停止へ収束したため、XDATA の AttributeError 化に優先して名指し停止を正とした（RG-849(8) の先例どおり。項目の無い幻の名前は AttributeError のまま）。版数の事実は一次情報で確定した：CapsuleType は 3.13（gh-109599）、フレームローカルプロキシの C 型は 3.13（PEP 667）だが types モジュールへの公開（FrameLocalsProxyType）は 3.15（CPython 3.13 の Lib/types.py に当該名は無い）。
3. **fxPrec の一本化**：XSEM の単一定義が Power-Fx 公式 Precedence.cs と一致することを確認し、XFUNC-FX 側の重複定義ブロックを除去した（裁定コメントをコードに明記）。
4. **%TypedArray.prototype% の維持**：ECMA-262 の独立項目として維持し、XDATA の削除提案を棄却した（JavaScript 総数528は不変）。
5. **誤ピンの是正**：バッチ4時代のテストが固定していた Python 2 形式 `except A, B:` の受理（タプルとして捕捉）は実 CPython では SyntaxError であり、PYENGINE と XPARSE の是正に合わせてピンを是正した。
6. **テストピンの統合追随**：PYREF-A のピン（hashlib／io.open の caution 正本、locale.atoi の出力、クラス直接参照の正規表現）を統合正文へ追随させ、XDATA の XD9-01／02 ピンを再裁定 (2) へ追随させた。
7. **個票 reference-r2.json の同期**：バッチ53で生じた差分24フィールド／22行を実データから再計算して同期し（CATALOG 取り込み後に cloudformation/os の1行、統合終盤の csharp/new 文面是正に伴う1行を追加同期）、fc-ahk2 の A_* 行 sha256 ピンを追随更新した。土台時点で既存のドリフト137フィールド（主に imagej）は本バッチの対象外として不変。
8. **レベル表の再生成と記録**：レベル表を全レーン統合後に正規生成経路で再生成し（L1 1,407／L2 2,498／L3 26,273。CAT-R10-01 の scan 是正 +560 が主因）、台帳・PROGRESS.md・DEVELOPMENT.md を更新し、リポジトリ内角度カタログコピーへスナップショット注記を付した。

### 3.2 レーン間衝突の裁定（統合過程で検出・是正）

統合後のフルスイートで検出したレーン間衝突は、全て一次情報・確定済み対照で裁定した。

- **C のポインタ比較（CFAM-CC-06 × A6）**：CC-06 が入れた「ヌルポインタ定数以外はコンパイルエラー」のガードのうち、NULL 値と数値の等価・関係比較は A6 の確定裁定（gcc 13.3 実走で警告つき具体評価。CONV2-A6-01）が優先するため具体評価へ戻した。CC-06 の本来の是正（ヌルポインタ定数の判定統一）はキャスト・初期化・代入とポインタ実体の等価比較で存続させ、ポインタ実体との比較の名指し文言は A6 の「このポインタ比較・演算は未対応です」へ統一した。CC-06 テストの該当2ケースは具体評価の期待へ是正した。
- **予約名（XPARSE XP-R10-03 × R31-N5／RG-369）**：予約名集合への JS yield／await（非モジュール・非 strict では識別子として合法）と C# 文脈キーワード checked／unchecked／unsafe／stackalloc（識別子として合法）の混入を除外した（script.js と c-family.js の両リスト）。
- **VBA の BOM（XPARSE XP-R10-17 × RG-60）**：エンジン側の確定契約（lex で先頭 BOM を1つだけ除去し、残りの FEFF は名指し）を維持し、XPARSE の単一 BOM 拒否の期待を是正した（2つ目以降の BOM は従来どおり名指しで停止）。python 側の BOM 扱い（XP-11）も同じ形に揃えた。
- **PowerShell の循環ハッシュ表（SMALL-PS × XPLAT-08）**：循環参照を含むハッシュ表の表示が XPLAT-08 の資源境界変換（スタック溢れ→容量文言）に誤分類されていた。根本原因は psFormat の無限再帰であり、祖先集合による循環検出を入れて汎用エラーへ落とす形に是正した（R25-N3 の確定対照を維持。非循環の重複参照は従来どおり完全展開する）。
- **R の複合代入（XPARSE XP-R10-02 × R26-N6）**：実 R 4.3.3 で複合代入自体が構文エラーであるため、構文レベルの停止が正しい。R26-N6 の複合代入ピンは構文拒否＋幻影変数不在の形へ是正した（<−／= 形の名指し拒否は不変）。
- **JS の添字内カンマ式（XPARSE XP-R10-05 × RG-364）**：ECMA-262 の添字は Expression であり、a[0,1] はカンマ式として a[1] に評価されるのが正しい。RG-364 の引数位置の多重添字ピンを評価結果へ是正した。
- **JS の Symbol キー呼び出し（JS-R9-07 × A5-F3）**：計算済みメンバ呼び出しの委譲ブロックが、値として読めない受け手（Math.abs 等）でプロパティ未対応エラーを先に出し、A5 の確定契約（呼び出し全体を名指して停止）を壊していた。受け手の読み取り失敗時は委譲を諦めて末尾の名指しへ落とす形に是正した。
- **R の記述統計ヘルパー（R レーン × B4S ハーネス）**：quantile 等が参照した H.isList は B4S テストハーネスの H 契約に無いため、モジュールの慣行どおりローカル isListV へ是正した（本番 H には存在し実害は無かった）。
- **文面・例題ピンの追随**：一次情報で是正された製品側にピンを追随させた（cpp の型推論表明の言語別精密化、csharp new のユーザ表記（Y-1 ルール）、math の確定計算範囲の虚偽限定の除去、Power Apps 4件の caution 全面具体化、Python os の「実行できる」追記（CAT-R10-08）、G9 期待値表の例題25件（PYREF-B の実引数つき是正。出力は実 CPython 3.12.3 で裏取り）、AHK 対応数 98→99、G7 ステータス分布、R25-N7 の refSearchText 利用箇所 2→3（P1 是正で練習検索が分離されたため））。

## 4. 棄却・保持

### 棄却（一次情報で現行挙動が正しい／提案が誤り）

- UC-SR-01／UC-SR-04（SMALL-REST の未確認候補）：一次情報で現行挙動が正しいと確定し棄却。
- IJ-3(a)（部分棄却）：監査側の期待値（Color.toString の連結結果）は Functions.java の一次情報で誤りと確定し、現行の正しい挙動を維持した。
- XDATA の %TypedArray.prototype% 削除提案：§3.1 (4)。
- XDATA の AttributeError 化（types／decimal の版ゲート名）：§3.1 (2) の再裁定で名指し停止を正とした。
- CFAM-CC-06 の NULL 値比較のコンパイルエラー化：§3.2（A6 の確定裁定が優先）。

### 保持（一次情報で決着せず、捏造修正しない）

- **XP-15 項目5（WDL の中置演算子）**：実 WDL に中置演算子は無いが、製品自身の文書化された式文法と既存テスト（adv-b2-wdl）が固定しており、除去は設計変更のため**利用者判断へ申し送る**。
- UC-XPARSE-1（ImageJ の optSemi／数値分割／予約語／到達不能 break の4点。公式 Interpreter.java／Tokenizer.java との照合待ち）、UC-XPARSE-2（cmd の rem／:: の未閉クォート、set /a の末尾カンマ。実 cmd.exe での実測待ち）、UC-XPARSE-3（AHK v2／Power Fx の非 ASCII 空白）。
- WDL の and／or／if の評価厳密性（従来からの保持）、WDL equals の大文字小文字、isFloat('NaN'／'Infinity')、Power Fx の `"5" + 3`（モデル範囲の停止を維持）と UniChar(0)。
- cmd の pushd 表示順、CMD-31／38、MAX_PATH（実 Windows 実測待ち）。
- VBA の未確認候補 U-VBA-01〜05 と Variant 保持時の Date 形状（記録済みモデル境界）。
- PYENGINE のモデル境界（RegexFlag の整数モデル、typing.IO の表示、**kw の挿入順、pathlib.Path kwargs の正直な停止）。
- CFAM-CC-13（mbsrtowcs／wcsrtombs の const T** 形）。
- XPLAT の未確認候補4件（AHK の非 ASCII 空白、cmd の行頭非 ASCII 空白、Power Fx の式中 BOM、WDL の \n／\r 非対称）。
- SMALL-REST の UC-SR-06／08／09／10。
- XDATA の保持3件（擬似言語 ÷ の文面は学習者向け説明として維持、tostringlist の未検証維持、inventoryNames の %TypedArray.prototype.constructor は CATALOG 管轄として未着手）。
- JS の記録残件 JS-R9-05（読み側の内部表現の可視性）、JS-R9-21（表示形のみの差異）。
- CFN の残件（DeviceFarm の未検証6件、レジストリのみに存在する Tag 2件）。
- STORAGE の観察（単一スロット復旧キー、空ファイルの「1行」表示）。
- R の長さ0ベクトルの型情報喪失の境界。
- 観察：CFAM-CS の new DateTime(2024,1,2) が未初期化のままになる挙動（土台にも存在）、XFUNC-FX の Value("$ 12.34")＝12.34 と IsNumeric("$ 12.34")＝false の不整合。いずれも次回監査への観察として登録する。

### DOCS 申し送りへの対応

- バッチ52報告書 §3.2／RG-850(5) の削除テスト内訳の文言：記録の軽微な表現として現状を維持し、本報告書にその旨を明記する（数値自体は RG-850 と報告書52で一致済み）。
- C-11 の常設スクリプト化：本バッチでは DOCS §1.5 の手順で独立再実行して検証した（§5）。常設スクリプトの追加は次回以降の検討事項として記録する。

## 5. ゲート結果

- テスト：`npm test`（node --test tests/*.test.js）UTC／JST の両TZで **9,988件／pass 9,987／fail 0／skip 1**。
- native-audit：`python3 tests/native-audit.py`（PATH に ~/dotnet、stdin 閉鎖）**all_passed**。
- precache：`node scripts/precache.mjs --check` **OK**（最終ファイル変更後に再生成）。
- F-02 再集計：**総数 30,178／対応 11,884／未対応 18,062／未検証 232**。バッチ52からの変動は総数 +1（CATALOG の AHK Error 項目追加）、対応 +4（C++ +4、ImageJ +1、AHK +1、Python −2）、未対応 −3 で全て説明できる。種別別：cpp {4948, 1235, 3713, 0}、python {11125, 4913, 6012, 200}、javascript 総数528、autohotkey 総数432／対応125、imagej 対応517。
- レベル表：**L1 1,407／L2 2,498／L3 26,273／合計 30,178**（再生成バイト一致と実行時導出の一致を確認）。
- E8 列挙ピン：**44,055**（スイート内で確認）。
- C-11 哨兵オラクル：DOCS §1.5 の手順で独立再実行し、**res_notreal 19件が基準集合と完全一致**（新規の存在捏造0）。res_real は 1,457（是正により実在名が新たに解決可能になった +7）、stop_real 333、stop_notreal 660、skip 7（ハイフンを含む hashlib 名で不変）。照合対象は登録名 7,563件、カタログ外の実在検証 2,476件。
- 個票：同期対象行の差分0を再検出（土台時点の既存ドリフト137フィールドは対象外として不変）。

## 6. 次の工程

本統合ビルドを対象に収束判定ラウンド第10試行（角度カタログ全件）を実施し、新規の実質欠陥ゼロを確認した後に最終配信する。XP-15 項目5（WDL の中置演算子の除去可否）は設計変更のため、利用者の判断を仰ぐ。
