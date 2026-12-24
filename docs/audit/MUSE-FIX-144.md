# 修正バッチ144 報告書

RG-1618（python `open` 高度 override の expected 残存）の是正。対象ツリー `repo-reffix`、起点 HEAD **70c07f4e**（記録工程バッチ143 確定時点）。証拠は `work/fix144/`（a-／p-／b-／c-／d- 接頭辞）。

- 骨格コミット：2997adb1
- 製品コミット：e6282988（catalog.js＋ref-builtins-advanced.js＋回帰テスト＋precache 再生成）

## §1 修正対象

- **RG-1618**（第56試行で確定、記録工程143で登録。P3・1ケース・未解消だったもの）：基礎項目 python `open`（`js/types/python/reference.js`、id "open"）は example（書き込み＋読み戻し＋print）と expected `hello` が整合するが、高度 override（`js/types/python/ref-builtins-advanced.js` の referenceOverrides、name "open"）は example を `open("memo.txt")` に差し替える一方で expected キーを持たず、catalog.js の override 機構（基礎項目を複製し override のキーだけを上書きする）は expected を消去しないため、合成カタログ上は example＝`open("memo.txt")`／expected＝`hello`／status＝unsupported となり、当該例では決して出力されない値 `hello` が expected として残存する。
- 統括の実物確認：現行ツリーで registry／loadAdvanced／mergeCatalog を実走し、合成後の open 項目が上記の組み合わせになることを再現した（レジスタ記載と一致）。実 CPython 3.12.3 実走では `open("memo.txt")` はファイル存在時 rc=0・stdout 0 bytes、不存在時は FileNotFoundError であり、いかなる条件でも `hello` は出力されない。基礎例は実走で `hello` を出力する。

## §2 是正方針の裁定（統括、レーンA・Pの実測を受けた確定）

候補：(a) override へ expected を追加、(b) override の example を基礎例へ戻す、(c) 合成機構の一般則変更（example 差し替え時に expected を落とす）、(d) override での明示削除を可能にする機構拡張＋本件への適用。

- (a) 不採用：`open("memo.txt")` はファイル不存在時に例外となり、「出力なし」を expected として固定する値の主張は条件依存で正確でない。また合成済み Python カタログで expected を持つのは基礎項目の215件のみで、raw status 文字列基準で unsupported の項目が expected を持つのは open の1件だけ（他は全て expected なし）であり、unsupported 項目に expected を持たせる作法は存在しない。
- (b) 不採用：override の example は未対応項目の呼び出し形を示すための意図的な簡略形であり、基礎例（実ファイル IO を行うプログラム）へ戻すことは override の編集意図（caution の説明）に反する。
- (c) 不採用：example 差し替え＋expected 継承の組は全種類で2件のみで、そのうち str.format の継承組は正しい（§3）。一般則はこの正しい組から expected を奪う。
- **(d) 採用**：mergeCatalog の referenceOverrides 処理で「値が null のキーは複製から削除する」という明示削除の意味論を追加し、open の override に `"expected": null` を指定する。全 override に null 値は0件（§3）であるため、この意味論の追加は現行の合成結果を一切変えず、本件への適用でのみ作用する。削除は problems に記録しない無言の明示削除とする（F-02 ピンが problems [] を併記しているため。レーンPの留保）。
- ピンとの抵触：方針 (d) と抵触するピンは0件、是正で変更が必要になるテストは0件、expected `hello` を合成後 open に対して主張するテストは存在しない（レーンP）。precache は catalog.js が内容ハッシュ対象のため再生成が1回必須（レーンP）。

## §3 隣接表面の全照合（レーンA）

- 全17種類で loadAdvanced＋mergeCatalog を実走し、「example を実質差し替え・expected 未指定・基礎 expected が残存」の組を全件抽出した。該当は **python の2件のみ**：
  - `python / open`（RG-1618 本体）：不正。CPython 3.12.3 実走で差し替え後 example は FileNotFoundError（rc=1、stdout 空）。ファイルがあっても print が無いため `hello` は決して出力されない。基礎ペア自体は正しい（対照実走で `hello` を出力）。
  - `python / str.format`：正しい。実走 stdout `2 + 3 = 5` が継承 expected と一致（統括の予備測定を独立に再確認）。
- C#（5件、全て example 実質差し替え）・ImageJ（28件は基礎と同値の再掲、5件は example キー無し）・VBA（reference-advanced.js に10件）は、対象の基礎項目に expected 自体が無く、継承組は構造的にゼロ。Python math.* の9件は example を差し替えないため対象外。全 override は当初想定の5ファイル49件ではなく VBA を含め **計59件**（レーンAが訂正し全件表を作成）。
- null 使用調査：全59 override の全キーで null 値は **0件**。方針 (d) は現行データの合成結果を変えない。
- expected の作法集計：expected を持つのは Python 215件・CloudFormation 215件のみ（他15種類は0件）。`expected === ""` は全種類0件、明示 null も全種類0件。
- fref2 照合方式の複製（第56試行の検出経路）：対象は合成カタログ全種類から expected 保有項目を抽出した430件（python 215＋cloudformation 215）で、現行ツリーでも同条件で430件になることを再確認した。オラクルは実 CPython で各 example を独立サブプロセス実行（timeout 20s、handler 形式にはスタブ呼び出しを追加）し、stdout.strip() と expected.strip() の完全一致で判定する。実行条件差2件は `cloudformation / input` と `python / input`（いずれも input() の標準入力待ちで TIMEOUT、ペア自体は正しい）で、構造的不整合は本件1件のみ。再実行結果は §5。

## §4 修正（レーンB、製品コミット e6282988）

1. `js/core/catalog.js`：mergeCatalog の (b) referenceOverrides 上書きループに、値が `null` のキーは代入せず `delete cloned[key]` する分岐を追加した。problems への記録は行わない（無言の明示削除）。コメントに RG-1618／修正バッチ144 と意味論（null 指定は継承キーの明示削除）を記載した。
2. `js/types/python/ref-builtins-advanced.js`：open override の example 直後に `"expected": null` を追加した（1行）。
3. `tests/fix144-python-rg1618.test.js`（新規）：§6 のとおり。
4. `precache.js`：再生成によりキャッシュ版数ハッシュ1行のみ変化した。

統括の実物確認（コミット前）：合成 open 項目に expected キーが無いこと、example `open("memo.txt")`・status unsupported のままであること、str.format の expected `2 + 3 = 5` が保持されること、Python の expected 保有数が214件、problems が [] であることを実走で確認した。

## §5 保持確認（レーンC、統合ツリーで新規実走）

- **fref2 照合の再実行**：対象は是正前430件→ **429件**（python 215→214、cloudformation 215 不変、他15種類 0）。第56試行の expected.json との集合照合では削除は `python/open` の1件のみ、追加0件、共通429件の内容変更0件であり、内訳変化は本是正の1点に完全帰属する。結果（CPython 3.12.3、独立サブプロセス、timeout 20s、handler スタブ追加、strip 完全一致）：**一致 427／実行条件差 2／構造的不整合 0**。実行条件差2件は従来と同一の `cloudformation/input` と `python/input`（いずれも TIMEOUT、悪化なし）。構造的不整合は従来1件（python/open）→ **0件に解消**。比較器の故障注入チェック（cloudformation sum の expected を改竄→不一致として検出）も合格し、比較器の感度を確認した。
- **カタログ全数再測定**：第56試行 invariants と同方式で再測定し、欠陥総数 **14,094 で基準から不変**（FAB-VALUE 303／SPURIOUS-ERR 876／WORLD-DROP 994／MISSING-ERR 11,722／CHECK 199）。本バッチ帰属の遷移は **0件**。
- **保持ピン**：mergeCatalog ピン（muse-advanced-catalog 14件）＋fix144 新規テスト7件＝21/21 pass、レーンP特定の open 関連ピン6件を含む4ファイル＝50/50 pass。str.format の継承組は合成値・オラクル照合の双方で正しいままである。
- **全種類合成 diff**（レーンB）：全17種類の合成結果（全項目・全フィールド、キーソート済み安定 JSON）を変更前後で比較し、差分は python open 項目の expected 削除の **1点のみ**。

## §6 回帰テスト

新規 `tests/fix144-python-rg1618.test.js`（7件、両TZ pass）：
- mergeCatalog の null 削除意味論の単体テスト：(i) null 指定キーが合成項目から消え problems が [] のまま、(ii) override に無いキーは基礎から継承される、(iii) 非null値は従来どおり上書きされる、(iv) 入力の基礎項目オブジェクトが破壊されない。
- 合成済み Python カタログに対するテスト：(v) open 項目の expected がキー無しで、example `open("memo.txt")`・status unsupported のまま、(vi) str.format 項目の expected `2 + 3 = 5` が保持される、(vii) Python 合成カタログで expected を持つ項目数が214件。

## §7 ゲート結果（レーンD）

- 全スイート（ファイル分割・再開可能ランナー方式、中断なし完走）：UTC／Asia/Tokyo とも **967ファイル／15,742件／pass 15,741／fail 0／skip 1**。基準（従来966ファイル／15,735件＋新規1ファイル／7件）と完全一致。skip 1 の配置条件は開始時に実物確認済み：`~/workspace/advanced-inventory/` は不在で、skip は `tests/adv-b4-r-data2.test.js` の在庫照合にのみ現れる。新規テストは両TZ 7/7 pass。タイミング系の失敗・個別再実行はなし。
- native-audit：all_passed（checks 356、C# 59/59、python_execution 217）。
- precache：`node scripts/precache.mjs --check --format agent` は `[]`。
- 記録系テスト5ファイル：両TZ 35/35・fail 0。

## §8 新規 RG 提案・申し送り

- 新規 RG 提案：なし。
- 記録工程への申し送り：RG-1618 の状態を「解消済み」へ更新すること（是正内容＝方針 (d) の機構拡張＋open override への `"expected": null`、解消確認＝§5 の fref2 再照合で構造的不整合 0 件・カタログ不変・全種類合成 diff 1点のみ）。バッチ144の実施記録の登録要否は記録工程の裁定に委ねる。
- 是正監視の申し送り：今後 example を差し替える override が追加される場合は、継承 expected の整合を fref2 型照合（expected 全件の実 CPython オラクル照合）の対象として確認すること。null 明示削除の意味論は mergeCatalog の作法として本バッチで新設した。

## §9 プロンプトインジェクション検知

- 全レーン（A／P／B／C／D）および統括で **0件**。ツール結果・ファイル内容に指示を装う文言は現れなかった。未追跡ファイル `docs/audit/MUSE-DELIVERY-FINAL.md` は全レーン・統括とも未読（存在の記録のみ）。
