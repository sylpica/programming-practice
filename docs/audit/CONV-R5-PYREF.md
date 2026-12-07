# 収束判定ラウンド第4試行 PY-REF レーン報告書（Python リファレンス照合）

- 作業ツリー：`work/conv-r5-pyref/`（土台 7c347bd＝修正バッチ46）
- 実機：CPython 3.12.3（Linux）。全プローブは実機を先に記録し、アプリと機械突合せした。
- 本ラウンドは利用者指示により「保持確認中心」から拡張され、角度カタログの全角度を
  自レーン範囲（Python リファレンス）に新鮮に適用するフル監査として実施した。

## 1. 判定

**新規の実質的欠陥はゼロではなかった。5家族を検出し、全て自ツリーで是正＋回帰テストを
追加した。是正後の再検証（検証プローブ・新規回帰テスト12件・関連テスト群・フル
スイートの切り分け）で、本レーン範囲に新規・残存の実質的欠陥はゼロであることを
確認した。** 収束の最終判定は統合側のフルゲートに委ねる（従来の作法どおり、
本レーン単独では収束を宣言しない）。

## 2. 担当タスクの結果

### タスク1：保持確認（実 CPython 3.12.3 対照、保持バッテリー77プローブ）
- 第3試行の是正3家族（dict() マッピングプロトコル、組並び要素規則、configparser
  読み取り表面）：**全て保持**。
- 第2試行の是正7件（TreeBuilder 不在化を含む）：**全て保持**。
- F3／F4：保持。
- F12 開示群：保持（差分は全て裁定済み家族：frozendict 開示、@dataclass 名指し停止、
  array('q').byteswap の整数モデル境界、copyright の NameError 設計、queue.shutdown／
  unittest assert*With／importlib.metadata.MetadataNotFound の hasattr 開示家族、
  TypedDict class 構文停止、traceback FrameSummary の未確定）。
- 残余19クラスタの理由の現行性：保持（理由は現行の実機・アプリ実態と一致）。

### タスク2：統合裁定(A) の照合（os.path.sep／extsep／altsep）
- HA-01〜06 全件実機と一致：sep='/'、extsep='.'、altsep=None、repr／真偽判定
  （bool(altsep)=False、bool(sep)=True）／os.sep 等との同値／from-import／
  join・splitext との併用まで照合した。追加項目の caution（モデルプラットフォームの
  実測値に固定）は実態と一致。

### タスク3：ブラインド新規抽出
- 選定理由：前試行までに系統照合が無く、対応件数の多いモジュールを選んだ
  （pathlib 64、io 68、inspect 63、tarfile 63、hashlib 37、hmac、time（決定形のみ）、
  typing、stat、http、functools、contextvars、graphlib、numbers、abc、reprlib、
  colorsys、pickle、marshal、zlib、mimetypes）。85プローブ。
- ここから欠陥3家族（numbers 数値塔、io.SEEK_*、typing ジェネリクス）を検出した
  （§3）。残りの差分は正直な名指し停止（lambda、ジェネレータ関数、async、
  pickle／marshal の同一性メモ化、tarfile.open の実FS無し、zlib.compress の
  C 実装依存）・未確定モデル（inspect.signature、time の環境依存項目、
  io.open_code の repr）として裁定した。
- http.HTTPStatus は欠陥としない：項目自体が未対応＋caution 明記であり、未対応名に
  対するアプリ全体の不在規約（AttributeError／ImportError）と一貫する。非対称性は
  §6 に観察として記録する。

### タスク4：F-02（Python 分）の再導出
- 開始時（是正前）：**11,122 ＝ 対応 4,929 ／ 未対応 5,993 ／ 未検証 200**、merge
  problems 0。指定値と**完全一致**した。
- io.SEEK_* 3件の追加（§3-2）により、是正後は **11,125 ＝ 4,932 ／ 5,993 ／ 200**。
  件数ピン2ファイル（tests/muse-exp3-integration40.test.js、tests/muse-exp3-y4.test.js）
  を実測で追随させ、変更履歴をコメントに追記した（バッチ46 裁定(A) の先例と同型）。

## 3. 新規の実質的欠陥と是正（5家族＋開示1件）

### 欠陥1：numbers 数値塔の登録漏れ（無言の誤値）
- 実態：numbers.Complex／Integral／Real の caution は「本エンジンの isinstance が
  組み込み型を ABC に登録していないため**判定できない**」と開示していたのに、実際の
  挙動は**具体的な False** を返していた（開示と矛盾する無言の誤値）。
  実測：isinstance(1+2j, numbers.Complex) アプリ False／実機 True、
  isinstance(1+2j, numbers.Number) False／True、issubclass(int, numbers.Integral)
  False／True、issubclass(complex, numbers.Complex) False／True、
  issubclass(float, numbers.Real) False／True。一方 isinstance(3, numbers.Integral) や
  Decimal／Fraction（モデルクラス）は正しく動いていた。
- 原因：impl-advanced-g1.js の builtinTypes 列挙に complex 自身が無かった
  （Number／Complex とも）。issubclass 側は組み込み型→標準ライブラリクラスの接続が
  そもそも無かった。
- 是正：Number／Complex の builtinTypes に 'complex' を追加。engine.js の
  issubclassOne に、ABC の builtinTypes 宣言がある場合に限る組み込み型→ABC の
  接続を追加（isinstance 側の F-I 接続と対）。項目 caution 3件を実態（登録済みで
  判定できる）に書き換えた。検証：数値塔行列のプローブ全件が実機と一致
  （Decimal は Number まで、Fraction は Rational まで、を含む）。

### 欠陥2：io.SEEK_SET／SEEK_CUR／SEEK_END の欠落（虚偽の不在）
- 実態：カタログに項目自体が存在せず、アプリの io モデルにも無いため、
  io.SEEK_SET が AttributeError「モジュール『io』には属性『SEEK_SET』は
  ありません」、from io import SEEK_SET が ImportError になっていた（虚偽の不在）。
  対応項目 io.BytesIO.seek の慣用形 b.seek(0, io.SEEK_END) が壊れる。実機値は 0／1／2。
  （os.SEEK_* はアプリ・項目とも存在した。）
- 是正：impl-advanced-io.js に定数を追加し、reference-advanced-io.js に項目3件を
  対応で追加。例文（seek の慣用形を含む）が実機と一致することを確認した。

### 欠陥3：PEP 585 ジェネリックエイリアス（虚偽原因の停止＋属性欠落）
- 実態：typing.get_origin／get_args／Literal は対応・caution 無しなのに、
  (i) list[int]、dict[str, int] の組み込み型への添字が**虚偽原因の TypeError**
  「type には [] で要素を取り出す使い方はできません」で停止（実機では正規の
  PEP 585 記法）、(ii) def f(x: list[int]) のような注釈つき定義も同じ停止、
  (iii) Literal[1, 'a'].__args__ が AttributeError（_GenericAlias に __args__ が無い。
  実機は (1, 'a')）。
- 是正：engine.js の subGet で、組み込み型・標準ライブラリクラスへの添字が
  types.GenericAlias を生成するよう接続（合併型は対象外）。typing.get_origin／
  get_args が types.GenericAlias を認識するよう接続。typing._GenericAlias と
  types.GenericAlias に __origin__／__args__／__parameters__ 属性を実装。
  __class_getitem__ を持たないユーザー定義クラスへの添字は実機どおり TypeError の
  まま（検証で確認：素の class C への C[int] は実機も TypeError）。
  typing impl のヘッダ注記（「エンジンには PEP 585 の添字がない」）を実態に更新。
- 残る差異（観察）：get_args の戻り値に含まれる型値の表示はエンジン全般の表示規約
  （「組み込み関数 int」等）に従う。値そのものは正しい（§6）。

### 欠陥4：doctest フラグ定数の誤値（全フラグ1ビットずれ）
- 実態：定数掃引（§4）で検出。アプリの値は実機の**ちょうど2倍**だった
  （DONT_ACCEPT_TRUE_FOR_1 アプリ 2／実機 1、ELLIPSIS 16／8、SKIP 32／16、
  FAIL_FAST 2048／1024 等、全11フラグ）。さらに COMPARISON_FLAGS は SKIP を
  含んでおらず 94（実機 63）。組み合わせ演算（ELLIPSIS | NORMALIZE_WHITESPACE
  ＝アプリ 24／実機 12）でも誤値になる。
- 原因：impl-advanced-doctest.js の FLAGS が 1<<1 始まりで定義されていた。
- 是正：実値（1<<0 始まり）に修正し、COMPARISON_FLAGS の構成に SKIP を追加
  （63／REPORTING_FLAGS 1984 を実測確認）。内部の使用箇所は全て記号参照のため
  挙動の不整合は生じない。

### 欠陥5：calendar の月名参照で文字列 'undefined' の混入（JS 漏れ）
- 実態：変異スイープで検出。TextCalendar().formatmonthname(2, 2024, 20)（月が
  範囲外）のとき、アプリは '    undefined 2     ' という文字列を返した（実機は
  IndexError）。JS 配列の範囲外参照が undefined を返し、そのまま整形されていた。
- 是正：impl-advanced-calendar.js の月名・曜日名参照を Python のリスト添字
  意味論（負数添字可・範囲外は IndexError）に統一した（pyListIndex を導入し、
  Text／HTML 両カレンダーの formatmonthname・formatweekday・formatyear・
  モジュールレベル weekheader の全経路に適用）。正常範囲の出力は不変
  （formatmonthname／formatyear／weekheader／setfirstweekday の回帰で確認）。

### 開示の所在の確認：re.PatternError 子属性5項目（是正なし）
- 実態：対応 APP_CLEAN_REAL_EXC 101件（版差異家族）の開示マーカーを全件機械確認
  したところ、96件は項目自体に版情報の開示があった。残る re.PatternError.msg／
  pattern／pos／lineno／colno の5件は caution が空欄だった。
- 裁定：開示は親項目 re.PatternError の description（「3.13 で改名」）に集約されて
  おり、子項目の caution 空欄は第2試行の回帰テスト（muse-adv-b7-r2.test.js が
  caution === '' を明示的に固定）で固定された設計であることを確認した。属性自体は
  re.error の頃から存在し、子項目の例文は全て親項目の開示とあわせて読まれる。
  当初 caution を追加したが、既存ピンの裁定を尊重して取り下げた（欠陥とはしない）。

### 是正の検証
- 検証プローブ（V-NUM／V-IO／V-TY／V-DOC／V-CAL 系 18件）：実機と全件一致
  （表示規約の差異のみの3件を除く。§6 参照）。
- 回帰テスト：tests/muse-conv-r5-pyref.test.js（12件）を新設し全件合格。
- 関連テスト群（conv-r1-python、conv-r2／r3／r4-pyref、conv-r2／r3／r4-pyengine、
  e1／e10／e3-python、x8-python-vfs、exp3-integration40、exp3-y4）：
  calendar 是正の呼び出し側 ctx 渡し漏れ2箇所を検出・修正のうえ全件合格。
- フルスイート実測：§7 に記録。

## 4. F-01 カバレッジ台帳（関数×ケース分類）

母数：対応項目 4,929件（是正後 4,932件）。**対応項目は全件が例文を持つ**ことを
機械確認した（例文なしの対応項目は0件）。例文総数は全状態で 6,694件。

| ケース分類 | 実施内容 | 件数 | 結果 |
|---|---|---|---|
| (a) 典型値 | 全例文の実機×アプリ照合（SWEEP-E） | 例文 6,694件 | 下記内訳のとおり。全差分を裁定済み |
| (a) 典型値 | 定数値掃引（対応スカラー定数を全件 print 照合） | 883件 | 差分47件→欠陥4（doctest）を検出。残りは §6 の家族 |
| (a) 典型値 | バッテリー群（保持77／A群232／B群148／C群47／ブラインド85） | 589件 | 差分は全て裁定済み家族＋欠陥3家族の検出源 |
| (b) 境界値 | 変異スイープB（例文の数値リテラルを 0／1 に置換） | 533件 | §4末の変異内訳参照 |
| (b) 境界値 | A-10／A-11／B-07／C-06 の境界プローブ（バッテリー内） | （589件に含む） | 大きな整数の未確定モデル等、宣言どおり |
| (c) 異常値 | 変異スイープM（数値→文字列・文字列→数値の型違い置換） | 533件 | アプリが無言で値を返す対応項目は版差異開示家族と §6 の検証緩さ観察に全件裁定 |
| (c) 異常値 | B-09 構文エラーバッテリー＋変異由来の構文エラー 123件 | （B群＋変異に含む） | 原因固有の SyntaxError を全件確認 |
| (d) 組み合わせ | 変異スイープD（リテラル2件の入れ替え） | 533件 | 同上 |
| (d) 組み合わせ | C-07 合成プログラム、A-03 差分ファズ（式文法の組み合わせ生成） | ファズ 200件 | ファズは差分0 |

SWEEP-E（例文 6,694件）の初回分類：MATCH 5,802／UNSUPPORTED_STOP_OK 328／
OUT_DIFF 244／APP_CLEAN_REAL_EXC 232／APP_EXC_REAL_CLEAN 73／EXC_TYPE_DIFF 11／
EXPECTED_APP_MISMATCH 1（input：宣言済み入力モデルの例示として裁定）／
UNVERIFIED_STOP 3／OTHER_UNVERSTOP 1（object.__annotate__：未対応項目なのに停止文が
「未検証」で始まる文面分類の小さな不整合。§6 に観察）。
EXPECTED_REAL_MISMATCH **0**（基礎215件の expected は実機と全件一致）。
SUPPORTED_NAMEDSTOP **0**（対応項目が自例文で名指し停止する例なし）。
分離環境での実機再実行後の対応項目の内訳：APP_CLEAN_REAL_EXC 101件（全件が
3.13〜3.15 の版差異開示家族。開示の実在を全件機械確認：96件は項目自体に開示、
残る re.PatternError 子属性5件は親項目への開示集約が既存ピンの設計と確認）、
OUT_DIFF 38件（全件裁定済み家族：dir/globals/locals のハーネス差、記述子フォール
バックの未確定、オブジェクト repr プレースホルダ、id／importlib の未確定、
math.lgamma の 1ulp（登録済み残存）、sys.getrecursionlimit=40（エンジンの実上限）、
環境値（os.umask／st_mode）、クラス repr 表示家族）、APP_EXC_REAL_CLEAN **0件**、
EXC_TYPE_DIFF **0件**。

変異スイープ（1,599件）の内訳：MATCH 828／EXC_MATCH 474／構文エラー一致 123／
STOP_OK 1／APP_CLEAN_REAL_EXC 75／OUT_DIFF 30／APP_EXC_REAL_CLEAN 14／
EXC_TYPE_DIFF 54。APP_CLEAN_REAL_EXC 75件の裁定：版差異開示家族14件、logging
共有例文の変異 約30件（LogRecord モデルの検証緩さ、1根源）、optparse 13件
（既定値の型検証なし、1根源）、enum 関数形式4件（名前の型検証なし、1根源）、
その他の引数検証緩さ12件、未確定の正直表示1件（statistics.fmean）、calendar の
'undefined' 混入1件（欠陥5）。APP_EXC_REAL_CLEAN 14件は実機側の共有 cwd 汚染
10件（os 系：分離環境では再現しない）と、アプリが実機より厳格な4件（math.prod の
文字列反復、__trunc__ の戻り値、TarInfo 名前、struct_time の検証）。
EXC_TYPE_DIFF 54件はエラー分類の粒度差（optparse のサブクラス、TypeError／
AttributeError の境界、calendar.IllegalMonthError／IndexError 等）と実機側汚染。

## 5. F-04（文面の正確性）の実施内訳

- expected（期待出力）を持つ基礎215件：実機と全件一致（EXPECTED_REAL_MISMATCH 0）。
- 例文の期待出力：SWEEP-E 6,694件で照合（§4）。
- シグネチャ照合（SWEEP-S）：括弧つき syntax を持つ対応 2,755件について
  inspect.signature と引数名リストを機械比較。差分 1,010件は全て次のいずれかに
  裁定した：記述的な引数名の慣習（x／y 対 a／b 等）、(...) プレースホルダ、
  末尾の省略可能な引数の簡略化、開示済みの新版署名（例：binascii.a2b_hex の
  ignorechars は caution に「3.15 で追加」と明記）。実質的な署名の誤りは検出され
  なかった。なお hashlib.new の usedforsecurity のように、カタログの方が
  inspect.signature（**kwargs 表示）より正確な例もあった。
- 定数の正確性：定数掃引 883件（§4）。クラス属性の不在差分（cmd.Cmd.*、
  csv.Dialect.*、unittest.TestCase.maxDiff 等）はインスタンス経由では実機と一致する
  ことを確認し、§6 の観察とした。
- 項目名の帰属の誤り1件（xml.dom.minidom.Node.writexml）を §6 に観察として記録。

## 6. 観察（欠陥としないもの）

1. **引数検証・格納の緩さ（総括観察）**：各 impl は実機が TypeError／ValueError を
   出す入力でも、型で振り分けて既定値を格納したり、そのまま受け入れたりする例が
   変異スイープで複数見つかった（logging.LogRecord、optparse の既定値型検証、
   enum 関数形式の名前、pprint の width、tempfile の max_size、Mock.attach_mock の
   名前、xml.etree のタグ型、UnicodeEncodeError の引数型、bdb.Breakpoint／
   MemoryHandler の位置引数の格納、json.dumps の sort_keys 混在キー、
   object.__hash__ の戻り値型、io.IOBase.seek の文字列引数、tarfile.frombuf の
   encoding 検証）。いずれも「項目の例文の範囲では実機と一致し、異常入力でのみ
   現れるモデル化の粗さ」であり、項目の宣言（対応）の虚偽ではないため欠陥とは
   しない。体系的な対処（検証の厳格化）はエンジン／impl 全体の設計判断として
   統合側に申し送る。
2. **JS 漏れ表示（変異入力時のみ）**：traceback.FrameSummary／format_list で
   ファイル名に数値を渡すと '[object Object]' が表示に漏れる（実機は '3' と
   coercion）。calendar の 'undefined' 混入（欠陥5）と同種だが、こちらは通常の
   使用では現れないため観察に留める。
3. **http.HTTPStatus の非対称性**：項目は未対応＋caution 明記だが、http モデルに
   名前自体が無いため AttributeError／ImportError になる（未対応名への不在規約と
   一貫）。code.InteractiveInterpreter 家族と同型。
4. **xml.dom.minidom.Node.writexml の帰属**：実機では writexml は Element／
   Document のメソッドで Node には無い。項目名は Node に帰属させ、syntax は
   必須の writer 引数を省いている。項目の例文自体は実機でも正しく動き、アプリでも
   一致する。無引数呼び出しのエラー型の差（実機 TypeError／アプリ AttributeError 系）
   は第2試行でも記録済みの観察。XML 領域（他レーン）の設計として申し送る。
   あわせて md.Element／md.Document がモジュール属性として露出していない点も同根。
5. **型値の表示規約と同一性**：print(int) が「組み込み関数 int」と表示されるのは
   エンジン全般の表示規約（実機は <class 'int'>）。型値同士の is は未確定になる
   （x = list; x is list でも未確定）。いずれも値の正しさには影響せず、正直な
   未確定表示として一貫している。
6. **クラスレベルの既定属性**：cmd.Cmd.prompt、csv.Dialect.delimiter、
   unittest.TestCase.maxDiff、logging.StreamHandler.terminator 等は実機では
   クラス属性として読めるが、アプリはインスタンス経由でのみ提供する
   （インスタンスでは全件一致を確認）。F-12 残余309件（インスタンス属性・
   疑似型名バケット）と同型のモデル表面の差。
7. **未確定のままの定数値**：hashlib.blake2b／blake2s の MAX_* 等と
   typing.NewType.__module__／__name__ は「実行時に決まる」表示になる（誤値では
   ない）。対応項目の値が常に未確定になる点は記録に留める。
8. **json.JSONEncoder.iterencode のチャンク粒度**：アプリは単一チャンク、実機
   （分離環境）ではトークン単位チャンク。結合した文字列は同一で、チャンク境界は
   CPython 自身でも C／純 Python エンコーダで異なる実装依存事項のため観察とする。
9. **object.__annotate__ の停止文**：未対応項目なのに停止文が「未検証」で始まる
   文面分類の小さな不整合（OTHER_UNVERSTOP 1件）。
10. **functools.wraps と関数属性**：関数 __name__／__doc__ の読み取りが未確定に
    なる（エンジン全体の関数属性モデル）。PY-ENGINE 領域の観察。
11. **ast.get_source_segment**：構文として不正なソース断片ではアプリが None を
    返す（実機は文字列スライスを返す）。アプリが先に構文解析するモデルの帰結。
12. **calendar.monthrange の曜日**：年0ではアプリが第1要素を未確定にする
    （実機は proleptic に計算）。未確定表示であり誤値ではない。

## 7. 角度台帳（角度カタログ全角度 × 自レーン範囲）

凡例：実施＝自レーン範囲で新鮮に実施／部分実施＝自レーンで可能な範囲を実施し
残りは担当レーンを明記／対象外＝理由を明記。

| 角度 | 判定 | 方法と結果 |
|---|---|---|
| A-01 一次情報照合 | 実施 | F-12 存在掃引：対応 4,929件の名前を実 CPython 3.12.3 で解決（解決 4,328／不在 574／親不在 27）。不在 574 は開示マーカーあり 265＋残余 309（全件がインスタンス属性・疑似型名・関数属性のバケットと分類。object.__add__ 等のダンダ名の慣習名、filecmp.dircmp.*、unittest.TestResult.* 等）。親不在 27 は構文・キーワード項目と版差異家族。未開示の不在は io.SEEK_* のみ（欠陥2）。あわせて SWEEP-S（§5）と定数掃引（§4） |
| A-02 ブラインド再導出 | 実施 | 全プローブを実機先行で記録してから機械突合せする方式を全スイープで採用（保持77／A232／B148／C47／ブラインド85／変異1,599／ファズ200）。F-02 件数も独立に再導出して指定値と完全一致 |
| A-03 差分ファジング | 実施 | 文法認識ランダム生成 200件（式・文字列・リスト・辞書・内包表記）を実機と差分照合し差分0。当初生成した400件は実機側で巨大な冪乗が計算不能になったため、安全な文法（冪乗の二項演算を除外）に絞った bounded 実施 |
| A-04 演算子・型変換テーブル（実物のない言語） | 対象外 | Python は実物がある。本角度は他言語のもの |
| A-05 演算子優先順位・結合性 | 実施 | A群バッテリーで全表照合。差分なし |
| A-06 型×比較演算子マトリクス | 実施 | A群バッテリー。差分なし |
| A-07 truthy／falsy 全表 | 実施 | A群バッテリー。差分なし |
| A-08 短絡評価・評価順序 | 実施 | A群バッテリー。差分なし |
| A-09 算術セマンティクス横断 | 実施 | A群バッテリー＋ファズ。差分は宣言済みの大きな整数モデルのみ |
| A-10 数値の極端値・伝播 | 実施 | 2^53 境界を含むプローブ。中間値の超過でも未確定になる機構まで含め、宣言済み整数モデルのとおりと裁定 |
| A-11 オーバーフロー・除算の境界 | 実施 | A群バッテリー。差分なし |
| A-12 未初期化・初期値 | 実施 | A群バッテリー。差分なし |
| A-13 スコープ・シャドーイング | 実施 | A群バッテリー。差分なし |
| A-14 非決定要素の宣言一貫性 | 実施 | id／random／time 等の未確定表示を例文掃引とバッテリーで照合し一貫性を確認 |
| A-15 入力の意味論 | 部分実施 | input 項目の宣言済み入力モデルと対話例示の整合を確認（EXPECTED_APP_MISMATCH 1件をこの設計として裁定）。テンプレート側の入力意味論は PY-ENGINE 担当 |
| A-16 日付・時刻と書式化 | 実施 | A群バッテリー（日付書式）。差分なし |
| A-17 値表示形式の体系照合 | 部分実施 | 出力表面は例文掃引 6,694件＋定数掃引で照合。trace・最終状態の表面は PY-ENGINE 担当 |
| A-18 ナレーション表記の一貫性 | 対象外 | N-01 と分離され PY-ENGINE 担当。本レーンは trace 文言を変更しない |
| B-01 パーサ受理構文の全数ファズ | 部分実施 | A-03 ファズで受理／拒否の差分を照合（変異由来の構文エラー 123件を含む）。パーサ全数の受理表は PY-ENGINE 担当 |
| B-02 パーサのコードリーディング | 対象外 | PY-ENGINE 担当 |
| B-03 位置マトリクス | 実施 | B群バッテリー。差分は裁定済みのみ |
| B-04 エスケープ・文字列リテラル形式 | 実施 | B群バッテリー。\N{...} は真実の名指し停止 |
| B-05 コメントの扱い | 実施 | B群バッテリー。差分なし |
| B-06 字句レベル境界 | 実施 | B群バッテリー。差分なし |
| B-07 文字列インデックス／スライス境界 | 実施 | B群バッテリー＋ファズ。差分なし |
| B-08 キーワード・識別子の大小文字 | 実施 | B群バッテリー。差分なし |
| B-09 構文エラーバッテリー | 実施 | エラー種別ごとに箇所・原因の文言まで照合。NO_PATH 形態（トップレベル error）でも原因固有の SyntaxError が出ることを個別に確認 |
| B-10 エラーメッセージ全数カタログ | 部分実施 | M-01 と併せ、プローブ群の実エラー文を収集して虚偽原因パターンを走査（欠陥3を検出）。エンジン全数の文言列挙は PY-ENGINE 担当 |
| B-11 エラー帰属バッテリー | 実施 | B群バッテリー。import 単体へのモジュール読み込み名指し停止文の帰属の軽微さのみ観察 |
| B-12 複合エラー・部分実行 | 実施 | B群バッテリー。type(e).__name__ の未確定は型同一性モデルとして裁定 |
| B-13 退化入力 | 実施 | 空プログラムは paths 0・エラーなしで実機と等価。B群バッテリーで実施 |
| B-14 貼り付け由来の入力文字 | 実施 | BOM 受理はファイル指向の意味論差として観察記録 |
| B-15 行末・空白・文字コード | 実施 | タブ混在でアプリは IndentationError としつつ「実 Python では TabError」と明記する正直な開示を確認 |
| B-16 Unicode・日本語文字列 | 実施 | B群バッテリー。差分なし |
| B-17 制御フローの脱出・継続 | 実施 | B群バッテリー。差分なし |
| C-01 パス列挙の完全性 | 対象外 | PY-ENGINE 担当 |
| C-02 パス条件ラベルの正確性 | 対象外 | PY-ENGINE 担当 |
| C-03 パスごとの最終状態 | 対象外 | PY-ENGINE 担当 |
| C-04 無言の打ち切り総点検 | 部分実施 | RecursionError の打ち切り告知＋上限値（40）の開示、パス上限の告知を確認 |
| C-05 ループ・ステップ上限の告知 | 対象外 | PY-ENGINE 担当（C-04 で告知一般は確認済み） |
| C-06 資源境界 | 実施 | C群バッテリー（深い入れ子・再帰）。両側 RecursionError の対応を確認 |
| C-07 合成プログラム検証 | 実施 | C群バッテリー。差分なし |
| C-08 慣用形・逐語例コーパス | 実施 | カタログ例文 6,694件そのものを逐語実行して照合（SWEEP-E、§4） |
| C-09 応用教材コーパス | 実施 | ブラインドバッテリー85件（応用モジュール群から新規抽出） |
| C-10 組み込み関数バッテリー | 実施 | 例文掃引＋A／B群バッテリーで体系照合 |
| C-11 公式カタログ完全性 | 部分実施 | 全種別の完全性は CATALOG レーン。本レーンは F-12 存在掃引と未宣言名の発見（io.SEEK_*）で寄与 |
| C-12 宣言と振る舞いのマトリクス | 実施 | 例文掃引で対応項目の自例文名指し停止ゼロ・未対応項目の停止の正直さを確認。numbers の「宣言（判定できない）と挙動（False）の矛盾」を欠陥1として検出 |
| C-13 メタモルフィック検証 | 実施 | C群バッテリー。差分なし |
| C-14 実行の独立性・状態漏れ | 実施 | C群バッテリー。差分なし（calendar のモジュール状態は別途テスト群で確認） |
| C-15 大きな状態での振る舞い | 実施 | C群バッテリー。差分なし |
| C-16 パスソート | 対象外 | BROWSER 担当 |
| D-01 実ブラウザ全操作 | 対象外 | BROWSER 担当 |
| D-02 レイアウト全幅 | 対象外 | BROWSER 担当 |
| D-03 キーボード操作 | 対象外 | BROWSER 担当 |
| D-04 アクセシビリティ・意味構造 | 対象外 | BROWSER 担当（追加角度 A-01 と同じ） |
| D-05 検索の正確性 | 部分実施 | アプリの検索述語そのもの（name／category／description／syntax＋inventoryNames＋scan への小文字部分一致）で機械確認：全 11,122項目が自名クエリで自項目にヒット（self-miss 0）、syntax から抽出したドット名トークン 10,037件の到達先なし（orphan）0件。実ブラウザでの検索操作は BROWSER 担当 |
| D-06 リンク・チップ連携 | 対象外 | BROWSER／CATALOG 担当（到達性の機械部分は D-05 で実施） |
| D-07 テンプレート trace 走査 | 対象外 | テンプレートは他レーン |
| D-08 解説文の内容正確性 | 対象外 | テンプレートは他レーン（リファレンス文面は F-04 で実施） |
| D-09 導入文とコードの対応 | 対象外 | テンプレートは他レーン |
| D-10 共有 UI 契約 | 対象外 | BROWSER 担当 |
| D-11 下書き・切替マトリクス | 対象外 | BROWSER 担当 |
| D-12 セッション状態分離 | 対象外 | STORAGE／BROWSER 担当 |
| D-13 トレースのステップ実行 | 対象外 | BROWSER／PY-ENGINE 担当 |
| D-14 説明2モードの整合性 | 対象外 | PY-ENGINE／BROWSER 担当 |
| D-15 テーマ切替 | 対象外 | BROWSER 担当 |
| D-16 操作競合 | 対象外 | BROWSER 担当 |
| D-17 UI 静的文言（文書ドリフト） | 対象外 | DOCS 担当。本レーンの F-02 数値（11,122→11,125）を材料として提供する |
| E-01 保存データ保全 | 対象外 | STORAGE 担当 |
| E-02 オフライン／PWA | 対象外 | 統合ゲート担当（precache には触らない規律） |
| E-03 ファイル入出力 | 対象外 | STORAGE／BROWSER 担当 |
| E-04 入力欄への敵対的モデル値 | 対象外 | PY-ENGINE／BROWSER 担当（入力値の意味論は A-15 で部分実施） |
| E-05 拡張設計テスト | 対象外 | 統合担当 |
| E-06 旧名・旧 URL 残存 | 対象外 | DOCS 担当 |
| E-07 テスト実測 | 部分実施 | 自レーン新規テスト12件＋関連テスト群＋フルスイートを実測（§8）。他レーン分の失敗があれば切り分けて記録する |
| E-08 公開サイト整合 | 対象外 | GitHub 書き込み禁止の規律により統合側担当 |
| E-09 XSS・エスケープ | 対象外 | BROWSER 担当（文面側は X-01 で部分実施） |
| E-10 複数タブでの保存競合 | 対象外 | STORAGE 担当 |
| E-11 性能実測 | 対象外 | P-01 と同じ（下記） |
| F-01 関数挙動の全数検証 | 実施 | §4 のカバレッジ台帳のとおり。(a)〜(d) 全分類を実施し、欠陥5家族を検出・是正 |
| F-02 リファレンス完全性 | 実施 | 再導出（§2 タスク4）＋到達性の機械確認（D-05 欄）＋存在掃引（A-01 欄）。漏れは io.SEEK_* 3件のみで是正済み |
| F-03 用語集の正確性・完全性 | 対象外 | 用語集は他レーン担当（本レーンは Python リファレンス専任） |
| F-04 リファレンス文面の正確性 | 実施 | §5 のとおり。expected 215件・例文 6,694件・シグネチャ 2,755件・定数 883件を照合 |
| T-01 テンプレート説明の正確性 | 対象外 | テンプレートは他レーン |
| M-01 エラーメッセージ全数監査 | 部分実施 | プローブ群（延べ2,300件超）の実エラー文を収集し、虚偽原因パターンを走査。PEP 585 の虚偽原因 TypeError（欠陥3）と io.SEEK_* の虚偽の不在（欠陥2）を検出・是正。エンジン全数の文言列挙は PY-ENGINE 担当 |
| J-01 日本語文面の校正 | 部分実施 | Python 全項目の文面を U+FFFD で機械走査し 0件。新規・変更項目は通読した。UI 文言全般は DOCS／BROWSER 担当 |
| A-01（追加）アクセシビリティ | 対象外 | BROWSER 担当（D-04 と同じ） |
| P-01 性能測定 | 対象外（任意残余） | 最重例文の実行時間測定は未実施。並行レーンの負荷が高い環境では測定値の意味が薄いため、任意残余として実施しない（実施しない旨をここに明記する） |
| S-01 保存データの堅牢性 | 対象外 | STORAGE 担当 |
| N-01 処理結果の日本語説明 | 対象外 | PY-ENGINE 担当 |
| X-01 追加データ面の表示安全性 | 部分実施 | Python 全項目の文面（name／description／syntax／caution／summary）を HTML タグパターンで走査：実タグ 0件（enum の repr 形式 <Color.RED: 1> の正当な記述1件のみ）。表示経路そのものは BROWSER 担当 |

## 8. 変更ファイルとテスト実測（E-07）

**コミット状態：未コミット。** コミットを試みたが、実行環境の書き込み制限
（git の loose object 書き込みが EPERM で失敗。strace で write() の EPERM を確認。
通常のファイル編集は可能な状態が続いた）により、本セッションではコミットを
完了できなかった。間隔を空けた再試行（初回＋45秒後＋単体ファイル＋50秒間隔×3回）
でも解けなかったため、規律どおり未コミットのまま作業ツリーに残す。変更17ファイル
（修正15＋新規2）は全てツリー上に無事で、git status で確認済み。統合側で
1コミットとして取り込まれたい（想定メッセージ：「収束判定ラウンド第4試行
PY-REF：numbers 数値塔・io.SEEK_*・PEP 585・doctest フラグ・calendar 月名の
是正と件数ピン追随（11,125＝4,932／5,993／200）」）。


変更（全て自ツリー内。共有ファイル・台帳・PROGRESS・precache には触れていない）：

- js/types/python/engine.js：issubclass の ABC builtinTypes 接続、subGet の PEP 585 接続
- js/types/python/impl-advanced-g1.js：numbers の builtinTypes に complex を追加
- js/types/python/impl-advanced-io.js：SEEK_SET／SEEK_CUR／SEEK_END の追加
- js/types/python/reference-advanced-io.js：io.SEEK_* 項目3件の追加
- js/types/python/reference-advanced-numbers.js：caution 3件を実態に更新
- js/types/python/impl-advanced-typing.js：get_origin／get_args の GenericAlias 接続、
  _GenericAlias の属性追加、ヘッダ注記の更新
- js/types/python/impl-advanced-types.js：types.GenericAlias に __parameters__ を追加
- js/types/python/impl-advanced-doctest.js：フラグ実値の是正
- js/types/python/impl-advanced-calendar.js：月名・曜日名のリスト添字意味論化
- tests/muse-conv-r5-pyref.test.js：新規（回帰テスト12件）
- 件数ピンの追随：tests/muse-exp3-integration40.test.js、tests/muse-exp3-y4.test.js
  （11,122→11,125／4,929→4,932）、tests/muse-adv-b7-g11.test.js（io 76→79、
  総数 491→494、対応 239→242、EXPECTED に io.SEEK_* 3件）、
  tests/muse-adv-b7-r3.test.js（refIo 76→79）、tests/fix-python-flow.test.js
  （高度カタログ 10,907→10,910）、tests/muse-adv-b7-g12.test.js（doctest フラグの
  誤値ピン '16 8' を実値 '8 4' に是正。旧ピンはアプリの誤値を記録していた）

テスト実測：
- 新規回帰テスト 12件：全件合格。
- 関連テスト群（Python 関連 13ファイル 209件）：calendar 是正の呼び出し側の
  ctx 渡し漏れ2箇所を検出・修正のうえ全件合格。
- ピン追随後の対象ファイル群（g11／g12／r2／r3／fix-python-flow／新規テスト）：
  全件合格（90＋24件）。
- フルスイート（tests/*.test.js）：8,557件中 8,544合格／12失敗／1 skipped。
  12失敗の切り分け：
  - 自レーン起因 6件（上記の件数ピン・EXPECTED・誤値ピン・re の caution 追加）：
    全て是正済みで、対象ファイルの再実行で合格を確認した。
  - 負荷フレーク 4件（audit のパス上限、R25-N4（CFN）、qtukey（R）、
    default maximum 2000 paths）：対象ファイルの再実行で合格。
  - 既存失敗 2件（cmd path cap、powershell path explosion）：土台 7c347bd の
    無変更ツリーでも同一に失敗することを worktree で確認した（本環境の負荷下で
    2,000 パス列挙が約10秒の境界にかかるもの。自レーンの変更とは無関係）。

## 9. 統合側への申し送り

1. F-02（Python）：11,122＝4,929／5,993／200（開始時・指定値と一致）→ 是正後
   11,125＝4,932／5,993／200。台帳・統合文書の数値はこの値で更新されたい。
2. §6 観察1（引数検証・格納の緩さ）は impl 全体の設計判断事項。厳格化する場合は
   別バッチでの一括検討を推奨する（本レーンでは個別是正を見送った）。
3. §6 観察4（minidom の writexml 帰属とモジュール属性の露出）は XML 領域の事項。
4. P-01（性能測定）は任意残余として未実施（角度台帳に明記）。静かな環境での
   実施は統合側の判断に委ねる。
