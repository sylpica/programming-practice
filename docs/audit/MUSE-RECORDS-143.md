# 記録工程バッチ143 報告書（MUSE-RECORDS-143）

- 対象ツリー：`repo-reffix`、起点 HEAD **9ed73e66**（第56試行報告書の確定コミット）。
- 目的：第56試行（MUSE-CONV-R57-AUDIT-56）で新規に欠陥確定した **RG-1618**（Python `open` 高度 override 項目の example／expected 不整合、P3・1ケース・未解消）を統合レジスタへ新規登録し、あわせて記録系テストのピン（PRG-5／F67-1）を前進させる。
- 制約：製品コード・テストの変更は行わない（記録系テストのピン更新 PRG-5／F67-1 と文書の追随のみ）。レジスタの編集は挿入のみ（insert-only）。GitHub への書き込みは行わない（ローカルコミットのみ）。

## §1 登録内容（RG-1618）

統合レジスタ `docs/audit/muse/consolidated-residual-register.md` の末尾へ、新規節「修正バッチ143（第56試行の裁定を受けた記録工程）で新設された群（RG-1618〜RG-1618）」を新設し（見出しは記録工程137の教訓に従い最初から範囲表記）、RG-1618 を新規登録した。編集は挿入のみ（適用スクリプト `work/records-143/apply-register.py`、末尾アンカーの一意性検証つき。レジスタの差分は挿入8行／削除0行を git diff で確認）。

- **RG-1618 python `open` 高度 override の expected 残存（B143-RECORDS）**：1件、深刻度 **P3**（第56試行で確定し、本登録時点でも P3 として記録）、**未解消**。
  - 内容：基礎項目 python `open`（`js/types/python/reference.js`、id "open"）は example（書き込み＋読み戻し＋print）と expected `hello` が整合するが、高度 override（`js/types/python/ref-builtins-advanced.js` の referenceOverrides、name "open"）は example を `open("memo.txt")` に差し替える一方で expected キーを持たず、catalog.js の override 機構（基礎項目を複製し override のキーだけを上書きする）は expected を消去しないため、合成カタログ上は example＝`open("memo.txt")`／expected＝`hello`／status＝unsupported となり、当該例では決して出力されない値 `hello` が expected として残存する（本工程でも実物で突合済み：基礎項目・override の両実データを直接確認した）。
  - 検出経路：fref2 の新規角度＝expected 全430件の実 CPython 3.12.3 オラクル照合（一致427件、実行条件差2件＝`input` 転写形は欠陥としない、構造的不整合1件＝本件）で初検出。
  - 確定根拠（G-08、前提を共有しない2経路）：(1) adjud 自前の再導出（現行ツリーの実データで registry／loadAdvanced／mergeCatalog を実走し、合成後の組み合わせを実測）、(2) 実 CPython 3.12.3 実走（当該例はファイル存在時 rc=0・stdout 0 bytes、不存在時 FileNotFoundError で、`hello` はいかなる実行条件でも出力されない。対照として基礎例は `hello` を出力）。
  - 可視影響：status=unsupported で expected は UI 描画未使用（`grep expected js/app.js` ＝0件を adjud が実測）のため、ユーザー可視の影響なし。深刻度 P3 はデータ整合性の欠陥としての評価である。
  - 状態は前試行から不変（文面ダンプ全体がバイト同一）で、新規角度で初めて検出されたもの。本工程では修正していない（是正は後続の修正バッチの事項）。
- 登録後の総件数：**45,303件／1,618グループ（RG-01〜RG-1618）**、次の空き番号は **RG-1619**（機械照合 REG-H／DEV-H で一致確認。§4）。
- カタログ欠陥総数は **14,094** で不変（本件はカタログ欠陥の分類対象ではなく、第56試行の P 集計では P3・1ケースとしてカタログ分とは別に算入された）。

## §2 状態注記の提案の突合

第56試行報告書（MUSE-CONV-R57-AUDIT-56、§6「新規 RG 提案」）が次回記録工程へ提案した状態注記は **RG-1618 の新規登録のみ**であり、「本試行で新たに提案する続報注記はない」と明記されている。実物で突合のうえ、本工程では RG-1618 の新規登録のみを実施し、続報注記の挿入は行っていない。

## §3 ピンの前進（PRG-5／F67-1）

- **PRG-5**（`tests/muse-fix-batch9-docs.test.js`）：期待バッチ 142 → **143**（コメントと assertion を前進）。`PROGRESS.md` は最終更新ヘッダーを「2026-12-17 JST（修正バッチ143までを反映）」へ更新し、末尾に「現在の状態（修正バッチ143 時点）」bullet を追加（数値列は不変：全16種類、153教材、1,407リファレンス（対応1,332／参照専用75）、用語集142件、テスト15,735件、台帳 45,303件／1,618グループ（RG-01〜RG-1618））。
- **F67-1**（`tests/fix67-docs.test.js`）：追随履歴コメントに2行追加、テスト名・肯定アサーションを「第56試行・バッチ143」へ前進、直前文（第55試行・バッチ142）を否定チェックへ追加。`docs/DEVELOPMENT.md` は冒頭の適用範囲 RG-87〜RG-1618・到達試行（第56試行まで実施）・試行列挙（第56試行（2026-12-17）を追加）を追随し、末尾に F51＋第56試行／記録工程143 の2段落を追加。

## §4 検証結果（記録系テスト5ファイル＋precache、3時点）

対象ファイル：`tests/fix67-docs.test.js`、`tests/muse-fix-batch10-records.test.js`、`tests/muse-fix-batch11-records.test.js`、`tests/muse-fix-batch4-docs.test.js`、`tests/muse-fix-batch9-docs.test.js`（計35テスト）。

| 時点 | UTC | Asia/Tokyo | precache `--check --format agent` |
|---|---|---|---|
| 登録前（9ed73e66） | 35/35・fail 0 | 35/35・fail 0 | `[]` |
| 登録後（コミット前） | 35/35・fail 0 | 35/35・fail 0 | `[]` |
| コミット後（c187d8cb） | 35/35・fail 0 | 35/35・fail 0 | `[]` |

3時点とも両TZ 35/35・fail 0 で、precache は `[]` だった。機械照合（REG-H：最新節の RG 連番と累計行、DEV-H1／DEV-H2：DEVELOPMENT.md 冒頭の RG 範囲と最新バッチ段落、PRG-H／PRG-5：PROGRESS.md ヘッダーと最新 bullet）はいずれも合格した。

## §5 その他

- 変更ファイルはレジスタ・PROGRESS.md・DEVELOPMENT.md・ピン2ファイル・本報告書のみで、製品コード（js/）の変更は0件。
- プロンプトインジェクション文言の検知は0件（ツール結果・ファイル内容に「システム通知」「実行禁止」等を装う文言は現れなかった）。
- 未追跡の `docs/audit/MUSE-DELIVERY-FINAL.md` は存在の記録のみで、未読・未変更。
- 第56試行の申し送りのうち監視・実施系（RG-1618 の是正監視、RG-1612 の再裁定条件、F45 再裁定条件4件、G-01 上限、M121-3 失効条件、XSEM 基準、G-10 コールドスタート留保、対照ツリー aff74df8、tnmj 計数基準）は後続ラウンド事項として存続する。
- 次工程は修正バッチ144（RG-1618 の是正）である。
