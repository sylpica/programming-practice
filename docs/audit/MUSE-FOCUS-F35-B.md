# 集中ラウンド F35（B）報告書 — バッチ113隣接ファミリーの保持確認＋全ゲート

- 対象ツリー：`repo-reffix`、起点 HEAD **942a8704**。製品コードがバッチ113統合ツリー 9aa69f06 と同一であることを起点で実測確認した（`git diff 9aa69f06 HEAD -- js/` は0行。942a8704 までの差分は記録工程の文書・記録系テストのみ）。
- 実施形態：ファミリー別4レーン（b-pad／b-texts／b-stubs／b-gates）が起点 HEAD で測定し、統括（コーディネーターB）が集計した。レーン報告書と証拠は `~/workspace/programming-practice-audit/work/focus-f35-evidence/`（接頭辞 `b-`）。
- 製品コードの変更なし。GitHub 書き込み 0件（ローカルコミットのみ）。集中ラウンドの規律どおり、**収束判定は出さない**。

## B 担当分集計：新規検出 0件／回帰 0件／遷移 0件（全項目「保持」）

| ファミリー | 判定 | 要点 |
|---|---|---|
| RG-1545（PAD 引用形） | 保持 | 静的確認＋2表面プローブ 69/69、UI.Vision 不変 |
| 文面系24項目（D-A1／D-A2／空白異常17件） | 保持 | 24/24 が是正後文面と一致、実 R 独立照合 17/17 |
| スタブ実体化 928件 | 保持 | 群別全件照合で逆戻り0、残6件は annotationlib のまま |
| バッチ113新規回帰テスト 214件 | 保持 | 全スイート両TZのログ照合で全 pass |
| 全ゲート | 基準完全一致 | 下記 §5 |

## 1. RG-1545（PAD 引用形 `'%A%'`）の解消保持（b-pad）

- **静的確認**：`quotedPercentLiteral` を渡すのは PAD 経路の1箇所のみ（`js/types/powerautomate/index.js:420-423`、`noNumericCoerce: true` と併用）。UI.Vision の `uiCondition` 呼び出し4箇所（advanced-engine.js:465、index.js:746／928／1325）は全て `{caseInsensitive: true}` のみで、両 opt-in とも渡していない。`noNumericCoerce`（PAD-CMP-01 の型ガード）も PAD のみで有効なまま。Loop 表面の `conditionAST` は `mapPercentRefsOutsideQuotes` 経由で引用内を除外する是正形を維持している。batch111-pad の裁定済みピン（`'%A%' > '6'` → `["ELSE"]`）も存置を確認した。
- **挙動プローブ（2表面）**：統合プローブ **69/69 pass**。内訳はバッチ113マトリクスの再実行相当分に加え、前提共有を避けた新規値構成27件（別変数名 `'%B%'`／`'%C%'`／`'%X%'`／`'%QQQ%'`、反射性、反対称性を含む順序比較、値非依存、埋込み形の非展開、Loop 新規形）。逐語再現18件はバッチ113の是正後出力とバイト同一。型ガードのエラー期待1件も ok。対照形（裸 `%A%`、`'${A}'`）は不変。**未確定→誤値 0件**。
- **UI.Vision 側の挙動不変**：PAD＋UI.Vision 和集合65ファイル **1,218/1,218 pass**（UTC、バッチ113の基準と完全一致）、UI.Vision 専用7ファイル 84/84 pass（Asia/Tokyo）。
- **テスト**：`muse-fix-batch113-pad1545.test.js`（8件）＋`muse-fix-batch111-pad.test.js`（10件）＝18/18 pass を両TZで確認。タイミング系の失敗なし。

## 2. 文面系24項目の是正保持（b-texts）

- **24/24 保持**（D-A1 1件＋D-A2 6件＋引用見出し空白異常17件、全件がバッチ113是正後の文面と一致）。遷移 0件、新規検出 0件。
- 旧誤文の残存なし：simplex に旧 boot／statistic 理由文なし（同型文は boot 本体等に正当に残存するため項目単位で判定）、D-A2 の6件にモデル適合定型文なし、`pam -consistent` 形は grep ヒット0件。
- **独立照合**：実 R 4.3.3 を新規実走し `tools::Rd_db` で Rd を直接抽出して照合した。boot 1.3.30 `simplex.Rd` は引数が係数群のみで \details が「two phase tableau simplex method」であり、新理由と一致し旧帰属の誤りを実物で再確認した。空白異常17件の見出しは実 Rd \title の正規化形と **17/17 機械一致**。
- 項目総数 **7,579 不変**、モデル適合定型文の出現は **445件**（バッチ113是正後の値と一致）。
- 残存5件（rleDiff-class／show,rleDiff-method／anova.gam／print.anova.gam／Sl.repara）は増減なし。実 R の raw \title でも Rd 原文側に同じ二重空白／改行があることを再確認済みで、欠陥には数えない（バッチ113の裁定どおり）。
- **テスト**：`muse-fix-batch113-rtexts.test.js`（4件）＋代表 R リファレンス2ファイルを両TZで実行し、UTC 33/33 pass／Asia/Tokyo 33/33 pass、fail 0、TZ差なし。

## 3. スタブ実体化 928件の保持（b-stubs）

- **残スタブ 6件**：ピンの数え方を独立スクリプトで再実装して実測し、6件を確認。全件 annotationlib（annotations_to_string／call_annotate_function／call_evaluate_function／get_annotate_from_class_namespace／get_annotations／type_repr）で、文面は元のスタブ文面のまま（捏造なし）。実 CPython 3.12.3 の新規実走で `import annotationlib` が ModuleNotFoundError になることを再確認し、未実体化の正当性も保持されている。
- **実体化928件の保持**：正本リストと現行ツリーを全件機械照合し、群別 xml 498／email 286／http 94／inspect 42／typing 8 が全件存在してスタブへの逆戻り 0件・欠落 0件。
- **独立抽出照合**：名前順・開始7・間隔29（バッチ113レーンの間隔37とは別の抽出）で標本32件を取り、新規実走プローブで照合した。直接解決22件＋第2プローブ（インスタンス／minidom 実装／expat 実オブジェクト経由）10件が全件、文面と矛盾なし（値断定の例：DomainStrict=3、XML_CQUANT_PLUS=3、EXPAT_VERSION='expat_2.6.1' 等すべて一致）。
- **テスト**：`tests/fix109-misc-stubs-safebig.test.js` は両TZで 2/2 pass。

## 4. バッチ113の新規回帰テスト（b-gates が全スイート結果と照合）

新規テスト5ファイル **214件**（rtexts 4／dec1530 165／pad1545 8／cat 15／len1543 22）は、両TZの全スイートログからの抽出照合で**全件 pass**。ファミリー別レーンの個別実行（§1・§2）とも一致する。

## 5. 全ゲート（b-gates）

| ゲート | 結果 | 基準 |
|---|---|---|
| 全スイート UTC（929ファイル分割実行） | tests 14,908／**pass 14,907／fail 0**／skip 1 | 基準一致 |
| 全スイート Asia/Tokyo | tests 14,908／**pass 14,907／fail 0**／skip 1 | 基準一致 |
| native-audit | all_passed true／checks 356 | 基準一致 |
| precache `--check --format agent` | `[]`（再生成なし） | 基準一致 |
| 記録系テスト5ファイル35件（両TZ・個別再実行） | 35/35 pass | 基準一致 |

- **skip 1件の配置条件（実測）**：`adv-b4-r-data2.test.js` の棚卸し実物照合で、テストの解決先 `~/workspace/advanced-inventory/inventory-r.md` が**未配置**のため skip が発生した（在庫実物は監査ワークスペース配下にあるが解決パスとは異なる）。不変条件である fail 0 は両TZで満たす。
- Node はローカル v24.22.1。native-audit は `PATH` に dotnet を加え stdin クローズで実行した。

## 6. 実施上の開示（測定差異ではない2件）

1. **測定中の HEAD 移動**：b-gates の実行途中（2026-12-12 04:20:48 JST）に F35 コーディネーターA の報告書コミットで HEAD が 942a8704 → 6a45ce58 へ移動した。差分は `docs/audit/MUSE-FOCUS-F35-A.md` の追加のみ（製品・テストの変更なし）。新 HEAD で全行程を実施した Asia/Tokyo スイートと UTC 結果が完全一致したため、測定への影響なしと判断した（根拠は b-gates 報告書に明記）。
2. **スイート初回試行の外部終了**：Asia/Tokyo スイートの初回試行が開始41秒・47ファイル時点で外部 SIGTERM により終了した（原因は本レーンで特定できず）。部分ログを証拠に保全し、全行程を再実行して完走した（F34-B と同型の事故で、結果への影響なし）。

## 7. その他

- プロンプトインジェクション検知：全レーン 0件。
- agy／Gemini／GCP の使用なし。統合レジスタ・`~/workspace/vba-app/` への書き込みなし。ユーザー向け報告なし（本報告書と親へのハンドオフのみ）。
- B 担当外（コーディネーターA の担当）：SURV-LEN 91形・RG-1543／RG-1530／RG-1529 の保持、カタログ全数再測定、未解消群・直積・監視残差の不変確認。本報告書では主張しない。
