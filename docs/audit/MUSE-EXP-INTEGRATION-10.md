# 拡張統合バッチ10 統合報告（MUSE-EXP-INTEGRATION-10）

- 実施日： 2026-11-19（JST）
- 土台： 修正バッチ31 統合ツリー（f06a6ba、台帳 RG-694 まで）
- 対象： 拡張フェーズ第9ブロック E10（Python u 群の対応化）の成果コミット 7ccab3e（ブロック側コピー `work/exp-e10-python-u/`、土台 df9ca59 の直接の子、16ファイル）を正本ツリーへ統合する。E10 の報告書は `docs/audit/EXP-E10-PYTHON-U.md`。
- 結論： cherry-pick はコンフリクトなく完了し（正本側の取り込みコミット 805f14d、16ファイル。対象オブジェクトが正本側に無かったため E10 作業ツリーから fetch して取り込んだ。E10 の土台 df9ca59 と正本 f06a6ba は E8・E9 の2統合分ずれているが、E10 の変更は Python 種別のデータ・実装・テスト、`js/types/python/engine.js`（stdlibCtx への `ctx.run` 追加のみ）と E10 報告書に閉じており、E8（CloudFormation）・E9（R）の変更範囲と重ならない）、台帳へ RG-695（4,911件）を新設した。アサーションの削除・弱体化は行っていない（E10 側のピン更新2件は §2 のとおり統合側で diff を照合し、正当な追随と裁定した）。
- 台帳： RG-695 を新設。本バッチ後の累計は 13,718 件／695 グループ（RG-01〜RG-695）。

## 1. 変更ファイル

E10 取り込み分（cherry-pick、16ファイル）：

| ファイル | 変更 |
|---|---|
| docs/audit/EXP-E10-PYTHON-U.md | E10 報告書（新規） |
| js/types/python/impl-advanced-vfs.js | 新規。仮想 FS の中核（ノード／fd 層／stat_result・DirEntry・scandir イテレータ・ファイルオブジェクト／strerror 全表／UTF-8＋surrogateescape コーデック／OSError サブクラスの errno 対応表） |
| js/types/python/impl-advanced-os.js | 新規。os／os.path／fcntl の登録（データ定数・純粋関数・VFS 関数・structseq クラス群・理由付きスタブ） |
| js/types/python/impl-advanced-future.js | 新規。__future__ と atexit |
| js/types/python/impl-advanced-tempfile.js／impl-advanced-shutil.js／impl-advanced-fileinput.js | 新規。各モジュールの FS 完結範囲の実装 |
| js/types/python/reference-advanced-u-os.js／reference-advanced-u-runtime.js／reference-advanced-u-data-files.js | 対応化460件の反転と、u-os 残置分の理由文の項目ごと具体化 |
| js/types/python/advanced-engine.js | 新規 impl 6ファイルの import 追加 |
| js/types/python/engine.js | 基盤修正：stdlibCtx に実行単位の状態バッグ `ctx.run` を追加（追加のみ。既存挙動・簡易モードに無影響） |
| tests/muse-e10-python-u.test.js／tests/muse-e10-expected.js | 新規。対応化460件の example 実走照合（実 CPython 3.12.3 の期待値）＋監査プローブ19本＋残置の停止確認（テスト3件） |
| tests/muse-adv-b7-foundation.test.js／tests/muse-adv-b7-u.test.js | ピン更新2件（§2 で照合済み） |

統合側の追加変更：

| ファイル | 変更 |
|---|---|
| docs/audit/muse/consolidated-residual-register.md | RG-695 を新設し累計を 13,718件／695グループへ更新 |
| PROGRESS.md | 「現在の状態（修正バッチ32 時点）」bullet を追加し、最終更新ヘッダを「修正バッチ32までを反映」へ更新 |
| docs/DEVELOPMENT.md | 冒頭の適用済み RG 範囲を RG-695 へ更新し、修正バッチ32の段落を追加 |
| precache.js | `node scripts/precache.mjs` で再生成し `--check` 合格を確認（新規 impl 6ファイルを収載） |
| docs/audit/MUSE-EXP-INTEGRATION-10.md | 本報告書（新規） |

## 2. 統合内容（E10 の処置）

対象は Python 高度差分の u 群（I/O・OS・GUI・ネットワーク・プロセス系の11ファイル、全件未対応）4,899件である。前提は親裁定（2026-11-19）：値とメモリ内状態だけで完結する部分は仮想ファイルシステムモデル（実行開始時は空、内容はモデル内部の状態として保持し、前提を項目 caution に開示。E5 の C stdio メモリ内モデルが前例）で対応化してよい。実ホストが要る部分（プロセス生成・ネットワーク・GUI・実ファイルシステムへの副作用・シグナル・スレッド・実時刻や実環境への依存）は未対応のままとし、理由を項目ごとに具体化する。

- **対応化460件**（ファイル別：u-os 400／u-runtime 15／u-data-files 45）：os データ定数167件（Linux／CPython 3.12.3 の実測値）、os 不在データ59件（実物どおり AttributeError になることを対応として反転）、os 純粋関数18件、os 仮想 FS 関数57件、os.path 34件、os のクラス群60件（stat_result／statvfs_result／terminal_size／uname_result／sched_param／DirEntry／scandir.close／os.PathLike）、fcntl データ4件、__future__ 13件、atexit 2件、tempfile 15件、shutil 19件（例外3件含む）、fileinput 11件。
- **モデルの前提と開示**：仮想 FS は実行開始時に `/` と `/tmp` だけが存在しカレントは `/`、権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022、時刻は開始値 1,700,000,000 秒の論理時計（変更操作ごとに +1ms）、リンク・マウント・端末は再現しない（islink は常に False、isatty は常に False、ttyname は常に OSError 等、いずれも実物で該当しない場合の値と一致する形）。標準 fd 0 は常に EOF、アクセスモード値 3 の fd は glibc 実測どおり再現した。既知の表現差異（テキストファイルオブジェクトの型名、uname_result 等の同一性非保証、with 文が __enter__／__exit__ を呼ばないエンジン全体の制限、environ 系・statx 等は属性自体を提供しない形で停止すること等）は各項目の caution と E10 報告書 §(c) に開示した。
- **照合**：判定はすべて実 CPython 3.12.3 との差分照合（仮想 FS の初期状態を実側でも空の一時ディレクトリに揃え、umask 0o022・stdin は /dev/null・PYTHONHASHSEED=0）。対応化460件の example を実 CPython で実走した期待値と全件照合し、別手法の監査プローブ19本（パス文字列ファズ、VFS 操作列8本、structseq 構築、エラー部位32件、データ一括ダンプ等）でも全件一致・誤対応化ゼロを確認した。残置の代表13項目が正直に停止することも確認した。監査過程で実欠陥6件を発見・修正した（rename の EISDIR／ENOTEMPTY の取り違え、copy_file_range の offset 引数の無視、アクセスモード値 3 の EINVAL 拒否、structseq の count／index 欠落、構築 stat_result の st_blksize／st_blocks／st_rdev の非 None（st_blocks 換算の是正を含む）、scandir イテレータの next() 不可（ITER ハイブリッド化））。
- **残置4,439件**：理由分類つきで未対応（u-tkinter 系 1,039／u-asyncio 512／u-term 478／u-net-services 456／u-win 397／u-net 389／u-proc 361／u-data-files 残置 344／u-runtime 残置 267／u-os 残置 196）。u-os 内の残置は汎用文面を全件廃し、項目ごとの具体的な理由へ置換した。
- **基盤修正**：`js/types/python/engine.js` の stdlibCtx に実行単位の状態バッグ `ctx.run` を追加した（差分は追加のみであることを統合側で確認。B7 の基盤修正 F-A〜F-J と同格の扱いで、従来の実装は参照しないため簡易モードを含む既存挙動に影響しない）。対象範囲外の `js/engine.js` 本体には変更は無い。
- **E10 側のテストピン更新2件の照合**：統合側で diff を照合した。(1) tests/muse-adv-b7-foundation.test.js：未登録モジュールのピン `import os` を、os の登録に伴い `import socket`（未登録のまま）へ移した。理由はテスト内コメントに明記され、アサーション（未対応で停止することの照合）自体は不変である。(2) tests/muse-adv-b7-u.test.js：正規形・特記・backlog 文面の照合を status でスコープした。unsupported 項目は従来どおり全件照合（7キー＋未対応 caution＋role 由来文面）され、supported 460件は example を含む8キー・example の非空・caution が未対応文面で始まらないことを追加で照合する。例外件数は unsupported 115＋supported 3 に分けて固定し合計118は不変、件数・名前集合・source・syntax の照合は全件不変である。いずれも対応化460件の実測への正当な追随であり、既存アサーションの削除・弱体化は無いと裁定した。

## 3. F-02 合成突合せ

アプリ自身の合成経路（`js/types/registry.js` の全17種別定義へ `loadAdvanced` → `mergeCatalog` → `countByStatus` を適用）で統合ツリーを実測した。

- 合成リファレンス総数： **25,266件**（バッチ31時点から不変。新規項目の追加は無くステータスの反転のみ）。内訳は対応 10,350（+460）／未対応 13,613（−460）／未検証 1,303（不変）で、いずれも想定値と一致する。
- Python（全体 11,117件）：対応 4,749／未対応 5,107／未検証 1,261。高度差分（10,902件）は対応 4,541／未対応 5,100／未検証 1,261 で、E10 報告書の合成値と一致する。
- 合成 problems は全種別で0、failed のある種別は無し（異常0）。

## 4. ゲート

記録編集（台帳・PROGRESS・DEVELOPMENT・precache）の完了後に実施した。

- `npm test`（CI と同一コマンド）：総数 **7,713件**（修正バッチ31の 7,710件＋E10 由来の新規3件（tests/muse-e10-python-u.test.js）と一致）。結果は TZ=UTC **pass 7,712・fail 0・skip 1**、TZ=Asia/Tokyo **pass 7,712・fail 0・skip 1** で、両環境ともフレークなしの全通過であった。スキップ1件は修正バッチ21で明示された adv-b4-r-data2 の物理照合スキップであり、E10・本統合とは無関係である。なお記録編集前の統合側の予備実行（UTC）では cmd の path-cap テストが1度だけ上限到達で失敗したが、これは既知の壁時計依存フレーク型（E10 ブロック側でもベースツリー対照により環境性と裁定済み）であり、その後の両環境の実行では再現しなかった。
- ブロック側ゲートの経緯（台帳 RG-695 にも記録）：ブロック側の自ツリー全スイートは UTC fail 2／JST fail 3で、内訳は precache 振り分け1件（新規 impl 6ファイル未収載が原因）と path-cap 系の壁時計依存テストであった。precache 分は統合ツリーでの再生成により解消したことを上記ゲートで確認した（precache 関連テストは両環境とも通過）。path-cap 分はブロック側でベースツリー対照（powershell は土台・自ツリー双方が単独通過、cmd は土台・自ツリーが同一の失敗）により環境性フレークと裁定済みである。
- native-audit： **all_passed**（356 checks、C# ネイティブ実行 59/59・スキップ0。dotnet（`~/dotnet`、8.0.428）を PATH に通した完全形で、stdin を閉じて実行）。
- precache `--check`： 合格（再生成後。新規 impl 6ファイルを収載）。

## 5. 残存事項（未確認・現状維持）

- 残置4,439件は理由分類つきの未対応であり、いずれも名指し停止または項目文面での開示である（黙った誤値はない）。最大の群は GUI（u-tkinter 系 1,039件）・イベントループ（u-asyncio 512件）・端末（u-term 478件）・ネットワーク（u-net-services 456件＋u-net 389件）・プロセス（u-proc 361件）で、いずれも実ホスト必須のため本モデルの対象外である。
- 仮想 FS モデルの既知の表現差異（テキストファイルオブジェクトの型名、uname_result／sched_param の同一性非保証、fileinput の StringIO 相当の扱いが無いこと等）は E10 報告書 §(c) と各項目の caution に開示済みであり、現状維持とする。
- 実ブラウザ確認は本統合では実施していない（E10 は Python 種別のデータ・実装の追加であり、表示側の変更はない）。統合ツリーでの実ブラウザ確認は収束フェーズのブラウザレーンで扱う。
- 本統合は拡張フェーズの途中経過であり、収束判定ではない。収束判定は拡張完了後の統合ビルドで全角度カタログのラウンドにより行う。
