# 拡張統合バッチ3 統合報告（MUSE-EXP-INTEGRATION-3）

- 実施日： 2026-11-19（JST）
- 土台： 修正バッチ23 統合ツリー（a18a6e6、台帳 RG-686 まで）
- 対象： 拡張フェーズ第3ブロック E1（Python 未検証の解消）の成果コミット 19ba8e0（ブロック側コピー `work/exp-e1-python-unverified/`、土台 e6b3c8d の直接の子、79ファイル）を正本ツリーへ統合する。E1 の報告書は `docs/audit/EXP-E1-PYTHON-UNVERIFIED.md`。
- 結論： cherry-pick はコンフリクトなく完了し（正本側の取り込みコミット e6b92da、内容は 19ba8e0 と同一。E2 統合分と変更ファイルが重ならないことを事前に機械確認済み）、台帳へ RG-687（1,784件）を新設した。Python の未検証は 1,776→1,261（対応化513／未対応再分類2／残置1,261）となり、総数は全種別不変である。アサーションの削除・弱体化は行っていない。E1 ツリーのテスト総数が土台比 −4件だった点は、テスト名レベルで全件特定し、根拠のある再編（対応化に伴う UNK ケース8件の除去と新規テスト4件）であることを確認した（§3）。復元は不要と裁定した。
- 台帳： RG-687 を新設。本バッチ後の累計は 3,459 件／687 グループ（RG-01〜RG-687）。

## 1. 変更ファイル

E1 取り込み分（cherry-pick、79ファイル）：

| ファイル | 変更 |
|---|---|
| docs/audit/EXP-E1-PYTHON-UNVERIFIED.md | E1 報告書（新規） |
| js/types/python/ 配下 62ファイル（reference-advanced-*.js 群、engine 系） | 群U1 の実測固定値・開示 caution、群U2 の対応化、エンジン修正4点（decimal.localcontext の復元、zoneinfo.clear_cache、lzma.is_check_supported、sys.stdlib_module_names の例題） |
| tests/muse-e1-python-unverified.test.js／tests/muse-e1-expected.js | 新規。対応化513件の例題を CPython 3.12.3 実走の期待結果と照合（例外クラス一致・UNK 不関与まで検査） |
| tests/muse-adv-b6-pybuiltins.test.js／tests/muse-adv-b7-g1／g2／g3／g4／g6／g7／g8／g9／g10／g11／r5 の各 .test.js（＋g3／g8 の expected） | 状態分布 pin の実測値への前進、F-04 期待表への対応化項目の追加、G9 UNK ケース表からの固定化8件の除去、G11 diag ケースからの ZLIB_VERSION 除去、R5 の get_clock_info の KW_OK への移動 |

統合側の追加変更：

| ファイル | 変更 |
|---|---|
| docs/audit/muse/consolidated-residual-register.md | RG-687 を新設し、累計を 3,459件／687グループへ更新 |
| PROGRESS.md | 「現在の状態（修正バッチ24 時点）」bullet を追加し、最終更新ヘッダを「修正バッチ24までを反映」へ更新 |
| docs/DEVELOPMENT.md | 冒頭の適用済み RG 範囲を RG-687 へ更新し、修正バッチ24の段落を追加 |
| precache.js | `node scripts/precache.mjs` で再生成を試行し `--check` 合格を確認。E1 の js 変更は全て遅延（lazy）資産の内容変更であり、ファイル集合と起動閉包の内容に変化がないため、生成物はバッチ23時点とバイト同一である（世代ハッシュは遅延資産についてはファイル名のみを含む設計＝修正バッチ20） |
| docs/audit/MUSE-EXP-INTEGRATION-3.md | 本報告書（新規） |

## 2. 統合内容（E1 の処置）

対象は Python の未検証 1,776件。全件を実 CPython 3.12.3（Linux）で実走し、アプリエンジンとの差分照合（例題の出力・例外クラス＋代入変数の repr ダイジェストによる厳密照合）で裁定した。

- 群U1（プラットフォーム・環境の事実）：実施前裁定のモデル規約「Linux／CPython 3.12.3 に値を固定し、その旨を項目内で開示する」を適用した。errno 156件・stat 57件は全件対応化（存在しない定数は実装から除去し、実 CPython と同じく AttributeError になる「不在の対応化」を含む）。sys 68件（structseq ファクトリ新設による実測固定。maxsize と hash_info.modulus は整数モデル上限のため残置）、locale 82件（モデルロケール C.UTF-8 として定数・状態モデル・format_string を実装）、platform 19件、sysconfig 13件（全1,018変数を実測埋め込み）、site 2件、gc 7件、time 14件、zlib 5件、lzma 1件。
- 群U2（証拠ベースの対応化89件）：スタブ例題の項目は例題一致を証拠とせず、identity プローブで値・型の一致を確認できた40件のみ対応化し、例題の差分照合で49件を対応化した。不在の対応化（zipfile.ZipInfo.CRC／header_offset、ast.AST._field_types、WindowsError）を含む。
- 未対応への再分類2件：pkgutil.ModuleInfo、time.pthread_getcpuclockid（エンジンが未対応で正直に停止することを実走確認）。
- エンジン修正4点：(1) decimal.localcontext の `__exit__` が元のコンテキストを復元しない実不具合を修正（メソッドディスパッチごとの self.data 複製が原因。WeakMap 保持へ変更し prec 7→28 の復元が実測一致。あわせて項目例題の import 欠落を是正）。(2) zoneinfo.ZoneInfo.clear_cache を未検証 diag 付き実装から no-op 実装へ。(3) lzma.is_check_supported を実装（混入した未インポート参照はブロック監査で検出・修正済み）。(4) sys.stdlib_module_names の例題を決定論的な形（len／所属判定）へ変更。
- 自己監査の経緯：注記 print スタブ例題85件を例題の文字列一致だけで対応化した過大フリップをブロック側が自己検出し、85件全てを元の未検証へ差し戻したうえで実挙動プローブを新規作成して再判定した（再対応化8件、77件は未検証が正しいと実測確定）。最終監査では対応化513件を厳密再照合し、511件完全一致、残り2件は監査ハーネスの合成ダイジェスト行のみの差と裁定した。
- 親裁定：builtins の copyright／credits／license（3件）は、B6 ブロックの裁定（エンジンでは未定義名として停止しテストで固定）を維持し、基盤エンジンへの _Printer 値の追加は行わない（フェイリス裁定、2026-11-19）。項目は未検証のまま理由を明記して残置する。
- 残置1,261件の主な理由：モジュール自体が 3.12.3 に無い（compression.zstd 61、annotationlib 7。カタログは 3.15 文書基準）／bytes の値表現がエンジンに無い（io・bz2・tarfile 等）／実フレーム・実パーサ等への introspection（inspect 57、xml 群254、email 群 約110、importlib 群 約110、unittest 群 約75 等）／起動・実行時状態とホスト事実（sys 52、time 20 等）／整数モデル上限（uuid.UUID.int 等）／実挙動プローブで不達確定分（weakref 20、enum 24、types 19、contextlib 8 等）。

## 3. テスト総数差異（−4件）の特定

E1 ツリーの全スイート総数は 7,577件で、土台 e6b3c8d（7,581件）から4件減っていた。統合時に、両ツリーの全テスト名を TAP 出力から抽出・突合し（延べ 7,581／7,577 件、多重集合として比較）、差異を全件特定した。

- **減少 −8件**：`B7 G9 unverified-is-unknown:` の per-case テスト8件（対象プログラムは `print(errno.EPERM)`、`print(errno.errorcode)`、`print(locale.LC_ALL)`、`print(platform.system())`、`print(stat.FILE_ATTRIBUTE_ARCHIVE)`、`print(sys.platform)`、`print(sys.version)`、`print(sysconfig.get_platform())`）。これらは「未検証項目は UNK で止まる」ことを検証するケースであり、対象8項目が E1 で対応化されたため、G9 の UNK ケース表から除去された（E1 報告書 §9 に「G9 の UNK ケース表から固定化された8件を除去」と根拠の記録がある）。残せば対応済み項目に未検証を期待する虚偽のアサーションになるため、除去は必然である。当該8プログラムは、G9 の SUPPORTED_EXAMPLES 表（`B7 G9: supported 468件の例題が期待出力と一致（F-04）` が全件実行）と新規 E1 照合テスト（`tests/muse-e1-expected.js`）の双方に収載され、正の照合対象として存続することを統合時に実測確認した（8件全て両ファイルに存在）。
- **増加 +4件**：`E1 対応化項目：例題の実走照合（CPython 3.12.3 実測）`（新規ファイル）、`G11 F-04: 不在項目は AttributeError で止まる（E1）`（新規）、`B7 G3 F-04: re.RegexFlag`（G3 の項目別生成テスト。RegexFlag の supported 化に伴う生成）、`F-04 example: decimal.localcontext`（項目別生成テスト。localcontext の supported 化に伴う生成）。
- **改名（件数差なし）**：`B7 G6 F-04: supported 例題193件が全件実行できる` → `…210件…`、`B7 G9: supported 64件の例題が期待出力と一致（F-04）` → `…468件…` は、supported 件数を名前に含む同一テストの改名である。
- **見かけの差異（件数差なし）**：棚卸し実物照合テスト6件は、土台側の抽出をリポジトリ外（/tmp の worktree）で実行したため棚卸しファイルが見つからず TAP 名に `# SKIP` 注記が付いたもので、同一テストである。
- 結論：−8＋4＝−4 が完全に説明でき、根拠のない削除・弱体化は無い。復元は不要と裁定した。統合ツリーの想定総数は 7,588−4＝**7,584件**である。

## 4. F-02 合成突合せ

アプリ自身の合成経路（`js/types/registry.js` の全17種別定義へ `loadAdvanced` → `mergeCatalog` → `countByStatus` を適用）で実測した。

- 合成リファレンス総数： **24,592件**（バッチ23から不変）。内訳は対応 9,745／未対応 13,544／未検証 1,303（バッチ23時点の対応 9,232／未対応 13,542／未検証 1,818 から、対応 +513／未対応 +2／未検証 −515）。
- Python（全体 11,117件）：対応 4,263／未対応 5,593／未検証 1,261。うち高度差分（10,902件）は対応 4,055／未対応 5,586／未検証 1,261 で、E1 報告書の分布と一致する。
- 合成 problems は全種別で0、failed のある種別は無し（異常0）。

## 5. ゲート

全ての記録編集の完了後に実施した（RG-630 の教訓）。

- `npm test`（CI と同一コマンド）： TZ=UTC **7,584件・通過7,583・失敗0・スキップ1**、TZ=Asia/Tokyo **7,584件・通過7,583・失敗0・スキップ1**。スキップ1件は修正バッチ21で明示された adv-b4-r-data2 の物理照合スキップであり、E1・本統合とは無関係である。
- native-audit： all_passed（stdin を閉じて実行）。
- precache `--check`： 合格（再生成後。生成物はバッチ23時点とバイト同一。理由は §1 のとおり）。
- F-02 系の合成突合せ： 総数 24,592・異常0（§4）。

## 6. 残存事項（未確認・現状維持）

- Python の未検証1,261件は理由分類つきで残置した（§2）。大半はモデルに実フレーム・実パーサ・bytes 値表現が無いことに起因し、照合系ランタイム（3.12.3）にモジュール自体が無い群（zstd 等）はカタログの文書基準（3.15）との版差によるものである。
- builtins の copyright／credits／license は親裁定により B6 裁定を維持し、未検証のまま残置する（_Printer 値の追加は行わない）。
- sys.maxsize と sys.hash_info.modulus はエンジンの整数モデル上限を超えるため、誤った値を出すより未検証のまま理由明記で残置した（E1 の判断を統合側でも是認する）。
- 実ブラウザ確認：E1 の変更は Python 種別のエンジン・カタログに閉じ、UI 変更を含まないため、本統合では実施していない（親側の確認対象として残す）。
- 本統合は拡張フェーズの途中経過であり、収束判定ではない。収束判定は拡張完了後の統合ビルドで全角度カタログのラウンドにより行う。
