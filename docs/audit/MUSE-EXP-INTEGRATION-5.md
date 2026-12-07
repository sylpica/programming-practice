# 拡張統合バッチ5 統合報告（MUSE-EXP-INTEGRATION-5）

- 実施日： 2026-11-19（JST）
- 土台： 修正バッチ26 統合ツリー（475fe13、台帳 RG-689 まで）
- 対象： 拡張フェーズ第5ブロック E5（C 高度差分の未対応342件の対応化）の成果コミット 6306b1a（ブロック側コピー `work/exp-e5-c/`、土台 34f08e9 の直接の子、13ファイル）を正本ツリーへ統合する。E5 の報告書は `docs/audit/EXP-E5-C.md`。
- 結論： cherry-pick はコンフリクトなく完了し（正本側の取り込みコミット 1382314、13ファイル。対象オブジェクトが正本側に無かったため E5 作業ツリーから fetch して取り込んだ）、台帳へ RG-690（348件）を新設した。C 高度差分の未対応は 342→294（対応化48／新規未対応化0）となり、総数は全種別不変である。アサーションの削除・弱体化は行っていない（E5 側のテストピン是正2箇所は §2 のとおり実測値への追随として検証済み）。`js/core/c-family.js` の E5 変更は全て C 限定ゲート内であり、先行統合された E4 の C# 専用ガード変更とはテキスト競合なく自動マージされ、双方が共存する。他言語への影響はない。
- 台帳： RG-690 を新設。本バッチ後の累計は 3,981 件／690 グループ（RG-01〜RG-690）。

## 1. 変更ファイル

E5 取り込み分（cherry-pick、13ファイル）：

| ファイル | 変更 |
|---|---|
| docs/audit/EXP-E5-C.md | E5 報告書（新規） |
| js/core/c-family.js | C 限定ゲートのみ：宣言パーサが C でのみ div_t／ldiv_t／lldiv_t／imaxdiv_t／FILE を型として受理、FILE はポインタ宣言子でのみ宣言可、div 系の構造体値は数値変換を受けず保持、stdin／stdout／stderr は同名のユーザ変数未宣言の場合に限り標準ストリームとして解決 |
| js/types/c/lib-stdio-advanced.js | B6 の sscanf から走査核 scanCore を切り出して共有化、ストリーム系31件とワイド入出力7件の実装（メモリ内ファイルモデル） |
| js/types/c/lib-stdlib-advanced.js | div 系4件（div, ldiv, lldiv, imaxdiv）、setlocale |
| js/types/c/lib-string-advanced.js | ERRNO_MESSAGES の export 追加のみ（表は無変更） |
| js/types/c/lib-wide-advanced.js | wctype 記述子系4件（wctype, iswctype, wctrans, towctrans）、mbsinit |
| js/types/c/ref-stdio-advanced.js | ストリーム系31件を追加 |
| js/types/c/ref-stdlib-advanced.js | div 系4件と setlocale の5件を追加 |
| js/types/c/ref-wide-advanced.js | 5件を supported 化、ワイド入出力7件を追加、ヘッダ件数と btowc の caution の setlocale 言及を実態へ是正 |
| js/types/c/ref-unsupported-advanced.js | 対応化に伴い43件を除去、ヘッダ更新 |
| tests/muse-exp-e5-c.test.js | 新規19件。対応化48件の正の照合と残置代表の正直な停止の確認 |
| tests/muse-adv-b6-stdio.test.js | ref-stdio 件数ピン 3 → 34（実測への是正） |
| tests/muse-adv-b6-stdlib.test.js | ref-stdlib 件数ピン 25 → 30（実測への是正） |

統合側の追加変更：

| ファイル | 変更 |
|---|---|
| docs/audit/muse/consolidated-residual-register.md | RG-690 を新設し、累計を 3,981件／690グループへ更新 |
| PROGRESS.md | 「現在の状態（修正バッチ27 時点）」bullet を追加し、最終更新ヘッダを「修正バッチ27までを反映」へ更新 |
| docs/DEVELOPMENT.md | 冒頭の適用済み RG 範囲を RG-690 へ更新し、修正バッチ27の段落を追加 |
| precache.js | `node scripts/precache.mjs` で再生成し `--check` 合格を確認（生成ハッシュのみ追随。E5 の変更は遅延資産の内容変更であり、ファイル集合と起動閉包に変化はない） |
| docs/audit/MUSE-EXP-INTEGRATION-5.md | 本報告書（新規） |

## 2. 統合内容（E5 の処置）

対象は C 高度差分（全611件＝対応269／未対応342。未対応の所在は ref-unsupported 298件＋ref-wide 44件）の未対応342件。実 gcc 13.3.0（glibc、LC_ALL=C）との実走照合で裁定し、対応化48件／残置294件とした。新規に未対応化した項目は0件である。計画時の見立てとの差異として、複素数は21件ではなく69件であり、計画に無かった wctype 記述子系と mbsinit が値で完結するため対応化可能だった。

- **対応化48件**：stdio 狭義ストリーム31件（メモリ内ファイルモデル：仮想FSは実行ごとに空から始まり、ストリーム間ではファイル実体を共有し、モデル errno を perror が参照する。バッファリングは再現せず即時反映）、div 系4件、setlocale 1件（"C" 固定ロケールの範囲）、wctype 記述子系4件、mbsinit 1件（NULL のみ）、ワイド入出力7件（"C" ロケールの ASCII 前提）。
- **走査核の共有化**：fscanf／scanf は B6 の sscanf 実装から走査核 scanCore を切り出して共有した。B6 で gcc 照合済みの戻り値の意味論は一切変えていない。
- **gcc 照合と glibc 癖の再現**：エンジン側プローブ51ケースと新規テスト19件で再照合し全件一致（誤対応化ゼロ）。再現した癖の主なもの：fscanf だけは書込専用でも指標を立てずに EOF を返す、ungetc は書込専用でも成功し次の読み取りでエラーなく返る、fputs 成功時は 1、puts は改行込みの文字数、fputc(300) は 44、fread の部分要素はバイト単位で書かれ位置が進む、fgets の n=1／n=0 の振る舞い。対応化した98項目（stdio 34＋stdlib 30＋wide 34）の example 全件が断片実行可能であることも担保した。
- **残置294件の理由分類**（所在ファイル別、主因で1件1分類）：ref-unsupported 側255件＝Annex K 68／<complex.h> 69／<stdatomic.h> 30／<threads.h> 25／v* 系 13／<fenv.h> 11／<time.h> 残り 9／環境・プロセス系 8／<stdarg.h> 4／qsort・bsearch 2／<signal.h> 2／<setjmp.h> 2／fgetpos・fsetpos 2／ワイドストリーム入出力 9／localeconv 1。ref-wide 側39件＝ワイド文字列・メモリ操作 21／ワイド数値変換 9／マルチバイト変換（状態依存）8／wcsftime 1。
- **共用ファイルの限定**：`js/core/c-family.js` の E5 変更は全て C 限定ゲート内であり、C++ 側は従来どおり div_t 系のみで FILE／標準ストリームの受理は広げていない。統合時の cherry-pick では E4 の C# 専用ガード変更と自動マージされ、双方の変更が有効な形で共存することを確認した。統合ゲートの全スイート（C++／C#／JS のテストを含む）両TZ fail 0 が実証である。
- **テストピン是正の照合**：tests/muse-adv-b6-stdio.test.js（3→34）と tests/muse-adv-b6-stdlib.test.js（25→30）の件数ピン是正はいずれも実測値への追随であり、同テストが全 example を実走する検証を兼ねるため、検証の除去・弱体化ではない。
- **既知残差の開示**：再現しきれない差異5点が E5 報告書 §5 に開示されている。(1) fopen のモード "rw" は glibc が受理するがモデルは EINVAL で拒否する。(2) fscanf の「符号だけ＋EOF」は走査核共有のため 0 を返す（glibc は EOF の場合あり）。(3) fclose(stdout) 後もコア printf は出力し続ける。(4) lldiv／imaxdiv の安全整数超えは「未確認」で停止する。(5) printf の %ld 不可は B6 以来のエンジン制約であり、example は (int) キャストで回避し caution に明記した。

## 3. F-02 合成突合せ

アプリ自身の合成経路（`js/types/registry.js` の全17種別定義へ `loadAdvanced` → `mergeCatalog` → `countByStatus` を適用）で統合ツリーを実測した。

- 合成リファレンス総数： **24,592件**（バッチ26から不変）。内訳は対応 9,811／未対応 13,478／未検証 1,303（バッチ26時点の対応 9,763／未対応 13,526／未検証 1,303 から、対応 +48／未対応 −48／未検証 不変）。
- C（全体 638件＝基礎27＋高度差分611）：対応 344／未対応 294。高度差分611件の分布は対応 317／未対応 294 で、E5 報告書の合成値と一致する。
- 合成 problems は全種別で0、failed のある種別は無し（異常0）。

## 4. ゲート

全ての記録編集（台帳・PROGRESS・DEVELOPMENT・precache）の完了後に実施した。

- `npm test`（CI と同一コマンド）： TZ=UTC **7,621件・通過7,620・失敗0・スキップ1**、TZ=Asia/Tokyo **7,621件・通過7,620・失敗0・スキップ1**。総数は修正バッチ26の 7,602件＋新規 E5 テスト19件と一致する。スキップ1件は修正バッチ21で明示された adv-b4-r-data2 の物理照合スキップであり、E5・本統合とは無関係である。
- ブロック側ゲートの経緯（台帳 RG-690 にも記録）：ブロック側のベースラインは両TZ fail 0（7,591件）、最終は自ツリー両TZ 7,610件・fail 0 であった。ブロック側 JST 初回実行では tests/cmd.test.js の負荷依存テスト（E5 無関係）が1件フレークしたが、同ファイル単独再実行の全通過と JST 全スイート再実行の fail 0 により環境要因と裁定済みである。統合ツリーでは両TZともフレークは発生しなかった。
- native-audit： **all_passed**（dotnet（`~/dotnet`、8.0.428）を PATH に通した完全形で、stdin を閉じて実行）。
- precache `--check`： 合格（再生成後）。

## 5. 残存事項（未確認・現状維持）

- C 高度差分の未対応294件は理由分類つきで残置した（§2）。最大の群は Annex K 68件（glibc に実装がなく実走照合ができない）と <complex.h> 69件（複素数型の宣言自体が到達不能）であり、いずれも基盤側の前提が変わらない限り個別項目の対応化はできない。
- 既知残差5点（§2）は意図的なモデル判断として開示済みであり、無断で「修正」しない。
- 実ブラウザ確認：E5 の変更は C 種別のエンジン・カタログと C 限定ゲート内に閉じ、UI 変更を含まないため、本統合では実施していない（収束フェーズのブラウザレーンで扱う）。
- 本統合は拡張フェーズの途中経過であり、収束判定ではない。収束判定は拡張完了後の統合ビルドで全角度カタログのラウンドにより行う。
