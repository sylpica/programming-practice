# 拡張ブロック E5 報告書：C 高度差分「未対応」342 件の対応化

- 作業ツリー：`work/exp-e5-c/`（正本 repo-reffix の HEAD 34f08e9 を clone した作業コピー）
- 対象：C 高度差分カタログ（ref-math / ref-string / ref-stdlib / ref-stdio / ref-wide / ref-unsupported の 6 ファイル）
- 結論：**未対応 342 件のうち 48 件を対応化**（対応 269 → 317 件）。残り **294 件は理由分類つきで未対応のまま残置**した。誤対応化ゼロをブロック内監査で確認した。

## 1. 対象の実測母数と再分類

実測（作業開始時点のカタログ集計）：C 高度差分は全 **611 件**＝対応 269／未対応 342。未対応 342 件の所在は ref-unsupported-advanced.js に 298 件、ref-wide-advanced.js に 44 件だった。

計画時の見立て（Annex K 68／複素数 21／stdio 系／スレッド・アトミック系）との差異：

- 複素数は 21 件ではなく **69 件**（float／long double 版と conj・CMPLX 系を含む <complex.h> 全項目）。
- stdio 系の未対応は「ストリーム系 31 件＋ v* 系」であり、このうち狭義ストリーム 31 件はメモリ内モデルで対応化できた。
- 計画に無かった分類として、wctype 記述子系（wctype／iswctype／wctrans／towctrans）と mbsinit が「値で完結する」ため対応化可能だった（後述）。

## 2. 対応化した 48 件

| 群 | 件数 | 項目 |
|---|---|---|
| stdio 狭義ストリーム | 31 | fopen, fclose, fflush, freopen, setbuf, setvbuf, fprintf, fscanf, scanf, fgetc, fgets, fputc, fputs, getc, getchar, putc, putchar, puts, ungetc, fread, fwrite, fseek, ftell, rewind, clearerr, feof, ferror, perror, remove, rename, tmpfile |
| div 系 | 4 | div, ldiv, lldiv, imaxdiv |
| ロケール | 1 | setlocale（"C" 固定ロケールの範囲） |
| wctype 記述子系 | 4 | wctype, iswctype, wctrans, towctrans |
| 変換状態 | 1 | mbsinit（NULL のみ。B6 の needNullState 規約どおり） |
| ワイド入出力（値完結分） | 7 | fgetwc, getwc, getwchar, fputwc, putwc, putwchar, ungetwc（"C" ロケールの ASCII 前提） |

### 実装の要点

- **stdio モデル**（js/types/c/lib-stdio-advanced.js）：仮想ファイルシステムは実行状態 `s.model.cFiles`（名前 → バイト列）に保持し、実行ごとに空から始まる。ストリーム記述子は FILE メモリオブジェクトに保持し、開いているストリーム間ではファイル実体（エントリ object）を共有する（remove／rename 後も POSIX 的に使い続けられる）。モデル errno は `s.model.cErrno` に保持し、fopen／freopen／remove／rename の失敗時に ENOENT=2／EEXIST=17／EINVAL=22 を設定、perror が参照する。バッファリングは再現しない（書き込みは即時反映、fflush／setbuf／setvbuf は検証のみ）。stdin は常に空、stdout／stderr への書き込みは出力欄（channel "stderr" 等）へ流す。
- **fscanf／scanf**：B6 の sscanf 実装から走査核 `scanCore` を切り出して共有した。戻り値の意味論（代入数、最初の変換前の入力不足で -1）は B6 で gcc 照合済みのものを一切変えていない。scanCore は消費文字数と「入力不足で止まったか」も返し、fscanf 側が位置と EOF 指標へ反映する。
- **div 系**（lib-stdlib-advanced.js）：BigInt で型幅へラップして計算し、商は 0 方向切捨て・剰余は被除数の符号（C の規則）。0 除算と「最小値 / -1」は未定義動作として停止。結果が JS 安全整数を超える場合は丸めず「未確認」で停止する。
- **setlocale**：カテゴリ 0..6 以外は NULL、"C"／"POSIX"／"" は "C"、未知のロケール名は NULL（すべて gcc 実測どおり）。カテゴリ定数（LC_ALL 等）はマクロ名として使えないため数値指定である旨を caution に開示した。
- **wctype 系**（lib-wide-advanced.js）：分類記述子はモデル内部の値（属性ごとに異なる非 0）として発行し、iswctype／towctrans はモデルが発行した記述子だけを受理する（未発行の記述子は「未確認」で停止）。判定・変換は B6 の既存述語を再利用。
- **コア変更**（js/core/c-family.js、全て C 限定ゲート）：(1) 宣言パーサが C でのみ div_t／ldiv_t／lldiv_t／imaxdiv_t／FILE を型として受理する。(2) FILE はポインタ宣言子でのみ宣言可（値・配列の宣言は名指しで停止）。(3) div 系の構造体値は数値変換を受けず保持される。(4) stdin／stdout／stderr は、同名のユーザ変数が未宣言の場合に限り標準ストリームの FILE ポインタとして解決される（ユーザ変数の影付きが優先することもテストで確認）。C++ 側は従来どおり div_t 系のみで、FILE／標準ストリームの受理は広げていない。

## 3. 実 gcc 照合の方法と主な実測

この VM の gcc 13.3.0（glibc、LC_ALL=C）で照合用プログラムをコンパイル・実行し、戻り値・出力・指標・位置を測定した。モデル実装後、同じ観測項目をエンジン側プローブ（51 ケース）と新規テスト（19 テスト）で再照合した。主な実測（いずれもモデルで再現）：

- div(-10,3) = {-3, -1}、ldiv(-3000000000,7) = {-428571428, -4}、imaxdiv(-100,7) = {-14, -2}。
- setlocale：照会→"C"、"POSIX"→"C"、""→"C"（env -i でも）、未知名→NULL、カテゴリ 99／-1→NULL。
- fopen：存在しない "r"→NULL＋errno 2、モード "z"→NULL＋errno 22、"w+x" 既存→NULL＋errno 17。"rt"／"r+b" は受理される。
- 戻り値の癖：fputs 成功時は **1**、fputc(300) は 44（unsigned char 変換）、puts("ab") は **3**（改行を含む）。
- 指標の癖：書込専用への fgetc／fgets／fread はエラー指標を立てて失敗するが、**fscanf だけは指標を立てずに EOF(-1) を返す**（2 回測定）。**ungetc は書込専用でも成功し、その 1 バイトは次の読み取りでエラーなく返る**（読み取り経路は pushback を読み取り可否より先に処理する設計根拠とした）。ungetc は EOF 指標を消す。ftell は位置 − pushback 数（0 でクランプ）。fseek は pushback を破棄し EOF 指標を消す。
- fgets：n=1 は NUL だけ書いて宛先を返し何も読まない（EOF でも同様）。n=0 は NULL を返し何も変わらない。
- fread：要求＝残量ちょうどでは EOF 指標は立たない。部分要素のバイトもオブジェクトへ書かれ、位置は消費バイト分進み、戻り値は完全な要素数だけ（6 バイトのファイルで fread(eb,4,2) → 1、位置 6、feof 1、eb[1] の下位バイトのみ書換え）。size=0／nmemb=0 は 0 で無変化。
- fseek：不正な whence・負の目標は -1 で位置不変。末尾超過は可。"a" は書込み時に常に末尾（seek 無視）、"a"／"a+" の初期 ftell は 0、a+ の読みは先頭から。
- perror：接頭辞が NULL または "" ならメッセージ＋改行のみ、それ以外は "接頭辞: メッセージ\n"。

## 4. 残置した 294 件の理由分類

### ref-unsupported-advanced.js 側（255 件）

| 理由 | 件数 | 内訳 |
|---|---|---|
| Annex K（境界チェック関数） | 68 | glibc に実装がなく実走照合ができない。B6 の収載方針を維持 |
| <complex.h> 全項目 | 69 | 複素数型（double complex 等）の宣言が A6 監査 CF-06 で名指し停止済み。到達不能 |
| <stdatomic.h> | 30 | atomic 型の宣言不可＋並行性のモデルがない |
| <threads.h> | 25 | スレッドのモデルがない（並行実行を再現しない） |
| v* 系（va_list 経由） | 13 | vfscanf, vfprintf, vprintf, vscanf, vsprintf, vsnprintf, vsscanf, vfwprintf, vfwscanf, vswprintf, vwprintf, vswscanf 等。va_list が到達不能 |
| <fenv.h> | 11 | 浮動小数点環境はモデルの計算に反映先がない |
| <time.h> 残り | 9 | 実時刻は決定的に照合できない＋ struct tm の宣言不可 |
| stdlib 環境・プロセス系 | 8 | getenv, system, exit, _Exit, quick_exit, abort, atexit, at_quick_exit。環境・プロセスのモデルがない |
| <stdarg.h> | 4 | va_start, va_arg, va_copy, va_end。可変長引数の受け側は到達不能 |
| qsort／bsearch | 2 | 関数ポインタがモデルの値として存在しない |
| <signal.h> | 2 | signal, raise。シグナルのモデルがない |
| <setjmp.h> | 2 | setjmp, longjmp。非局所ジャンプは実行モデルにない |
| fgetpos／fsetpos | 2 | fpos_t 型の宣言不可 |
| ワイドストリーム入出力 | 9 | fwprintf, fwscanf, swprintf, swscanf, fgetws, fputws, fwide, wprintf, wscanf。ワイド指向ストリームとバッファ（wchar_t 配列）が到達不能 |
| localeconv | 1 | struct lconv の返却（構造体型の宣言不可） |

### ref-wide-advanced.js 側（39 件）

| 理由 | 件数 | 内訳 |
|---|---|---|
| ワイド文字列・メモリ操作 | 21 | wcscpy, wcsncpy, wcscat, wcsncat, wcscmp, wcsncmp, wcscoll, wcsxfrm, wcschr, wcsrchr, wcscspn, wcsspn, wcspbrk, wcsstr, wcstok, wcslen, wmemcpy, wmemmove, wmemcmp, wmemchr, wmemset。wchar_t 配列の宣言不可 |
| ワイド数値変換 | 9 | wcstod, wcstof, wcstold, wcstol, wcstoll, wcstoul, wcstoull, wcstoimax, wcstoumax。同上 |
| マルチバイト変換（状態依存） | 8 | mbrtowc, mbsrtowcs, wcsrtombs, mbtowc, mbstowcs, wcstombs, mbrtoc16, mbrtoc32。mbstate_t の宣言不可＋ "C" ロケールでは値完結しない |
| wcsftime | 1 | 実時刻依存＋ struct tm の宣言不可 |

## 5. 既知の残差・相違（正直な開示）

1. **fopen のモード "rw"**：glibc は受理するが、モデルは非標準のモード文字列として EINVAL で拒否する（規格外の拡張受理までは再現しない判断）。
2. **fscanf の「符号だけ＋EOF」**：入力が符号のみで尽きる場合、glibc は EOF を返しうるが、モデルは sscanf と共通の走査核を使うため 0（照合失敗）を返す。B6 で確立した sscanf の意味論を変えないための意図的な残差。
3. **fclose(stdout) 後の printf**：コアの printf はライブラリ層とは別の出力経路のため、標準ストリームを閉じても printf は出力し続ける（横取り不能）。
4. **64 ビット境界の結果**：lldiv／imaxdiv で結果が JS 安全整数（±2^53）を超える場合は「未確認」で停止する（strtol 等の既存規約と同じ）。
5. **printf の %ld**：モデルの printf は %d %i %s %f %c %u %% のみ受理し、引数型の一致も検査する（B6 以来のエンジン全体の制約）。ftell 等の long 値は (int) キャスト＋ %d で表示する形を caution と example に明記した。

## 6. テストピンの是正

対応化に伴い、件数を実測値へ是正した（いずれも同テストが全 example を実走する検証を兼ねる）：

- tests/muse-adv-b6-stdio.test.js：ref-stdio 件数ピン 3 → **34**
- tests/muse-adv-b6-stdlib.test.js：ref-stdlib 件数ピン 25 → **30**

ref-wide／ref-unsupported の件数ピンは既存テストに存在しない（新規テストで担保）。

## 7. ブロック内監査

- 対応化した 48 件すべてについて、gcc 実測との再照合をエンジン側プローブ 51 ケース＋新規テスト tests/muse-exp-e5-c.test.js（19 テスト）で実施し、全件一致を確認した。誤対応化ゼロ。
- カタログ整合：全 611 件で名前の重複なし、対応 317／未対応 294 の内訳はファイル別（stdio 34、stdlib 30、wide 34＋39、unsupported 255、math・string は無変更）に一致。
- 対応化した全項目（stdio 34＋stdlib 30＋wide 34＝98 件）の example が断片としてエラーなく実行できることを新規テストで担保した（B6 テストの実走検証と合わせ二重）。
- 残置した未対応の代表（fgetpos、複素数宣言、getenv、qsort）が引き続き正直に停止することを新規テストで確認した。
- 簡易モード不変：変更はすべて高度差分ファイルと C 限定ゲート内であり、簡易モードのカタログ・エンジンには触れていない。全スイートの通過が裏付け。

## 8. ゲート結果

- ベースライン（未変更コピー、作業開始前）：UTC／Asia/Tokyo とも **fail 0**（tests 7,591、skipped 1）。
- 最終（自ツリー、`npm test`）：
  - UTC：**tests 7,610、pass 7,609、fail 0、skipped 1**（ベースライン＋新規 19 テスト）。
  - Asia/Tokyo：**tests 7,610、pass 7,609、fail 0、skipped 1**。
  - 備考：JST 初回実行では tests/cmd.test.js の「cmd path cap is explicit and never exceeds the common 2000 paths」が 1 件 fail した（所要 10.1 秒、経路数が上限到達前に 1 で打ち切られた）。当該テストは E5 が一切触れていない cmd エンジンの負荷依存テストであり、同ツリーの UTC 全スイート通過・同ファイルの JST 単独再実行（41 件全通過、2.9 秒）・JST 全スイート再実行の fail 0 をもって、VM の CPU スロットリングによるフレークと裁定した（土台対照の原則どおり）。
- C++ 側の回帰なし：コア変更はすべて C 限定ゲートであり、C++ を含む全スイートが両 TZ で通過した。

## 9. 変更ファイル

- js/core/c-family.js（C 限定ゲート：型受理、FILE ポインタ限定、div 値保持、標準ストリーム解決）
- js/types/c/lib-stdio-advanced.js（走査核の共有化、ストリーム系 31 件、ワイド入出力 7 件）
- js/types/c/lib-stdlib-advanced.js（div 系 4 件、setlocale）
- js/types/c/lib-wide-advanced.js（wctype 系 4 件、mbsinit）
- js/types/c/lib-string-advanced.js（ERRNO_MESSAGES の export 追加のみ。表は無変更）
- js/types/c/ref-stdio-advanced.js（+31 件）、ref-stdlib-advanced.js（+5 件）
- js/types/c/ref-wide-advanced.js（5 件を supported 化、+7 件、ヘッダ件数と btowc の caution の setlocale 言及を実態へ是正）
- js/types/c/ref-unsupported-advanced.js（−43 件、ヘッダ更新）
- tests/muse-exp-e5-c.test.js（新規 19 テスト）
- tests/muse-adv-b6-stdio.test.js／muse-adv-b6-stdlib.test.js（件数ピンの是正）

台帳・PROGRESS・DEVELOPMENT・precache には触れていない（統合時に親が実施）。GitHub 書き込みは行っていない。
