# CONV-R2-PYREF：収束判定ラウンド（拡張後・第1試行）PY-REF レーン報告書

- 担当範囲：Python リファレンスと例の正確性。CLAUDE-R1 の **F3／F4／F12 の全件再裁定**と、対応項目の例に対する全件ブラインド照合。
- 土台：`repo-reffix` HEAD 9864d32（バッチ43）の作業コピー。正本・共有ファイル（台帳、PROGRESS.md、DEVELOPMENT.md、precache）には触れていない。GitHub 書き込みなし。
- 実ランタイム：**CPython 3.12.3（Linux、システム python3）**。プラットフォーム裁定どおり Linux／CPython 3.12.3 固定。
- 照合の作法：実 Python の挙動を先に記録してからアプリを測定（ブラインド）。アプリ側の期待値・テストピンは正解の根拠にしていない。判定区分は「実質的欠陥／観察／再現せず（是正済み）／未確認」。

## 実行した角度（角度カタログ）

- 実行：**A-01**（一次情報との照合：実 CPython 3.12.3 の実行結果・Lib ソース）、**A-02**（実ランタイム実行）、**C-08**（例外種別の一致）、**C-10**（値の正確性）、**C-12**（版依存値の系統プローブ）、**F-01**（全件照合：対応 4,949 件→修正後 4,946 件の例を全件実行比較）、**F-04**（虚偽・陳腐化した記載の検出：caution の実態反する記述を是正）
- 部分実行：**C-11**（順序・表現の一致：ConfigParser.options() の順序、frozenset 表記など担当範囲のみ）、**F-02**（総数・状態の再集計：自レーン分の増減を確定し、台帳側の再集計は統合へ申し送り）
- 対象外：B 群（パーサ／エンジン意味論そのもの＝PY-ENGINE レーン。ただし F4 の裁定に必要なエンジン2点（issubclass・クラス属性）は実測根拠をもって本レーンで是正）、D 群（UI＝他レーン）、E 群（配信・公開整合＝最終配信ゲート）、他言語レーン全般、F-03（用語集＝本レーン対象外）

## 全件ブラインド照合（F-01）の結果

対応項目の例を全件、実 CPython 3.12.3 とアプリ（シミュレータ）で実行し、標準出力と例外種別を突合した。

| | 修正前（4,949件） | 修正後（4,946件） |
|---|---|---|
| 一致 | 4,703 | 4,668 |
| 実機エラー／アプリ受理 | 147 | 207 |
| 実機正常／アプリエラー | 20 | **0** |
| 例外種別の相違 | 9 | 2 |
| 出力の相違 | 59 | 58 |
| input() を含む例（照合対象外） | 11 | 11 |

修正後の残差分の内訳は全件説明が付く：

- 実機エラー／アプリ受理 207 件＝版注記つきの観察 108 件（項目または親項目に「3.13／3.14／3.15 で追加」と開示済み。本ラウンドで未開示だった 36 件にも開示を追加し、内訳は後述）＋クラス属性ゲート是正で解消した 32 件（隔離再実行で一致を確認）＋ファイル系ハーネスアーティファクト 63 件（実機側ランナーの共有作業ディレクトリで FileExistsError／PermissionError。項目ごとの隔離ディレクトリで再実行し 63 件全件が一致）＋re.PatternError の例外名抽出アーティファクト 1 件（実態は AttributeError、開示済み観察）。
- 出力の相違 58 件＝F4 是正済みの記述子表示 13 件（実物はアドレスを含む記述子 repr、本アプリは未確定値表示で統一するモデル。欠陥だった「誤った AttributeError」は解消）＋表現モデル 20 件（オブジェクト／関数／モジュールの repr を汎用表示にするモデル、dir／globals／locals の名前空間モデル、id の未確定値、json.iterencode のチャンク粒度、codecs.CodecInfo の repr）＋環境依存 4 件（os.umask、st_mode、st_gid、パス所有グループ）＋ハーネスアーティファクト（同一プロセス連続実行の状態漏れ：calendar.weekheader、csv.unregister_dialect、tempfile.tempdir。いずれもプロセス隔離で一致。本番は実行ごとに Worker が分離される）＋既知残存 1 件（math.lgamma の 1-ulp 差、B7 で登録済み）。
- 例外種別の相違 2 件＝binascii.a2b_ascii85／a2b_base85（3.12.3 の binascii に存在しない関数。項目は版注記つき観察で、実機 AttributeError に対しアプリは TypeError を返す相違のみ）。
- 隔離再実行（実機＝項目ごと一時ディレクトリ、アプリ＝項目ごと別プロセス）では対象 86 件中 **84 件が完全一致**。残る 2 件（os.umask、os.stat_result.st_mode）は実行環境の umask（実機ハーネス 0o7／アプリモデル 0o22）に依存する値で、欠陥ではない。

なお「一致」には、例そのものが両環境で同じ例外を投げるものが含まれる。本ラウンドではその中から、例が機能を実演できていないものを新規欠陥として別途是正した（後述の [0] イディオム 50 件ほか）。

## F3 再裁定（CLAUDE-R1 指摘 30 件：全件現行ビルドで再現＝実質的欠陥）

| 群 | 件数 | 実 Python 3.12.3 | 修正前アプリ | 裁定と修正 |
|---|---|---|---|---|
| base64 エンコード系＋decodebytes、quopri.encodestring（str 渡し） | 13 | TypeError | 受理して値を返す | **実質的欠陥**。実装に str→TypeError を追加（デコード系の str 受理は実物どおり維持）。例を bytes リテラル形に是正 |
| csv.writer 系（リスト渡し） | 6 | TypeError（リストに write が無い） | リスト代用で受理 | **実質的欠陥（例）**。writer／DictWriter が io.StringIO も受理するよう実装を拡張し、例を StringIO 形（実機でも正しい形）に是正。リスト代用は caution で開示して存置 |
| traceback.FrameSummary（line を位置引数で渡す） | 9 | TypeError（line はキーワード専用） | 位置引数でも受理 | **実質的欠陥**。construct が位置引数4つ以上を TypeError にし、`line=` キーワードを受理。例をキーワード形に是正 |
| dataclasses.KW_ONLY（裸の形） | 1 | TypeError | 受理 | **実質的欠陥**。裸形は実物どおり TypeError にし、(名前, KW_ONLY) タプル形（3.12.3 で有効な正規の綴り。従来アプリは失敗していた）をマーカーとして実装。例をタプル形に是正 |
| typing.dataclass_transform（組み込み型へ適用） | 1 | TypeError（属性設定不可） | 素通りして True | **実質的欠陥**。デコレータ適用時の型検査を実装（組み込み型→TypeError、属性を持てない値→AttributeError）。例を「デコレータ関数へ適用し同一性を確認する」形に是正 |

付随する是正：
- base64.b64encode と quopri.encodestring の caution「bytes リテラルは未確定値になるため文字列入力を使う」は**現在の実態と反する虚偽記載**だった（bytes リテラルは現行アプリで完全に動作し実機と一致することを実測）。F-04 として caution を除去。
- base64.z85encode／z85decode は 3.12.3 では AttributeError（3.13 以降の関数）。項目説明に版注記があるため F3 には数えず **F12 の観察**とする（注記の「3.15 で追加」の版自体は未検証＝後述）。
- dataclasses.KW_ONLY の旧 caution「フィールド列に置く形式は 3.13+ のもの」は一次情報で裏付けが取れなかった（CPython 3.12.3 の Lib/dataclasses.py は型位置の KW_ONLY を疑似フィールドとして処理する）。caution を 3.12.3 実測に基づく記述に書き換え。

## F4 再裁定（CLAUDE-R1 指摘 33 件：32 件が実質的欠陥、1 件は指摘側の「正解値」が誤り）

| # | 項目 | 実 Python 3.12.3 | 修正前アプリ | 裁定と修正 |
|---|---|---|---|---|
| 1 | datetime の dst()（timezone 配下） | None | 0:00:00 | **欠陥**。datetimeDstUs が固定オフセット tz で null を返すよう是正（timetuple の isdst も -1 で一致） |
| 2 | http.cookiejar DomainRFC2965Match／DomainStrict | 4／3 | 2／1 | **欠陥**。定数を是正（DomainStrict=NoDots(1)｜NonDomain(2)=3） |
| 3 | ConfigParser.options() の順序 | ['x', 'd']（節が先） | ['d', 'x'] | **欠陥**。mergedOptions の合成順を是正（items() も同じ経路） |
| 4 | ConfigParser.read_file（行リスト） | 読める | 読めず NoOptionError | **欠陥**。行の連結を join('') から改行補完に是正 |
| 5 | uuid.SafeUUID.safe.value | 0 | AttributeError | **欠陥**。SafeUUID に name／value 属性を追加（unsafe=-1、unknown=None） |
| 6 | TypedDict キー集合属性の型（__required_keys__ 等 4 件） | frozenset | set | **欠陥**。4 属性とも frozenset 値に是正 |
| 7 | issubclass（configparser 例外 6 件） | 全て True | TypeError「arg 1 must be a class」 | **欠陥**。エンジンの classInfoOf が標準ライブラリのクラス値を認識せず、判定も未実装だった。クラス値の認識＋祖先集合（クラス def の parents と例外レジストリの BFS、組み込み側は excMatches 接続）による判定を実装 |
| 8 | binascii.Incomplete の issubclass | **False** | TypeError | **CLAUDE-R1 の「正＝True」は誤り**。実機の MRO は (Incomplete, Exception, BaseException, object) で、Incomplete は Error のサブクラスではない（実測証拠あり）。アプリ側も TypeError で誤っていたため、#7 の実装で正しく False を返すよう是正 |
| 9 | クラス属性 13 件（email.headerregistry.Address／Group の property 6 件、http.cookies.Morsel の property 3 件、xml Element の getset 4 件） | 記述子オブジェクトを返す | AttributeError | **欠陥**。クラス経由アクセスで、def.descAttrs に明示した記述子名だけ未確定値を返すようエンジンを是正（通常のインスタンス属性は実物どおり AttributeError のまま。同根の兄弟面として datetime の date／datetime／time／timedelta の getset 属性にも descAttrs を設定） |
| 10 | traceback のフレーム情報 3 件（format_exception、TracebackException.format、同 .stack） | フレーム行を含む | フレーム無しで返す | **欠陥（モデル限界）**。この環境の traceback モデルはフレーム情報を再現せず、発生させていない例外の形でもエンジンが例外コンストラクタを解釈しないため、実物と一致する例が作れない。3 件を**未検証へ反転**し、理由を caution に明記（エンジン側のフレーム捕捉は統合判断へ申し送り） |

その他の F4 周辺の確認：
- uuid.SafeUUID の旧例は hasattr の条件分岐で .value を回避する形だったが、アプリでは hasattr（クラス値、classAttrs）が False を返すため分岐が実物と逆になっていた。例を `print(uuid.SafeUUID.safe.value)` の直接形に是正。hasattr のクラス値経路そのものの不整合は観察として申し送る（後述）。

## F12 再裁定（バージョン混在）

プラットフォーム裁定（3.12.3 固定。pickle.DEFAULT_PROTOCOL=4 の是正先例）に従い裁定した。

### 是正した混在（実質的欠陥）

- **token 番号表**：実装が 3.15 の番号を採用し、実在トークンの番号までずれていた（TYPE_IGNORE 56→58、TYPE_COMMENT 57→59、SOFT_KEYWORD 58→60、FSTRING_START／MIDDLE／END 59-61→61-63、COMMENT 65→64、NL 66→65、ERRORTOKEN 67→66、ENCODING 68→67、N_TOKENS 69→68）。表を 3.12.3 に是正し、AWAIT=56／ASYNC=57 を復活（項目も 2 件追加）。TSTRING_START／MIDDLE／END は 3.12.3 に無いため項目を**未対応へ反転**。全 token 項目の caution（「3.15 に合わせている」）を是正。tokenize は同じ表を参照するため整合は保たれる。
- **ast.Import._fields／ast.ImportFrom._fields**：3.15（PEP 810）の is_lazy が混入していた。除去（実機は ('names',) と ('module', 'names', 'level')）。ast 全 132 クラスを実機と系統比較し、相違はこの 2 件と抽象クラス 20 件（アプリ None／実機 ()、軽微な観察）のみ。
- **pathlib.WindowsPath／pathlib.UnsupportedOperation**：項目が「POSIX では UnsupportedOperation が送出される（CPython の動作そのもの）」と 3.13 以降の挙動を断定していたが、3.12.3 では NotImplementedError で、例外自体が存在しない。前提が実プラットフォームで偽のため 2 件を**未対応へ反転**し、実装側も WindowsPath の送出を NotImplementedError に是正＋UnsupportedOperation の登録を除去。テストピン（muse-adv-b7-g13）も実測に基づき追随（期待値 2 件削除、件数 226→224、エラーケースの正規表現を NotImplementedError に）。

### 維持を確認した是正（バッチ40）

- pickle.DEFAULT_PROTOCOL=4、pickle.HIGHEST_PROTOCOL=5、importlib.util.cache_from_source の cpython-312、sys.version／version_info／implementation の 3.12.3 表記：いずれも維持。
- 不在反転したモジュール（compression.zstd、annotationlib）はアプリで名前指し停止になることを再確認（実機の ModuleNotFoundError と停止形式は異なるが、アプリの確立した仕組みとして許容）。

### 開示済みの版差異（観察）

項目または親項目に版注記があり、3.12.3 に無い名前を教えているものは観察とする（z85 の先例どおり）。例：sentinel／ImportCycleError／PythonFinalizationError／frozendict、math.fma 等 6 件、heapq の *_max 5 件、binascii の ALPHABET 定数 8 件と a2b／b2a 系、typing の NoDefault／TypeIs／ReadOnly 等、uuid6／7、math.integer サブモジュール 5 件、ast.TemplateStr／Interpolation／compare、statistics.kde 等。本ラウンドで**未開示だったものには開示 caution を追加**した（差分実測 37 件）：configparser の 3.13／3.14 例外 3 件、calendar.standalone_month_name／abbr、ast.PyCF_OPTIMIZED_AST、float／complex.from_number、typing の TypeVar／ParamSpec／TypeVarTuple の __default__・has_default 等 10 件と TypedDict の 3.13 属性 4 件、type_check_only、disjoint_base、symtable.SymbolTableType のメンバー 7 件、uuid.uuid8、unicodedata.isxidstart／isxidcontinue、frozendict.fromkeys、sentinel.__name__／__module__。re.PatternError の属性 5 件にも当初追加したが、親項目 re.PatternError の description に「旧名 re.error の後継（3.13 で改名）」と開示済みであり、属性項目に caution を持たせない R2 レーンの設計（テストで固定）を尊重して追加を取り消した（開示自体は親項目で成立している）。

## 新規発見（CLAUDE-R1 に無いもの）

1. **codecs.encode(...)[0] イディオム 50 件（実質的欠陥）**：codecs.encode は（タプルではなく）変換結果そのものを返すため、`[0]` を付けると先頭バイトの int になり、後段が TypeError になる。hashlib 23 件、hmac 10 件、binascii 10 件、codecs 7 件の例が、アプリでも実機でも TypeError で終わり、機能を実演できていなかった（両環境で同じ例外のため単純な突合では「一致」に隠れる）。全件を `'...'.encode('utf-8')` の形に是正し、実機・アプリ双方で実値出力を確認。CLAUDE-R1 の F15 のうち codecs.IncrementalDecoder.decode の「int スライスで停止」もこのイディオムが根本原因で、併せて解消した。
2. **codecs.register／register_error／unregister の例が lambda で停止（F15 の codecs 分、実質的欠陥）**：対応表示なのに例が「lambda は解釈できません」で止まっていた。def で名前付き関数を定義する形に是正し、登録・検索が実値で動くことを確認。
3. **plistlib.InvalidFileException の例（実質的欠陥）**：有効な dumps を途中で切る入力では実機は ExpatError を投げ、この例外では捕捉できない。不正なバイト列を渡す形に是正。
4. **csv.Dialect.strict の例（実質的欠陥）**：`csv.excel.strict` はクラス経由のため実機で AttributeError。`csv.get_dialect('excel').strict` の形に是正。
5. **hasattr のクラス値経路（観察）**：`hasattr(uuid.SafeUUID, 'safe')` がアプリでは False（直接アクセスは成功する）。エンジンの hasattr が標準ライブラリクラス値の classAttrs を見ていない疑い。PY-ENGINE レーンへの申し送りとし、本レーンでは影響項目（uuid.SafeUUID）の例を直接形に是正して回避。
6. **codecs.CodecInfo.incrementaldecoder／incrementalencoder の repr（観察）**：実物はクラス（`<class 'encodings.utf_8.IncrementalDecoder'>`）だがアプリは組み込み関数の表示を返す。値の表現モデルの範囲として観察に留める。

## 修正の内訳

- エンジン（js/types/python/engine.js）：classInfoOf の標準ライブラリクラス値の認識、issubclassOne の native 判定（nativeClassAncestors を新設）、stdlibClassAttr の descAttrs ゲート付き記述子フォールバック。
- 実装：impl-advanced-datetime（dst）、impl-advanced-http-cookiejar（定数）、impl-advanced-configparser（options 順序、read_file）、impl-advanced-uuid（SafeUUID 属性）、impl-advanced-typing（TypedDict の frozenset、dataclass_transform の型検査）、impl-advanced-traceback（FrameSummary のキーワード専用化）、impl-advanced-base64／impl-advanced-quopri（str→TypeError）、impl-advanced-csv（StringIO シンク）、impl-advanced-dataclasses（KW_ONLY タプル形）、impl-advanced-ast（is_lazy 除去）、impl-advanced-token（3.12.3 番号表）、impl-advanced-pathlib（NotImplementedError 化、UnsupportedOperation 登録除去）、descAttrs 追加（email-headerregistry、http-cookies、xml-etree-elementtree、datetime）。
- リファレンス：例の是正（F3 の 30 件、[0] イディオム 50 件、codecs 登録系 3 件、plistlib、csv.Dialect.strict、uuid.SafeUUID）、虚偽 caution の除去 2 件、開示 caution の追加・是正 37 件、token 項目の数値・caution 是正 75 件＋新規 2 件、状態反転 8 件（未対応：token TSTRING 3 件、pathlib 2 件／未検証：traceback 3 件）。
- テスト：新規 `tests/muse-conv-r2-pyref.test.js`（19 件、全て合格）。既存ピン追随：tests/muse-adv-b7-g13-expected.js／muse-adv-b7-g13.test.js（pathlib の 3.13 前提ピンを 3.12.3 実測に是正）。

## 既存テストピンの追随更新（全スイート実行で検出した 13 件の裁定）

修正後に全スイート（8,156 件）を実行し、13 件の失敗を得た。全件を実 CPython 3.12.3 の実測と照合して裁定した結果、**実装側の回帰はゼロ**で、全て「是正前の挙動を固定していたピン」の追随更新で解消した。内訳：

- **ピン自体が実 CPython と矛盾していたもの**（従来のアプリ内テストが誤った前提を固定していた事例として記録する）：
  - muse-adv-b7-g4 の dataclasses ケース：`make_dataclass('P', ['x', KW_ONLY, 'y'])` の成功を期待していたが、実機は TypeError（`object of type '_KW_ONLY_TYPE' has no len()`）。タプル形 `('_', KW_ONLY)` のケースに是正（実機で `P(x=1, y=2)` を確認）。
  - muse-adv-b7-g7 の ConfigParser ケース：options の順序ピン `['d', 'a']` は実機 `['a', 'd']` と矛盾。是正。
  - muse-adv-b7-g7 の base64 系ケース 3 件：str 入力の成功を期待していたが実機は TypeError。入力を bytes リテラルに是正（期待出力は不変）。
  - muse-adv-b7-g8-expected の ast.Import／ImportFrom ピン：is_lazy を含む形は 3.15 の値。3.12.3 の形に是正。
  - muse-adv-b7-g8-expected の TypedDict キー属性ピン 4 件：set 表記は実機の frozenset と矛盾。是正。
  - muse-adv-b7-g8-expected の token 番号ピン 12 件（TYPE_IGNORE 56→58 等）とケース表の tok_name[69]→[68]、FrameSummary の位置引数ケース（実機 TypeError のため line= キーワード形に是正）。
- **件数ピンの追随**：fix-python-flow の高度リファレンス総数 10,902→10,904（token 2 件追加）、muse-adv-b7-g8 の構造件数（token 75→77、総数 730→732、状態別 504／221／5→500／224／8、F-04 実行件数 504→500）、F-02 件数テスト 2 件（総数 11,117→11,119、状態別 4,949／5,971／197→4,943／5,976／200）、G4 の CASES 出力ピン（dataclasses.KW_ONLY の例出力 '2'→'1 2'）、G8_EXPECTED への token.AWAIT／ASYNC の新規エントリ追加。
- 追随更新の過程で、token.EXACT_TOKEN_TYPES のピン（`["14"]`）を一括置換スクリプトが辞書 repr に誤って書き換える事故があった。対照実行（HEAD の worktree で同テストが全緑になること、および両ツリーの実出力が '14' で一致すること）で切り分け、ピンを元の正しい値に復元した。最終状態は全スイート再実行で検証済み（次節）。

## 検証結果

- 新規回帰テスト `tests/muse-conv-r2-pyref.test.js`：19 件全て合格。
- 全スイート（`node --test tests/*.test.js`）：**8,156 件・合格 8,155・失敗 0・スキップ 1**（スキップは RG-684 の既知分）。ベースライン 8,137 件から +19 件は新規テスト分。
- TZ=Asia/Tokyo 環境での Python 関連テスト 13 ファイル（340 件）：全て合格。
- 対照実行：HEAD（9864d32）の worktree で muse-adv-b7-g8 が全緑になることを確認し、ピン追随の切り分けに用いた。

## 状態数の増減（統合側の F-02 再集計への申し送り）

- 総数 11,117 → **11,119**（token.AWAIT／token.ASYNC を追加）
- 対応 4,949 → **4,943**（追加 +2、未対応へ反転 -5、未検証へ反転 -3）
- 未対応 5,971 → **5,976**（+5）
- 未検証 197 → **200**（+3）
- 台帳（consolidated-residual-register）への RG 付番と反映は統合側の作業とする。本レーンでは precache 再生成も行っていない（最終配信時に実施）。

## 統合判断への申し送り

- traceback のフレーム情報：エンジンに呼び出しスタックの捕捉が無いため再現できない（SimDiag は発生行のみ保持）。再現するかどうかはエンジン設計判断。
- hasattr の標準ライブラリクラス値経路（classAttrs を見ない）の是正可否。
- 同一プロセスで simulate を続けて呼ぶとモジュール状態が漏れる件（calendar の firstweekday、csv の dialect 登録、tempfile の tempdir キャッシュ等）は、本番の Worker 分離では発生しないことを確認済み。ハーネス側の性質として記録する。

## 未確認事項

- base64.z85encode／z85decode の追加版（項目注記は「3.15 で追加」。3.13 で追加された可能性を否定できる一次情報は本レーンでは得られなかった）。
- calendar.standalone_month_name／abbr、ast.PyCF_OPTIMIZED_AST、typing.type_check_only、unicodedata.isxidstart／isxidcontinue の追加版は断定せず、caution は「3.12.3 には存在しない」の文言に留めた。
- uuid.SafeUUID のクラス反復（list(uuid.SafeUUID)）はアプリで失敗するが実機では列挙できる。メンバー値の項目とは別の表面のため観察に留める。
- KW_ONLY の旧 caution が主張した「3.13+ の形式」は裏付けが取れず、3.12.3 実測（Lib/dataclasses.py の疑似フィールド処理）を正として裁定した。
