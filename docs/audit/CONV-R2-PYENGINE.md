# 収束判定ラウンド（拡張後・第1試行）PY-ENGINE レーン報告書

- 担当：Python の実行意味論（CLAUDE-R1 の F2／F15 再裁定、同類型の系統掃引、分岐パス上限とウォッチドッグ、状態分離の対照群）
- 土台：repo-reffix @ 9864d32（作業コピー `work/conv-r2-pyengine/`）
- 実ランタイム裁定：CPython 3.12.3（Linux）実走との差分照合で固定
- 結論：**F2 は再現する（実質的欠陥）→ 修正済み。F15 は再現する（実質的欠陥、CLAUDE-R1 の切り分けは不完全）→ 修正済み。** あわせて同根の新規欠陥（モジュール／クラス属性の `del` が無効）も修正した。

## 1. CLAUDE-R1 F2 の再裁定：再現する（実質的欠陥・重大度：高）

### 根本原因（確定）
Python のパス列挙（`js/types/python/engine.js` の `simulatePythonPaths`）は決定の組み合わせごとにプログラム全体を新しい `Interp` で再実行するが、標準ライブラリ実装が JS モジュールスコープに持つ可変状態と `stdlib-registry.js` の全体 Map（属性上書き表）は実行ごとにリセットされなかった。分岐**前**の接頭辞での変更は各実行で再実行されるため正しく見え、**分岐内での変更だけが他パスの実行へ漏れた**。同じ理由で、Node プロセス内での次の `simulate` 呼び出しへも状態が持続した（アプリ画面では実行ごとに Worker を作り直すため表面化しないが同根）。

### 再現した表面（アプリ出力 vs 実 CPython 3.12.3 の正解、修正前）
| 表面 | 漏れ側パスの誤出力 | 実 Python の正解 |
|---|---|---|
| `calendar.setfirstweekday(6)`（CLAUDE-R1 の再現例） | `Su Mo Tu We Th Fr Sa` | `Mo Tu We Th Fr Sa Su` |
| `csv.register_dialect("myd")` | 両パスに `myd` | `['excel', 'excel-tab', 'unix']` |
| `csv.field_size_limit(1000)` | 両パス 1000 | 131072 |
| `decimal.getcontext().prec = 3` | 両パス prec 3 | 28（商 0.3333…） |
| `decimal.setcontext(Context(prec=7))` | 両パス 7 | 28 |
| `decimal.DefaultContext.prec = 5`（共有テンプレートへの代入） | 両パス 5 | 28 |
| `mimetypes.add_type` | 両パス `('text/x-foo', None)` | `(None, None)` |
| モジュール属性代入一般（`string.ascii_letters = "z"`） | 両パス `z` | アルファベット全文 |
| 共有コンテナ定数への書込（`calendar.day_name[0]`、`calendar.month_name[1]`、`mimetypes.types_map[".foo"]` の読み戻し） | 両パスに書込が残る | 既定値 |
| `random.seed(42)`（分岐内） | 偽パスが seed42 系列の第3ドロー `0.27502931836911926` を引く | 未シード（実行時に決まる） |
| `logging`：`getLogger("t").setLevel(DEBUG)`／`addLevelName(15,"NOTICE")`／`disable(30)` | 両パスに効く（level 10／`NOTICE`／`False True`） | 0／`Level 15`／`True True` |
| `gettext.textdomain("foo")`（locale の textdomain も同経路） | 両パス `foo` | `messages` |
| `codecs.register_error("myh", def関数)` | 偽パスでも `lookup_error("myh")` が成功 | LookupError |

**CLAUDE-R1 の対照報告への訂正**：「random は分離できていた」はモジュール関数については誤り。分岐**前**の seed は接頭辞再実行で正しく見えるだけであり、分岐内の seed と系列の進行は漏れていた。変数に保持した `random.Random` インスタンスは正しく分離していた（そちらは正）。

### 正しく分離できていた対照群（修正前後とも不変を確認）
通常のグローバル変数、リスト・辞書の変更、ユーザー定義クラスの属性、`itertools.count`、`random.Random` インスタンス、VFS へのファイル作成（`io.open`）、`os.chdir`、`decimal.localcontext` の外側不変性、`contextvars`（値の分離自体は正。ただし後述のキー衝突の潜在問題あり）、`sys.path`／`sys.modules`（UNK 値でチャネルなし）、`warnings.simplefilter` 系（未検証スタブで状態なし）。

### 修正（本レーンのツリーで実施）
1. `stdlib-registry.js`：実行開始時の状態リセット基盤 `resetStdlibRunState()`／`registerRunStateReset(fn)` を新設。(a) モジュール／クラス属性の上書き表を消去、(b) モジュール定義の `constants`／`data` とクラス定義の `classAttrs` に載る「プレーンなコンテナ値」（list／tuple／dict／set と原始値のみからなる値）を初回に採取した原状スナップショットから復元（ネイティブ値・関数・未確定値を含む項目は対象外）、(c) クラス定義の `parents` 配列を原状復元（ABCMeta.register の追記対策）、(d) 登録済みモジュール固有リセットを実行。
2. `engine.js`：`Interp.run()` 冒頭で `resetStdlibRunState()` を呼ぶ（`new Interp` は simulate／simulatePythonPaths の2箇所のみで再入なし）。
3. モジュール固有リセットを登録：calendar（defaultState）、csv（方言登録表＋fieldSizeLimit）、decimal（現在コンテキスト CUR＋3テンプレートの data）、random（全体 MT 状態）、mimetypes（globalTypes）、logging（ロガー登録表・レベル名・disable・factory・loggerClass）、locale（分類状態＋textdomain）、contextvars（CURRENT＋varSeq＋ALL_VARS）、codecs（検索関数・エラーハンドラ）、copyreg（dispatchTable）、gettext（currentDomain 等）、abc（cacheToken）、enum／dataclasses／functools／debugtools／difflib／sched／unittest（各連番・登録表）、reprlib（共有 aRepr 設定）。
4. 修正後の検証：上表の全表面が実 Python と一致し、対照群・接頭辞変更（冒頭で setfirstweekday → 全パス Su）の意味論も不変であることをプローブと回帰テストで確認した。2分岐×2箇所の4パスでも各パスが正しい状態を持つ。

### 同根の新規欠陥（実質的欠陥・重大度：中）— モジュール／クラス属性の `del` が無効
`del string.digits` を実行しても読み取りが定義側の値へ落ちて属性が残り（実 Python は AttributeError）、存在しない属性の `del` でもエラーにならなかった。原因は del ハンドラが上書き表の項目を消すだけで、定義側の値の存在を消す仕組みが無かったこと。是正：削除の墓標（`STDLIB_MODULE_ATTR_DELETED`／`STDLIB_CLASS_ATTR_DELETED`）を新設し、読み取り側が上書き→墓標→定義の順で解決、del は存在判定つき（無い属性は AttributeError、実 Python の文面形式に合わせた）とした。再代入で墓標は外れる。修正後は「削除したパスでは AttributeError、他パスでは残る」「del 後の再代入で再び読める」を確認した。

## 2. CLAUDE-R1 F15 の再裁定：再現するが切り分けは不完全（実質的欠陥・重大度：中）

カタログ正本は `js/types/python/reference-advanced-codecs.js`。対応項目の全例文を実行する系統掃引（後述）で、「未対応」停止は修正前で **ちょうど4件**だった。

- **lambda で停止する例は4件**（CLAUDE-R1 は3件）：`codecs.register`、`codecs.unregister`、`codecs.register_error`（例が `lambda exc: ...`。CLAUDE-R1 は未捕捉）、そして `codecs.IncrementalDecoder.decode`（int スライスで停止）。
- **決定的な実測（実 CPython 3.12.3）**：モジュール関数の `codecs.encode('あ','utf-8')` は **bytes のみ**を返しタプルではない。`codecs.decode` も str のみ。タプルを返すのは `CodecInfo.encode` 等のコーデック関数側。したがってアプリの `codecs.encode` が bytes を返す実装は正しく、誤りはカタログ側にあった。
- **カタログ文面の欠陥（新規）**：`codecs.encode` の description「(bytes, 長さ) を返す」と returns「tuple: (bytes, 消費した長さ)」、`codecs.decode` の description「(str, 長さ) を返す」と returns「tuple: (str, 消費した長さ)」は実 Python と食い違う（F-04 違反）。
- **例自体が実 Python でも誤りのもの**：`IncrementalDecoder` のクラス例と `decode` 例、`codecs.decode` 例、`codecs.getdecoder` 例、`codecs.getincrementaldecoder` 例、`codecs.iterdecode` 例は、いずれも `codecs.encode(...)[0]` という誤ったタプル前提に立ち、実 Python では TypeError になる（アプリでも TypeError／未対応停止／UNK のいずれかで実演にならない）。`codecs.Codec.decode` 例の `[0]` も同族（両側とも NotImplementedError で偶然動くが誤解を教える）。
- 正しいものとして確認し不変更：`codecs.CodecInfo.decode` 例と `codecs.getencoder` 例のタプル扱い（コーデック関数側は実際にタプルを返す）、`codecs.Codec.encode/decode` の returns「tuple」（基底クラス契約として正）。

### 修正（カタログ側）
- 例の差し替え（全て実 CPython 3.12.3 とアプリの両方で出力一致を実測）：register／unregister は `def search(name): return None` 形式、register_error は def 定義形式、IncrementalDecoder 系・decode・getdecoder・getincrementaldecoder・iterdecode は `'あ'.encode('utf-8')` を使う正しい形へ。
- 文面の是正：`codecs.encode` の description と returns を「バイト列を返す／bytes」、`codecs.decode` を「文字列を返す／str」へ。
- 修正後の全数掃引（対応項目の例文 4,751 件）で **「未対応」停止は 0 件**。残る codecs のエラーは `codecs.Codec` 例の NotImplementedError のみで、これは実 Python でも同じ送出になる意図的な実演（description に明記済み）であり欠陥ではない。

## 3. 分岐パス上限・ウォッチドッグ（担当3）：健全

- 未知分岐11個連続で `truncated: true` と理由が返り、上限キーワードが含まれる。利用者向け文言は `js/app.js` の `#limit` と live region `#resultStatus` の両方に「最大2,000件までです。すべての分岐パスは表示されていません。＜理由＞により打ち切りました。」と正直に表示される。
- 無限ループ（`while True`）は約780msで打ち切られ、理由「探索またはループの上限」が返る（ハング・黙った成功扱いはなし）。
- 10万回ループは正確な合計 `4999950000` を約1.4秒で完走（本体上限2.5秒の内側で、不誠実な打ち切りなし）。
- ウォッチドッグの2段階設計（有効化30秒／実行本体2.5秒）は `js/app.js` の FIX-PYTHON-FLOW コメントどおり定義層に存在する。

## 4. 系統掃引の範囲と結果

- **状態漏れ掃引**：状態を持つ標準ライブラリ表面を grep で洗い出し（モジュールスコープの Map／単体オブジェクト／カウンタ／共有コンテナ定数／属性上書き経路）、約60本の差分プローブを実 CPython 3.12.3 と照合。漏れた表面は §1 の表のとおり全て修正対象に含めた。残余の観察は §5。
- **F15 掃引**：統合カタログ（base＋高度差分を `loadAdvanced`＋`mergeCatalog` で合成）の対応項目で例文のある **4,751 件を全件実行**。修正前：未対応停止4件（全て codecs）、その他のエラー389件。修正後：未対応停止 **0件**、その他のエラー387件（codecs 分2件が解消）。
- その他のエラー387件の内訳（モジュール別上位）：decimal 146（大半は `Decimal` 等の裸名を使う例の NameError）、sys 28、http 28、stat 25、hashlib 23、errno 22、locale 17、html 16、binascii 14、email 12、configparser 9。いずれも Python 意味論の例外として返るもので未対応停止ではなく、本レーン（実行意味論）の対象外＝**カタログ例文の正確性として PY-REF レーン側への引き継ぎ事項**。ただし decimal の NameError 群は件数が多く、例文が前提する import 形式とアプリの名前解決の食い違いの可能性があるため、優先確認を推奨する。

## 5. 観察（欠陥としないもの）と未確認事項

- **観察1（既存・単一パス）**：`decimal.localcontext` の with 内で `c.prec` を変えても除算に効かない（実 Python では 0.333、アプリは prec 28 の結果）。土台ツリーでも同一出力であり本修正とは無関係。状態漏れではなく localcontext の enter 意味論のモデル化ギャップ。decimal 実装側（PY-REF 連携）への引き継ぎ事項。
- **観察2**：`mimetypes.types_map` は実 db から切り離された複写で、単一実行でも `types_map` への書込が `guess_type` に効かない（実 Python と乖離）。漏れではない単一実行時の乖離として既存どおり記録する。
- **観察3**：モジュール値への `getattr(mod, name, default)` は値でもデフォルトでもなく UNK（実行時に決まる）を返す。経路間で一貫した既存のモデル化の癖であり、漏れではない。
- **観察4**：`abc` の `Sized.register(str)` は cacheToken を増やさず、`issubclass(x, Sized)` は両パスとも同じ TypeError（stdlib クラスを第2引数に取る形の未モデル化）。パス間の一貫性は保たれており漏れではない。register による `parents` 追記は原状復元で実行ごとに巻き戻るようになった。
- **観察5**：`copyreg.dispatch_table` は属性として公開されず内部 Map のみ（衛生のためリセット対象に含めた）。`logging.root` も未公開。
- **未確認**：(a) 簡易モード（基礎エンジン）側のパス列挙は本レーンのプローブ対象外（F2 は高度モードの報告であり、リセットは高度登録が無い場合に無動作になることをコード上で確認したのみ）。(b) ブラウザ実機での表示確認は本レーンの手段外（定義層の文言確認まで）。(c) F-01 の関数×ケース分類の全数マトリクスは本レーンでは例文全件実行＋状態系関数の差分プローブの範囲で実施し、全関数への拡張はフルラウンド側の範囲。

## 6. 実行した角度（角度カタログ）

- **A-03（差分対実物）**：実 CPython 3.12.3 との差分照合プローブ約60本（状態漏れ表面・対照群・del・codecs 戻り値形）を実施。
- **C-01（パス列挙の完全性）**：2分岐×2箇所の4パス列挙、上限到達時の truncated／理由／告知文言を確認。
- **C-03（パスごとの最終状態の正直さ）**：全プローブでパスごとの出力・最終状態を実 Python の意味論と照合。
- **C-12（宣言と振る舞いのマトリクス）**：対応宣言の例文 4,751 件を全件実行し、未対応停止＝宣言と実挙動の食い違いを全数収集（修正前4件→修正後0件）。
- **C-14（実行の独立性・再実行の状態漏れ）**：本レーンの中核。パス間＋simulate 間の両方で検証。
- **F-04（リファレンス文面の正確性）**：codecs モジュール全項目の文面・例・戻り値を一次情報（実走）と照合し、encode／decode の文面欠陥を是正。
- **F-01（関数挙動の全数検証）**：部分実施（例文全件の挙動有無＋状態系関数の典型・境界・異常ケースの差分プローブ）。全関数×ケース分類の台帳化は対象外（理由：本レーンの割当は実行意味論と F2／F15 の再裁定であり、関数網羅台帳は PY-REF レーンとフルラウンドの範囲）。
- 対象外の角度と理由：他言語の A-03／C 系（各言語レーンの担当）、UI・実ブラウザ系の角度（本レーンは Node 上の定義層で完結する割当）、F-02 件数台帳・F-03（統合側／台帳担当の範囲）、簡易モードのパス列挙の実測（F2 の報告範囲が高度モードのため。コード上の無害性は確認済み）。

## 7. 修正物とテスト

- 変更ファイル：`js/types/python/stdlib-registry.js`、`js/types/python/engine.js`、状態リセット登録を追加した実装ファイル20件、`js/types/python/reference-advanced-codecs.js`（計23ファイル）。共有ファイル（台帳・PROGRESS.md・DEVELOPMENT.md・precache.js）には触れていない。precache 再生成は統合時に実施のこと。
- 回帰テスト：`tests/muse-conv-r2-pyengine.test.js`（新規27件）— F2 の各表面、接頭辞対照、対照群、del の意味論、contextvars の一体初期化、上限・ウォッチドッグ、F15 の例と文面。全件合格。
- 対象テストの実行結果：自レーン新規27件合格。既存の Python 関連（muse-conv-r1-python、engine、audit、fix-python-flow、adv-b5-catalog、muse-advanced-catalog）1,636件合格。高度モード B6／B7 群 1,656件合格（途中で contextvars のキー衝突による G4 F-04 の失敗1件を検出し、ALL_VARS の一体初期化で是正済み）。fix-batch 系 Python・VFS・CP932・E 群・統合テスト 520件合格。
- フルゲート（`npm test` 全体）は統合時に親が実施する前提で本レーンでは未実施。
