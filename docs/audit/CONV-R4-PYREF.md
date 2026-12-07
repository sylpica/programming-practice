# CONV-R4-PYREF — 収束判定ラウンド第3試行 PY-REF レーン報告書

- 対象ビルド：統合バッチ45（HEAD **2500b18**）の作業コピー `work/conv-r4-pyref`
- 照合の正：実 CPython **3.12.3（Linux）**（この VM の python3）。全プローブは実機の答えを先に記録してからアプリを見た（ブラインド）。
- 手法：Node ハーネス（registry + advanced-loader + catalog merge、統合テストと同経路）でアプリを実行し、実機サブプロセスの結果と機械比較した。プローブ総数：保持電池（HOLD 33・T1 37・T3 32・T5 17）＋ dict 20・組並び 20・configparser 深掘り 19・ブラインド新規 52＋追跡 6 = **236 本**。
- **レーン判定：新規の実質的欠陥3家族を発見し、全てレーン内で修正＋回帰テスト済み。** 修正後の再実測では担当範囲の全プローブが実機と一致（裁定済みの境界・開示済み相違を除く）。第2試行の作法どおり「新規欠陥を発見した」事実をもって本レーン単独では収束を宣言せず、正式な収束判定は統合側のフルゲートに委ねる。

## 実行した角度（角度カタログ）

- **A-01 一次資料照合**：実 CPython 3.12.3 の実走結果を全プローブの正とした。版差異（TypedDict 3.13 属性、ast.PyCF_OPTIMIZED_AST 等）は第2試行で一次資料（公式ドキュメント 3.15）により裁定済みのものを保持確認で再利用。
- **A-02 ブラインド再導出**：全プローブで実機出力を先に記録し、後からアプリ出力と比較（アプリの期待値からプローブを作っていない）。F-02 件数もカタログから独立に再導出。
- **A-03 差分テスト（系統的バッテリー）**：ランダムファズではなく、引数形・キーワード形・プロトコル形・境界値の系統的差分バッテリーで実施。ランダムファズ自体は未実施（理由：本レーンの対象はリファレンス項目の意味論照合であり、系統的バッテリーで欠陥が検出できたため。ファズは PY-ENGINE 側の堅牢性角度に属する。第2試行と同じ理由）。
- **C-08 カタログ／例文の整合**：残余19クラスタの例文を実機・アプリ双方で再実行（T3 電池）。
- **C-10 エラー型の忠実度**：例外の型一致を基準に照合（文言はアプリ様式を許容）。dict() 組並びの要素規則は型まで実機に一致させた（TypeError／ValueError の振り分け）。
- **C-11 版差異の開示掃引（F12 家族）**：機械掃引2本を再実行し、第2試行で是正した37件の開示が全て現行カタログに残っていることを項目単位で確認。
- **C-12 宣言と挙動の一致**：dict 項目の syntax（`dict(mapping)` 明示）と実挙動、SectionProxy の未宣言表面の停止の正直さを突合。
- **F-01 修正保持の再実測（担当範囲）**：第2試行の是正7件＋F3／F4 広域抽出＋F12 是正37件の保持確認。
- **F-02 件数（Python 分のみ）**：マージ済みカタログから独立再導出（後述、完全一致）。
- **F-04 注意書きの現行性**：残余19クラスタの理由文を再実測で再検証（全件現行でも正確）。

対象外（理由）：
- **B 群（パーサ／エンジン意味論）**：PY-ENGINE レーン担当。ただし dict() のマッピングプロトコルは本レーンの裁定課題（担当2）としてエンジン内蔵関数の意味論を扱った（第2試行 D6 の申し送り先が本裁定）。
- **D 群（UI／実ブラウザ）**：BROWSER レーン担当。
- **E 群（配信・precache・CI・公開バイト）**：統合後の最終ゲート担当。本レーンでは precache 再生成・共有ファイル編集を行っていない。
- **F-03（用語集）**：他レーン担当。
- **他言語の角度**：各言語レーン担当（本レーンは Python リファレンスのみ）。

## 担当1：第2試行の是正7件の保持（再実測）

HOLD 電池33本＋T5 電池で再実測し、**全件保持**を確認した。

- **ConfigParser.items() の順序**：DEFAULT 先行（上書きキーは DEFAULT 側の位置で節の値）が保持。options() の節先行との非対称も保持。vars のみのキーは items() に現れず get() では見える点も保持。
- **binascii キーワード引数と sep の型**：b2a_hex の data=／sep=／bytes_per_sep=、hexlify の data=、a2b_qp の data=／header=、b2a_qp の各キーワード受理を保持。sep の長さ違いは **ValueError** で保持。実機でも拒否される crc32 のキーワード・a2b_base64 の data= は TypeError のまま保持。a2b_qp の引数名は `data`（syntax 是正保持）。
- **array.byteswap の実装**：'h'／'i'／'f'／'d'／'b'／'H'／'I' の各型で実バイト反転を保持。エンジンの整数モデル（±(2^53−1)）を超える結果（array('q', [-2]) 等）は未確定に倒す境界も保持（第2試行 D3 の裁定どおりで、丸めた具体値を出さない）。
- **F12 開示7件（D4）**：queue.ShutDown／Queue.shutdown（3.13）、unittest の assert*With 4件（3.14）、importlib.metadata.MetadataNotFound（3.15）の注意書き開示を保持（項目単位で文面を確認）。
- **TreeBuilder 3件の反転**：バッチ45で「無言スタブの不在化」まで進んだ状態を再実測。`hasattr` はインスタンス・クラスどちらの形でも **False False False** で実機と一致し、属性アクセスは AttributeError。項目は未対応＋理由明記のまま保持。
- **REPL 名開示（D7）**：copyright／credits／license はアプリで NameError（開示済みの設計）。実機側が 'defined' になるのは site 有効時の実機環境差であり、設計上の相違として裁定済み。
- **TypedDict 開示（D8）**：class 構文の停止と注意書き開示を保持（詳細は担当3）。

## 担当2：dict() のユーザー定義マッピングプロトコルの裁定 → **実装した（実質的欠陥だった）**

### 実測（修正前、DICT 電池20本・実機先行）

- 組み込みマッピング型（Counter／OrderedDict／ChainMap／defaultdict／MappingProxyType、`{**ChainMap}`、キー順含む）はバッチ45の D6 是正が保持され全て一致。
- **ユーザー定義プロトコルオブジェクトは虚偽原因で失敗していた**：
  - `dict(M())`（keys()／__getitem__ を持つクラス）→ KeyError「キー 0 は辞書にありません」が漏洩。エンジンがオブジェクトを __getitem__ の整数プロトコルで反復し、ユーザーの裏辞書へ整数キーで引きに行ったのが原因（虚偽原因そのもの）。
  - `{**M()}`／`f(**M())` → TypeError「** のあとには辞書を書いてください」（実機では通常に展開できる）。
  - keys() だけを持つオブジェクトでは、実機の KeyError 伝播が組並びの ValueError 文面に化けていた。非文字列キーでも同様。
  - keys() を持たないオブジェクトへのエラー型も実機（TypeError）と相違。

### 裁定と根拠

dict 項目の syntax は `dict(**kwargs) / dict(mapping)` と mapping 形を明示しており、C-12（宣言と挙動の不一致）に該当する。実 CPython の変換規則は duck typing（keys の存在で判定し、各キーで __getitem__ を引く）であり、エンジン内に実装可能な形だったため、**(a) 実装**を選択した。カタログ文面の是正は不要（宣言は元々正確で、挙動が追いついた）。

### 実装（`js/types/python/engine.js` の mappingPairsOf）

- ユーザーインスタンス分岐を追加：属性解決は実機の順序（インスタンス属性が先、次に型の特殊メソッド探索）に従い、keys() の結果を反復して各キーを `subGet` で引く。__getitem__ のエラー（KeyError 含む）は実機どおり伝播する。keys が非呼び出しなら TypeError。
- 呼び出し側（dict リテラルの `**`、関数呼び出しの `**`、dict()、dict.update）に line／env を渡すよう統一。update は keys() を二度呼ばないよう pairs を一度だけ計算する形に整理。
- frozendict にも同じ分岐を追加（dict() と対の表面。バッチ45では未対象だった）。
- **ネイティブ値への一般化**：keys メソッドと getitem を持つネイティブクラス（configparser.SectionProxy、email.message.Message、contextvars.Context、wsgiref Headers 等）も同じ規則で変換する分岐を追加。実 CPython の duck typing そのものであり、`dict(SectionProxy)` が dict() の裁定範囲に現れたための必然的な拡張。内包辞書で処理できる型（dict／ChainMap／MappingProxyType 等）は従来分岐が先に処理する。

### 修正後の再実測と残る境界（欠陥としない）

DICT 電池は dict() の範囲で全件一致。残る相違は dict() の外側の境界として記録する：

- **dc-12**：collections.abc.Mapping のサブクラス化はクラス定義の時点で名指し停止（ABC 継承のクラスモデルの境界）。
- **dc-13**：dict サブクラスにコンストラクタ引数を渡す形は構築時点で停止（クラスモデルの境界）。
- **dc-15**：`type(d) is dict` は未確定（エンジンの型同一性モデル。素の `type({}) is dict`／`type([]) is list` でも同じで、dict 固有ではない一般観察）。

## 同根の是正：dict() の組並びの要素規則（PAIRS 電池20本で発見）

dict() の組並び形の要素規則が実機と相違していた（同じく dict() の意味論の欠陥）。

- 実機の規則（実測）：要素が並びでない（数値等）→ **TypeError**（"cannot convert dictionary update sequence element #N to a sequence"）、並びだが長さ≠2 → **ValueError**、文字列要素 'ab' → ('a','b')、bytes 要素 b'ab' → (97, 98)、dict 要素 → そのキー列が組になる。
- 修正前：全て一律 ValueError で、文字列／bytes 要素は受理自体できなかった。
- 処置：`pairSeqOf` を新設し、dict()／dict.update／frozendict の組並びループを実機規則に書き換え。未確定の要素は未確定のまま返す（update は辞書を未確定化してから返す）。
- 残る相違（観察）：要素エラーを捕捉して例外の文字列を表示する形では、アプリの例外値表示モデルにより未確定になる（送出される例外の**型**は実機と一致）。

## 新規欠陥：configparser のマッピング読み取り表面（SectionProxy／ConfigParser の in）

HOLD 電池の cp-03 から発見した未宣言表面の欠陥家族。

- **実測した実機の表面**：SectionProxy は Mapping として読める。`'x' in proxy` はキー存在判定（**大文字小文字を区別しない**、DEFAULT のキーも含む）、keys() の順序は **節のキーが先・DEFAULT だけにあるキーが後**（parser.items() の DEFAULT 先行とは非対称）、items()／values() は補間適用済みの値、len／反復／`== dict`／getint・getfloat・getboolean が効く。ConfigParser 自体の `in` は節の存在判定（DEFAULT を含む、節名は大小区別）。
- **修正前のアプリ**：`'x' in proxy` → 汎用フォールバックの TypeError「SectionProxy に対して in は使えません」（**虚偽原因**：proxy はマッピングであり in は使える）。`proxy.keys()` は AttributeError。`'s' in parser` も同じ虚偽原因の TypeError。`proxy.get('k', 値)` の位置 fallback は NoOptionError（実機の SectionProxy.get は fallback を位置でも受ける。ConfigParser.get 側はキーワード専用で非対称）。
- **処置**（`impl-advanced-configparser.js`）：PROXY_DEF に contains（非文字列キーは実機どおり optionxform 由来の AttributeError）／len／iter／truthy／eq／keys／items／values／getint・getfloat・getboolean（parser への委譲）を実装。キー列は options() と同じ mergedOptions を再利用。parserDef に contains を追加。proxy.get は位置 fallback を kwargs へ写像し、引数過多は TypeError。
- **据え置き**：proxy への添字書き込み・削除は従来どおり理由明記の停止（第2試行の観察裁定を維持）。keys() 等の戻り値は実機のビュー型ではなくリストで返す（アプリ全体のビュー＝リストのモデルと一貫。内容と順序は実機と一致）。

## 担当3：F3／F4 是正と F12 是正37件の保持

T1 電池37本を再実行。**F3／F4 の是正は全て保持**：

- **issubclass 電池（25判定）**：実機と完全一致（binascii.Incomplete→Error が False、入れ子タプル、空タプル含む）。
- **cookiejar 定数**（DefaultCookiePolicy.DomainRFC2965Match=4 等）：一致。
- **FrameSummary の `line` キーワード専用**、**dataclass_transform の型検査**、**csv ライターの io.StringIO 受理**、**base64／quopri への str は TypeError**、**KW_ONLY のタプル形**：いずれも一致または正直な名指し停止。
- T1 の相違9件は全て裁定済み家族：td-1 第3行＝TypedDict の 3.13 属性をアプリが実装し項目が開示している版差異そのもの（hasattr が実機 False／アプリ True は開示と整合）、td-2／td-4／td-5＝D8 で開示済みの TypedDict class 構文の停止、td-3＝クラス値の repr 表示家族（defaultdict の repr と同族で開示済み）、desc-1＝クラス属性記述子のフォールバック是正の保持（AttributeError にならず未確定を返す）、uuid-1／uuid-2＝SafeUUID の EnumMeta 非委譲（第1試行からの継続観察）、f12-2＝PyCF_OPTIMIZED_AST の開示済み版差異、f12-4＝sys.version_info のスライスの正直な名指し停止、f3-2＝@dataclass の名指し停止（第2試行で「正直な名指し停止で欠陥なし」と裁定済み）。

**F12 是正37件は全件保持**：機械掃引2本を再実行し、UNDISCLOSED 側に是正済み項目が現れないことを確認。項目単位でも文面を確認した（configparser の 3.13／3.14 例外群、typing `__default__`／has_default 6件、TypedDict 3.13 属性（__readonly_keys__／__mutable_keys__ 含む）、unicodedata.isxidstart／isxidcontinue、uuid.uuid8、calendar.standalone_month_name／standalone_month_abbr、ast.PyCF_OPTIMIZED_AST、float／complex／fractions の from_number、symtable.SymbolTableType（開示は description 側に「（3.13 以降）」と明記）、frozendict、queue／unittest／importlib.metadata の D4 開示群）。掃引の「不在」候補は第2試行と同じ疑似型名（zlib.Decompress 等）・インスタンス属性・プラットフォーム定数のアーティファクトであり、新規の未開示版差異は無い。

## 担当4：残余例クラスタ19件の理由の現行性

T3 電池32本を再実行。**理由は全件、現行でも正確**（変わった事情なし）：

- **gettext 5件**：アプリは GNUTranslations を名指し停止（.mo カタログ前提）。実機側の追跡例も _catalog 無しでは AttributeError／struct.error になり、完走形は存在しない。
- **tomllib 5件**：msg／doc／pos／lineno／colno は 3.12.3 に実在しない（注意書きが正確）。
- **base64 2件・codecs.EncodedFile 1件**：項目自体がストリーム前提で未対応設計。アプリは理由明記の未対応停止で、理由は正確。
- **REPL 組み込み名 5件**：アプリの NameError は D7 で開示済みの設計どおり（実機との差は site 有効時の環境差）。
- **WindowsError 1件**：Linux 実機でも NameError でアプリと一致（忠実）。
- あわせて traceback 群（tb-1〜6）：フレーム数を再現しないことは注意書きで開示済みであり、実機3行／アプリ1行等の相違はその開示の範囲内（第2試行の裁定を保持）。

## 担当5：ブラインド照合の新規抽出（52本＋追跡6本）

**選定理由**：第1・第2試行で照合済みの領域（json、statistics、textwrap、string、itertools、collections、heapq、bisect、struct、array、pprint、re、difflib、fnmatch、keyword、copy、operator、types、math、random、calendar、decimal、fractions、enum、configparser、binascii）を避け、カタログの対応件数が多いのに未照合だった **ipaddress（115件）・os.path（34件）・shlex（24件）・urllib.parse（22件）・uuid（37件）・datetime（102件）** を選んだ。uuid は決定形（uuid3／uuid5／パース／フィールド分解）のみ、datetime は環境依存（現在時刻・ローカルタイムゾーン）を避けた決定形中心。

**結果：実質的欠陥ゼロ。** ipaddress 15本（is_private 等の分類、subnets／supernet、IPv6 圧縮・展開形、Interface、reverse_pointer 含む）、shlex 6本、urllib.parse 6本は全件一致。uuid は uuid3／uuid5 の実値まで全件一致。相違は全て裁定可能な境界・開示済み設計：

- **ip-10**：IPv6Network.num_addresses（2^96）はエンジンの整数モデルを超えるため未確定（D3 と同じ宣言済み境界。IPv4 の 256 は一致）。
- **ip-14**：collapse_addresses のジェネレータ repr は実機でもメモリアドレスを含み厳密一致不能（内容行は一致）。
- **op-09／ox-6**：expandvars／expanduser は環境を参照せず展開しない（注意書きで開示済みの設計。実機の展開先は環境依存）。
- **uu-01**：UUID.int は未検証項目であり、値自体も整数モデルを超える（未確定表示は状態と整合）。
- **dt-03／dt-08**：timestamp()／date.today() は環境依存のため未確定（アプリの宣言済みモデル）。
- **op-10／ox-1〜3**：os.path.sep／extsep／altsep は**カタログに項目が無い未宣言領域**。アプリは未宣言属性の標準応答（AttributeError）を返し、os.sep／os.extsep／os.altsep（対応項目あり）は実機と一致する。虚偽原因の停止ではなく宣言範囲の外だが、os 側に対応項目がある以上、対称性のため os.path 側の3項目追加を統合側への申し送りとする（項目追加は F-02 総数を動かすため本レーンでは行わない）。

## 担当6：F-02（Python 分）の再導出

マージ済みカタログから独立に再導出（修正前・修正後の2回とも）：

**総数 11,119 ＝ 対応 4,926 ／ 未対応 5,993 ／ 未検証 200** — 指定値と**完全一致**。本レーンの修正はカタログの状態を一切動かしていない（dict() の挙動が宣言に追いついたため、文面・状態の変更は不要だった）。

## 観察（新規欠陥としないもの）

- **binascii の例外文言**：キーワード拒否時に例外を文字列化すると、実機の "takes no keyword arguments" に対しアプリは "got an unexpected keyword argument 'data'" を出す。例外の**型**（TypeError）は一致しており、C-10 の基準（型の忠実度）では欠陥としない。a2b_qp の不足引数の文言も同家族。
- **type() の同一性判定**：`type(x) is dict` 等は未確定になる（エンジンの型同一性モデル。一般観察）。
- **例外の文字列表示**：捕捉した例外の str() は未確定になる場合がある（例外値の表示モデル。送出型は一致）。
- **ビューの repr**：items()／keys() 等を直接 print すると実機の ItemsView／KeysView 表記ではなくリストで表示される（アプリ全体のビュー＝リストのモデル。list() 化した内容は一致）。
- **os.path.sep 等の未宣言**：担当5に記載（統合側への申し送り）。

## 変更ファイルと検証

変更（全て自ツリー内）：
- 実装修正：`js/types/python/engine.js`（mappingPairsOf のユーザーインスタンス分岐＋ネイティブプロトコル分岐、pairSeqOf の新設と dict()／dict.update／frozendict の組並びループ是正）
- 実装修正：`js/types/python/impl-advanced-configparser.js`（SectionProxy の読み取り表面、ConfigParser の contains、SectionProxy.get の位置 fallback）
- テスト：新規 `tests/muse-conv-r4-pyref.test.js`（8テスト）
- カタログ（reference）の変更なし。共有ファイル（台帳・PROGRESS・precache 等）は一切編集していない。GitHub 書き込みコール数：**0**。

検証：
- 新規テスト8件：全合格。
- 第2・第1試行の PY-REF テスト（muse-conv-r3-pyref／muse-conv-r2-pyref、34件）：全合格。
- 修正前プローブの再実行：DICT／PAIRS／configparser 深掘り（cx 群）は全件一致に転じた。HOLD／T1／T3／T5 の残存相違は本報告に裁定を明記した家族のみ。
- フルスイート（自ツリー、`npm test`）：**8,424 件／合格 8,420／失敗 3／スキップ 1**。失敗3件は全て壁時計パス上限（2000 パス）系で、本変更（Python の2ファイルのみ）とは無関係の環境フレークと対照で確定した：cmd のパス上限と PowerShell のパス上限は**無変更のベースツリー（2500b18）でも同一に失敗**し、engine.test.js の「default maximum is exactly 2000 paths」は自ツリー単独実行で 43/43 全合格（フルスイート実行時の CPU 競合による壁時計超過）。Python 関係の失敗はゼロ。

## 統合側への申し送り

1. 本レーンの修正（dict プロトコル、組並び要素規則、SectionProxy 読み取り表面）は自ツリーで完結し回帰テスト済み。統合時は `tests/muse-conv-r4-pyref.test.js` も一緒に取り込むこと。件数変動は**なし**（F-02 は不変）。
2. os.path.sep／extsep／altsep のカタログ項目追加（os.sep 等と対称化）を検討されたい。追加する場合は総数 11,119 が動くため件数ピンの追随が要る。
3. 作業中の留意：本セッションでは exec 経由のファイル書き込みに断続的な EPERM が発生した（読み取りとファイルツールは正常）。プローブ実測は stdout 捕捉＋ファイルツールの経路で完遂しており、実測結果への影響はない。
