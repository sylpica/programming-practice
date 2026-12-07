# CONV-R2-CATALOG — 収束判定ラウンド（拡張後・第1試行）CATALOG-SWEEP レーン報告書

- 担当：全17種別のカタログ全体の機械的総掃引（全件・横断の角度）
- 土台：`repo-reffix` HEAD **9864d32** の作業コピー `work/conv-r2-catalog/` で実施（正本ツリー不変更、GitHub 書き込みなし）
- 実施日：2026-11-21（JST）
- 判定区分：実質的欠陥／観察／再現せず（是正済み）／未確認

## 0. 方法と母数

- 合成カタログはアプリ自身の方法で構築した：`getDefinition(id)` → 高度時は `loadAdvanced(d)` → `mergeCatalog({reference, templates, glossary}, loaded)` → `applyAdvancedEngine`（js/worker.js の activateAdvanced と同一手順）。状態は `itemStatus`（status 優先、欠落時は旧来規則 `supported:false`→unsupported を含む）で導出。
- 例の実行は `d.simulate(example, structuredClone(d.model.defaults))`。AutoHotkey のみ、リポジトリ自身のテスト慣行（`{...defaults, event: null}`＝自動実行部分のみ）に合わせて event:null で実行した（既定モデルのままの結果も別途記録：第3.4節）。
- 母数：高度モード全17種別 **30,169件**（例あり 25,686件）、簡易モード全16種別 **1,407件**（全件に例あり）。全件を実行し、結果を JSONL に記録した（証拠ファイルは第9節）。
- 結果の分類：clean（エラーなし完走）／stopU（未対応系の文言で停止）／runtime（実行時エラー）／expMis（expected 不一致）／noEx（例なし）。truncated・ホスト例外は全種別・全モードで **0件**。
- 解釈の前提（全レーン共通の裁定として本レーンが採用）：高度カタログの例は公式ドキュメント由来の断片が多く、未宣言の受け手（v、obj、x、fit 等）を前提とする例が多数ある。エンジンがそれらに正直な原因（未定義の名前等）で停止するのは誤帰属ではなく「断片文脈の停止」であり、欠陥としない。誤帰属は「項目自身の呼び出しが別の原因に帰されている場合」（F5 型）に限る。

## 1. タスク3：F-02 の独立再導出 — 現行記録と完全一致（再現せず）

アプリ自身の導出方法で再導出した結果、**総数 30,169／対応 11,913／未対応 18,027／未検証 229** で現行記録と完全一致した。全17種別で merge problems＝0、loadAdvanced failed＝0。

| 種別 | 総数 | 対応 | 未対応 | 未検証 |
|---|---:|---:|---:|---:|
| python | 11,117 | 4,949 | 5,971 | 197 |
| r | 7,622 | 604 | 7,018 | 0 |
| cpp | 4,948 | 1,231 | 3,717 | 0 |
| cloudformation | 2,024 | 2,016 | 8 | 0 |
| c | 638 | 487 | 151 | 0 |
| imagej | 566 | 516 | 48 | 2 |
| vba | 539 | 482 | 57 | 0 |
| javascript | 528 | 371 | 157 | 0 |
| csharp | 493 | 468 | 25 | 0 |
| autohotkey | 431 | 124 | 307 | 0 |
| powershell | 369 | 161 | 182 | 26 |
| cmd | 331 | 62 | 269 | 0 |
| powerapps | 221 | 165 | 52 | 4 |
| powerautomatecloud | 137 | 116 | 21 | 0 |
| uivision | 133 | 89 | 44 | 0 |
| pseudo | 57 | 57 | 0 | 0 |
| powerautomate | 15 | 15 | 0 | 0 |
| **合計** | **30,169** | **11,913** | **18,027** | **229** |

注：cloudformation のカタログに Python 項目が含まれるのは設計（cloudformation/index.js が pythonDefinition を合成。CFN マクロが Python 記述のため）。汚染ではない。以後の節で「4表面に現れる」と記す項目（input、str.format、open 等）はこの合成による重出を含む。

## 2. タスク1：全「対応」項目の例の実行掃引

### 2.1 種別別結果（高度モード、対応項目のみ）

| 種別 | n | clean | stopU | runtime | expMis | noEx |
|---|---:|---:|---:|---:|---:|---:|
| python | 4,949 | 4,556 | 4 | 389 | 1 | 0 |
| r | 604 | 603 | 0 | 1 | 0 | 0 |
| cpp | 1,231 | 1,043 | 3 | 185 | 0 | 0 |
| cloudformation | 2,016 | 2,016 | 0 | 0 | 1 | 0 |
| c | 487 | 487 | 0 | 0 | 0 | 0 |
| imagej | 516 | 351 | 1 | 135 | 0 | 29 |
| vba | 482 | 482 | 0 | 0 | 0 | 0 |
| javascript | 371 | 107 | 199 | 65 | 0 | 0 |
| csharp | 468 | 468 | 0 | 0 | 0 | 0 |
| autohotkey | 124 | 92 | 2 | 30 | 0 | 0 |
| powershell | 161 | 153 | 8 | 0 | 0 | 0 |
| cmd | 62 | 62 | 0 | 0 | 0 | 0 |
| powerapps | 165 | 164 | 0 | 1 | 0 | 0 |
| powerautomatecloud | 116 | 116 | 0 | 0 | 0 | 0 |
| uivision | 89 | 70 | 0 | 19 | 0 | 0 |
| pseudo | 57 | 57 | 0 | 0 | 0 | 0 |
| powerautomate | 15 | 15 | 0 | 0 | 0 | 0 |

簡易モードの対応項目は全16種別 1,332件が全件 clean（エラーなし）。expMis は python／cloudformation 各1件で、いずれも高度と同一の input 項目。

### 2.2 stopU の裁定（対応なのに自分の例が未対応停止＝F15 類型）

- **Python 4件＝F15 の再現＋新規1件**（詳細は第5節 D-PY-4）：codecs.register／codecs.unregister／codecs.IncrementalDecoder.decode（CLAUDE-R1 F15 の3件、本ビルドでも再現）＋ **codecs.register_error（新規）**。いずれも例文の `codecs.encode(...)[0]` イディオムが根因。
- **JavaScript 199件は全件が図式 syntax パターン**：例が `Array.of(a, b, ...)` のような綴りパターンそのもので、含まれる `...` により「スプレッド構文（...）」で停止する。CLAUDE-R1 が既存残存 R-B5-04／R-B5-09 と判定した類型と同一であり、本レーンの分類でも具体的な文を持つ例は **0件**だった。CLAUDE-R1 の数え（177件）との差は対象ビルド（旧ライブ 40f60a3）と数え方の差であり、新規の F15 ではない（再現せず＝既知残存の再確認、件数は本ビルドで199件）。
- **C++ 3件**（第5節 D-CPP-1）：std::fread／std::fwrite（例の中の `size_t` 宣言が未対応で停止）、std::forward（明示的テンプレート引数が未対応で停止）。項目自身でなく例中の兄弟構文が原因の F15 隣接類型。
- **AutoHotkey 2件**（第5節 D-AHK-1）：Catch／Finally。種別自身の semantics が Try/Catch を未対応と宣言しているのに両項目は supported で、例も未対応停止する。
- **PowerShell 8件は欠陥でない**：Clear-Item／Clear-Variable／Remove-Variable／Import-PowerShellDataFile／Pop-Location は、例が前提とするモデル状態（変数・パス・場所スタック）が既定モデルに無いための正直なモデル停止。ただし Out-File／Out-String／Tee-Object の3件は停止文が「未検証：…表示ホストに依存するため停止します」であり、supported 状態と未検証停止が併存する（文言自体は正直。第5節 D-PS-2）。
- **ImageJ 1件**（doCommand）：例が実行するメニューコマンド「Start Animation」がモデル未対応という停止。項目（doCommand 自体）でなく例の選択の問題（第5節 D-IJ-1）。

### 2.3 runtime の裁定

大半は断片文脈の正直なエラー（未定義の名前・未代入変数・モデル要素なし）で欠陥としない。主な内訳：

- Python 389件：NameError 断片 約163件（decimal.Context／Decimal のメソッド群 約145件、html.parser 群 約16件ほか。例が import を省略した図式断片かエンジンの名前解決欠落かの項目単位裁定は Python レーン＝第8節の未確認）、AttributeError（モジュール属性なし）83件＝**F12 類型**（第5節 D-PY-6）、AttributeError（クラス属性なし）49件＝**F4 隣接群**（D-PY-5）、TypeError 群（hashlib／binascii／codecs の例文イディオム起因 約48件＝D-PY-4、issubclass 9件＝D-PY-5、locale 引数なし断片 約16件＝D-PY-9）、OSError（書込専用 fd）6件＝D-PY-8、その他（configparser.read_file＝D-PY-5、json.JSONEncoder.default、zipfile 属性2件、WindowsError＝Linux の実 Python でも NameError になる項目で F12 隣接）。
- C++ 185件：未定義の名前 v（132件）／a／fp（<cstdio> 群）等の断片文脈が主。
- ImageJ 135件：未代入変数（Array.* の a、File.* の path 等）と Fit.* の「No fit」（doFit 前提の取得子）等の断片文脈が主。
- JavaScript 65件：未定義の名前 obj／text／value／date／map 等の図式断片が主。Symbol.* 項目の「『.』のあとには名前が必要です」6件・%TypedArray% 項目3件は構文パターン例の断片性による。
- AutoHotkey 30件：未定義の名前 m／a／obj／buf 等の断片（event:null 実行時）。
- UI.Vision 19件：モデル要素が無いための停止（モデル文脈形式）。

### 2.4 expMis（期待出力不一致）

- **input（Python 基礎項目）1件のみ**（cloudformation にも合成で現れ、簡易・高度の計4表面で観測。根は1項目）。項目は `stdin: "タロウ\n"` フィールドと `expected: "名前: タロウ\nこんにちは、タロウさん"` を持つが、**stdin フィールドを消費するコード経路が js 内に存在しない**（grep で確認）。アプリの input() は「実行時に決まる値」として扱う設計であり、expected は誰も供給しない入力を前提にしている（第5節 D-PY-10）。

## 3. タスク2：全「未対応」項目の停止理由の掃引

### 3.1 種別別結果（高度モード、未対応項目のみ）

| 種別 | n | clean | stopU | runtime | noEx |
|---|---:|---:|---:|---:|---:|
| python | 5,971 | 1,027 | 394 | 122 | 4,428 |
| r | 7,018 | 87 | 4,759 | 2,172 | 0 |
| cpp | 3,717 | 326 | 2,500 | 891 | 0 |
| cloudformation | 8 | 1 | 7 | 0 | 0 |
| c | 151 | 0 | 151 | 0 | 0 |
| imagej | 48 | 0 | 17 | 6 | 25 |
| vba | 57 | 0 | 55 | 2 | 0 |
| javascript | 157 | 4 | 136 | 17 | 0 |
| csharp | 25 | 0 | 24 | 1 | 0 |
| autohotkey | 307 | 0 | 307 | 0 | 0 |
| powershell | 182 | 0 | 181 | 1 | 0 |
| cmd | 269 | 1 | 268 | 0 | 0 |
| powerapps | 52 | 0 | 41 | 11 | 0 |
| powerautomatecloud | 21 | 0 | 21 | 0 | 0 |
| uivision | 44 | 0 | 44 | 0 | 0 |

簡易モードの未対応項目：python 8件（stopU 7／clean 1＝str.format、第3.5節）、cloudformation 8件（同上）、imagej 38件（全件 stopU）、vba 20件（clean 5／stopU 12／runtime 3＝第3.4節）、javascript 1件（runtime＝addEventListener、断片文脈）。

### 3.2 「未対応のはずが完走」の裁定（RG-705 類型）

例の完走だけでは不整合と断定できない（例が項目を使っていない場合が多い）ため、textHit（例文中に項目名／末尾セグメントが現れるか）で「例が項目を実際に使っている」場合に絞り、さらに Python については参照プローブ・呼び出しプローブで直接検証した（第3.3節）。

- **JavaScript 4件（Array.prototype.filter／map、Atomics、Iterator）は RG-705 ではない**：例は `[1, 2, 3].filter` のようなプロパティ参照のみで、実際の呼び出し（アロー関数コールバック付き）は「アロー関数」未対応で停止し、caution の主張（コールバックは範囲外のため未対応）と一致する。参照が完走するのは自明であり欠陥としない（再現せず）。
- **cloudformation／cmd の各1件**：cloudformation の1件は str.format（第3.5節）。cmd の1件は textHit なし（例が項目を使っていない）。
- **C++ 326件**：textHit 227件の大半は型特性・別名テンプレート・メンバ型名（std::remove_const、std::decay_t、std::istream::char_type、ranges::iterator_t 等）で、宣言文として受理されて完走する。実行時の振る舞いを持つ項目ではないため RG-705 とはしないが、std::make_tuple／std::tuple_cat／std::make_optional 等の関数形も宣言文脈では受理され停止しない。宣言受理の灰色領域として C レーンに渡す（D-CPP-1）。
- **R 87件**：textHit 22件は S3 メソッド等（print.fractions、Predict.matrix.* 等）で、汎用関数ディスパッチ経由で完走した候補。残り65件は例が項目に言及しない（ドキュメント相互参照）。R レーンに渡す（D-R-1）。
- **ImageJ／VBA（高度）／C#／PS／PowerApps／UI.Vision／PAD Cloud の未対応 clean は 0件**。

### 3.3 Python の3段プローブ（未対応 5,971件）

1. **静的交差**：高度有効化後の STDLIB レジストリ（js/types/python/stdlib-registry.js）に登録された実装名 7,648件と未対応・未検証の項目名を交差させたところ **901件**が「実装登録があるのに未対応・未検証」だった。登録は休眠インフラの可能性があるため、以下の動的プローブで裁定した。
2. **参照プローブ**（未対応 5,971件全件、例のない 4,428件を含む）：名前を式として評価。**5,222件が停止**（モジュール import 停止 4,096件、AttributeError「属性はありません」1,116件、NameError 9件、項目固有名指し停止 1件）、**749件が解決**（名前が値として読める）。
3. **呼び出しプローブ**（静的登録 ∪ 参照解決の未対応 770件に、引数形を変えて実際に呼び出し）：
   - **gated（名指し未対応停止）330件**、**absent-name（名称自体が無い）151件** — 状態と整合。
   - **impl-error 114件** — 大半はプローブの人工物：定数を関数として呼んだ 26件（「値（定数）なので呼び出せません」は正しい応答）、サブモジュール解決 55件（「モジュールは呼び出せません」という紛らわしいが実行ではないエラー）、引数個数 16件、その他 17件（抽象クラスのインスタンス化拒否・コンストラクタの署名エラー等、いずれも実 Python でも同種のエラー）。組込みの open／eval／exec／compile／__import__／aiter／anext は引数検証の後に正しく項目固有の未対応停止になることを対照プローブで確認済みであり、欠陥としない。
   - **EXECUTED-clean 175件＝呼び出しが停止せず完走**（第5節 D-PY-2、付録Aに全件）。実測した範囲では、大半は「実行時に決まる：〜の結果（未検証）」という placeholder 結果を返す（inspect.currentframe、traceback.format_exc、zoneinfo.ZoneInfo、functools.wraps 等で確認）。ただし **decimal.Decimal.from_number(5) は具体値 5 を返した**（実装が存在し具体的な振る舞いをする）。また **mimetypes.guess_file_type は「CPython 3.12.3 に存在しない」と裁定して未対応化した項目なのに実行される**（D-PY-3）。

### 3.4 VBA 簡易モード（F6 の再現範囲）

簡易モードの未対応 20件の内訳：

- **caution の主張に反して実行される 5件**（第5節 D-VBA-1）：StrConv（出力 "ABC" を返す）、FormatDateTime／VarType／Weekday／Dir（エラーなく完走）。5件とも caution は「このアプリでは未対応です（参照専用の項目です）。呼び出すと関数名を挙げて停止します。」。
- **名指し停止でない停止 9件**：GetAttr／SetAttr は「ファイルが見つかりません」というファイルモデルの実行時エラーで停止（caution は「関数名を挙げて停止します」）。Workbook は「オブジェクトが必要です」。Worksheet／Worksheets／Workbooks／Offset は「オブジェクトのメソッド呼び出し」という汎用構文停止。ThisWorkbook／ActiveWorkbook は「プロパティ name」の汎用停止。
- **正しく名指し停止する 6件**：Shell／CallByName（関数名を挙げる停止）、ClearContents／QueryClose／Show／Unload（文全体を挙げる停止）。
- 高度モードの VBA 未対応 57件は stopU 55／runtime 2（Workbook ほか）で、簡易ほどの崩れはない。
- あわせて CLAUDE-R1 F5 の VBA 兄弟面（`Debug.Print s.Value` が未宣言を原因とせず「プロパティ value」と小文字化して誤帰属）も簡易モードで再現した（D-VBA-1）。

### 3.5 その他の状態×実挙動の所見

- **str.format（基礎カタログ、python／cloudformation の簡易・高度に出現）**：未対応分類だが基礎エンジンが実装しており例が完走する。ただし caution が「str.format 自体は本アプリでも実行できる（この項目は未対応分類の参照専用として残している）」と**実行可能性を正直に開示**している。高度モードでは supported の正規項目が別にあり、基礎項目は旧来の残置。開示があるため虚偽ではないが、3値の状態モデルとしては不整合であり、観察として記録する（Python レーン裁定）。
- **R の未対応 stopU の最大群は「help」1,791件**：Beta／Binomial 等のヘルプトピック項目で、例自体が `help("Beta")` 形式のため項目に到達しない。項目固有の停止ではなく文書トピック形式の問題として R レーンに渡す（D-R-1）。同様に式構文「~」809件、function 定義 315件、「::」41件、「@」34件は構文レベルの停止。
- **Python の import 停止 85件**（numpy.*／pandas.*／annotationlib.* 等）：文言「未対応：このモジュールの読み込みは未対応です。後続の結果は生成しません」はモジュール名を含まない（行番号で文脈は特定可能）。観察。
- **理由文の所在と欠落**：未対応項目で理由文（caution／description）が見当たらない項目は **0件**（全種別）。理由文が群単位で共有される設計（同一 caution の共有群は ≥5件で294群。例：cpp のコンパイル時評価の理由 831件、python tkinter 群 709件）は確立した様式であり、それ自体は欠陥としない。

## 4. タスク4：未検証 229件の理由文チェック — 全件読了

内訳：python 197、powershell 26、powerapps 4、imagej 2。固有の理由文は71種、caution の長さ中央値47文字。

- **総評**：全般に具体的で現行でも正確。根拠の型は「実行環境で決まる」「安全整数範囲を超える」「現在時刻で決まる」「ホスト依存」「一次情報で確定できない」が項目ごとに明示されている。ImageJ の2件（getImageInfo／Overlay.xor）は一次情報の手順まで記した詳細な理由。PowerApps の4件（AsType／IsType／RecordOf／Type）は EXP2-X6 で具体化済みの詳細な理由。PS の26件は Learn では確定できない理由を項目ごとに明記している。**古い前提に基づく理由の残存は見つからなかった**。
- 個別の候補（いずれも軽微、文面領域の所見として第5節に集約）：
  1. **mimetypes.inited／mimetypes.knownfiles**（python）：caution の第1文が無関係な別項目の事実（「CPython 3.12.3 の mimetypes に guess_file_type は存在しません」）で、本来の理由は第2文（読み込み対象ファイルの一覧は実行環境で決まる）。理由の流用の形。
  2. **contextlib.chdir**（python）：結論（with 形式では切り替わらない）は実測どおり正確。ただし機序説明「本エンジンの with 文は __enter__/__exit__ を呼ばないため」は過度に広い（ユーザ定義クラスの with では __enter__/__exit__ が呼ばれることを実測で確認。呼ばれないのはネイティブな contextlib マネージャ経路）。分類は正直であり機序文言の精度の問題。
  3. **PowerShell 未検証 26件中8件**：caution が「〜ため」で終わる文の断片（例：$Error は「エラー記録のコレクションがモデルに保持されていない」と結びの句なし）。意味は通るが文面品質の観察。
  4. **datetime.date.fromtimestamp**（python）：caution の括弧書きが tz 指定に言及するが、date.fromtimestamp に tz 引数はない（datetime.fromtimestamp の話とみられる）。軽微な不正確さの候補。
- 未検証項目の実行結果（python clean 190／runtime 7、PS clean 12／stopU 13／runtime 1、PowerApps stopU 4、ImageJ runtime 1）は、未検証＝「意味論は未検証」の表示付きであり、実行できること自体は状態の約束に反しないため欠陥としない。

## 5. 欠陥・所見の一覧（判定区分つき）

本レーンの担当領域（カタログの機械的整合）では、F-02 完全一致・理由文欠落ゼロ・逆方向の文面主張ゼロを確認し、**自レーンで修正する実質的欠陥はなかった**。以下はすべて他レーン領域の所見として、証拠つきで統合側に渡す。

### Python レーンへ

- **D-PY-1（実質的欠陥）binascii の架空項目 14件が supported**：CPython 3.12.3 の binascii に存在しない関数6件（a2b_ascii85／a2b_base32／a2b_base85／b2a_ascii85／b2a_base32／b2a_base85。実在は base64 モジュール側の b85encode 等）と定数8件（ASCII85_ALPHABET／BASE32HEX_ALPHABET／BASE32_ALPHABET／BASE64_ALPHABET／BASE85_ALPHABET／CRYPT_ALPHABET／URLSAFE_BASE64_ALPHABET／Z85_ALPHABET）が「対応」として掲載され、関数6件はアプリが実装して値を返す（実測：`binascii.b2a_base85(b'hello')` → `b'Xk~0{Zv'`、値は base64.b85encode と一致）。BINHEX_ALPHABET／UU_ALPHABET は unsupported だが同様に不在。binascii 全30項目の一次情報（CPython 3.12.3 実物 dir）との照合が必要。
- **D-PY-2（実質的欠陥）RG-705 類型の再発候補 175件**：未対応なのに呼び出しが停止せず完走する（第3.3節、付録A）。大半は placeholder 結果だが、decimal.Decimal.from_number は具体値を返す実装がある。モジュール別：inspect 44、traceback 23、types 22、doctest 16、typing 8、warnings 7、functools 6、unittest 6、logging 5、zoneinfo 5、argparse 4、cmd 3、ほか。
- **D-PY-3（実質的欠陥）mimetypes.guess_file_type**：「3.12.3 に存在しません」と裁定し未対応化したのに実装が実行される（F12 類型）。第4節の理由流用（inited／knownfiles の caution 第1文）と同一根。
- **D-PY-4（実質的欠陥）F15 再現4件＋例文イディオム 50件**：codecs.register／codecs.unregister／codecs.IncrementalDecoder.decode／**codecs.register_error（新規）** の例が未対応構文で停止する。根因は例文の `codecs.encode(...)[0]` というイディオムで、実 CPython でも encode の戻り値は bytes であり [0] は int（先頭バイト）になるため、このイディオムを使う例は実 Python でも壊れる。同イディオムの使用例は全 **50項目**（付録B）。実行時エラーになった内訳：hashlib／hmac 群 33件（"object supporting the buffer API required" — 実 CPython の md5(97) の文言と同一であることを実測確認。エンジンの再現は忠実で、欠陥の所在は例文側）、binascii b2a 群 10件、binascii a2b 群 3件（'hello' を str のまま渡す例で実 Python でも TypeError）、codecs.decode／getdecoder 2件。
- **D-PY-5（実質的欠陥）F4 再現群**：issubclass が実 CPython と食い違う 9件（binascii.Incomplete、configparser の例外8件。実物では True）、configparser.ConfigParser.read_file（NoOptionError で停止、F4 の再現）、クラス属性なし AttributeError 49件群（email.headerregistry／email.message／http.cookiejar.Cookie／http.cookies.Morsel／mimetypes.MimeTypes／xml.etree.ElementTree.Element／ast.AST._field_types 等。クラス自体への属性アクセスは実 Python でも AttributeError になる断片が混在しうるため項目単位の裁定は Python レーン）。
- **D-PY-6（実質的欠陥）F12 の定量化 83件**：対応項目なのに「モジュールに属性がありません」で停止する群。モデル基盤（Linux／CPython 3.12.3）に存在しない属性：errno の BSD 系定数（EAUTH／EBADARCH 等 約22件）、stat の SF_／UF_／STATX_ATTR_ 群、sys._emscripten_info（＋子属性5件）、sys.abi_info（＋子属性）、sys の遅延 import 系（3.15）、sys.last_exc／last_type／last_value／last_traceback、sys.ps1／ps2／winver／dllhandle／_path0／_is_gil_enabled／_clear_internal_caches、platform.android_ver／ios_ver／invalidate_caches、time.CLOCK_* 変種、zlib.ZLIBNG_VERSION／adler32_combine／crc32_combine 等。
- **D-PY-7（実質的欠陥）F2 再現**：パス間のモジュール状態共有。calendar の例（if の偽パス）でも両パスとも `Su Mo Tu We Th Fr Sa`（正：偽パスは `Mo Tu We Th Fr Sa Su`）、decimal.getcontext().prec も両パス 3（正：偽パスは 28）。
- **D-PY-8（観察〜軽微）os の例文 6件**：os.lseek／pread／preadv／pwrite／pwritev／readv の例が書込専用 fd（O_WRONLY）から読み取り、実 Python でも [Errno 9] Bad file descriptor になる。エンジンの再現は忠実で、例文自体の誤り。
- **D-PY-9（観察）locale.* 約16件の例が引数なし呼び出し**（locale.atof() 等）。実 Python でも TypeError になる図式断片。
- **D-PY-10（軽微）input の expected と stdin フィールド**：第2.4節。stdin を消費する経路がなく expected が前提とする入力が供給されない。
- **D-PY-11（観察）定型 description 87件**：全種別で定型文（「〜の関数。詳細は公式ドキュメントを参照。」40字以下）は Python の87件のみ（inspect 42、xml 19、typing 8、annotationlib 6、email 4、mimetypes 3、netrc 3、urllib 2）。caution は具体化されているが description に内容がない（F-04 文面品質）。空の description は全種別 0件。

### VBA レーンへ

- **D-VBA-1（実質的欠陥）F6 再現＋F5 兄弟面**：第3.4節のとおり。caution が「呼び出すと関数名を挙げて停止します」と主張する項目のうち、簡易モードで StrConv／FormatDateTime／VarType／Weekday／Dir が実行され、GetAttr／SetAttr は名指しでない実行時エラーで停止する。加えて VarType／TypeName の誤値（`Dim i As Integer` に対し VarType(i)＝5、正：2。TypeName(1)＝"Double"、正："Integer"）と、F5 兄弟面（`Debug.Print s.Value` の誤帰属）を本ビルドでも確認した。

### PowerShell レーンへ

- **D-PS-1（実質的欠陥）F5 兄弟面の再現**：未定義の `$v.Add(1)` が「未対応：.NETメソッド呼び出し Add」と停止する。真因は未定義変数（実 PowerShell は null へのメソッド呼び出しエラー）。
- **D-PS-2（観察）**：Out-File／Out-String／Tee-Object は supported なのに例が「未検証のため停止」の文言で止まる（第2.2節）。

### AutoHotkey レーンへ

- **D-AHK-1（実質的欠陥）Catch／Finally の状態不整合**：種別自身の semantics が「Try／Catch…は未対応として停止します」と宣言する一方、Catch／Finally の項目は supported で、例は未対応停止する。あわせて、既定モデル（event: "^!n"）のままでは対応124件中98件の例が「モデルのeventに対応するホットキー／ホットストリングがありません」で実行できない（event: null では 92 clean／30 断片 runtime／2 stopU）。例文は自動実行部分の断片が前提であり、既定モデルとの不整合として裁定を求める。

### C 系レーンへ

- **D-CPP-1（実質的欠陥〜観察）**：std::fread／std::fwrite／std::forward の例が兄弟構文（size_t 宣言、明示的テンプレート引数）の未対応で停止する（F15 隣接）。未対応の型・特性項目 227件と関数形項目（make_tuple 等）が宣言文脈で受理され停止しない灰色領域（第3.2節）。
- **再現せず（是正済み）**：CLAUDE-R1 F5 の C++ 本体（未宣言変数へのメンバー呼び出しが「未対応関数」と誤帰属）は本ビルドで再現しない。`v.push_back(1);` →「NameError：未定義の名前：v」、`s.size();` も同様に正しい帰属になることを確認した。

### R レーンへ

- **D-R-1（観察）**：未対応 stopU の最大群は help トピック形式 1,791件（第3.5節）。未対応 clean 87件中 textHit 22件（S3 メソッド・mgcv の Predict.matrix.* 等）は汎用ディスパッチ経由の完走候補。未対応 runtime 2,172件は未定義の名前（x 515件／fit 90件等）と「式を解釈できません」（「.」196件等）の断片文脈が主。

### ImageJ レーンへ

- **D-IJ-1（軽微）**：doCommand の例が未対応のメニューコマンド「Start Animation」で停止する（第2.2節）。対応項目の runtime 135件は断片文脈が主で、Fit.* の取得子5件（doFit 前提）を含む。

### 共通の観察

- 文面×状態の機械チェック（対応なのに「未対応です／停止します」と主張する文面、非対応なのに実行可能を主張する文面）：前者の正規表現ヒット42件は全件が「〜の場合は未対応として停止します」という条件付き停止の部分対応開示であり、F6 のパターン（項目自体が停止すると書かれて実行される）ではないことを確認した。後者は **0件**。

## 6. CLAUDE-R1 指摘の本ビルドでの再現確認（本レーンの範囲）

| 指摘 | 結果 |
|---|---|
| F2（Python パス間の状態共有） | **再現**（D-PY-7） |
| F4（誤値・偽停止） | **再現群あり**（D-PY-5） |
| F5（誤帰属） | C++ 本体は**再現せず（是正済み）**。PS／VBA の兄弟面は**再現**（D-PS-1／D-VBA-1） |
| F6（VBA 簡易の文面と実行の乖離） | **再現**（D-VBA-1） |
| F12（Python 版・基盤混在） | **再現・定量化**（D-PY-3／D-PY-6） |
| F15（自分の例が停止する対応項目） | **再現4件**（うち register_error は新規。D-PY-4） |
| F3（例文が実 Python で TypeError） | D-PY-4／D-PY-8／D-PY-9 が同類型（例文側の誤り、エンジン再現は忠実） |

F1／F7〜F11／F13／F14／X1 は本レーンの範囲外（基盤・文書・UI の各レーン）。

## 7. 実行した角度IDと対象外の角度

実行した角度：

- **C-12（宣言と振る舞いのマトリクス）**：本レーンの主角度。タスク1・2の全件掃引＋Python 3段プローブで実施。
- **F-02（リファレンス完全性）**：件数・3値分類の独立再導出の範囲で実施（タスク3）。3方向突き合わせの本体は担当外。
- **F-04（リファレンス文面の正確性）**：未検証理由文の全件確認（タスク4）、caution／description の文面×状態チェック、存在主張（binascii／guess_file_type）の CPython 3.12.3 実物照合の範囲で実施。
- **C-08（慣用形・逐語例コーパス）**：カタログ掲載の公式例をそのまま実行する範囲で実施（タスク1）。
- **C-11（公式カタログ完全性）**：過剰方向（存在しない項目の掲載）の範囲で実施（binascii 全項目の実物照合）。
- **B-11／M-01（エラー帰属）**：名指し停止・誤帰属の検出の範囲で実施（タスク2）。

対象外にした角度と理由：

- A群（A-01〜A-18）：意味論の項目単位の一次情報照合は各言語レーンの担当。本レーンは横断の機械掃引に限る。
- B群（B-11 の帰属 slice を除く）：パーサの深掘りは各言語レーンの担当。
- C-01〜C-07、C-09、C-10（組み込み関数バッテリーの全電池）、C-13〜C-16：テンプレート・パス・UI の角度であり担当外レーン。C-10 は例実行とプローブの slice のみ本レーンで実施した。
- D群：実ブラウザ・UI のレーンの担当。
- E群：保存・公開・基盤のレーンの担当。E-07（npm test 全スイート）は委託条件でも禁止されている。
- F-01：関数×ケース分類の全電池は各言語レーン。本レーンは例実行の slice を実施した。
- F-03：用語集のレーンの担当。
- T-01、J-01（タスク4の理由文 slice を除く）、N-01、X-01、S-01、P-01、A-01（アクセシビリティ）：担当外レーン。

## 8. 未確認事項

- **R の scanHit 突合**：R 高度（7,622件）の scan 突合は実行時間超過のため完了せず、textHit で代替した。R の未対応 clean 22件（textHit）の scan レベルの確定は R レーンに委ねる。
- **Python の NameError 断片群の項目単位裁定**：対応 runtime のうち decimal メソッド群 約145件・html.parser 群 約16件等は、例が import を省略した図式断片か、エンジンが提供すべき名前解決の欠落か、項目単位の裁定が必要（F-01 の範囲、Python レーン）。
- **C++ 対応 runtime 185件・未対応 runtime 891件の項目単位裁定**：断片文脈が主と判断したが、全件の個別裁定は C レーン。
- **D-PY-2 の175件の caution 個別確認**：サンプル（inspect 群等）では未対応の主張に実行可能性の開示がなかったが、175件全件の caution が開示なしであることの全件確認は Python レーンに委ねる。
- 本レーンは簡易モードの scan 突合（全16種別実施済み）から新たな所見を抽出していない（簡易の未対応は第3.4・3.5節で例実行ベースで裁定済み）。

## 9. 証拠ファイル（作業コピー内・未コミット）

`scratch-conv/` に掃引スクリプトと結果を残した。主要な結果ファイル：

- `out/*-advanced.jsonl`／`out/*-simple.jsonl`：全項目の例実行結果（30,169＋1,407件）
- `out/*.scan.jsonl`：scan／textHit 突合（高度16種別＋簡易16種別。R 高度のみ未完了）
- `out/py-refprobe.jsonl`：Python 参照プローブ 5,971件
- `out/py-callprobe.jsonl`：Python 呼び出しプローブ 770件（verdict つき。付録Aの出典）
- `out/unverified-reasons.json`：未検証229件の理由文ダンプ

## 付録A：D-PY-2 の175件（未対応なのに呼び出しが完走した項目）

abc.ABCMeta.__subclasshook__, argparse.Action.format_usage, argparse.ArgumentParser.parse_intermixed_args, argparse.ArgumentParser.parse_known_intermixed_args, argparse.ArgumentParser.register, cmd.Cmd.do_help, cmd.Cmd.emptyline, cmd.Cmd.onecmd, code.compile_command, code.interact, codecs.StreamReader, codecs.StreamWriter, codeop.compile_command, contextlib.aclosing, contextlib.asynccontextmanager, csv.Sniffer.has_header, csv.Sniffer.sniff, doctest.DocFileSuite, doctest.DocTestFinder.find, doctest.DocTestRunner.report_failure, doctest.DocTestRunner.report_start, doctest.DocTestRunner.report_success, doctest.DocTestRunner.report_unexpected_exception, doctest.DocTestRunner.run, doctest.DocTestRunner.summarize, doctest.DocTestSuite, doctest.debug, doctest.debug_src, doctest.register_optionflag, doctest.run_docstring_examples, doctest.set_unittest_reportflags, doctest.testmod, doctest.testsource, email.message.EmailMessage.make_mixed, enum.EnumDict, enum.ReprEnum, functools.cached_property, functools.partialmethod, functools.singledispatchmethod, functools.total_ordering, functools.update_wrapper, functools.wraps, inspect.Signature.format, inspect.Signature.from_callable, inspect.currentframe, inspect.formatargvalues, inspect.get_annotations, inspect.getargvalues, inspect.getasyncgenlocals, inspect.getasyncgenstate, inspect.getattr_static, inspect.getcallargs, inspect.getclasstree, inspect.getclosurevars, inspect.getcoroutinelocals, inspect.getcoroutinestate, inspect.getdoc, inspect.getframeinfo, inspect.getfullargspec, inspect.getgeneratorlocals, inspect.getgeneratorstate, inspect.getinnerframes, inspect.getmembers, inspect.getmembers_static, inspect.getmro, inspect.getouterframes, inspect.isabstract, inspect.isasyncgen, inspect.isasyncgenfunction, inspect.isawaitable, inspect.iscoroutine, inspect.iscoroutinefunction, inspect.isdatadescriptor, inspect.isgenerator, inspect.isgeneratorfunction, inspect.isgetsetdescriptor, inspect.ismemberdescriptor, inspect.ismethod, inspect.ismethoddescriptor, inspect.ismethodwrapper, inspect.ispackage, inspect.markcoroutinefunction, inspect.signature, inspect.stack, inspect.trace, inspect.unwrap, io.Reader, io.Writer, locale.normalize, logging.Logger.findCaller, logging.Logger.getChildren, logging.captureWarnings, logging.getHandlerByName, logging.getHandlerNames, mimetypes.guess_file_type, pdb.get_default_backend, pdb.set_default_backend, pkgutil.ModuleInfo, pstats.Stats.reverse_order, pstats.Stats.strip_dirs, time.pthread_getcpuclockid, tokenize.generate_tokens, tokenize.tokenize, traceback.StackSummary.extract, traceback.TracebackException.end_lineno, traceback.TracebackException.end_offset, traceback.TracebackException.filename, traceback.TracebackException.lineno, traceback.TracebackException.msg, traceback.TracebackException.offset, traceback.TracebackException.print, traceback.TracebackException.text, traceback.clear_frames, traceback.extract_stack, traceback.extract_tb, traceback.format_exc, traceback.format_stack, traceback.format_tb, traceback.print_exc, traceback.print_exception, traceback.print_last, traceback.print_list, traceback.print_stack, traceback.print_tb, traceback.walk_stack, traceback.walk_tb, types.BuiltinFunctionType, types.BuiltinMethodType, types.CapsuleType, types.ClassMethodDescriptorType, types.CodeType, types.FrameLocalsProxyType, types.FrameType, types.FunctionType, types.GetSetDescriptorType, types.LambdaType, types.LazyImportType, types.LazyImportType.resolve, types.MemberDescriptorType, types.MethodDescriptorType, types.MethodWrapperType, types.ModuleType, types.TracebackType, types.WrapperDescriptorType, types.get_original_bases, types.new_class, types.prepare_class, types.resolve_bases, typing.clear_overloads, typing.evaluate_forward_ref, typing.get_overloads, typing.get_protocol_members, typing.get_type_hints, typing.is_protocol, typing.overload, typing.runtime_checkable, unittest.TestCase.assertHasAttr, unittest.TestCase.assertIsSubclass, unittest.TestCase.assertNotHasAttr, unittest.TestCase.assertNotIsSubclass, unittest.setUpModule, unittest.tearDownModule, urllib.robotparser.RobotFileParser.request_rate, warnings.deprecated, warnings.filterwarnings, warnings.resetwarnings, warnings.showwarning, warnings.simplefilter, warnings.warn, warnings.warn_explicit, zoneinfo.ZoneInfo, zoneinfo.ZoneInfo.from_file, zoneinfo.ZoneInfo.key, zoneinfo.ZoneInfo.no_cache, zoneinfo.available_timezones

（別途、decimal.Decimal.from_number は呼び出しプローブでは引数形の都合で impl-error に分類されたが、適切な引数では具体値 5 を返すことを実測したため D-PY-2 の最重要例として本文に記した。）

## 付録B：D-PY-4 の `codecs.encode(...)[0]` イディオム使用例 50件

binascii.b2a_ascii85, binascii.b2a_base32, binascii.b2a_base64, binascii.b2a_base85, binascii.b2a_hex, binascii.b2a_qp, binascii.b2a_uu, binascii.crc32, binascii.crc_hqx, binascii.hexlify, codecs.Codec.decode, codecs.IncrementalDecoder, codecs.IncrementalDecoder.decode, codecs.decode, codecs.getdecoder, codecs.getincrementaldecoder, codecs.iterdecode, hashlib.blake2b, hashlib.blake2s, hashlib.hash.copy, hashlib.hash.digest, hashlib.hash.hexdigest, hashlib.hash.update, hashlib.md5, hashlib.new, hashlib.pbkdf2_hmac, hashlib.scrypt, hashlib.sha1, hashlib.sha224, hashlib.sha256, hashlib.sha384, hashlib.sha3_224, hashlib.sha3_256, hashlib.sha3_384, hashlib.sha3_512, hashlib.sha512, hashlib.shake.digest, hashlib.shake.hexdigest, hashlib.shake_128, hashlib.shake_256, hmac.HMAC, hmac.HMAC.block_size, hmac.HMAC.copy, hmac.HMAC.digest, hmac.HMAC.digest_size, hmac.HMAC.hexdigest, hmac.HMAC.name, hmac.HMAC.update, hmac.digest, hmac.new
