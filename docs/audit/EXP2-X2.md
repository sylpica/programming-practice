# EXP2-X2 報告書 — 拡張フェーズ2・ブロック X2（C 残置：複素数／Annex K／ワイド文字列）

作業ツリー: `work/exp2-x2/`（正本 repo-reffix HEAD ed2b80c のコピー）。共有ファイル（台帳・PROGRESS.md・DEVELOPMENT.md・precache・状態ファイル）には一切触れていない。GitHub 書き込みなし。

## 1. F-02 件数（アプリ自身の mergeCatalog / countByStatus で独立導出）

| 時点 | 総数 | supported | unsupported | unverified | 構成問題 |
|---|---|---|---|---|---|
| 開始時 | 638 | 344 | 294 | 0 | [] |
| 終了時 | 638 | 487 | 151 | 0 | [] |

対応化は合計 **143 件**（344 + 143 = 487、294 − 143 = 151 で整合）。

- 複素数 69 件（ref-complex 全件 supported）
- ワイド 38 件（ref-wide は 87 件中 86 supported、残置は wcsftime のみ）
- Annex K 36 件（ref-unsupported から ref-stdio へ 11、ref-string へ 11、ref-wide へ 14 を移設。ref-unsupported は 150 件に）

パート別終了時: math 183/183、string 47/47、stdlib 30/30、stdio 45/45、wide 87（86/1）、complex 69/69、unsupported ファイル 150（全件 unsupported）、base 27/27。

## 2. 対応化した項目と根拠

### 2.1 複素数 69 件（新規 lib-complex-advanced.js / ref-complex-advanced.js）

- C 側に `_Complex` の値モデルを新設（値 = `{__complex:{re, im}}`）。宣言パーサは全綴り（`float/double/long double complex`、`_Complex` 前置、`long complex` ≡ `double complex` は gcc 実測）を畳み込み、sizeof 8/16/32 を再現。識別子 `I`、四則演算（乗算・除算は libgcc `__muldc3`/`__divdc3` のアルゴリズム、除算はスケーリング経路でビット一致を確認）、==/!= の成分比較、実数との相互キャスト（実部／虚部 0）を実装。複素数への関係演算・ビット演算は CompileError。
- `<complex.h>` 全 69 ハンドラ（22 基礎関数 × f/l/無印の 3 変種 + CMPLX/CMPLXF/CMPLXL）。
- **検証**: gcc 13.3（glibc）実走グリッドとの差分照合ハーネス 2 本 — 関数グリッド **799 ケース全通過**（ビット一致または相対誤差 1e-12 以内。ctan/ctanh のみ二倍角再構成由来の許容ケース約 15 件あり、リファレンスに開示）、算術ペア **88 ケース全ビット一致**。Annex G の隅角（符号付きゼロ、分岐切断、cpow の零底）は定数畳み込みではなく volatile な実行時値で実測して符号化した（glibc の実行時挙動は MPC の定数畳み込みと異なる箇所があるため）。なお C に複素余接は存在せず、`ctan` = 正接・`ctanh` = 双曲正接であることを 3 経路で確認済み。

### 2.2 ワイド文字列 38 件（lib-wide-advanced.js へ追加）

- ワイド文字列・メモリ 21（wcscpy〜wmemset、wcstok は wchar_t** 状態を明示）、ワイド数値変換 9（wcstol 系。狭文字列側の scanInt/scanFloat を輸出して共用し、シャドウ文字列手法で消費カウント = 要素数に一致）、多バイト変換 8（mbtowc/mbrtowc/mbsrtowcs/wcsrtombs/mbrtoc16/mbrtoc32/mbstowcs/wcstombs）。いずれも gcc 実走で照合。
- **モデル規約（リファレンスに開示）**: 比較関数の戻り値は符号のみ（−1/0/+1）— glibc の返す差分の大きさ自体が内部で一貫しないため（狭文字列 strcmp の差分規約とは異なることを明記）。"C" ロケールでは wcscoll = wcscmp、wcsxfrm = 恒等。mbtowc(n=0) → −1 だが mbrtowc(n=0) → −2（両方実測）。EILSEQ は −1 を返し errno は設定しない（狭 strtol の先例に倣う）。mbrtoc16/32 は宛先 NULL の場合のみ完全動作（char16_t/char32_t は宣言不可のため開示）。
- wchar_t は 4 バイト・コードポイント要素としてメモリに保持。`wchar_t`/`errno_t`/`rsize_t` を C 型ゲートへ追加。

### 2.3 Annex K（*_s）36 件

- 狭文字列 11（lib-string-advanced.js: strcpy_s, strncpy_s, strcat_s, strncat_s, strtok_s, memcpy_s, memmove_s, memset_s, strerror_s, strerrorlen_s, strnlen_s）、狭 stdio 11（lib-stdio-advanced.js: fopen_s, freopen_s, tmpfile_s, fprintf_s, fscanf_s, printf_s, scanf_s, snprintf_s, sprintf_s, sscanf_s, gets_s）、ワイド 14（lib-wide-advanced.js: 文字列系 8 + 変換系 6）。
- **検証基盤**: glibc に Annex K の実装は存在しないため、実測ではなく **C11 ドラフト N1570 の条文（一次資料）に照合**した。標準自身の例も検証済み（strncpy_s: (6,"hello",100)→0・"hello"、(5,非終端,7)→34・dst="\0"、(5,src,4)→0・"good" — 標準の規定どおりゼロ埋めしない）。scanf_s 系は scanCore に `sMode` を追加（既定 off で B6/E5 の挙動不変）: %s/%c の追加 rsize_t 引数を消費し、サイズ不足は**マッチング失敗**（項目未消費・無格納・走査停止）とする N1570 K.3.5.3.2 ¶5 / Example 2 の意味論を再現（sscanf_s("hello","%s",s[5],5) → 0、サイズ 6 → 1）。printf 系 _s は事前検査で %n 使用・NULL の %s 引数を制約違反として無出力・負の戻り値（sprintf_s は 0 を返し s[0] を 0 に）。fopen_s は失敗時に *streamptr へ NULL を格納し errno を返す。gets_s はモデルの stdin が常に空のため s[0]=0 で NULL。
- **全体規約（対応化した全項目のリファレンス caution に開示）**:
  1. ランタイム制約ハンドラは**呼び出さない**。再現するのは標準が規定する宛先への効果と戻り値のみ。
  2. 戻り値の具体値（標準は「非ゼロ」とだけ規定）は MSVC の対応を採用: NULL/サイズ 0 → EINVAL=22、収まらない → ERANGE=34、符号化エラー → EILSEQ=84。
  3. RSIZE_MAX はモデルの安全整数上限と同一視するため、上限超過の違反は到達不能。
  4. fopen_s の 'u' モード接頭辞は剥がして処理（開示）。freopen_s のファイル名 NULL 形式（モード変更形）は未対応として名指しで停止（開示）。

### 2.4 E5 既知残置 5 件の再実測（EXP-E5-C.md §5 が起点）

| # | 項目 | 裁定 | 根拠 |
|---|---|---|---|
| 1 | fopen "rw" | **残置のまま**（理由更新） | glibc は r/w/a の後に任意の後続ゴミを許容する（実測: rw, rx, r++, rqb, rab+…）。モデルは先頭 r/w/a + 後続 +/b/x/e/t/m/c/s のみの開示済み規則を維持し EINVAL。ref-stdio の fopen caution を実測範囲で更新。 |
| 2 | fscanf の符号＋EOF | **解決（コード変更なし）** | E5 の前提は測定誤りだった。glibc は sscanf("+","%d") に 0（EOF ではない）を返し、符号マトリクス全体（"-"/"+x"/"-x"/"."/"+." → 0、""/" " → −1）、fscanf（ファイル "+"）= 0 かつ feof=1、fscanf("+x") = 0 かつ feof=0 — アプリは全点で既に一致。回帰テストに固定。 |
| 3 | fclose(stdout) 後の printf | **是正** | コア printf に閉鎖済み stdout のゲートを追加: fclose(stdout) 後は −1 を返し無出力（freopen でファイルへ付け替えた場合は発火しない）。gcc 実測で照合。putchar は EOF（errno 9）を返すことも実測したが、putchar はライブラリ関数であり E5 確定の「閉鎖済みストリーム UB 停止」規則の管轄のため本件の範囲外とした。 |
| 4 | lldiv の安全整数 | **残置のまま** | エンジン全体の確立済み方針（±2^53 安全整数）と同格であることを再確認。狭 strtol のオーバーフローが未確認停止になる挙動とも同一の方針線。ref の caution は既に方針を正確に記載していたため文面変更なし。 |
| 5 | printf %ld | **是正** | コア formatPrintf に長さ修飾子（hh/h/ll/l/j/z/t/L）を実装。厳密な型規律は維持（%u に int リテラルは従来どおり失敗）。%hd 70000→4464、%hu −1→65535、%lf=%f、%lc=%c、**%ls** は wchar_t メモリを読む。%Lf は "long double" 型を要求。fprintf/sprintf/snprintf へ継承。ref-stdio / ref-stdlib の陳腐化した caution 文面（「モデルは %ld を受理しません」）を除去・更新（sscanf 側は走査の長さ修飾子が依然未対応のため caution 据え置きが正しい）。 |

## 3. 残置 151 件と具体化した理由

- **wcsftime（1 件）**: struct tm と実時刻がモデル全体に存在しないため再現不能（ref-wide に理由を記載）。
- **Annex K 残置 32 件**（ref-unsupported に個別理由を記載）:
  - v*_s 14 件（狭 7 + ワイド 7）: va_list がモデルに存在せず再現不能。ワイド側はワイドストリーム入出力自体の未対応も重なる。
  - 制約ハンドラ 3 件（set_constraint_handler_s, abort_handler_s, ignore_handler_s）: 関数ポインタ値がモデルに存在しない。
  - getenv_s: 環境（environment）のモデルが無い。
  - bsearch_s / qsort_s: 比較関数の関数ポインタが再現不能。
  - tmpnam_s: 生成名が実装定義であり再現不能。
  - 時刻 _s 4 件（asctime_s, ctime_s, gmtime_s, localtime_s）: struct tm + 実時刻が無い。
  - ワイドストリーム _s 7 件（fwprintf_s 等）: ワイド書式化器自体が未対応（E5 の引いた線と同一）。
- **その他 118 件**: X2 の範囲外として開始時から未対応のまま（fenv、signal、setjmp、atomics、threads、va_list 系、時刻系、ワイドストリーム系、vsnprintf 等）。294 = 143（対応化）+ 32（Annex K 残置）+ 1（wcsftime）+ 118（範囲外）で整合。

## 4. ゲート結果

- **新規テスト** `tests/muse-exp-x2-c.test.js`: **19/19 合格**（複素数グリッド値・cpow 零底・f/l 変種、ワイド文字列/数値/多バイト、Annex K の N1570 自身の例と scanf_s Example 2、残置 5 件の裁定ピン、ref-complex/ref-string の supported example 全件の断片実行を含む）。
- **影響する既存テスト**: muse-exp-e5-c、muse-adv-b6-{stdio,wide,string,stdlib,math}、conv-r1-c-cpp、新規 X2 の 8 ファイル合算で **180/180 合格**。muse-lane-a6-exec は CF-06 更新後 **15/15 合格**。
- **全スイート**（TZ=Asia/Tokyo、`npm test`）: 7879 件中 **7873 合格 / 5 失敗**。5 失敗の裁定:
  1. precache SP-21（ref-complex-advanced.js が遅延集合に無い）— 新規ファイル 2 件が生成済み precache.js に未分類であることが唯一の原因。**precache の再生成は本ブロックの禁止事項**のため、統合時に再生成すれば解消する（同種の既存ファイルは全て PROGRAMMING_LAZY_ASSETS 側、463 件）。土台ツリーでは同テスト 5/5 合格。
  2. precache 全ファイル振り分け（lib-complex-advanced.js）— 同上。
  3. engine.test.js「default maximum is exactly 2000 paths」（1024 ≠ 2000、約 10 秒）— **土台ツリー（repo-reffix）単体実行でも同一に失敗**することを対照確認済み。本 VM の CPU スロットリング下での経路探索の時間/ステップ予算切れであり、X2 の変更とは無関係の既存環境要因。
  4. cmd.test.js「cmd path cap … 2000 paths」— 同上（土台でも同一失敗）。
  5. A6 CF-06 — 陳腐化したピン（下記 §5）であり、更新後に合格。
  なお全スイート実行は CF-06 更新と example テスト追加より前のツリーで行ったため、その差分は上記の対象ファイル再実行（A6 15/15、X2 19/19）で担保している。

## 5. テスト期待値の変更（全て実測・実装根拠あり）

1. `tests/muse-exp-e5-c.test.js`: 残置ピンから複素数の停止期待を除去（複素数が対応化されたため。fgetpos/getenv/qsort のピンは維持）。参照件数を更新（refStdio 34→45、refWide 73→87（supported 86 / unsupported 1）、refUnsup 255→150、総数式に ref-complex を加えても 611 で不変 = 項目の移設のみ）。
2. `tests/muse-adv-b6-stdio.test.js`: refItems.length 34→45（Annex K stdio 11 件の移設に伴う）。
3. `tests/muse-lane-a6-exec.test.js` CF-06: 「複素数宣言は型を名指して止まる」→「宣言が動作し creal/cimag の値が gcc 実測と一致する」へ書き換え（変数名 complex が使える後半は不変）。X2 の実装自体が変更根拠。
4. ref の example 修正（テストではなくカタログ側）: ref-stdio の fscanf_s example を自己完結化（読む前にファイルを作成）。ref-wide の wcstold example を %f → %Lf（正しい C の慣用。%Lf は X2 で対応化）。ref-complex の l 変種 23 件の example を %f → %Lf に統一（long double を %f で表示する形を是正）。

## 6. 統合時の注意事項（親エージェント向け）

- **precache.js の再生成が必要**: 新規ファイル `js/types/c/lib-complex-advanced.js` と `js/types/c/ref-complex-advanced.js` は PROGRAMMING_LAZY_ASSETS へ入るのが同種ファイルの慣行。再生成後に precache テスト 2 件が解消する見込み。
- 検証用プローブ（`probes-x2/` 配下: gcc グリッド、差分ハーネス、件数導出スクリプト）はレーン先例に倣いコミット対象外とした（ツリーには残置）。
- 作業中に発見した既存エンジンの制約（X2 の欠陥ではない）: ポインタ変数の初期化に `0` ではなく `NULL` が必要、`const` 宣言・`size_t` 変数宣言・`unsigned char *` 宣言・ポインタ減算・long double リテラル（`3.0L`）は未対応。これらはベースツリーでも同一挙動であることを確認済み。
