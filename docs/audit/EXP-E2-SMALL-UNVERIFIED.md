# EXP-E2: 小種別の未検証解消（PowerShell／JavaScript／ImageJ／Power Apps）

拡張フェーズ ブロック E2 の報告書。対象は4小種別の未検証 83件
（PowerShell 40／JavaScript 25／ImageJ 13／Power Apps 5）。
各項目を一次資料／実ランタイムで1件ずつ裁定し、確定できたものを
対応へ、意味論は確定するがモデルで再現できないものを未対応
（理由つき）へ、決着できないものを未検証のまま理由を明記して残した。
作業は本コピー内で完結し、正本・台帳・precache には触れていない。

## 結果サマリ（アプリ合成経路で同一手法の前後実測）

| 種別 | 総数 | 未検証（前→後） | 対応化 | 未対応化 | 未検証残置 |
|---|---|---|---|---|---|
| JavaScript | 528 | 25 → 6 | 18 | 1 | 6 |
| ImageJ | 566 | 13 → 4 | 0 | 9 | 4 |
| PowerShell | 369 | 40 → 28 | 3 | 9 | 28 |
| Power Apps | 221 | 5 → 4 | 1 | 0 | 4 |
| 合計 | 1,684 | 83 → 42 | 22 | 19 | 42 |

## JavaScript（25件 → 対応18／未対応1／残置6）

### 対応化：Date 現地時刻系 18件
getDate／getDay／getFullYear／getHours／getMilliseconds／getMinutes／
getMonth／getSeconds／getTimezoneOffset、setDate／setFullYear／
setHours／setMilliseconds／setMinutes／setMonth／setSeconds、
toDateString／toTimeString（および明示呼び出しの toString）。

- 実施前裁定の規約を適用：モデル上のタイムゾーンを Asia/Tokyo
  （UTC+9、夏時間なし）に固定し、+9時間シフトした Date の UTC
  ゲッター／セッターへ委譲する純粋算術で実装した（ホストTZ非依存）。
- 開示文面（各項目の caution に統一）：「現地時刻はモデル上の
  タイムゾーンとして Asia/Tokyo（UTC+9、夏時間なし）に固定して
  計算します（歴史的なオフセットは再現しません）。」
- 独立照合：Node v24（TZ=Asia/Tokyo）との差分照合を代表10時点で
  全メソッド実施し 9/10 が完全一致。唯一の差異は西暦0年の時点で、
  実 Asia/Tokyo の地方平均時（GMT+0918）によるもの＝開示済みの
  歴史的オフセット非再現の範囲内。
- ECMA-262 の特例（無効日への setFullYear のみ時刻値を +0 として
  扱い有効化する）も、シフト＋委譲の合成で実測どおり一致した。
- 暗黙の文字列変換（String(Date) 等）は従来どおり UTC 形式という
  既存のモデル規約を維持し、明示 toString() のみ JST 形式になる。
  この併存は意図的なものである。

### 未対応化：Array[Symbol.species]（グループ項目、棚卸し8名）
意味論（コンストラクタ自身を返す）は ECMA-262 で確定するが、
モデルにはコンストラクタの値が無いため再現できない。対象
コンストラクタ（Array／ArrayBuffer／SharedArrayBuffer／Map／Set／
RegExp／Promise／型付き配列）の添字読み取りを名指しで未対応停止に
変更した。利用者が同名変数で遮蔽した場合は通常の読み取りに戻り、
インスタンス側（[1][Symbol.species] 等）は従来どおり undefined。

### 残置 6件（すべてロケール依存）
Array.prototype.toLocaleString、Date.prototype.toLocaleDateString、
Date.prototype.toLocaleTimeString、String.prototype.localeCompare、
String.prototype.toLocaleLowerCase、String.prototype.toLocaleUpperCase。
結果は実行環境のロケールデータで決まり、TZ 固定の規約では確定
できないため、未検証のまま理由を明記して残す。

## ImageJ（13件 → 未対応9／残置4）

### 未対応化 9件
意味論は公式ドキュメントで確定するが、モデルの保持する情報
（画素の分布情報・標本等）からは再現できないため未対応へ変更し、
停止理由と caution をその枠組みに統一した。

- doWand／floodFill／imageCalculator：結果が全画素値で決まる。
- List.setMeasurements：列集合は確定するが空間モーメント系の値は
  導出できない。
- List.setCommands：対応表はインストール済みプラグインで決まる
  実行環境依存情報で、モデルに無い。
- Roi.setPolygonSplineAnchors／Roi.setPolylineSplineAnchors：
  補間式は決定的だが生成頂点数がキャンバス表示倍率に依存する。
- Plot.getFrameBounds：フォントメトリクス依存。
- Image.paste：全画素値が確定しないため画素合成を再現できない。

### 残置 4件（うち2件は理由を精緻化）
- Fit.plot：公式ソース（Functions.java）で「直前の当てはめが無いと
  "No fit" エラー、当てはめ後は Fitter.plot を表示し NaN を返す」
  ことまでは確定した。しかしプロットウィンドウの構築（タイトル・
  データ列構成・曲線サンプリング）は Fitter.java 本体でのみ決まり、
  一次情報として取得できなかったため未検証のまま残す（裁定の
  条件どおり）。
- IJ.getFullVersion：書式は公式ソース（IJ.java）で VERSION＋BUILD
  （ビルド番号が無い場合は 99、1桁は 0 埋め）と確定するが、モデル
  の対象版 1.54p のビルド番号を一次情報から確認できないため、返す
  文字列が確定しない。未検証のまま残す。
- getImageInfo：Show Info 文字列の正確な構成が一次情報から確定
  できない。
- Overlay.xor：Java2D Area の幾何演算の実装詳細に依存し、結果の
  頂点列を確定できない。

## PowerShell（40件 → 対応3／未対応9／残置28）

レジストリ実測（CMDLETS 250件）：run 56→59／unsupported 168→177／
unverified 26→14。自動変数 14件は全て残置（後述）。

### 対応化 3件
- Get-Culture／Get-UICulture：-Name 指定時は .NET のカルチャデータ
  から確定できる主要22カルチャに限り CultureInfo を返す。収録
  プロパティは Name／DisplayName／EnglishName／NativeName／
  IetfLanguageTag／TwoLetterISOLanguageName／
  ThreeLetterISOLanguageName／IsNeutralCulture のみで、Parent・
  LCID 等は含めない（caution で開示）。英語名・現地名は .NET
  （ICU）形式＝言語名＋地域名の合成であり、Node の Intl 合成と
  突き合わせて収録した（Intl の方言名は .NET の形式と系統的に
  異なるため、そのままでは採用していない）。引数なし（現在の
  カルチャ）は実行環境で決まるため未確定値を返す。-ListAvailable
  の全件列挙は再現できず未検証で名指し停止し、収録範囲外の名前も
  捏造せず未検証で名指し停止する。
- Get-PSCallStack：フレームの Command（関数名）は各フレームの
  $MyInvocation.MyCommand.Name から確定できるため、内側→外側の
  順で Command のみの CallStackFrame を返す。Location 等の位置
  情報は含めない（caution で開示）。実測：トップレベルでは
  "<ScriptBlock>" 1件、関数 A→B の呼び出しでは
  ["B", "A", "<ScriptBlock>"]。

### 未対応化 9件
Add-History／Clear-History／Get-History／Invoke-History
（セッション履歴の機構がモデルに無い）、Get-ExecutionPolicy
（OS・スコープごとの設定情報がモデルに無い）、Get-Error
（エラー記録コレクションを保持していない）、Get-Host（ホスト
そのものの情報でモデルにホストが無い）、New-TemporaryFile
（一時パスは OS の一時フォルダと乱数で決まる）、
Import-LocalizedData（カルチャ別データファイル解決機構が無い）。

### 残置 28件（cmdlet 14＋自動変数 14）
- cmdlet：Get-ExperimentalFeature、Get-Help、Get-Module、
  Get-PSSubsystem、Get-Member、Get-Verb、Out-Default、Out-Host、
  Export-Clixml、Import-Clixml、ConvertFrom-Markdown、
  ConvertTo-Xml、Get-TypeData、Get-FormatData。Get-Verb は裁定
  どおり、一次情報（Learn）が承認済み動詞の完全な一覧を保証
  しないため残置する。他も理由は従来の精緻化済み文面のまま。
- 自動変数（$$、$^、$Error、$ExecutionContext、$Host、$input、
  $MyInvocation、$PID、$PROFILE、$PSCmdlet、$PSCulture、$PSHOME、
  $PSUICulture、$StackTrace）：エンジンの未確定値（unknown）を
  返す方式が確立しており、FIX-PS-B のコーディネーター裁定とも
  一致するため全て現状維持。なお $input／$MyInvocation は関数内
  では基礎エンジンが確定動作させる（実測済み）ため、未検証なのは
  関数外の文脈である。$PSCmdlet は [CmdletBinding()] 関数が
  パース可能な以上、一律 $null には固定できない。

## Power Apps（5件 → 対応1／残置4）

### 対応化：Summarize
Microsoft Learn（「Summarize」関数、2026-11-19 取得）の仕様で実装
した。構文は `Summarize( Table, GroupByColumnName1 [, ...]
[, SummarizeColumns As SummarizeNames, ...] )` で、テーブル以降の
引数は順不同の2カテゴリ（グループ列名／集計式）。集計式は
ThisGroup（グループのレコードだけを含むテーブル）を対象に評価し、
As で名前付けが必須。グループ列は最低1つ必須。グループの出現順は
元データの初出順（公式例の結果表で確認）。

- パーサー拡張：fx 方言の Summarize 呼び出しの引数内でのみ
  「式 As 名前」を受理し asName として保持する（名前は識別子でも
  '引用識別子' でもよい）。他の呼び出し・他の方言の解析には影響
  しない。簡易モードでは Summarize は従来どおり名前を挙げて停止
  する（停止形が解析エラーから名前停止に変わるのみ）。
- 照合：Learn 公式例の形（CityPopulations 型）で Sum／Concat の
  集計結果が一致することをテストで固定した。
- 範囲外の記録：Learn の例にある Concat の3引数（区切り文字）形は
  基礎側 Concat が2引数のため本ブロックでは扱わない（別件）。

### 残置 4件
AsType、IsType、RecordOf、Type：型オブジェクトのモデル欠如のため、
裁定どおり対象外・現状維持（未検証のまま名前停止）。既存の未確認
事項（Blank() = 0 等、RG-645）も対象外で変更していない。

## ブロック監査（4種別スコープ）

1. 状態分布の同一手法の前後比較：アプリ合成経路（registry＋
   loadAdvanced＋mergeCatalog 相当）で変更前（正本 e6b3c8d）と
   変更後を実測し、上表のとおり総数不変・未検証 83→42 を確認。
   変更対象外の項目の状態は一切動いていない。
2. カタログ caution とエンジン停止文面の一致：PowerShell は
   再分類9件の caution をエンジン理由文と同一にし、既存の一致
   テスト（lane-a3-psb）が継続通過。JavaScript はロケール系の
   停止文面を A5-F6 で照合。ImageJ は停止カテゴリと caution を
   同時に更新し既存ピンで照合した。
3. 変更面の限定：git diff は対象4種別のエンジン／カタログと
   fx 方言限定のパーサー拡張、照合テストのみ（変更19ファイル＋
   本報告書）。
   precache は再生成していない（統合時に親が実施）。
4. 独立角度の再導出：JavaScript は Node 実ランタイムとの差分
   照合、ImageJ は公式ソース（IJ.java／Functions.java）との照合、
   PowerShell は Microsoft Learn と Intl 合成による二重照合、
   Power Apps は Learn 仕様との照合で、それぞれ一次情報側から
   独立に検証した。

## ゲート結果

- 全スイート（npm test）：TZ=UTC／TZ=Asia/Tokyo の両方で
  7,588件・pass 7,587・fail 0・skipped 1。skip 1件は棚卸し
  ファイルがリポジトリ外にある環境向けの既存設計（理由明示の
  スキップ）で、本ブロックの変更とは無関係。
- 途中で検出した旧ピン1件（muse-lane-a5-exec の A5-F6：
  getHours の未確認停止を期待）は、E2 裁定（現地時刻系の JST
  固定対応化）への追随として、JST の 9 を返す期待へ更新した。
  アサーションの削除・弱体化は行っていない。
