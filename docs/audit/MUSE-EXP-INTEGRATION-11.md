# 拡張統合バッチ11 統合報告（MUSE-EXP-INTEGRATION-11）

- 実施日： 2026-11-19（JST）
- 土台： 修正バッチ32 統合ツリー（cb1dd0c、台帳 RG-695 まで）
- 対象： 拡張フェーズ第10ブロック E11（残りの種別の未対応の棚卸しと対応化）の成果コミット 3409ea4（ブロック側コピー `work/exp-e11-rest/`、土台 df9ca59 の直接の子、19ファイル）を正本ツリーへ統合する。E11 の報告書は `docs/audit/EXP-E11-REST.md`。
- 結論： cherry-pick はコンフリクトなく完了し（正本側の取り込みコミット 76e987c、19ファイル。対象オブジェクトが正本側に無かったため E11 作業ツリーから fetch して取り込んだ。E11 の土台 df9ca59 と正本 cb1dd0c は E8・E9・E10 の3統合分ずれているが、E11 の変更は基礎エンジン（js/engine.js）、js/content.js、vba／imagej 種別のファイルと関連テストピンに閉じており、E8（CloudFormation）・E9（R）・E10（Python）の変更範囲と重ならない）、台帳へ RG-696（1,181件）を新設した。アサーションの削除・弱体化は行っていない（E11 側のピン更新7ファイルは §2 のとおり統合側で diff を照合し、正当な追随と裁定した）。
- 台帳： RG-696 を新設。本バッチ後の累計は 14,899 件／696 グループ（RG-01〜RG-696）。

## 1. 変更ファイル

E11 取り込み分（cherry-pick、19ファイル）：

| ファイル | 変更 |
|---|---|
| docs/audit/EXP-E11-REST.md | E11 報告書（新規） |
| js/engine.js | VBA 基礎エンジンへメモリ内ファイルモデルを実装（ファイル番号ノード、`#`／`;` の字句受理、Print #／Debug.Print 共通の出力リスト解析、実 VBA エラー番号での停止、終了時状態への「ファイルの内容」表示の基盤） |
| js/content.js | 基礎項目 FreeFile／CurDir の syntax・caution をモデルの確定値に随伴変更 |
| js/types/vba/functions-advanced.js | ファイル関数10件＋文・override の高度ハンドラ追加 |
| js/types/vba/index.js | 終了時の状態表示に「ファイルの内容」グループを追加。usedReferences 除外コメントの理由文面を実態に更新 |
| js/types/vba/reference-advanced.js | 対応化28件の反転、残置（Get／Put／Lock／Unlock 等）の理由具体化、対応化項目の example 書き換え |
| js/types/imagej/engine-advanced-pure.js／engine-advanced-state.js | setTool の状態に基づく toolID／IJ.getToolName／String.copy／String.paste の実装 |
| js/types/imagej/reference-advanced.js | 対応化4件の反転と caution の実態化、String.copyResults の理由具体化 |
| docs/audit/reference-r2.json | FreeFile／CurDir の2行の fields 同期＋sha256 再計算 |
| tests/exp-e11-vba-files.test.js／tests/exp-e11-imagej.test.js | 新規（16件／9件） |
| tests/adv-b4-vba-data.test.js／adv-b4-audit-vba.test.js／adv-b4-vba-eng.test.js／adv-b3-imagej-pure.test.js／muse-fix-batch8-vbasweep.test.js／muse-fix-ref-vba.test.js／muse-fix-vba.test.js | 既存ピン更新7ファイル（§2 で照合済み） |

統合側の追加変更：

| ファイル | 変更 |
|---|---|
| docs/audit/muse/consolidated-residual-register.md | RG-696 を新設し累計を 14,899件／696グループへ更新 |
| PROGRESS.md | 「現在の状態（修正バッチ33 時点）」bullet を追加し、最終更新ヘッダを「修正バッチ33までを反映」へ更新 |
| docs/DEVELOPMENT.md | 冒頭の適用済み RG 範囲を RG-696 へ更新し、修正バッチ33の段落を追加 |
| precache.js | `node scripts/precache.mjs` で再生成し `--check` 合格を確認 |
| docs/audit/MUSE-EXP-INTEGRATION-11.md | 本報告書（新規） |

## 2. 統合内容（E11 の処置）

対象は9種別（VBA／ImageJ／PowerShell／AutoHotkey／cmd／UI.Vision／Power Apps／JavaScript／Power Automate WDL）の高度差分の未対応 1,170件の棚卸しである。母数はアプリ自身の loadAdvanced＋mergeCatalog 経路で実測され、種別ごとの未対応は VBA 79→51／ImageJ 48→44／PowerShell 189（不変）／AutoHotkey 307（不変）／cmd 269（不変）／UI.Vision 44（不変）／Power Apps 52（不変）／JavaScript 161（不変）／WDL 21（不変）となった。

- **対応化32件**：VBA 28件はメモリ内ファイルモデルを基礎エンジン（js/engine.js）に実装して対応化した（関数10＝EOF／FileAttr／FileDateTime／FileLen／Input／Loc／LOF／Seek／Spc／Tab、文15＝Open／Close／Reset／Print #／Write #／Input #／Line Input #／Width #／ChDir／ChDrive／FileCopy／Kill／MkDir／Name／RmDir、override 3＝Dir／GetAttr／SetAttr。Seek は文形も実装したが項目は1件に統合）。E5（C stdio）と同じメモリ内モデルの前例であり、単一エンジン原則のため簡易モードでも同じコードは同じ結果になる。ImageJ 4件は、setTool が高度エンジン側で既に実装され現在のツールを状態に保持していたのに toolID と IJ.getToolName が誤った前提で未対応登録されていた是正（toolID／IJ.getToolName／String.copy／String.paste）。
- **モデルの前提と判定事項**：VBA モデルは実行開始時は空で実ファイルに触れず、内容は文字列で保持し位置・長さは文字数＝バイト数として数え、書き込みは即時反映する。Open の対応モードは Input／Output／Append のみ。FileDateTime は日時を保持しないため「実行時に決まる値」を返す。一次資料で確定できなかった点（Close の未オープン番号と Dir の列挙終了後の継続呼び出しはエラー52、同一パスの二重オープンは Input＋Input のみ許可、Input 関数の残量不足は残り全部を返す、SetAttr は属性の組み合わせへの置き換え、等）はモデル裁定として各項目の caution に開示した。ImageJ は Toolbar.java が入手できなかったため、名前が一意に決まらない ID スロットの IJ.getToolName を未確定値のままにした。
- **証拠の強さ**：VBA／ImageJ とも実ランタイムは無く、証拠は一次資料（Microsoft Learn／MS-VBAL 相当の VBA-Docs、ImageJ 公式 functions.html と本体ソース Functions.java 等）のみで、実 Excel／実 ImageJ での照合はしていない。対応化した全項目の caution にその旨を明記した。ブロック内監査では、VBA example 実走マトリクス（全211件）、宣言↔ハンドラ双方向照合（91＝91）、新規テスト25件、残置理由の機械点検で誤対応化ゼロを確認している。
- **残置1,138件**：理由を具体化して未対応を維持した。VBA は Get／Put と Open For Random／Binary（レコードのバイト表現を一次資料だけでは確定できない）と Lock／Unlock（他プロセスとの排他制御で効果を観測できない）。他種別はホスト依存・基盤不在が本質であり（PowerShell のホスト／セッション系コマンドレットと Format 系、AutoHotkey の GUI／コールバック／オブジェクト内部、cmd の外部プログラム群、UI.Vision のラベルジャンプと視覚照合、Power Apps のデータソース接続、JavaScript のコールバック／イテレータ／非同期、WDL のワークフロー実行時コンテキスト）、理由文が項目固有または機構ファミリー単位で具体的に書かれていることを点検済みである。既知の残件として、括弧なしの String.paste は基礎エンジンのドット名評価経路では未確定値になる（簡易モードでも同挙動。収束フェーズで扱う候補）。
- **E11 側のテストピン更新7ファイルの照合**：統合側で報告書 §6 の一覧と diff を突き合わせた。(1) adv-b4-vba-data：内訳 対応132／未対応79 → 160／51 と Seek の両形対応化。(2) adv-b4-audit-vba：内訳ピン、ハンドラ照合 81→91（文ノード実装の16件・出力リスト専用の Spc／Tab・基礎項目のための CurDir／FreeFile ハンドラを注記付きで除外する範囲精密化）、F-03 一覧から対応化10件を除外。(3) adv-b4-vba-eng：名指し停止一覧から Dir／GetAttr／FileLen を除外。(4) adv-b3-imagej-pure：String.copy／paste の停止ピンを往復・未確定値の挙動ピンへ。(5) muse-fix-batch8-vbasweep：Dir を B4 裁定と同じ例外扱いへ追加し、GetAttr／Dir／SetAttr のピンを「53 で正直に停止／空モデルで実行可」の実挙動ピンへ。(6) muse-fix-ref-vba／muse-fix-vba（RG-24）：CurDir／FreeFile のピンを確定値（C:\／1）へ（他の6件は不変）。いずれも対応化32件と随伴変更の実測への正当な追随であり、停止ピンを実挙動ピンへ置き換えたもので、アサーションの削除・弱体化は無いと裁定した。
- **reference-r2.json の同期確認**：FreeFile／CurDir の2行について、fields の caution が js/content.js の新文面と一致し、sha256 が正規方式で再計算されていることを、tests/muse-fix-batch10-records.test.js の全行 sha256 再計算照合（統合側で実行し合格）で確認した。

## 3. F-02 合成突合せ

アプリ自身の合成経路（`js/types/registry.js` の全17種別定義へ `loadAdvanced` → `mergeCatalog` → `countByStatus` を適用）で統合ツリーを実測した。

- 合成リファレンス総数： **25,266件**（バッチ32時点から不変。新規項目の追加は無くステータスの反転のみ）。内訳は対応 10,382（+32）／未対応 13,581（−32）／未検証 1,303（不変）で、いずれも想定値と一致する。
- VBA（全体 539件）：対応 478／未対応 61／未検証 0。高度差分（211件）は対応 160／未対応 51 で、E11 報告書の合成値と一致する。
- ImageJ（全体 566件）：対応 513／未対応 49／未検証 4。高度差分（398件）の未対応は 44 で、E11 報告書の合成値と一致する。
- 合成 problems は全種別で0、failed のある種別は無し（異常0）。

## 4. ゲート

記録編集（台帳・PROGRESS・DEVELOPMENT・precache）の完了後に実施した。

- `npm test`（CI と同一コマンド）：総数 **7,738件**（修正バッチ32の 7,713件＋E11 由来の新規25件（tests/exp-e11-vba-files.test.js 16件／tests/exp-e11-imagej.test.js 9件）と一致）。結果は TZ=UTC **pass 7,737・fail 0・skip 1**、TZ=Asia/Tokyo **pass 7,737・fail 0・skip 1** で、両環境ともフレークなしの全通過であった。スキップ1件は修正バッチ21で明示された adv-b4-r-data2 の物理照合スキップであり、E11・本統合とは無関係である。
- native-audit： **all_passed**（356 checks、C# ネイティブ実行 59/59・スキップ0。dotnet（`~/dotnet`、8.0.428）を PATH に通した完全形で、stdin を閉じて実行）。
- precache：統合ツリーで再生成し `--check` 合格（E11 の変更は既存ファイルの内容変更のみで、ファイル集合の変化は無い）。
- ブロック側ゲートの経緯（台帳 RG-696 にも記録）：ブロック側の自ツリー全スイートは 7,717件で、UTC fail 2／JST fail 1はいずれもパス上限系の時間依存テストのみであり、単体実行では自ツリー・pristine な df9ca59 対照ツリーの双方で合格したことから環境性フレークとブロック側で裁定済みである（統合ツリーの最終ゲートでは両環境とも再現しなかった）。

## 5. 残存事項

- 未対応1,138件の理由分類は RG-696 と E11 報告書 §2・§4 のとおり。収束判定は拡張完了後の統合ビルドで行う（本統合自体は収束判定ではない）。
- 既知の残件（収束フェーズで扱う候補）：括弧なし String.paste の評価経路の癖（ImageJ）、Get／Put と Random／Binary（バイト表現の確定が前提）、Lock／Unlock。
- 実ブラウザ確認は収束フェーズ送り。
