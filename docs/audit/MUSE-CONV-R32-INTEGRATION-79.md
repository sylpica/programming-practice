# 修正バッチ79 統合報告書（集中ラウンド F4 の是正）

- 位置づけ：集中ラウンド F4（MUSE-CONV-R32-FOCUS-F4）で確定した固有欠陥34件の是正バッチ。収束判定は行わない（判定は最終の全角度ラウンドの専管）。
- 土台：正本ツリー repo-reffix、HEAD 345c4cb（バッチ78統合済み）。
- 入力：F4 統合報告書（§0〜§8）、証跡 work/focus-f4-evidence/（レーン別報告13件）、台帳 RG-1145〜RG-1155（累計 30,779件／1,155グループ）。新規登録は RG-1156 から。
- 運用（ユーザー決定 2026-11-28、バッチ77から適用）：検証過程で新たに見つかった割当範囲外の残差は本バッチでは直さず、§6 に「次ラウンド（F5）送り」として記録する。例外は (a) 本バッチの是正が宣言範囲内で再発した回帰、(b) P1級の欠陥、の2つのみ（統括が裁定し根拠を明記）。RG-1107／1108 の行列セルは割当範囲そのものであり、行列内で落ちるセルは割当内の是正として扱う。

## チェックポイント

- **CP0（開始時点検・裁定）**：F4 報告書 §0〜§8 と全13レーン報告を統括が熟読した。是正範囲は F4 の固有欠陥34件（P1 0／P2 10／P3 24。家族別：PYENGINE-HASH 8、XSEM 8群、CFAM-CS 6、PYENGINE-TYPE 4、XFUNC-CFN 3、XPARSE-B 3、XFUNC-FX 1、R-MATCHARG 1）。F4 統括の申し送り3論点への裁定は次のとおり。
  - **論点1（F4-TYPE-01 の是正範囲）：typing 側にも Callable 検証を接続する。** 理由：(a) 実 CPython 3.12.3 は typing.Callable と collections.abc.Callable で同一の受理形（タプル先頭形・単独引数簡約形・Concatenate 非リスト形）を持つことが F4 レーンの実測で確定している。(b) F3-01／RG-1145 の是正趣旨は「正当な Callable 形の虚偽拒否の解消」であり、abc 側のみの接続は import 元で受理が変わるアプリ内非対称を残す。(c) 実装は abc 側の検証ロジックを共有化して typing 側からも呼ぶ形とし、二重実装による乖離を防ぐ。非リスト形（`[int, str]` 等）の拒否は typing 側でも実物どおり維持する。
  - **論点2（XSEM の共通根）：従来 cast 格納経路を共通根として是正する。** List indexer セッターの格納経路が数値前提の cast を通すため、送り(1) 非数値の正当値（string／bool）の虚偽拒否、送り(2) double／float の小数部切捨て、検証由来格子(3) uint／ushort／decimal の正当値の虚偽停止が同根で発生している。格納経路側で「要素型に応じた正規の変換規則（実 csc の暗黙変換規則どおり受理して値を保存し、変換不能は正しいエラーコードで停止）」へ統一する。Dictionary 値セッター・配列要素セッターの格子は別表面だが、同じ変換規則を共有できる範囲は共有する。
  - **論点3（CFAM-CS 送り(3)）：是正し、fix63 の汎用停止ピン2セルを CS1501 へ追随する。** 根拠は F4 レーンの実 csc 8.0.428 直接実測（M01 `d.First().Key.Substring(1, 2, 3)`／M02 foreach `kv.Key.Substring(1, 2, 3)`／M03 添字レシーバ、全形 CS1501）。メンバー式・添字式レシーバの string 照合を呼び出し連鎖形と同一経路へ接続し、N1（型不正形の誤受理：Trim(1)／ToUpper(1)／Split(',',1,2) の素通り）も同一機構として一体で是正する。ピン変更はこの実測根拠に基づくもののみ。
  - **付随裁定（PYENGINE-HASH-08）**：同一 pick の `hash()` 等値の過少確定は、PYENGINE-HASH レーンが「候補」としたが、F4 統括 §1 が固有34件に算入し G-05 も同一機構の欠陥群（§1-03）に束ねたため、本バッチでは欠陥として是正する（同一要素の同一性から hash 等値は確定可能であり、計数 n=2 も実 CPython と一致させる）。
  - 実装レーンは機構単位で9件（pyhash-count／pyhash-func／pytype／cfn／xsem／cfam-cs／xparse-b／fx-parser／r-matcharg）に分割し、各レーンに作業コピー（work/fix79/work-*/repo、土台 345c4cb）を配布する。全レーンに第37号の提出前自己検査と、範囲外残差は直さず報告する新運用を明記した。
- **CP1（実装レーン完了）**：9レーン全件が報告書ファイルの着地をもって完了し、統括が全コピーの diff を実物確認した（製品変更は各レーンの宣言どおりのファイルのみ。CFAM-CS コピーのデバッグ用ファイル tests/dbg3.test.js は統合対象外として除外）。自己検査の自己検出是正は全レーン合計で実施され、各レーンの自家族テスト群は全 pass。XSEM は F4 の118形プローブで是正前 50／118 一致→是正後 114／118 一致（残差4件は範囲外の保持・帰属差のみ）を確認した。CFAM-CS の是正は統括指定の c-family.js でなく advanced-engine.js 側（呼び出し側でなく照合本体側）が正しい所在であり、レーンの判断を統括が妥当と確認した。
- **CP2（統合完了）**：家族単位コミット9本で直列統合した（8ccd0cb PYHASH-COUNT／b8de8f8 PYHASH-FUNC／ec79755 PYTYPE／d0b858c CFN／5fdb3f6 XSEM／271dab6 XPARSE-B／31da122 CFAM-CS／741fa6a XFUNC-FX／5f5e4b0 R-MATCHARG）。engine.js（Python）は4レーン、advanced-engine.js（C#）は3レーンの diff が重なったが、全てハンク競合なく適用でき、統合ツリーで家族テスト群＋隣接家族の新規テストを都度実行して全 pass を確認した。PYTYPE の共有モジュール js/types/python/callable-head.js を新規追加した。製品ファイル確定後に precache を再生成した（記録コミットに同梱予定）。
- **CP3（検証レーン結果と裁定）**：検証レーン5件（VERIFY-MATRIX／VERIFY-C11／VERIFY-G06／VERIFY-GENERAL-PY／VERIFY-GENERAL-CS）を統合ツリーのコピーで実施した。
  - VERIFY-MATRIX：RG-1107 は **1,164／1,166**（乖離は保持 H 家族2セルのみ）、RG-1108 は **194／194 全セル一致**。破壊注入確認は両行列・両方向で成立（無注入で元の結果に復帰）。回帰・残差なし。
  - VERIFY-C11：全数再列挙で **バッチ78基準と完全一致・差分ゼロ**（registry 7,972、哨兵 res_notreal 19 維持をオラクル出力で直接確認。新規登録名0件・除去0件・分類移動0件）。callable-head.js は STDLIB 登録名に現れないことを impl 集合のバイト一致で確認。
  - VERIFY-GENERAL-PY：**宣言範囲内の是正漏れ1件**（VG-PY-REG-01：`reversed(UserDict.values())` の虚偽受理。PYHASH-FUNC レーンが宣言した2所有者×3ビュー種のうち UserDict×values の1セルのみ未接続で、レーンの回帰テストが UserDict では keys のみをピンしていたことが構造原因）。**例外規定(a)として本バッチで是正した**（フィニッシャー HASH05FIX、コミット acf2f2a。根本原因は共通 dict 系メソッド工場の values() がビュー同定注記を持たなかったこと。回帰テストは6組合せ全セルを固定）。範囲外残差は12件（新規2件＋レーン申告済み10件の再確認）を §6 へ。
  - VERIFY-GENERAL-CS：宣言範囲内回帰0件。XSEM は F4 格子118形で 114／118 一致（残差は保持 UC と範囲外帰属差のみでレーン申告と完全一致）、CFAM-CS／XPARSE-B の一般形、XFUNC-FX の複合形、R-MATCHARG の一般形は全て実オラクルと一致。ピン追随6セル（fix63／fix64 の CS1501 化4セル、fix70／fix71 の CS0031 化2セル）は実 csc で一致継続。範囲外残差は新規4件を §6 へ。
  - VERIFY-G06：照合425件／一致422件。不一致3件の裁定：(1) fix79-pytype の `collections.abc.Iterable[int, str]` repr ピンは、保持確定済みの継続候補（abc 別名 repr 非修飾）の現行値を固定したもの——製品は変更せず、テストピンへ開示コメントを付与した（フィニッシャー G06注記）。(2) fix79-pyhash-func の二重 pop `hash(x)==hash(y)` 過少確定ピンは、HASH-08（同一 pick）の宣言範囲外の一般形——実測つきで §6 の F5 送りとし、テストピンへ開示コメントを付与した。(3) fix79-r-matcharg の文言差ピンは開示済み乖離であり対応不要。
  - 検証是正コミットは2本（acf2f2a HASH05FIX、G06注記のテストコメント）。HASH05FIX で製品ファイルが変わったため precache を再生成し `--check --format agent` で `[]` を確認した。
  - **ゲートでの追加検出（D3 ピン陳腐化2件）**：フルスイート UTC で tests/muse-fix-batch2-cfamily.test.js の D3-followup 2件が fail した（tests 12,775／pass 12,772／fail 2／skip 1）。統括が F4 の XSEM 格子（実 csc 8.0.428 実測13セル）と突合したところ、両件とも F4 で欠陥として確定済みのセルだった：(1) `byte[] a[0] = -1` は帰属差セル（実 CS0031／従来アプリはコードなし OverflowException＋「整数への変換が範囲外です」）、(2) `byte[] a[0] = x`（int 変数）は虚偽受理セル（実 CS0266／従来アプリは折り返し格納 "44"）。製品の是正後の挙動は実 csc と一致しており、バッチ2時代のピンが陳腐化したものと裁定し、実測根拠つきでピンを追随させた（フィニッシャー D3FIX、検証検出の範囲内是正として RG-1165 に算入）。ローカル変数形の折り返しモデル（`uint u = x` 等）は F4 格子の対象外であり不変。
- **CP4（ゲート・記録完了）**：D3FIX 統合後の最終ツリーで両TZフルスイート（12,775件、pass 12,774／fail 0／skip 1）と native-audit（all_passed、356 checks）を実施し、precache の再生成と `--check --format agent` の `[]` を確認した（§4）。記録（台帳 RG-1156〜RG-1166＝累計 30,821件／1,166グループ、PROGRESS.md、docs/DEVELOPMENT.md、F67-1／PRG-5 の追随、本報告書）を記録コミットにまとめ、記録整合テスト（DEV-H1／DEV-H2／REG-H）の再実行結果を §4 へ追記する。

## §0 要約

集中ラウンド F4 の固有欠陥34件（P1 0／P2 10／P3 24）を全件是正した。検証で検出した宣言範囲内の欠陥1件（reversed の UserDict×values セル）は例外規定(a)により本バッチで是正し、検証で新たに見つかった範囲外残差は重複を除き19件を直さず実測つきで F5 送りとした。処置総数は42件。RG-1107 は 1,164／1,166（保持 H 家族2セルのみ）、RG-1108 は 194／194 を維持し、C-11 は全数再列挙でバッチ78基準と差分ゼロだった。本バッチは集中ラウンドの是正であり、収束判定は行わない。

## §1 是正範囲と処置内訳

- 欠陥是正34件：PYENGINE-HASH 8件（計数系3＋確定性・台帳系5）、XSEM 8群、CFAM-CS 6件、PYENGINE-TYPE 4件、XFUNC-CFN 3件、XPARSE-B 3件、XFUNC-FX 1件、R-MATCHARG 1件。
- 検証検出の範囲内是正5件（RG-1165）：HASH05FIX 1件（例外規定(a)）、G-06 未開示不一致への開示注記2件、ゲートで検出した D3 ピン追随2件（実 csc 実測根拠つき）。
- DOCS欠陥1件＋記録是正2件（RG-1166）：F67-1 の F4・バッチ79追随、PRG-5 ピンのバッチ79追随、PROGRESS.md／docs/DEVELOPMENT.md の更新。
- ピン追随（実測根拠つき、製品変更なし）：XSEM レーンの誤ピン是正2件（fix70／fix71 の Dictionary<byte> 期待値 CS0029→CS0031）、CFAM-CS の CS1501 化4セル（fix63 の2セル＋fix64 の同機構2セル）。いずれも各レーンが実 csc 8.0.428 で直接実測した。
- コミット構成：家族単位9本＋検証是正（HASH05FIX／G06注記／D3FIX）＋記録分。最終 HEAD と総数は §4 に記す。

## §2 候補・保持の裁定

- F4 §3 の保持・候補は全て存続する（abc 総称別名 repr 非修飾＝継続候補、UC-XF3-XSEM-01（`lstr[0] += 5` の受理差）、XPARSE-B の Array.Sort 矩形帰属差、CFAM-CS の SB Append 過剰形汎用停止ピン・6引数 StringComparison 形のメンバー未対応停止、UC-G05-F2-02（具体レシーバの decimal／DateTime／TimeSpan ToString 帰属）、UC-F2-R-MATCHARG-01 の番兵写像境界、UC-XFUNC-FX-F2-01（R の `not` 生値照合）等）。本バッチで新たに欠陥化した候補はない。
- G-06 の未開示不一致2件は CP3 のとおり裁定した（1件は保持継続候補の現行ピンの開示化、1件は宣言範囲外の一般形として F5 送り＋開示化）。
- XFUNC-FX レーンの観察（除外表面の文字列形の停止文言変化）は、是正前後とも停止し無言受理・誤値が成立しないため欠陥ではないと裁定した（実測はレーン報告 §4 と §6 の注記に記録）。

## §3 論点への対処（CP0 裁定の実施結果）

- 論点1（Callable 検証の typing 側接続）：共有モジュール js/types/python/callable-head.js（analyzeCallableSubscript）を新設し、abc 側（engine.js、allowSingleArg=false）と typing 側（impl-advanced-typing.js、allowSingleArg=true）から呼ぶ形で実施した。受理／拒否の非対称（簡約形は typing のみ受理）は実 CPython の実測どおり両側別々に固定した。
- 論点2（XSEM 共通根）：List indexer セッターの格納を高度側（advancedIndexWrite）へ引き取り、共通ヘルパー csSetterFailCode／advancedSetterValueError で List／Dictionary／配列の変換規則を統一した。F4 の118形格子は是正前 50／118 一致→是正後 114／118 一致（残差4件は保持 UC と範囲外の帰属差のみ）。
- 論点3（CFAM-CS メンバー式連鎖）：メンバー式・添字式レシーバの string 照合を連鎖形と同一経路へ接続し、fix63 の汎用停止ピン2セルを実 csc 実測（M01／M02）に基づき CS1501 へ追随した。統合時に fix64 の同機構2セル（ToList／ToArray 経由の添字式レシーバ）の追随漏れをレーンの隣接スイープが検出し、実 csc 直接実測のうえ追随した（合計4セル）。

## §4 ゲート実測値

最終製品ツリー（D3FIX 統合後）で実施した。

- フルスイート（npm test）：UTC／Asia/Tokyo の両TZとも **12,775件（pass 12,774／fail 0／skip 1）**。skip 1件は r-data2 の実データ照合の条件付きテスト（設計どおり）。
- native-audit：**all_passed（356 checks）**（PATH に ~/dotnet を追加し標準入力クローズで実行）。
- precache：最終製品ファイル確定後に再生成し、`--check --format agent` で `[]`（違反なし）を確認した。再生成した precache.js は記録コミットに同梱する。
- 初回 UTC 実行（D3FIX 前）は tests 12,775／pass 12,772／fail 2／skip 1 で、fail 2件は §1・CP3 の D3 ピン陳腐化（F4 格子の確定セルに対するバッチ2時代のピン）であり、追随後に上記のとおり両TZで全通過した。
- コミット構成：土台 345c4cb の上に家族単位9本（8ccd0cb／b8de8f8／ec79755／d0b858c／5fdb3f6／271dab6／31da122／741fa6a／5f5e4b0）＋検証是正3本（acf2f2a HASH05FIX／feaf946 G06注記／8d449ba D3FIX）＋記録コミット1本（986651b）の計13本に、本追記の補遺コミットを加えたもの。git log で実在を確認した。
- **記録整合テストの再実行結果（記録コミット後に実施）**：tests/muse-fix-batch11-records.test.js（DEV-H1／DEV-H2／REG-H）、tests/muse-fix-batch9-docs.test.js（PRG-5 を含む）、tests/fix67-docs.test.js（F67-1 を含む）の3ファイルを、UTC／Asia/Tokyo の両TZで再実行し、**両TZとも 18件全 pass（fail 0）**だった。

## §5 C-11 新基準

検証レーン（VERIFY-C11）が統合ツリーで全数再列挙した：登録名 **7,972** でバッチ78基準と**差分ゼロ**（新規登録0件・除去0件・分類移動0件）。dir2 exact 5,149・到達 20・none 2,803／実在検証プール 2,823／none 側内訳は res_real 1,738・stop_real 361・stop_notreal 678・res_notreal **19（哨兵集合と完全一致、gone=[]・fresh=[]）**／統合 res_real 1,756。新規モジュール callable-head.js は STDLIB 登録名集合に現れないことを impl 集合のバイト一致で確認し、precache には含まれることを確認した。F-02 は 30,223（対応 11,927／未対応 18,064／未検証 232）、レベルは L1 1,407／L2 2,510／L3 26,306、E8 は 44,055、合成テンプレート 243、TPL_TOTAL 153 で、いずれも基準値と差分ゼロ（VERIFY-C11 報告による）。

## §6 次ラウンド（F5）送り

検証過程で新たに見つかった割当範囲外の残差は、本バッチでは直さず実測つきで集中ラウンド F5 送りとする（重複を除き19件、いずれも P1 級ではない）。

Python（12件）：
1. OrderedDict 構成マップの e 歩行不足（len(cm-od) 実 `4 4 3`／アプリ `4 3 3`、items-od 実 `12 12`／アプリ `12 10`、keys-od 実 `8 9`／アプリ `8 7`）。PYHASH-COUNT 残差1、GENERAL-PY 再確認。
2. 入れ子 ChainMap を構成マップに含む len（実 `2 4 3`／アプリ `0 3 3`）。同残差2。
3. iter()/next() の段階計数の中間ずれ（消費総量は一致、中間値のみ乖離）。同残差3。
4. list.extend／表示アンパックの長さヒント課金順序（dd 挿入形で実 `2 0`／アプリ `3 0`）。同残差4。list()/tuple() は本バッチで是正済み。
5. `cm.__iter__()` の直接呼出（アプリ AttributeError／実は反復子を返す）。同残差5。
6. `iter()` 組み込みの ChainMap 以外のネイティブマッピング5種（OrderedDict／UserDict／Counter／defaultdict／MappingProxyType）の虚偽 TypeError（実はキー列を返す）。PYHASH-FUNC 残差、GENERAL-PY 再確認。
7. `typing.ByteString[int]` の虚偽受理（実 TypeError）。PYTYPE 残差1。
8. `Tuple[((),)]` の虚偽受理（実 TypeError／アプリ `typing.Tuple[()]` を返して受理）。PYTYPE 残差2。
9. MappingProxyType と中継 dict の等値の過少確定（実 True／アプリ未確定）。CFN 残差（F4-02 の宣言表面外）。
10. スライス由来 pick の `hash()` 等値の過少確定（D01：実 True／アプリ未確定。HASH-08 の宣言範囲は pop 戻り値 pick のみ）。CFN 残差、GENERAL-PY 再確認。
11. ChainMap(UserDict) 構成マップの items 反復の e −1（実 `10 11`／アプリ `10 10`）。GENERAL-PY 新規。
12. 同一 pop pick をキーとする dict 引きの過少確定（`d[x]`／`d.get(x, -1)` が実は全分岐 7／アプリ未確定）。GENERAL-PY 新規。あわせて G-06 裁定の二重 pop `hash(x)==hash(y)`（異なる pick の一般形、実の分岐列挙では {False} に確定／アプリ UNK）は同根の過少確定として本件に束ねる。

C#（5件）：
13. ローカル変数面の decimal への CS0664 未展開（`decimal x = 1.5;` 実 CS0664／アプリ CS0266、両者停止・帰属差）。GENERAL-CS R1。
14. ローカル変数面の縮小変換がコードなしで停止（`long x = 1.5;`／`int x = 1.5;` 実 CS0266／アプリはコードなし、両者停止）。同 R2。
15. Dictionary<string,string>／List<string> の ++/-- 一般形の帰属差（前置 --・後置 -- の自己代入、`List<string>` の ++ 自己代入。実 CS0023／アプリはコードなし汎用文言、両者停止で虚偽受理なし）。同 R3。
16. List<DateTime>／List<TimeSpan> セッターの虚偽拒否（実は受理／アプリ CS0029 で虚偽停止。XSEM レーンが対象外要素型として従来経路へ委ねた範囲の外側）。同 R4。
17. StringBuilder 複合代入の帰属差2件（`sb[0] += bv` 実 CS0019／アプリ コードなし、`sb[0] += sv` 実 CS0029／アプリ CS0266。いずれも両者停止）。XSEM レーン残差。

R（2件）：
18. list リテラル内の変数経由 NA（`input.d.mark=list(v)`、v は NA_character_。実 ERROR missing／アプリ VALUE）。番兵写像境界 UC-F2-R-MATCHARG-01 と同根。R-MATCHARG 残差1、GENERAL-CS R5 で存続再確認。
19. marks 指定時 × drop0trailing 非真値経路（`big.mark=","` × NA_character_ × drop0trailing=FALSE。実 ERROR missing／アプリ VALUE）。本バッチの宣言範囲は真値経路のみ。同残差2。

注記：XFUNC-FX の除外表面（書き込み側・`[[` 第1スロット・data.frame）の文字列形は、readSlot のガード追加に伴い停止文言が変わったが、是正前後とも停止し本物形は不変であるため欠陥として数えない（レーン報告 §4 に実測記録）。

## §7 自己検査の集計（第37号試行）

提出前自己検査で自己検出して直した件数は、全レーン合計 **27件**。内訳：実装レーン9件で15件（pyhash-count 2／pyhash-func 3／pytype 1／cfn 1／xsem 2／cfam-cs 2／xparse-b 1（測定側）／fx-parser 3／r-matcharg 0）、検証レーン5件で11件（matrix 1／c11 0／g06 4／general-py 3／general-cs 3）、検証是正フィニッシャー3件で1件（hash05fix 1／g06note 0／d3fix 0）。自己検出の多くは測定・テスト期待値側の誤りで、製品側の範囲内回帰の自己検出は cfn の対規則追加（1件）等だった。全レーンが自家族テスト群と precache `--check --format agent` を自己実行し、precache の不合格は全て自レーンの変更ファイルに起因する世代ハッシュ不一致のみだった（再生成はレーン側では行わない運用どおり）。

## §8 規律記録

- GitHub 書き込みは0件。agy／Gemini／GCP は不使用。状態台帳ファイル（~/workspace/vba-app/ 配下）には触れていない。
- 注入検知：実装レーン9件・検証レーン5件・フィニッシャーでは、作業停止を装う文言の検知は報告されなかった（各レーン報告の規律記録参照）。ツール結果の外部コンテンツ囲みは通常形式として扱った。
- レーン完了の判定は全て報告書ファイルの着地で確認し、統括が全コピーの diff を実物確認してから統合した。記録類（台帳・PROGRESS・DEVELOPMENT・本報告書）の更新はフルスイートのゲート実行後に行い、記録コミット後に記録整合テスト（DEV-H1／DEV-H2／REG-H）を再実行して結果を §4 に追記する。
