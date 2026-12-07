# 収束判定ラウンド第6試行 PY-REF レーン報告書（CONV-R7-PYREF）

## 判定：未収束

本レーンは新規の実質的欠陥を複数家族発見した（版ゲート家族 R7-V の15件＋Fix A〜G の各家族＋変異スイープ由来3件）。いずれもレーン内で修正し回帰テストで固定したが、試行の収束条件「現行統合ビルドでの全カタログ実施ラウンドで新規の実質的欠陥ゼロ」を満たさないため、本レーンの判定は**未収束**とする。土台は修正バッチ48ビルド（584332a）。実 CPython 3.12.3（Linux）を正とした。

## 角度別台帳

| 角度 | 実施内容と規模 | 結果 |
|---|---|---|
| F-02 内訳再導出 | 全 11,125 項目を再集計（修正前・修正後の2回） | 修正前 4,929／5,996／200 でバッチ48アンカーと完全一致。修正後 4,914／6,011／200（反転15件分のみ変動） |
| F-01 例文一掃 | 全 6,697 例文を実 CPython 3.12.3 とアプリで実走し突合（修正前・修正後の2回） | 修正前：MATCH 5,521／OUT_DIFF 250／EXC_TYPE_DIFF 248／APP_EXC_REAL_CLEAN 241／APP_CLEAN_REAL_EXC 229／EXC_MATCH 208。差異は全て既裁定家族＋新規 R7-V のみに分類。修正後：EXC_MATCH 223（+15）／APP_CLEAN_REAL_EXC 214（−15）、**変化した例文は反転15件ちょうどで、それ以外はゼロ**——Fix A〜G の例文面回帰なしを同時に証明 |
| F-12 実在一掃 | 対応 4,929 件中 dotted 4,926 件（概念項目3件は対象外）をアプリ解決系と実物で双方向照合 | アプリのみ解決 198／実物のみ 345／双方不在 398。全件分類済み：実物のみ・双方不在の大半はインスタンス属性という方法上の人工物（反対側スポット確認8件——array.itemsize／deque.maxlen／defaultdict.default_factory／ContextVar.name／csv Dialect.delimiter／decimal Context.prec／ChainMap.parents／TestResults 属性——全てアプリでも解決し一致）。アプリのみ198件は既知バケット＋R7-V 家族。なお CATALOG レーンの C-11 照合は R7-V 家族を一切プローブしていなかったことを突合で確認 |
| 第5試行是正 F-A〜F-J の保持確認（別経路） | hasattr／getattr／クラス経由／入れ子等の別経路プローブで再検証 | F-A（__parameters__、TypeVarTuple・Annotated 入れ子含む）✓／F-B ✓／F-C（__metadata__ ('a','b') 一致）✓／F-E ✓／F-G ✓（hash の UNK 表示は表示規約）／F-H ✓／F-I ✓／F-J ✓。ただし **F-D（peek）は属性経路で保持漏れ**、**F-F（合併）は GenericAlias 混成で兄弟欠陥**、**F-J 家族（namedtuple 表面）は urllib 結果クラスで未是正**を発見——下記 Fix A／B／C／E |
| 定数スイープ | 対応 dotted 項目のうち実物でスカラ定数に解決する 862 件の値を実走突合 | 一致 827。差異35件は全分類：クラス属性のクラス経由プローブ人工物 22 件（インスタンス経由で全て一致を確認）、hashlib.blake2 定数8件の未確定表示（既知の観察として記録済み）、typing.NewType のダンダ表示 UNK 2件、tempfile.tempdir の環境依存1件、**ast.type_comment 5件→Fix G** |
| arity スイープ（ゼロ引数探査） | 呼び出し可能な対応 dotted 2,533 件を引数なしで実走突合 | exc-match 1,755／both-clean 488／APP_CLEAN_REAL_EXC 210（クラス構築と非束縛メソッドのクラス経由プローブ人工物＋既知の「引数検証の緩さ」家族。具体的値の捏造なし）／APP_EXC_REAL_CLEAN 15（→Fix D／F と個別裁定）／EXC_TYPE_DIFF 65（ゼロ引数誤用時の例外型忠実度——観察として申し送り） |
| 変異スイープ | 対応項目の例文 600 件（数値リテラル +1／文字列リテラル +x の変異）を実物・アプリ双方で実走突合 | MATCH 477／EXC_MATCH 101／OUT_DIFF 6／EXC_TYPE_DIFF 1／APP_CLEAN_REAL_EXC 13／APP_EXC_REAL_CLEAN 2。**実在の忠実度欠陥3件を発見・修正**（center／a2b_base64／stringprep）。残りは裁定済み家族（開示つき再現群・heapq *_max・math.integer）、dir／globals の環境モデル差、math.erfc の 1-ulp 差、frozendict 例文内ガードの変異人工物、array.fromunicode の例外型エッジ（観察） |
| 状態漏れ（2回実行） | F-01 を同一ハーネスで2回実走し全件比較 | 意図した15件以外の差分ゼロ（決定性の確認を兼ねる） |
| 申し送り裁定（1）typing.Generic 基底 | 項目面で裁定 | 項目は supported が正しく、例題 `print(typing.Generic)` と `Generic[T]` 添字形は実物どおり動作。`class Box(Generic[T])` はアプリのクラス機構が基底として受理せず TypeError（正直な停止文面）——項目面の欠陥ではなく **PY-ENGINE 領域として理由つきで申し送る**（typing.NamedTuple のクラス構文も同家族） |
| 申し送り裁定（2）裸の typing エイリアス呼び出し | 実物で全エイリアスを実走照合し自レーンで裁定・修正 | 委譲できるのは collections 具象5件（Deque／DefaultDict／Counter／OrderedDict／ChainMap）のみで、他は実物も TypeError。アプリの一律 TypeError は5件について虚偽の停止だった→Fix D／F |
| 第4試行裁定の保持 | defaultdict repr（表示規約）／io with 注記／logging.root 無項目（RG-769） | いずれも保持を確認（F-01 MATCH 内、F-12 で logging.root の無項目を再確認） |

## 発見した欠陥と修正（全てレーン内で修正済み）

### R7-V：版ゲート家族（中核成果）
実 CPython 3.12.3 に存在しない後発バージョン追加の名前が、項目 supported のまま実装され実値を返していた家族。裁定規則は先例から導出した：存在の実装＋開示が版タグ止まりなら**反転**（pathlib full_match／from_uri の修正バッチ47裁定と同型）、caution に明示の不在開示があれば**維持**（queue.shutdown 等）、非呼び出し＋タグ止まりは **caution を明示形に強化**。

- **反転15件**（全件、修正後に AttributeError を再確認）：base64.z85encode／z85decode（3.13。項目文面の「3.15 で追加」は誤記で説明文も訂正）、glob.translate（3.13）、math.fma（3.13）、math.fmax／fmin／signbit／isnormal／issubnormal（3.15）、fnmatch.filterfalse（3.14）、ipaddress.IPv4Address.ipv6_mapped（3.13）、xml.is_valid_name／is_valid_text（3.15）、re.prefixmatch／re.Pattern.prefixmatch（3.15）。追加バージョンは公式ドキュメントで個別確認。実装登録は除去し、不在コメントを登録箇所に残した。F-02 は 4,914／6,011／200 へ（対応 −15／未対応 +15）。
- **caution 強化21件**（presence 型、supported 維持）：typing.ReadOnly／NoDefault／TypeIs／NoExtraItems／TypeForm、uuid.uuid6／uuid7／MAX／NIL、inspect.CO_METHOD／CO_HAS_DOCSTRING、symtable.SymbolTableType、traceback.TracebackException.exc_type_str、functools.Placeholder、frozendict、math.integer の6件。
- **framing 追記17件**（既に不在言明を持つ項目へ再現根拠の追記）：ast.PyCF_OPTIMIZED_AST、calendar.standalone_month_name／abbr、typing の __default__／has_default 群・TypedDict の 3.13 属性群・type_check_only・disjoint_base、unicodedata.isxidstart／isxidcontinue。
- **文面の虚偽2件を訂正**：inspect.BufferFlags は 3.12 追加（公式ドキュメント＋実在実測。「3.13 以降」は誤り）、textwrap.TextWrapper.tabsize は 3.12.3 に実在し既定値8も一致（caution の版帰属が誤り）。
- **維持と裁定した候補**：statistics.kde 系、heapq *_max、queue.shutdown 群、ast.compare／TemplateStr 等、operator.is_none 等——いずれも caution に明示の不在開示がある。再現値の正確性は F-01 で担保。

### Fix A：合併型と GenericAlias の混成（F-F 兄弟表面）
`list[int] | str` 等が虚偽の TypeError（実物は UnionType を作る）。engine.js の合併経路がクラス値同士しか受理しなかったため。被演算子の受理範囲を拡張し、typing 合併エイリアスの展開・GenericAlias の取り込み・__parameters__ の型変数収集（従来は常に空）を実装。

### Fix B：typing エイリアスの | 演算
`Annotated[int, 5] | str`、`typing.Union[int, str] | bytes` が TypeError。genericAliasDef に binop を追加し typing.Union 形式を構築（実物の合併エイリアスへの委譲含む）。例外クラス値との混成は対象外（観察）。

### Fix C：SpooledTemporaryFile.peek の保持漏れ（F-D）
第5試行是正は呼び出し経路のみで、`hasattr(f, 'peek')` が True（実物 False）、getattr 既定値・type(f.peek) も食い違っていた。methods と attrs の両方へ raising スタブを配置し全経路を実物一致にした。

### Fix D／F：裸の typing エイリアス呼び出し＋モジュール属性経由の委譲
Fix D：specialFormDef に call を追加（collections 具象5件は構築へ委譲、特殊形式は実物の文面で TypeError）。Fix F：モジュール属性経由（`typing.Deque()`）は engine の stdlibModuleCall が data 登録値を一律「定数」として弾いていたため、値自体に call を持つネイティブ値は値の call へ委譲するよう是正（from import 経由と一致）。非呼び出し値（math.pi 等）の扱いは不変。

### Fix E：urllib 結果クラスの namedtuple 表面（F-J 家族）
SplitResult／ParseResult／DefragResult と各 Bytes 版に _fields／_make／_replace が欠落（_asdict のみ）。両ファクトリに実装（未知フィールドは実物どおり ValueError）。

### Fix G：ast type_comment のクラス既定値
CPython では type_comment はクラス既定値 None を持つ（実測：クラス経由・インスタンス経由とも None、lineno 等とは異なる）のに、未設定で AttributeError だった。getter のフォールバック＋classAttrs で是正（Constant.kind の先例と同種）。位置属性の AttributeError は実物一致のまま維持。

### 変異スイープ由来3件
- **str／bytes.center**：CPython のパリティ規則（left = marg/2 + (marg & width & 1)）が欠落し `'ab'.center(7, '*')` が `'**ab***'`（実物 `'***ab**'`）。str・bytes 両実装を是正。
- **binascii.a2b_base64**：非厳密モードのパディング状態機械が実物と相違（`'aGVsbG8=x'` が Incorrect padding）。実測で規則を確定し実装：'=' は現在の4文字グループを完成させる場合（データ2＋'='2／データ3＋'='1）にだけ働いて以降を過剰データとして無視、完成させない '=' は読み飛ばし、未完成終了は Incorrect padding、データ数が 4n+1 は Invalid base64-encoded string。16入力で実物と全一致。
- **stringprep.in_table_***：不正引数（'', 'ab', 65, None）で虚偽の TypeError（実物は全て False）。table 関数14件を False 返却に是正。

## テスト
- 新規回帰テスト `tests/muse-conv-r7-pyref.test.js`（R7-V 反転・caution 強化・文面是正・件数・合併混成・typing binop・peek 全経路・裸呼び出し両経路・urllib namedtuple・type_comment・Generic 裁定・center・a2b_base64・stringprep）。
- 既存テストのピン是正（いずれも実 3.12.3 不在の実測が根拠で履歴コメント併記）：g7（z85 ケース＋分布 {353,43,10}）、math（反転6件を異常ケースへ＋構造テスト分岐＋期待表から除去）、g3（件数 {188,17,2}＋未対応ループに不在家族の分岐＋期待表から3件除去）、g13（件数 {220,34,7}＋F-04 件数 220＋translate／ipv6_mapped を異常ケースへ＋期待表から除去）、g10（分布 {537,405,10}）、r3（xml 節を不在の固定へ書き換え）、件数ピン4ファイル（conv-r6／conv-r5／exp3-integration40／exp3-y4）。
- 実行結果：Python 関連44ファイル **1,752 テスト全合格**（muse-adv-b7-*／muse-conv-*／muse-exp3-* 一括）＋関連バッチ 650 件全合格（g1〜g6 等、重複含む）。**フルスイート両TZ（UTC／JST）と native-audit・precache は統合ゲートへ委任**（レーン規律により precache 再生成はしない）。

## 観察・申し送り（未修正、証拠つき）
- **re.RegexFlag**：項目 supported だがメンバは素の int としてモデル化され repr／str／type 名／添字アクセスが実物と異なる（機能的意味論は保持、項目例題は一致）。IntFlag def 化は re エンジン全体への波及リスクが高くバッチ49候補として申し送る。
- **arity 例外型忠実度**（65件）：ゼロ引数誤用時にアプリの例外型が実物と異なる家族（例：csv.get_dialect の csv.Error、codecs ハンドラの NO_PATH 等）。文書化された使い方ではなく例題は全て一致する。
- **typing.IO／TextIO／BinaryIO／Text のゼロ引数構築**、**typing.Generic 基底**、**typing.NamedTuple クラス構文**：いずれもエンジンのクラス機構の範囲（PY-ENGINE 申し送り）。
- **Annotated | 例外クラス**（例：`Annotated[int, 5] | ValueError`）：Fix B の対象外（例外クラス値の判定を typing 側で再現していない）。
- math.erfc の 1-ulp 差（JS の数値実装精度）、array.array.fromunicode の例外型エッジ（'u' 型コード周辺）、unittest.mock.call() のゼロ引数構築、abc.abstractproperty／enum.verify のゼロ引数呼び出し。

## 事故と復旧
作業中に書き込み障害（EPERM バースト）が発生し、編集中の2ファイル（tests/muse-adv-b7-g7.test.js、js/types/python/engine.js）が 0 バイト化した。いずれも git blob からバイト完全復旧（g7：18,102 bytes／md5 f34838d75ed79486081b9f346d874e97、engine.js：614,704 bytes／md5 6cb79920c79c80f2ebb787865af92124）。以降の保存は全て「一時ファイル→検証→rename」方式とし、参照・実装編集の喪失がないことを F-02 再導出（4,914／6,011／200）と全ファイルの構文検証で確認した。

## その他
- GitHub 書き込みコール数：0件。precache 再生成：なし（統合ゲート委任）。共有ファイル（台帳・PROGRESS 等）には一切触れていない。
- 作業ツリー：`~/workspace/programming-practice-audit/work/conv-r7-pyref/`（scratch-r7/ はコミット対象外）。
