# 拡張 E8 報告書：CloudFormation リファレンスのプロパティ詳細の完全化

作業ツリー：`work/exp-e8-cfn/`（正本 df9ca59 の clone）。台帳・状態ファイル・precache には触れていない（統合時に親が実施）。GitHub 書き込みなし。

## 1. 固定した仕様と母数の実測

- 取得元：公式 CloudFormation Resource Specification（単一 JSON、`https://d1uauaxba7bl26.cloudfront.net/latest/CloudFormationResourceSpecification.json`）、2026-11-19 取得。
- **sha256 = f9971716068fcff2e4af2a30340e9fb4f231126b71eb0a775396659752a50f14**。B8 が照合に使った保管コピー（`work/b8-data/cfn-spec.json`）と**バイト同一**であり、すなわち現在の latest は B8 基準と同じ **Resource Specification 272.0.0**。
- 証拠保管：`work/exp-e8-cfn-evidence/CloudFormationResourceSpecification-latest.json`（リポジトリには入れない）。
- 仕様全体の実測：リソースタイプ **2,111**、プロパティタイプ **10,627**、プロパティ定義総数 **45,881**（リソース直下 13,069 ＋ プロパティタイプ側 32,812）。
- アプリ収載母数（B8／U-50 の母数定義＝公式ドキュメント掲載種別 **1,798**）の内訳：
  - 仕様内 **1,786** 件：リソース直下プロパティ **11,766**、関係プロパティタイプ **9,691**、サブプロパティ **30,132**。
  - docsOnly **12** 件（仕様に含まれない種別）：リソース直下 74 ＋ サブプロパティ 54 ＝ **128**。
  - 仕様にあるがドキュメントページの無い 325 種別は母数外（B8 から不変）。

## 2. 現行データと最新仕様の差分（全件実測）

- 仕様ドリフト：**ゼロ**。latest が 272.0.0 とバイト同一のため、新規タイプ・廃止タイプ・プロパティ増減はいずれも 0 件。
- 現行データ側の主張との照合：現行 description が述べるプロパティ総数（「プロパティは全N件」形式 1,196 件＋「（全N個）」形式 602 件）と仕様／ドキュメント実測の不一致は **0 件**（全 1,798 件）。現行の例（example）が使うプロパティ名が仕様・ドキュメントに実在しないケースも **0 件**。
- すなわち本ブロックの作業は「差分追随」ではなく、既に正しい母数に対する**深さの引き上げ**（主要プロパティのみ→全プロパティ完全収載）に集中した。

## 3. 拡張の内容

- 変更は **description のみ**。name／category／syntax／example／caution／status／returns／source は全 1,798 件で df9ca59 とバイト同一（検証器で確認）。項目の順序も不変。ステータスは全件「対応」のまま。
- 新しい description の形式：
  - 冒頭「{name} を作成するリソースタイプです。」は維持。
  - 「全プロパティ（全N件）：」に続き、リソース直下の全プロパティを名前の辞書順に「名前（型）」、必須は「名前（必須・型）」で列挙。
  - 続いて、そのリソースの名前空間に定義された**全プロパティタイプ**を短縮名の辞書順に「{短縮名}型のサブプロパティ（全M件）：…」として列挙（到達可能性を問わない。151 種別には自プロパティから到達できないプロパティタイプ（属性型等）があるが、落とさず全て収載した）。
  - 型表記：PrimitiveType はそのまま、List／Map は `List<要素型>`／`Map<要素型>`、プロパティタイプ参照は短縮名。
- 仕様側の特記事項への対処：
  - **大域プロパティタイプ `Tag`**：仕様には名前空間に属さない単独キー `Tag`（Key／Value、とも必須・String）が 1 件だけ存在し、1,063 件の定義が Type／ItemType = "Tag" で参照する。Tag を参照する **1,014 種別**には Tag のサブプロパティも列挙に含めた（+2,028 エントリ）。Tag 以外の大域キーは存在しないこと、名前空間を跨ぐ未解決参照が Tag 以外に無いことを全件走査で確認した。
  - **空のプロパティタイプ 11 件**（例：LakeFormation::DataLakeSettings の Admins 等、仕様側でプロパティ定義が空）は「{短縮名}型のサブプロパティ（全0件）。」として明示した。
  - **プロパティ 0 件のリソースタイプ 4 件**（ApplicationSignals::Discovery、CloudFormation::WaitConditionHandle、Route53::DelegationSet、DevOpsGuru::LogAnomalyDetectionIntegration）は現行の標準文をそのまま維持（A8 回帰テストの固定文言と整合）。
- docsOnly 12 件：2026-11-19 に公式 TemplateReference の各リソースページ＋プロパティタイプページ（再帰分含む全ページ）を実地に読み、全プロパティ（名前・必須・型）を採取した（`scratch/e8-docsonly.json`、証拠側にも同一物を保管）。名前・必須は B8 のチーム報告書の独立転記と全件一致。型表記は仕様由来項目と同形式へ正規化（Array of X → List<X>、Object of String → Map<String>）。
- 列挙総数：**44,054 エントリ**（＝仕様名前空間分 41,898 ＋ 大域 Tag 分 2,028 ＋ docsOnly 分 128）。プロパティタイプのセグメント総数 10,724。
- ファイル構成：パートファイルは従来の 3 本（計 1,305,717 バイト）から **8 本（計 3,313,858 バイト、各 470,000 バイト以下）**へ。ファイル名は `-advanced` パターンを維持し、`reference-advanced.js`（集約）と `advanced-manifest.js`（referenceParts）を追随させた。description の文字数分布：総計 1,669,829 文字、中央値 351、p95 2,925、最大 86,225（AWS::QuickSight::Dashboard）、10,000 文字超は 9 件のみ。
- 生成・検証の再現手段を `scratch/` に同梱：`e8-gen.mjs`（生成器。現行ファイルのシリアライザ再構築がバイト同一になることを実行時に自己検証）、`e8-verify.py`（独立検証器）、`e8-docsonly.json`（docsOnly 採取データ）、`e8_display_check.py`（表示確認）。

## 4. 照合結果（全件・サンプルで代用していない）

- 独立検証器（Python、生成器とは別実装）で description をパースして戻し、仕様 JSON／docsOnly データと全件照合：**エラー 0 件**（対象 1,798 件すべて）。照合内容：プロパティ名・必須フラグ・型表記・件数・辞書順（直下・セグメント・セグメント内）、description 以外の全フィールドの不変性、項目数と順序、例の実在プロパティのみ使用、契約キー 9 個のみ・全件 supported。
- 総列挙数 44,054 は、生成器の集計・検証器のパースバック集計・仕様からの直接集計の **3 系統で一致**。
- 新規テスト `tests/muse-exp-e8-cfn.test.js`（5 件）：形式の自己整合（件数・辞書順）、総列挙数 44,054 の固定、0 件標準文 4 件の固定、スポット値（EC2::Instance の 41 件と Tag セグメント、QuickSight::Dashboard の総数 1,969、docsOnly の DeviceFarm::Project）を固定。全 5 件合格。

## 5. 表示確認

- Playwright（Chrome for Testing）で実レンダリング確認：最大項目 AWS::QuickSight::Dashboard と AWS::EC2::Instance を PC 幅 1280px と 375px で表示。
  - 横はみ出し：両幅とも詳細パネルの scrollWidth == clientWidth、ページ全体の scrollWidth == innerWidth、`<pre>` のはみ出し 0。**文字の切れ・横スクロールは発生しない**（既存 CSS の `overflow-wrap: anywhere` と pre-wrap が効いている）。
  - 最大項目の説明は詳細パネル内で約 45,600px の縦長になる（パネル内スクロールで全量表示され、切断は無い）。完全列挙の必然的な帰結であり、表示側の作法変更は行っていない（既存の流儀で破綻しないことを確認したに留める）。
  - スクリーンショット 4 枚を証拠側（`work/exp-e8-cfn-evidence/e8-display-*.png`）に保管。
  - なお確認操作は、ヘッドレス環境で検索欄の可視性判定が安定しなかったため、検索値の設定と項目クリックを JS 経由で行い、実 DOM の描画結果を測定した（表示そのものの確認が目的であり、検索 UI の操作性確認は対象外）。

## 6. ゲート結果

- 全スイート `npm test`：**UTC／JST 両環境とも 7,697 件中 7,694 pass／2 fail／1 skipped**（df9ca59 基準 7,692 件から +5 は新規 E8 テスト、全合格）。
- 2 件の fail はいずれも `tests/muse-precache-closure.test.js` の precache 振り分けテストで、原因は**新規パートファイル 5 本（part4〜8）が precache の遅延集合に未収載**なこと（アサーション文言でも特定済み）。precache の再生成は統合時の作業であり、本ブロックでは行っていない（本報告書に明記して統合へ申し送る）。これ以外の fail は両環境とも無し。
- ログ：`work/exp-e8-cfn-evidence/e8-test-utc.log`／`e8-test-jst.log`。

## 7. 統合時の申し送り

- precache の再生成（`node scripts/precache.mjs`）と `--check` が必要（遅延資産に reference-advanced-part4〜8.js が増える）。
- 台帳への記録は内容の深さ拡張のみで、項目数・ステータス分布は不変（CloudFormation 1,798 件は全件「対応」のまま。F-02 合成総数 24,592 も不変のはず）。
- 変更ファイル：`js/types/cloudformation/` の reference-advanced-part1〜8.js（4〜8 は新規）、reference-advanced.js、advanced-manifest.js、`tests/muse-exp-e8-cfn.test.js`（新規）、`scratch/e8-*`（新規 4 ファイル）、本報告書。

## 8. 残存事項

- docsOnly 12 件は仕様 JSON に現れるまでドキュメント採取が正本。将来の仕様バージョンでこれらが仕様入りした場合は、生成器の入力を仕様側へ寄せること（生成器は仕様に存在する種別を自動で仕様側から生成する）。
- 最大項目（QuickSight::Dashboard、説明 86,225 文字）をはじめ 10,000 文字超の 9 件は、表示は破綻しないが縦長である。折りたたみ等の表示改善はアプリ全体の作法に関わるため本ブロックでは行わず、必要なら別途裁定事項とする。
- 仕様 272.0.0 時点の列挙であり、将来の仕様更新時は sha256 の変化を検出して再生成する運用（生成器は仕様パスを引数に取る）。
