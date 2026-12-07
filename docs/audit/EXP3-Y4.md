# 拡張フェーズ3・ブロックY4 報告書（Python 深部再棚卸し）

- 作業ツリー：`work/exp3-y4/`（正本 6a12e5c のコピー）。正本・他ブロック・台帳・precache には触れていない。GitHub 書き込みなし（使った書き込みコール数：0件）。
- プラットフォーム事実の基準：Linux／CPython 3.12.3 実測（`/usr/bin/python3`、項目内開示の既存裁定どおり）。
- 一次情報：CPython 3.12.3 実走（不在確認・pickle バイト列・エラー文言・FlagBoundary／PickleBuffer 意味論）、公式ドキュメント 3.15（項目の定義範囲の確認）。

## 1. F-02 件数（アプリ自身の方法で独立導出）

| 時点 | 総数 | 対応 | 未対応 | 未検証 | problems |
|---|---|---|---|---|---|
| 開始時（6a12e5c） | 11,117 | 4,943 | 5,859 | 315 | 0 |
| 終了時（本ブロック） | 11,117 | **4,950** | **5,970** | **197** | 0 |

導出経路は registry の getDefinition('python') → `js/core/advanced-loader.js` の loadAdvanced → `js/core/catalog.js` の mergeCatalog／countByStatus（アプリ自身の合成経路）。内訳の動き：対応 +16（新規対応化）−9（不在モジュールの対応項目の反転）＝ +7、未検証 −118（全件「3.12.3 に存在しない」ことの実測で決着）、未対応はその差分 +111。

## 2. RG-705 の振る舞い実測（開示事項の確定。修正は統合側裁定事項）

台帳 RG-705（未対応4件のメソッドがエンジンのディスパッチで動作してしまう不整合）について、高度モードの実走（simulate）で振る舞いを確定した。4件とも**名指し停止にならず実行される**：

| 項目 | 実測した振る舞い | 実 CPython 3.12.3 との関係 |
|---|---|---|
| `bytearray.resize(5)` | 実行され `b'abc\x00\x00'` を出力（停止しない） | 3.12.3 には存在しないメソッド。動作内容自体は将来版（3.14）の意味論どおり |
| `bytearray.take_bytes()` | 実行され `b'abc'` を返す（停止しない） | 同上（将来版の意味論どおり） |
| `memoryview.index(b"b")`（対象 b"abcabc"） | **誤動作**：実在する要素なのに `ValueError：b'b' は memoryview の中にありません` を送出 | 3.12.3 には存在しないメソッド。将来版意味論でも正しくは 1 を返すはずで、結果自体が誤り |
| `memoryview.count(b"b")`（同対象） | **誤動作**：0 を返す | 将来版意味論でも正しくは 2 |

対照として、正規の未対応項目（例：`os.walk("/tmp")`）は名指し停止（「未対応：os.walk() は…」）になることを確認済み。状態（カタログ）とディスパッチの不整合は、データ属性・メソッドディスパッチ側に「未対応なら停止」の一貫機構が無いことに起因する。修正は統合側の裁定事項として申し送る（本ブロックでは確定と記録まで）。

## 3. 対応化した項目（未対応→対応、16件）と実測根拠

### 3.1 pickle の値だけに閉じる部分集合（7件）

`pickle.loads`／`pickle.load`／`pickle.Unpickler`／`pickle.Unpickler.load`／`pickle.PickleBuffer`／`PickleBuffer.raw`／`PickleBuffer.release`。

- loads はプロトコル0〜5の値オペコード（None／bool／int／float／str／bytes／bytearray／list／tuple／dict／set／frozenset、メモ参照、スタック操作、FRAME の読み飛ばし）と、REDUCE のうち builtins の complex／bytearray／bytes／set／frozenset と `_codecs.encode`（プロトコル0〜2の bytes 表現）だけを受理する部分集合として実装。クラス・関数の復元（GLOBAL／STACK_GLOBAL のその他、NEWOBJ／BUILD／INST／EXT、永続 ID、帯域外バッファ）に出会うと名指しで未対応停止する。
- 根拠は差分照合：実 CPython 3.12.3 の dumps バイト列（プロトコル0〜5 × 値69種 = 408件）に対し、アプリの loads の print 出力が全件一致（`tests/muse-exp3-y4-expected.json` に実測コーパスを保存）。同一性（共有リスト・辞書値の共有）と再帰リストのメモ保存、エラー文言9種（EOFError 'Ran out of input'、UnpicklingError 'pickle data was truncated'／"invalid load key, 'Z'."／'unpickling stack underflow'／'Memo value not found at index 5'／'could not find MARK'、ValueError 'unsupported pickle protocol: 9'／'could not convert string to int'、TypeError "a bytes-like object is required, not 'str'"）も実測どおりに一致させた。
- 整数は「JS 数値で正確に表せる範囲」に限る（2^53 は正確なため受理、2^60+1 は名指し停止）。caution に開示済み。
- load／Unpickler.load はバイナリのファイルオブジェクト（io.BytesIO／仮想 FS ファイル）から 64KiB 単位で読み、連結した複数オブジェクトの継続読み込みに対応（pickle.load はファイル単位の継続状態を WeakMap で保持）。テキストモードのファイルには実 CPython どおり TypeError。
- PickleBuffer はバッファ共有を実測どおり再現（bytearray を包み raw() の memoryview 経由の書き込みが元の bytearray に反映される）。release() 後の raw() は ValueError 'operation forbidden on released PickleBuffer object'。型不一致は TypeError "a bytes-like object is required, not '…'"。

### 3.2 pickle.DEFAULT_PROTOCOL の是正（対応のまま値を修正）

実 CPython 3.12.3 の `pickle.DEFAULT_PROTOCOL` は **4**。B7 はドキュメント 3.15 を正として 5 を登録していた（G11 テスト冒頭に意図的決定として開示）。プラットフォーム事実は 3.12.3 実測に固定する既存裁定（統合バッチ38の B6 4件反転と同系）に従い、impl の登録値・参照データ（description／caution／returns）・G11 の期待値ピンを 4 へ是正した。HIGHEST_PROTOCOL は両版とも 5 で不変。あわせて G11 の未検証ケースから外れたこと等は §8 に記録。

### 3.3 ファイルオブジェクト経由の3件（json.dump／json.load／marshal.load）

ファイルオブジェクトへのメソッド呼び出し（`{__method}` 値＋`ctx.callKw`、shutil.copyfileobj の先例）で既存の文字列中核（dumpsImpl／loadsImpl／marshalLoads）を再利用できることを確認し対応化。

- json.dump／json.load：書き込み先・読み込み元は StringIO／BytesIO／仮想 FS ファイル。load は bytes 入力の BOM 判定（docFromInput）もそのまま効く。実測相当の往復（indent 指定含む）で照合済み。副次効果として `json.dump({}, None)` が旧来の未対応停止から CPython どおりの AttributeError になった（G7 テストの期待を実測に合わせて更新）。
- marshal.load：loads の中核に開始位置・終了位置の引数を追加（既存の loads の挙動は不変）し、ファイル単位の継続状態で連結オブジェクトの継続読み込みに対応。

### 3.4 io.open（1件）

io.open は組み込み open と同一関数であり、X8 が対応化した仮想 FS のファイル表面（pathlib.Path.open／os.fdopen と同じ `makeFileValue` 経路）で再現できるため対応化。fd（整数）引数の形式も os.fdopen と同じ経路で扱う。opener 指定時のみ、fd を返す呼び出し可能オブジェクトの実行機構が要るため名指しで未対応停止する（caution に開示）。buffering の違いはモデルでは区別しない（同開示）。FileIO／FileIO.mode／FileIO.name は raw 層の分離（無バッファの読み書き意味論と型同一性）が値モデルで再現できないため未対応を維持した。

### 3.5 enum.FlagBoundary（5件：クラス＋4メンバー）

実 CPython 3.12.3 で FlagBoundary は正規の **StrEnum**（メンバーは 'strict' 等の文字列値、repr は `<FlagBoundary.STRICT: 'strict'>`、文字列と等価）であることを実測。旧カタログの「内部関数オブジェクト」という位置づけと、旧 impl がメンバーをインスタンス attrs に置いたため `FlagBoundary.STRICT` が AttributeError になる欠陥（関数型 API の `boundary=` 対応済み経路まで壊れていた）を、EnumCheck と同じ専用 def パターン（classAttrs＋data に mname／value／mode を保持し、ファクトリの boundary 検出と互換）で書き換えて対応化した。値引き（`FlagBoundary('eject')`）・name／value・repr・str・eq・hash を実測どおりに実装。

## 4. 不在反転（3.12.3 に存在しないことの実測で決着、127件）

実 CPython 3.12.3 で不在を実測した項目を、統合バッチ38の裁定（不在が確定した項目は未対応）に従い未対応へ改めた。インスタンス属性は実インスタンスでも検証した（tomllib.TOMLDecodeError の msg／doc／pos／lineno／colno はインスタンスにも無い。対照として xml.etree.ElementTree.ParseError.code／position と shlex.shlex.instream はインスタンスに実在するため反転していない）。

### 4.1 モジュール全体が不在（82件）

- **compression.zstd 全68件**（未検証61＋対応だった COMPRESSION_LEVEL_DEFAULT・ZstdError の2件＋既存未対応5件の caution 統一）：compression パッケージは 3.14 で追加。impl の登録を全解除し、import 自体が名指し停止（未登録モジュール扱い）になるようにした。
- **annotationlib 全14件**（未検証7＋対応だった7件）：3.14 で追加。B7 がドキュメント＋CPython ソースで意図的に実装していたが、モジュール自体が 3.12.3 に無いため後のプラットフォーム裁定が優先する。同様に登録を全解除した。

いずれも 3.14 以降をモデル対象に切り替える際は git 履歴から B7 の実装を復元できる旨を impl ファイル冒頭に明記した。

### 4.2 散在する不在項目（45件）

binascii 2（BINHEX_ALPHABET、UU_ALPHABET）、configparser 1（UNNAMED_SECTION、3.13 で追加）、copy 1（replace、3.13）、datetime 2（date.strptime、time.strptime）、decimal 4（SPEC_VERSION、IEEEContext、IEEE_CONTEXT_MAX_BITS、Decimal.from_number）、dis 1（hasjump）、http.cookies 9（Morsel の comment／domain／expires／httponly／partitioned／path／samesite／secure／version）、io 4（Reader、Reader.read、Writer、Writer.write）、mimetypes 2（guess_file_type ×2、3.13）、pathlib 1（PurePath.parser）、pdb 2（get_default_backend、set_default_backend）、sys.flags 4（context_aware_warnings、gil、lazy_imports、thread_inherit_context）、tomllib 5（TOMLDecodeError の属性群）、types 2（LazyImportType、その.resolve）、unittest 6（assertHasAttr、assertNotHasAttr、assertIsSubclass、assertNotIsSubclass、setUpModule、tearDownModule）、warnings 1（deprecated）、xml.parsers.expat.errors 1（XML_ERROR_NOT_STARTED）、importlib.metadata 1（Distribution.origin）、object.__annotate__ 1（3.14／PEP 649）。

## 5. 未検証の残置（197件）と理由の確定

315件のうち118件は §4 の不在実測で決着。残る197件は全件、理由が項目単位で具体化されていることを再確認した（群の内訳）：

- 起動・環境状態（sys 48、site 7、platform 7）：argv／path／executable／flags 本体など、起動環境に依存しモデル化対象外。
- 時刻源・TZ（time 20、datetime 5、email.utils 2、locale 1）：現在時刻とタイムゾーンに依存。
- GC・弱参照のタイミング（weakref 20、gc 11）：収集タイミングがエンジンに無い。
- インストール済み配布物（importlib.metadata 25）：配布物の集合がモデル化されていない。
- 非決定的出力（secrets 7、random 2）：乱数源。
- 安全整数範囲超（decimal 4、lzma 1、uuid 2）：MAX_PREC 級・FILTER_LZMA1（4611686018427387905）・UUID の 128／60 ビット値。
- 外部ライブラリ版依存（xml.etree 3、pyexpat 3）：expat は OS の外部ライブラリで、版は「CPython 3.12.3」だけでは決まらない（本 VM 実測は expat_2.6.1 だが、モデルプラットフォームの事実として固定しない。unicodedata 15.0.0 の先例とは扱いが異なることを明示して維持）。
- 既存裁定の維持：ast 5（R3 裁定）、gettext 8（R2 裁定）、copyright／credits／license 3（B6 裁定）、contextlib.chdir 1（X8 の正直分類）、ast 系と同系。
- その他：array.buffer_info 1（アドレス依存）、mimetypes 2（inited／knownfiles はホスト FS 状態）、shlex.shlex.instream 1（ストリームオブジェクトの同一性）、timeit 6（実測時間）、unicodedata.ucd_3_2_0 1（モジュールデータ属性はアクセス時にエラーを出せないという X1 の制約）、unittest.mock.call.call_list 1（mock 機構）。

## 6. 未対応の再判定（開かなかった群と理由の確定）

未対応5,859件（開始時）の分類を再実測し、主要群について開ける範囲と理由を確定した。新規に対応化したのは §3 の16件のみで、以下は理由を具体化したうえで維持した。

### 6.1 機構が本質の群

- **enum 残り23件**：EnumType ダンダー6件（__contains__／__dir__／__getitem__／__iter__／__len__／__reversed__）は、実走で全てエンジンコアの TypeError になることを確認（例：`len(Color)` →「TypeError：type には長さ（len）がありません」）。クラス値へのダンダー委譲フックが engine.js 内の各ディスパッチ箇所（in／getitem／len／reversed／iter）に分散して存在しないため、**基盤要請として統合側へ申し送る**（§7）。Enum.__new__／__init__／__init_subclass__／_add_alias_／_add_value_alias_／_generate_next_value_／_ignore_／_missing_／_order_、member／nonmember、ReprEnum、EnumDict（＋member_names）、global_enum、Flag._numeric_repr_ はメタクラスフック・クラス名前空間機構の不在で維持。なお _missing_／_generate_next_value_ の例題は関数型 API 経由で偶然正しく動く場合があるが、フック機構自体が存在しないため反転しない（捏造反転の禁止）。
- **dataclasses.dataclass**：ユーザー定義クラスは {__class} 値で名前空間（cenv.vars と annDict）を持つが、ネイティブ側からクラス名前空間を書き換える PyAPI が無く、frozen の強制フックも setattr 経路に無い。部分実装は frozen／__post_init__／継承で誤答になるため維持し、不足部品をこのとおり具体化した。make_dataclass 経路は実装済み。`dataclasses.__post_init__` は実在しない属性のため未対応が正しい（登録は捏造になる）。
- **functools**：wraps／update_wrapper は、関数値への任意属性の代入をエンジンが解釈できないこと（実走で「属性（.名前）への代入はこの説明では解釈できません」）と、ユーザー関数の __name__ 読み出し自体が未確定値になることから維持。total_ordering／cached_property／partialmethod／singledispatchmethod はユーザー・クラスへの注入基盤の不在で維持。
- **contextlib 全件**：with がネイティブオブジェクトの __enter__／__exit__ を呼ばない（B7 G4 裁定）ため維持。
- **codecs の基底クラス群・EncodedFile・StreamRecoder・StreamReaderWriter**：ストリームラッパの完全な意味論（基底クラスの直接利用は実 CPython でも NotImplementedError を含む）とサブクラス化基盤の不在で維持。StreamReader／StreamWriter のメソッド自体は getreader／getwriter 経由で対応済み。

### 6.2 内省クラスタ（エンジン基盤の有無を再判定し、群別に確定）

いずれも「欠けている実体」を群テンプレートとサンプル検証で確定し、反転なし：

- inspect 残り64件：フレーム・コードオブジェクト・ジェネレータ／コルーチン状態・ディスクリプタ種別分類が要る。ismethoddescriptor 等は組み込みメソッド（str.upper 等）で実 CPython と異なる答えになるため、値種別の区別不能が本質。
- types 21件：FunctionType はコードオブジェクト必須。ModuleType は構築可能だがエンジンのモジュールはレジストリ制で同一視できない。
- traceback 23件：トレースバックオブジェクト＋現在の例外状態＋ソース行の機構が無い。
- unittest 40件＋unittest.mock 27件：実行・収集機構、patch 系は import／属性パッチ基盤が必須。標準ライブラリクラスの継承自体もエンジン未対応。
- symtable 42件（CPython コンパイラの解析）、dis 残り39件（バイトコード／コードオブジェクト）、code 11件、bdb 35件、pdb 残り12件、profile 11件、pstats 9件、trace 8件、tracemalloc 14件、modulefinder 6件：いずれも対応する実行時実体がエンジンに無い。

### 6.3 形式エンジンが本質の群

- pickle.dumps／dump／Pickler 系（9件）：理由を「同一性メモ」に具体化した。CPython の dumps は同一オブジェクト（とくに文字列）の同一性に基づくメモ化でバイト列を決めるが、エンジンの文字列は JS プリミティブ（値同一性のみ）で、バイト列の完全一致を一般に保証できない。marshal.dumps の X1 裁定と同系。Pickler のメンバーは親クラス自体の未対応に加え、dispatch_table（関数値の登録表）、persistent_id／reducer_override（サブクラス上書き機構）の個別理由を caution に明記した。
- pickletools 3件（dis／genops／optimize）：未対応を維持し理由を具体化（オペコード表と注釈書式の全数照合が前提の大きな未検証面。optimize は dumps と対の機能）。
- zipfile／tarfile／wave の形式そのもの、bz2／lzma の圧縮・展開、zlib／gzip の圧縮側：X1 の線引き（DEFLATE 展開のみ決定的で検証可能）を維持。

## 7. 統合側への申し送り（裁定事項・任意残件）

1. **RG-705 の修正**（§2）：未対応4件のメソッドが停止せず実行され、うち2件は結果自体が誤り。データ属性・メソッドディスパッチへの「未対応なら停止」の一貫機構の要否は統合側裁定。
2. **enum の基盤要請**：クラス値へのダンダー委譲フック（EnumType の __iter__／__len__／__contains__／__getitem__／__dir__／__reversed__）があれば enum 残り23件のうち6件＋FlagBoundary の添字・反復が開く。エンジン基盤工事のため本ブロックでは実施しない。
3. **wave.WAVE_FORMAT_IEEE_FLOAT**：実 CPython 3.12.3 の wave に存在しない（実在は WAVE_FORMAT_EXTENSIBLE と WAVE_FORMAT_PCM のみ）が、アプリにはドキュメント基準で登録され対応扱いになっている。Y4 の変更範囲外（形式エンジン群）のため触らず、§3.2 の是正と同系の論点として申し送る。
4. **enum.member／nonmember の現行挙動（観測）**：未対応項目だが impl は診断つきで包んだ値をそのまま返し、simulate では停止せず値が表示される。RG-705 と同族の不整合として記録する（修正は裁定事項）。
5. **io.open_code（任意残件）**：仮想 FS 経由なら開ける余地があるが、輸入機構に紐づく関数のため本ブロックでは開かず、任意残件として報告する（実施しない）。
6. Unpickler／pickle.load の読み込みは 64KiB 単位のバッファ方式のため、同一ファイルを複数の読み手で交互に読む場合は実 CPython（ファイル位置の共有）と消費位置がずれうる。単独の読み手による継続読み込みは一致する。

## 8. テストピンの変更（全て実測根拠つき。弱体化なし）

- 新規：`tests/muse-exp3-y4.test.js`（9テスト）＋ `tests/muse-exp3-y4-expected.json`（実 CPython 3.12.3 生成の差分コーパス408件＋特殊ケース5件）。
- G11（muse-adv-b7-g11.test.js）：TALLY {233, 192, 66} → {240, 250, 1}（内訳は §1・§4 のとおり）。EXPECTED に pickle.loads／load／Unpickler／Unpickler.load／PickleBuffer×3／marshal.load／io.open を追加し、zstd の2件を削除。pickle.DEFAULT_PROTOCOL の期待値 "5" → "4"（§3.2）。未対応ケースの io.open を io.FileIO へ差し替え（io.open は対応化され FileNotFoundError が正しい挙動になったため）。未検証ケースから compression.zstd の2件を除去（モジュール不在で import 停止に変わったため。本群の未検証は lzma.FILTER_LZMA1 のみ）。冒頭注記を版差の扱いの現行化に合わせて更新。
- G8（muse-adv-b7-g8.test.js）：byStatus {511, 206, 13} → {504, 221, 5}（annotationlib 14件＋dis.hasjump の不在反転）。F-04 の supported 件数 511 → 504。annotationlib のケース2件を除去し、エラーケース ForwardRef(5) の期待を TypeError → 未対応（import 停止）へ変更。
- G9（muse-adv-b7-g9.test.js）：件数 {468, 74, 79} → {468, 79, 74}（sys.flags 4件＋warnings.deprecated の不在反転）。
- G4（muse-adv-b7-g4.test.js）：ケース表に enum.FlagBoundary の5件を追加（§3.5 の実測出力）。
- G7（muse-adv-b7-g7.test.js）：byStatus {367, 21, 18} → {369, 27, 10}（json 対応化＋2、binascii／configparser／tomllib の不在反転）。json.dump({}, None) の期待を 未対応 → AttributeError（実 CPython 3.12.3 実測どおり。対応化による忠実度の向上）。
- G2（muse-adv-b7-g2.test.js）：未検証リストから decimal の不在4件を除去。
- B6P3（muse-adv-b6-pyspecial.test.js）：状態内訳 {99, 33, 未検証1} → {99, 34} と object.__annotate__ の個別状態ピンを unverified → unsupported（§4.2）。
- G6（muse-adv-b7-g6.test.js）：内訳 {218, 未対応14, 未検証27} → {218, 16, 25}（datetime.strptime 2件の不在反転）。
- G10（muse-adv-b7-g10.test.js）：内訳 {542, 388, 22} → {542, 400, 10}（http.cookies 9件・mimetypes 2件・xml.parsers.expat.errors 1件の不在反転）。
- G13（muse-adv-b7-g13.test.js）：内訳 {226, 27, 8} → {226, 28, 7}（pathlib.PurePath.parser の不在反転）。
- 参照ファイルのヘッダ注記を現行化（decimal の「未対応項目は無し」等の虚偽になった記述を修正、zstd／annotationlib／pickle／io／json／marshal の impl・参照ヘッダに Y4 裁定を明記）。

## 9. ゲート結果

- 新規テスト `tests/muse-exp3-y4.test.js`：9／9 通過。
- 影響グループのテスト（G2／G4／G6／G7／G8／G9／G10／G11／G13／B6P3）：ピン更新後に全通過。
- 全スイート（`npm test`、TZ=Asia/Tokyo）：**8,029件・失敗0**（exit 0）。初回実行では上記ピン4件（B6P3／G6／G10／G13）と cmd の経路上限テスト1件が失敗した。cmd の失敗は本ブロックの変更対象外（別言語エンジン）で、単独実行では自ツリー・土台ツリー（6a12e5c）の双方で全通過したため、270ファイル並行実行時の負荷依存の揺らぎと裁定した（最終再実行では通過）。
- precache は再生成していない（統合時に実施）。
