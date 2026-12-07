# CONV-R3-PYREF — 収束判定ラウンド第2試行 PY-REF レーン報告書

- 対象ビルド：統合バッチ44（HEAD **b0511d9**）の作業コピー `work/conv-r3-pyref`
- 照合の正：実 CPython **3.12.3（Linux）**（この VM の python3）。全プローブは実機の答えを先に記録してからアプリを見た（ブラインド）。
- 手法：Node ハーネス（registry + advanced-loader + catalog merge、統合テストと同経路）でアプリを実行し、実機サブプロセスの結果と機械比較した。プローブ総数 T1〜T8・F12X・分離群 = 230 本超。
- **レーン判定：新規の実質的欠陥を発見したため、本レーンからは「収束」とは判定しない。** 欠陥8件のうち7件はレーン内で修正済み（回帰テスト付き）。1件（dict(mapping)）はエンジン基盤側の欠陥として証拠付きで統合側へ申し送る。

## 実行した角度（角度カタログ）

- **A-01 一次資料照合**：実 CPython 3.12.3 の実走結果、および版差異の裁定に公式ドキュメント 3.15（queue／unittest／importlib.metadata／xml.etree の各ページ）を一次資料として照合。
- **A-02 ブラインド再導出**：全プローブで実機出力を先に記録し、後からアプリ出力と比較（アプリの期待値からプローブを作っていない）。
- **A-03 差分テスト（部分）**：ランダムファズではなく、引数形・キーワード形・境界値の系統的差分バッテリーで実施した。ランダムファズ自体は未実施（理由：本レーンの対象はリファレンス項目の意味論照合であり、系統的バッテリーで欠陥が検出できたため。ファズは PY-ENGINE 側の堅牢性角度に属する）。
- **C-08 カタログ／例文の整合**：残余19クラスタの例文を実機・アプリ双方で検証。TreeBuilder 項目の例文が不活性（import のみ）であることも反転判断の材料にした。
- **C-10 エラー型の忠実度**：例外の型一致を基準に照合（文言はアプリ様式の日本語化を許容）。binascii の sep 長さ違いは型まで実機と一致させた（ValueError）。
- **C-11 版差異の開示掃引（F12 家族）**：対応 4,929 件全件を機械掃引（後述）。
- **C-12 宣言と挙動の一致**：syntax／description／caution の主張と実挙動の突合（dict(mapping)、byteswap、copyright 等）。
- **F-01 修正保持の再実測（担当範囲）**：F3 全30・F4 全32からの広域抽出＋F12 是正37件の保持確認。
- **F-02 件数（Python 分のみ）**：マージ済みカタログから独立再導出。本レーンの反転で 対応 4,929→4,926／未対応 5,990→5,993／未検証 200／総数 11,119 不変。
- **F-04 注意書きの現行性**：traceback 未検証3件の理由文を実測で再検証（正確と確認）。あわせて開示漏れ7件に注意書きを追加した。

対象外（理由）：
- **B 群（パーサ／エンジン意味論）**：PY-ENGINE レーン担当。本レーンで見つけた基盤家族（dict() 変換、組み込み変換の非委譲）は新規欠陥1件＋既報告家族として申し送りに留めた。
- **D 群（UI／実ブラウザ）**：BROWSER レーン担当。
- **E 群（配信・precache・CI・公開バイト）**：統合後の最終ゲート担当。本レーンでは precache 再生成・共有ファイル編集を行っていない。
- **F-03（用語集）**：他レーン担当。
- **他言語の角度**：各言語レーン担当（本レーンは Python リファレンスのみ）。

## 新規欠陥（8件）と処置

### D1. ConfigParser.items() の並び順が実機と逆
- 実機：`items('s')` は **DEFAULT のキーが先**（節で上書きされたキーは DEFAULT 側の位置のまま値を節の値にする）、節だけのキーが後。例：DEFAULT d1=0,d2=9／節 x=1,d1=5,y=2 → `[('d1', '5'), ('d2', '9'), ('x', '1'), ('y', '2')]`。
- アプリ（修正前）：`[('x', '1'), ('d1', '5'), ('y', '2'), ('d2', '9')]`（節先行）。値は全て正しく、順序のみ相違。
- 原因：第1試行で options()（節先行が正解）を直した際、items() も同じ mergedOptions を使う実装になっており、実機の非対称（options は節先行／items は DEFAULT 先行）を取りこぼした。
- 処置：`impl-advanced-configparser.js` に `mergedItemsOrder` を追加し items() に適用。vars のみのキーは items() に現れない（実機確認済み。get() では見える）ことも回帰テストで固定。options() は不変。

### D2. binascii のキーワード引数を実機が受理する形まで拒否していた
- バッチ44の観察（b2a_hex の `sep` キーワード受理欠落）を実 3.12.3 と照合し、**観察は正しく、範囲はさらに広い**と裁定した。
- 実機が受理しアプリが TypeError で拒否していた形：`hexlify/b2a_hex` の `data=`・`sep=`・`bytes_per_sep=`、`a2b_qp` の `data=`・`header=`、`b2a_qp` の `data=`・`quotetabs=`・`istext=`・`header=`。位置引数形は全て一致していた。カタログの syntax 自体が `b2a_hex(data, sep=None, bytes_per_sep=1)` 等とキーワード形を明示していたため、C-12（宣言と挙動の不一致）でもある。
- 実機でも拒否され、アプリの拒否が正しい形（維持）：`crc32/crc_hqx` の全キーワード、`a2b_hex` の `ignorechars=`（3.15 追加、注意書き開示済み）、`a2b_base64/b2a_base64` の `data=`（位置専用）、`a2b_qp(string=...)`（実機の実パラメータ名は `data`）。
- あわせて是正：`sep` の長さ違いは実機では **ValueError**（'sep must be length 1.'）だがアプリは TypeError だった → 型まで一致させた。a2b_qp の syntax の引数名 `string` → `data`（実機のエラーメッセージで実測）。
- グループ化の向き（bytes_per_sep 正＝右から数える／負＝左から）は実機と一致していることを判別プローブで確認（修正不要だった）。
- 処置：`impl-advanced-binascii.js` の b2a_hex／a2b_qp／b2a_qp を書き換え（位置＋キーワードの併用は実機どおり TypeError）。`reference-advanced-binascii.js` の a2b_qp syntax を修正。

### D3. array.array.byteswap が無操作で具体的な誤値を返していた
- 実機：`array('h', [1, 256]).byteswap()` → `[256, 1]`、`array('i', [0x01020304])` → `[67305985]`、`array('f', [1.5])` → `[6.896490392174587e-41]` 等、要素値が観測可能な形で変わる。
- アプリ（修正前）：全型コードで無操作（元の値をそのまま返す）。注意書きで「実質的に無操作として再現する」と開示していたが、その根拠文（「観測可能な変化を生まない」）は tolist() で観測できる以上事実に反し、description（「各要素のバイト順を入れ替える」）とも矛盾する具体値の誤り。バッチ44の RG-705 裁定（具体値を返す休眠実装は名指し停止対象）と同じ系統と判断した。
- 処置：`impl-advanced-array.js` に実バイト反転を実装（モデルプラットフォーム＝リトルエンディアンで要素バイト列を反転、符号付き型は符号を付け直す。float は DataView でビット反転）。エンジンの整数モデル（±(2^53−1)）で正確に表せない結果は、frombytes と同じ境界で未確定に倒す（丸めた具体値 72057594037927940 のような出力を出さないこともテストで固定）。参照項目の注意書きを実態に合わせて書き換えた。

### D4. F12 版差異の開示漏れ7件
いずれもアプリが新版の意味論を実装済みで、モデル対象 3.12.3 に存在しないことが未開示だった。実装は維持し、注意書きで開示する（array.array.clear や typing 各項目の既存開示と同じ作法）。
- `queue.ShutDown`／`queue.Queue.shutdown`：**3.13 追加**。実機では属性自体が無く、アプリでは shutdown 後の put が ShutDown を送出するまで再現されている（実測）。
- `unittest.TestCase.assertStartsWith`／`assertNotStartsWith`／`assertEndsWith`／`assertNotEndsWith`：**3.14 追加**（公式ドキュメント 3.15 のアサート一覧表で「3.14」を確認）。実機 3.12.3 では AttributeError。
- `importlib.metadata.MetadataNotFound`：**3.15 追加**（公式ドキュメント 3.15 の例外節＋「バージョン 3.15 で変更」で確認。当初は架空名を疑ったが一次資料で実在と確定したため反転ではなく開示とした）。

### D5. TreeBuilder のプロトコルメソッド3件が「対応」に誤分類されていた
- `xml.etree.ElementTree.TreeBuilder.doctype`／`start_ns`／`end_ns`：公式ドキュメント 3.15 が明記するとおり、カスタムターゲットが提供できるプロトコルメソッドであり、**デフォルトの TreeBuilder クラスには存在しない**（doctype についてはドキュメントに「デフォルトの TreeBuilder クラスにはこのメソッドはありません」と明文）。実 CPython 3.12.3 のクラスにも無く（ソースと hasattr で二重確認）、アプリの TreeBuilder にも無い（hasattr は False False False で実機と一致）。
- 処置：3件を supported → unsupported に改め、理由を注意書きに明記。例文は import のみで不活性のため影響なし。**件数変動：Python 対応 4,929→4,926／未対応 5,990→5,993／未検証 200／総数 11,119 不変**（証拠は上記実測）。件数ピンの2テスト（muse-exp3-integration40／muse-exp3-y4）はバッチ44の先例どおり実測是正に追随させた。

### D6. dict(mapping) が dict 以外のマッピング値で ValueError
- 実機：`dict(Counter('aab'))`・`dict(OrderedDict(...))`・`dict(ChainMap(...))`・`dict(defaultdict(...))` はすべて通常の dict を返す。
- アプリ：いずれも ValueError「dict() には (キー, 値) の組の並びを渡してください」。素の dict 値と (キー, 値) の組の並びは受理する。
- dict 項目の syntax は `dict(**kwargs) / dict(mapping)` と mapping 形を明示しており、C-12 不一致。実装箇所は `js/types/python/engine.js` の dict() 組み込み（5244 行付近）で、マッピング値の種類（Counter／OrderedDict／ChainMap／defaultdict の各値型）を mapping として認識していないのが原因とみられる。エンジン基盤は PY-ENGINE レーンの領域であり、本レーンでは編集していない。統合側（または PY-ENGINE）での修正を要請する。`{**d}` の展開も defaultdict 値では TypeError になる（同じ値型認識の系統とみられる。dict(d.items())・== ・keys()/values() は正常）。

### D7. REPL 組み込み名 copyright／credits／license の注意書きが NameError を開示していなかった
- 3件とも未検証（B6 裁定は維持）。アプリでは名前自体が未定義で NameError になるが、注意書きはその事実に触れていなかった（quit／exit の注意書きは同じ挙動を開示済みで、整合していなかった）。quit の文面に揃えて「このアプリでは名前自体が未定義で、使うと NameError として停止します」を追記した。状態は動かしていない。

### D8. typing.TypedDict の class 構文による定義が再現できないことが未開示だった
- 項目は関数形式に範囲を限定しているが、実 Python の正規の書き方である class 構文（`class TD(TypedDict):...`、ドット形式・裸形式とも）はエンジンが TypeError で止める（文面は原因を誤帰属させる「基底クラスには型だけを書いてください」）。enum 各項目の開示作法に揃え、TypedDict 項目に「class 構文による定義は再現できない」旨の注意書きを追加した。エンジン側の停止文面そのものは基盤側の事項として観察に留める。

## 担当タスク別の結果

### タスク1：修正保持の再実測（F3／F4／F12）
- **issubclass 電池（25 判定）**：実機と完全一致（binascii.Incomplete→Error が False である点、入れ子タプル、空タプル含む）。F4 是正は保持されている。
- **cookiejar 定数**（DomainRFC2965Match=4 等）：一致。**ConfigParser**：options()・sections・read_file・read_dict・例外系は一致したが、items() で D1 を新規発見（第1試行の是正が options() のみで、items() の非対称を取りこぼしていた）。
- **TypedDict frozenset**：`__required_keys__`／`__optional_keys__` とも frozenset で一致。3.13 属性（`__readonly_keys__` 等）は実機 3.12.3 に無く、項目側の 3.13 開示と整合。
- **クラス属性記述子のフォールバック**：email.headerregistry／http.cookies.Morsel／ElementTree Element／datetime の計17アクセス全てで AttributeError にならず未確定値を返す（是正保持）。インスタンス経由・不存在属性の AttributeError も一致。
- **F12 是正37件の保持**：カタログ照合で全件保持を確認（configparser の 3.13／3.14 例外群、typing の `__default__`／`has_default` 6件、TypedDict 3.13 属性4件、unicodedata.isxidstart／isxidcontinue、uuid.uuid8、calendar.standalone_*、ast.PyCF_OPTIMIZED_AST、float／complex／fractions の from_number、symtable.SymbolTableType 一式、frozendict、sentinel 等）。
- F3 抽出（FrameSummary、dataclass_transform、base64 検証系、quopri、csv DictReader／QUOTE_ALL、@dataclass の名指し停止）：全て一致または正直な名指し停止で、欠陥なし。

### タスク2：binascii 是正後の検証
- 架空名群（関数6件：a2b/b2a_ascii85・base32・base85、定数10件：*_ALPHABET 群。うち14件がバッチ44、定数2件は拡張フェーズ3で是正済み）：未対応＋名指し停止が保持されている（実機は AttributeError、アプリは理由明記の未対応停止。バッチ44裁定どおりで欠陥としない）。架空定数を属性として読むと未確定プレースホルダになる点は、アプリ全体のプレースホルダモデル（バッチ44 (c)(iii) 裁定）と一貫しており欠陥としない。
- 実在14件：値・例外は全て一致。キーワード形でのみ D2 を発見し修正した。hqx 系4関数は実 3.12.3 にもカタログにも存在しない（3.12 で削除済みの系統）ことを確認した。

### タスク3：残余例クラスタ19件の裁定
記録済み理由は**全件、現行でも正確**と確認した。例文側で正しく直せるものは無かった（根拠）：
- **gettext 5件**：`gettext.GNUTranslations()` は引数なしで構築できるが、実機でも `.gettext` は AttributeError（_catalog 無し）、空の BytesIO は struct.error。.mo カタログ無しに完走する形は存在しない。
- **tomllib 5件**：`TOMLDecodeError` に msg／doc／pos／lineno／colno は 3.12.3 に実在しない（全て False を実測）。注意書きの記述が正確。
- **base64 2件・codecs.EncodedFile 1件**：実機では BytesIO で動作するが、項目自体がファイルオブジェクト前提で未対応設計のため、アプリ内で完走する例文にはできない。理由は正確。
- **REPL 組み込み名 5件**：quit／exit（未対応）は注意書きと挙動が一致。copyright／credits／license（未検証）は挙動自体は B6 裁定の範囲だが開示が不足していたため D7 として文面を是正した。
- **WindowsError 1件**：Linux の実機でも NameError で、アプリと一致（忠実）。

### タスク4：ブラインド照合の新規抽出
第1試行で触れていない領域を中心に 87 プローブ（＋深掘り群）を実機先行で照合した。対象：json、statistics、textwrap、string、itertools、collections、heapq、bisect、struct、array、pprint、re、difflib、fnmatch、keyword、copy、operator、types、math、random（シード再現含む）、calendar、decimal、fractions、enum。
- 完全一致：json 全件、statistics 全件、decimal（from_float／quantize 含む）、random のシード列、re、difflib、fnmatch、copy、operator、types、heapq／bisect／struct、pprint、textwrap／string、calendar。
- 新規欠陥：D3（array.byteswap）、D6（dict(mapping)）。
- 観察（欠陥としない）：後述の観察一覧を参照（Fraction 変換系、math.cbrt の 1ulp、itertools の lambda 述語の名指し停止、enum の class 構文の開示済み停止等）。

### タスク5：traceback 未検証3件と版差異の再掃引
- **traceback 3件の理由文は現行でも正確**：発生させた例外では実機 `format_exception(e)` は3行（フレーム行を含む）を返し、アプリは1行。`TracebackException.format()` も実機3行／アプリ1行、`list(te.stack)` は実機1フレーム／アプリ0。注意書きの主張（フレーム情報を再現せず、発生させた例外の出力が実 3.12.3 と異なる）は実測と一致する。なお3件の例文が使う「例外インスタンスの直接構築」形は、エンジンの例外値モデルの制限で別の名指し停止になる（対応項目 format_exception_only の例文は try/except 形で実機と完全一致することを確認済み）。
- **F12 機械再掃引**：対応 4,929 件を実 3.12.3 の存在と機械照合（サブモジュール解決付き getattr チェーン）。結果：存在確認 4,074 件／手作業バケット 327 件（型の属性など機械判定外）／不在候補 528 件。不在候補は全件を裁定し、内訳は次のとおり：
- 版差異・プラットフォーム差異として**開示済み**（問題なし）：errno／stat／os のプラットフォーム定数群、typing 3.13 群、uuid6/7/8、sys の lazy imports 群、heapq *_max、statistics.kde、re.PatternError／prefixmatch、glob.translate、functools.Placeholder、symtable.SymbolTableType、unicodedata.isxid*、zipfile.ZIP_ZSTANDARD、zlib の combine／ZLIBNG_VERSION、math.fma 群、ast.TemplateStr／Interpolation／compare、base64.z85、calendar.standalone_*、configparser 例外群、os.path.ALL_BUT_LAST 等、および注意書き文面で挙動不在を開示しているもの（time.CLOCK_* 6件、sys.last_*／ps1／ps2／tracebacklimit、ast.AST._field_types、os.stat_result のプラットフォーム属性、array.array.clear、pathlib の from_uri／full_match、fractions.Fraction.from_number、zipfile.ZipInfo._for_archive 等）。
- **疑似型名**（カタログの命名規約であり実在属性パスではない）：hashlib.hash／shake、csv.csvreader／csvwriter、collections.somenamedtuple、codecs.codecs（注意書き自体が命名の由来と不在を開示）、zlib.Decompress（例文は decompressobj() を使用）等。
- **インスタンス属性**（クラスには無いが実在）：ast.AST.lineno 等、email.headerregistry.Address の各プロパティ相当、textwrap.TextWrapper 各属性、unittest.TestResult 各属性、json.JSONDecodeError 各属性、ipaddress の network_address／netmask（__init__ で代入される）等。
- **キーワード・構文項目**（for／if／while／def／class 等）：属性存在判定の対象外。
- **WindowsError**：Linux 実機でも不在でアプリと一致（忠実）。
- **未開示だったもの**：D4 の7件（開示追加）と D5 の3件（反転）。これ以外に未開示の版差異は残っていない。

## 観察（新規欠陥としないもの）

- **基盤の非委譲家族（既報告の基盤要請と同族）**：int(Fraction)、float(Fraction)、float(Decimal)、int(Decimal)、abs(Fraction)、+Fraction、round(Fraction)、math.floor(Fraction) が TypeError になる。Fraction の __ceil__／__floor__／__format__／__round__ の注意書きで「組み込み関数は委譲されない（基盤要請として報告済み）」と開示済みの家族であり、新規ではない。Fraction の混合演算・比較・文字列化は一致している。
- **hash() の未確定モデル**：`hash(Fraction(1, 2)) == hash(0.5)` 等は未確定値になる（アプリのハッシュモデル全体の性質）。
- **大きな整数の未確定モデル**：`Fraction(0.1).denominator`（36028797018963968）等、±(2^53−1) を超える整数は未確定表示（アプリ全体の宣言済みモデル。D3 の byteswap でも同じ境界に揃えた）。
- **math.cbrt(27)**：実機 3.0000000000000004／アプリ 3.0。libm 実装差の 1ulp 級相違で、math.lgamma の既登録残存と同じ家族。
- **hasattr の未確定家族**：モジュール属性・クラス値への hasattr が未確定値を返す場合がある（cookiejar.LoadError、token の各定数、ast の _fields 系等）。第1試行からの継続観察で、エンジン側の家族。
- **uuid.SafeUUID の添字・反復**：`SafeUUID['safe']` と `list(SafeUUID)` が TypeError（EnumMeta の getitem／iter 非委譲）。第1試行の未確認観察を再確認したもので、観察のまま。
- **itertools の lambda 述語**：takewhile／dropwhile に lambda を渡すと名指し停止する。各項目の例文は def 形式で宣言と一致しており欠陥としない。
- **enum の class 構文**：`class X(enum.Enum)` は名指し停止し、各項目の注意書きで「class 構文は再現できない、関数型 API のみ」と開示済み（宣言と一致）。
- **SectionProxy の表面**：カタログに項目が無い未宣言領域。proxy.get／添字読みは動作するが、proxy.items() 等は無く、添字書き込みは理由明記の TypeError で止まる（正直な停止）。
- **minidom の writexml 引数なし呼び出し**：実機は TypeError（writer 必須）、アプリは AttributeError 系。エラー型の細部の相違として記録する（xml 系 impl は他レーン領域）。
- **defaultdict の repr**：工場部分の表示がエンジンの関数表示になる点は項目の注意書きで開示済み。

## 未確認（本ラウンドで確定できなかったもの）

- base64.z85encode／z85decode と calendar.standalone_month_name／standalone_month_abbr の**追加バージョンの特定**：3.12.3 に不在で版差異として開示済みだが、追加版の断定は注意書きでも行っておらず、本ラウンドでも一次資料での特定はしていない（第1試行からの継続未確認）。
- queue.Queue.shutdown の immediate 引数の意味論の細部：開示追加が本レーンの処置であり、shutdown(immediate=True) のアプリ再現の正しさは実 3.12.3 では検証不能（3.13 以降の実機が無いため）。ドキュメント基づきの実装として扱う。

## 変更ファイルと検証

変更（全て自ツリー内）：
- 実装修正：`js/types/python/impl-advanced-configparser.js`（items 順序）、`js/types/python/impl-advanced-binascii.js`（kwargs 受理・sep の型）、`js/types/python/impl-advanced-array.js`（byteswap 実装）
- 参照テキスト：`reference-advanced-array.js`（byteswap 注意書き）、`reference-advanced-binascii.js`（a2b_qp syntax）、`reference-advanced-queue.js`（2件開示）、`reference-advanced-unittest.js`（4件開示）、`reference-advanced-importlib-metadata.js`（1件開示）、`reference-advanced-xml-etree-elementtree.js`（3件反転）、`ref-builtins-advanced.js`（copyright／credits／license 開示）、`reference-advanced-typing.js`（TypedDict 開示）
- テスト：新規 `tests/muse-conv-r3-pyref.test.js`（12 テスト）、件数ピン追随 `tests/muse-exp3-integration40.test.js`／`tests/muse-exp3-y4.test.js`（実測是正への追随であり弱体化ではない。バッチ44の先例どおり）
- 共有ファイル（台帳・PROGRESS・precache 等）は一切編集していない。GitHub 書き込みコール数：**0**。

検証：
- 対象テスト群（新規＋configparser／binascii／array／統合44／件数ピン2件）：100 件全て合格。
- 修正前プローブの再実行：T1 は cp 系が全て一致に転じ、残る相違は裁定済みの観察家族のみ。T2 は ba 系の相違4件（ba-06／08／18／19）が解消し、残る相違はバッチ44裁定済みのプレースホルダ／名指し停止家族のみ。
- フルスイート：レーン終了時点で未実施（フルゲートは統合側の責務）。引き継いだ親側の検証（2026-11-21）: 新規テスト12件＋件数ピン追随2ファイル＝30件 全合格・失敗0。対象テスト群100件の合格はレーン測定どおり。全スイートの確定結果は統合バッチ45のゲートで取得する。

## 統合側への申し送り

1. **D6 dict(mapping)**：engine.js の dict() 組み込みが dict 以外のマッピング値型を認識しない。PY-ENGINE 領域の実質的欠陥として修正を要請する（証拠プローブ co-4／co-5／co-9〜12 は本レーンの scratch に保存）。
2. 件数変動（対応 −3／未対応 +3、TreeBuilder 反転分）を F-02 と台帳へ反映すること。本レーンでは共有ファイルに触れていない。
3. 本レーンの修正（D1〜D5、D7、D8）は全て自ツリーで完結し回帰テスト済み。統合時はテストファイル `tests/muse-conv-r3-pyref.test.js` と件数ピン2件の追随も一緒に取り込むこと。
