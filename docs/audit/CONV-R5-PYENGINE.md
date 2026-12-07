# CONV-R5-PYENGINE 報告書 — 収束判定ラウンド第4試行・PY-ENGINE レーン（Python エンジン基盤）

- 土台：7c347bd（修正バッチ46）。作業ツリー：`work/conv-r5-pyengine/`。
- 対照：実 CPython 3.12.3（実走差分）、一次資料は docs.python.org 3.12 の意味論。
- 手法：角度カタログ全角度を自レーン範囲（Python エンジン基盤＝字句・構文・式評価・制御フロー・例外機械・パス列挙・資源境界・状態リセット）に新鮮に適用。保持確認はその一部として再実測。

## 1. 判定

**新規の実質的欠陥：あり（3群＋1件）。全て自ツリーで是正し、実 CPython との差分で再照合済み。**

| # | 欠陥 | 性質 |
|---|---|---|
| F1 | ユーザー定義例外クラスが全面で虚偽原因の TypeError（raise／except／生成／issubclass） | 虚偽原因での停止（合法プログラム） |
| F2 | math 定数（pi／e／tau／inf／nan）のモジュール属性上書き・削除を読みが黙って無視 | 誤値＋成功ナレーションとの矛盾 |
| F3 | ChainMap ハッシュ裁定：eq を持ち hash を持たない5クラスが無言でハッシュ可能扱い | 黙った誤挙動（辞書キー・集合要素にできてしまう／hash() が未確定） |
| F4 | ChainMap.pop の KeyError 文面が CPython の repr 形と不一致（F3 とは別件・バッチ46表面の仕上げ） | 表示の不一致（捕捉時 str と未捕捉表示） |

## 2. 担当項目の結果

### 2.1 保持確認（再実測）

- 既存回帰ファイル4件（muse-conv-r2／r3／r4-pyengine、muse-conv-r4-integration46）を再実行：**83件全合格**。F2 リセット基盤（calendar の分岐内変更のパス限定性、logging の setLevel／disable／addLevelName、bdb のリセット、getattr 家族、sched の独立性）、dict(mapping) 4経路、decimal.localcontext の注意文、パス上限2,000／ウォッチドッグ2段階は保持。
- C-14 網羅掃引（§4 台帳 C-14 参照）：リセット基盤は4系統（上書き表＋削除墓標、モジュール定数・データとクラス属性の pristine スナップショット、クラス親の復元、ファイル別 registerRunStateReset 19件）。バッチ46の追加（ChainMap eq 専用解決経路・os.path 定数）はモジュール規模の新規状態を持ち込んでいないことを実装読み＋挙動プローブで確認（eq ヘルパは純関数／インスタンス局所。chainEqLookup の書き込みは CPython の dict 化と同じく対象インスタンスの defaultdict データへの挿入のみ）。
- 新鮮な形状での漏れプローブ：make_dataclass／namedtuple で動的生成したクラス名は次の実行に漏れない（NameError を確認）、math.pi 上書きは次の実行で pristine に戻る、クラス属性の分岐内変更はパス限定、エラー終了後の再実行は pristine、sched 2インスタンス独立＋次の実行で空、logging リセットは既存回帰で担保。

### 2.2 ChainMap 是正の第三者検証（バッチ46）

実 CPython との差分バッテリー17件で照合：pop（maps[0] のみ／後方キーは KeyError／デフォルト／Counter 部品）、setdefault（既存・新規・Counter 先頭＝0返却・無書込／defaultdict 先頭＝生成＋書込／後方 defaultdict の __missing__ 発火＋書込）、__eq__（辞書・ChainMap 同士・Counter 部品の __missing__ 解決・OrderedDict 部品）、__getitem__ 保持（後方 defaultdict の __missing__、先頭優先）。
- **16件完全一致**。1件は値の意味論は一致し、defaultdict の repr 内の工場表示だけが相違（CPython `defaultdict(<class 'int'>, …)` vs アプリ `defaultdict(組み込み関数 int, …)`）— アプリ既存の表示慣行であり本レーンの是正対象外として記録（§5 観察4）。
- 照合の過程で F4（pop の KeyError 文面）を検出し是正した（§3.4）。

### 2.3 ChainMap ハッシュの裁定（本ラウンド割当）

- 実機測定：ChainMap は unhashable（hash() は TypeError、辞書キー・集合要素不可）。登録済み全804クラスを機械掃引し、`eq` を持ち `hash` を持たない def は6件（collections.ChainMap、types.GenericAlias、types.SimpleNamespace、configparser.SectionProxy、sys.implementation、traceback.FrameSummary）。
- アプリの従来挙動：GenericAlias 以外の5クラスは**無言で辞書キー・集合要素として受理**され（dictKeyId の同一性フォールバック）、hash() は全ての null-hash ネイティブについて未確定値を返していた（pyHash がクラス def を見ていなかった）。兄弟の Counter 等は正しく TypeError になっていた。
- GenericAlias は実測で値ハッシュとして整合（辞書キーの一致・集合の重複排除・タプル引数キー）→ **欠陥ではないと裁定し変更なし**。
- 結論：**実質的欠陥として是正**（§3.3）。

### 2.4 兄弟面（eq 解決経路の波及）

804クラスの eq/hash 組み合わせ掃引、ChainMap 以外のコレクション型の等価・ハッシュ（Counter／OrderedDict／defaultdict／UserDict 等のキー可否と等価）を差分照合し、バッチ46の eq 経路導入による波及は無いことを確認。F3 の是正は「def.hash が null を返すネイティブは TypeError」という dictKeyId と同じ判定の pyHash への拡張であり、条件付き def.hash（dataclasses の frozen／eq 規則、enum 等）は意味論どおりに働くことを事前確認した上で依拠した。

## 3. 是正内容

### 3.1 F1 ユーザー定義例外クラス（engine.js）

根本原因：R25-N1 の検証は「ユーザー定義クラスは継承が未対応で例外を継承できない」という前提で書かれたが、B6-Py3 でクラス継承（bases／baseTypeNames・MRO 線形化）が実装された後も例外機械がその前提のまま残った。実測した虚偽停止：
- `class MyErr(Exception)` の生成 `MyErr('m')` → 「コンストラクタ引数を受け取りません」（BaseException.__init__ が引かれない）
- `raise MyErr('m')`／`raise MyErr` → 「クラス「MyErr」は例外ではありません」
- `except MyErr:`／タプル内 → 「「MyErr」の値（type）は例外クラスではありません」
- `issubclass(MyErr, Exception)` → False（engine.js 内に失効した前提のコメント付きで false を返す分岐）

是正（全て実 CPython 3.12.3 と差分照合済み）：
- 祖先ヘルパ `userExcAncestors／isUserExcClass／userExcMatches` を新設（classChain × baseTypeNames ∩ 組み込み例外名）。
- 生成：例外派生クラスで独自 __init__／__new__ が無ければ BaseException.__init__ の意味論で例外値（__exc、kind＝クラス名、args 保持、KeyError 派生は str が repr 形、未確定引数が混ざれば値自体を未確定に倒す）を返す。キーワード引数は TypeError。
- raise：例外派生クラスの裸 raise・呼出形・別名経由・独自 __init__ のインスタンス raise を受理（診断に excCls／excInstance を保持）。非例外クラスは従来どおり TypeError。
- except 照合：resolveExceptHandler にユーザー例外クラスの分岐を追加（クラス階層で照合）。名前形ハンドラ（hh.types）も diagMatchesHandlerName で同等に照合。組み込みハンドラ×ユーザー例外は例外祖先で照合。as 束縛では実インスタンス／クラス参照を保持。
- isinstance／issubclass：例外値・インスタンス×組み込み例外名、ユーザー定義クラス×組み込み例外名の照合をクラス階層で実施（issubclassOne の失効前提分岐を是正）。
- 属性：例外値からクラスのデータ属性（クラス変数）が引ける。
- 負対照で担保：except MyErr は ValueError を捕捉しない、except ValueError は MyErr(Exception) を捕捉しない、子ハンドラは親を捕捉しない、KeyboardInterrupt は except Exception で捕捉されない、非例外クラスの raise／except は TypeError のまま。検証バッテリー14件（厳密な種別照合）＋回帰テストで全一致。

### 3.2 F2 math 定数の上書き・削除（engine.js 属性読み）

`math.pi = 3` のステップ文は「属性「pi」を 3 にします」と成功を語るのに、`print(math.pi)` は定数 3.14159… を返し続け、`del math.pi` 後も同様だった。原因は属性読みの MATH_CONST 近道がモジュール属性の上書き表・削除墓標を見ていなかったこと（新規属性や他モジュールでは正常）。近道読みでも getModuleAttrOverride／isModuleAttrDeleted を先に見るよう是正。分岐内上書きのパス限定性・次回実行での pristine 復帰も合わせて確認。

### 3.3 F3 ハッシュ裁定の是正（engine.js pyHash＋5ファイルの def）

- pyHash：最終段の未確定返却の前に、ネイティブ値について def.hash を照会し、null なら TypeError「ハッシュできない型です（unhashable type: '<型名>'）」で名指し停止（dictKeyId と同じ判定・同じ文面体系）。
- `hash: () => null` を5クラス def に追加（各所に実 CPython の unhashable 根拠コメント）：ChainMap（impl-advanced-collections.js）、SimpleNamespace（impl-advanced-types.js）、sys.implementation の IMPL_CLASS（impl-advanced-sys.js）、FrameSummary（impl-advanced-traceback.js）、SectionProxy（impl-advanced-configparser.js）。
- 是正後：5クラス全てで hash()／辞書キー／集合要素が TypeError で CPython と一致。hash 可能な型（GenericAlias の値ハッシュ含む）は不変。

### 3.4 F4 ChainMap.pop の KeyError 文面（impl-advanced-collections.js）

CPython の KeyError は引数（文全体）の repr が str になる（`"Key not found in the first mapping: 'b'"`、二重引用符形）。バッチ46実装は文をそのまま渡していたため、捕捉時の str(e) と未捕捉表示の両方で引用符が欠けていた。引数＝文全体なので文の repr を渡すよう是正（他の KeyError 部位は引数＝キーなので repr(キー) で揃っている）。バッテリー22件相当の照合で全一致（§2.2）。

## 4. 角度台帳（自レーン範囲＝Python エンジン基盤）

実施方法の略号：差分＝実 CPython 3.12.3 との差分バッテリー／実測＝アプリ単体の挙動実測／読解＝実装コードの読み＋到達プローブ。

| 角度 | 方法と結果 |
|---|---|
| A-01 一次情報照合 | 対象外：リファレンス項目の照合は PY-REF レーン。本レーンは意味論の一次情報（docs.python.org／実 CPython）を全差分の裁定根拠に使用 |
| A-02 ブラインド再導出 | 対象外：テンプレート・サンプルの導出は他レーン。エンジン意味論は A-03 系差分で代替 |
| A-03 差分ファジング対実物 | 実施（部分）：決定論シードの式ファズ130件を実 CPython と差分。値の不一致は0件（差異は全て捕捉例外値モデルの表面化、§5 観察1）。文法認識ランダム生成の本格実施は統合側のファズ基盤の範囲 |
| A-04 演算子・型変換テーブル | 対象外：実物のない言語が対象。Python は A-05／A-06 で実物照合 |
| A-05 優先順位・結合性 | 差分10件：全一致（-2**2、** 右結合、連鎖比較、not／in の優先順位等） |
| A-06 型×比較マトリクス | 差分10件：実質一致（`1 is 1` は CPython でも実装定義＋SyntaxWarning の範囲を未確定で正直に回避、§5 観察2） |
| A-07 truthy／falsy 全表 | 差分4件：全一致（空コレクション・'0'・'False'・0j 等の全表含む） |
| A-08 短絡評価・評価順序（新規重点） | 差分10件：全一致（and／or のエラー回避とオペランド返却、副作用順序、比較連鎖の評価回数、引数・添字・代入の評価順序、ワルラス） |
| A-09 算術セマンティクス | 差分8件：実質一致（% 書式は名前つき対応外の注記＋未確定で開示、§5 観察3） |
| A-10 数値の極端値・伝播 | 差分6件：実質一致（巨大整数・int→float 溢れは BIG 開示方針の未確定、§5 観察2。inf／nan の伝播は一致） |
| A-11 オーバーフロー・除算境界 | 差分5件：全一致（ゼロ除算の種別、負数の //・%、境界剰余） |
| A-12 未初期化・初期値 | 差分5件：全一致（NameError／UnboundLocalError の切り分け、del 後参照、except 変数の消滅は A-13 側） |
| A-13 スコープ・シャドーイング（新規重点） | 差分10件：実質一致（lambda の遅延束縛のみ名前つき未対応の停止、§5 観察3。他は global／nonlocal／クラススコープ／内包表記の漏れなし等すべて一致） |
| A-14 非決定要素の宣言一貫性 | 実測：集合の表示順は全パスで同一、random は未確定表示で捏造なし |
| A-15 入力の意味論 | 保持確認の範囲で実施：input() 由来の未知条件の分岐・上限告知は既存回帰（83件）で担保。本ラウンドの新規形状追加はなし |
| A-16 日付・時刻と書式化 | 対象外（主表面は PY-REF の stdlib）。エンジン核の format() 最小形のみ C-10 で照合し一致 |
| A-17 表示形式 | 差分8件：全一致（float の最短往復、repr の引用符選択、入れ子コンテナ、sep／end、複素数） |
| A-18 ナレーション表記の一貫性 | 実測（部分）：F2 で「成功を語ったのに効かない」ナレーション矛盾を検出・是正。全数機械走査は DOCS レーン |
| B-01 パーサ受理ファズ | 実施（部分）：A-03 の式ファズ＋構文エラーバッテリー。受理して捨てる経路は B-14 で検出対象化（行末の全角スペースのみ、§5 観察5） |
| B-02 パーサのコードリーディング | 読解：subGet／pyHash／raise 検証／except 解決の到達分岐を精査し、F1・F3 と PEP 585 添字の不在（既知の制約、§5 観察6）を同定 |
| B-03 位置マトリクス | 差分横断で実施：同じ式を代入・引数・条件・添字・内包条件の各位置に置いたケースが A 群／B-12／C-07 に含まれ全一致 |
| B-04 エスケープ・文字列形式 | 差分9件：実質一致（\N{...} のみ名前つき未対応の停止、§5 観察3） |
| B-05 コメント | 差分3件：全一致 |
| B-06 字句境界 | 差分7件：実質一致（先行ゼロ等の構文エラーは exec 形でなくプログラム自体を渡して再照合し種別一致を確認。exec 自体は名前つき未対応） |
| B-07 インデックス／スライス境界 | 差分6件：全一致（スライス代入・ステップ0・文字列不変含む） |
| B-08 大文字小文字・キーワード | 差分3件＋直接照合：キーワード代入・True への代入は SyntaxError（結果オブジェクトの error で種別確認） |
| B-09 構文エラーバッテリー | 直接照合10件：括弧不足・コロン忘れ・インデント崩れ・未閉文字列・;;; 等、全て結果オブジェクトの error に正しい種別（SyntaxError／IndentationError）と行が入る。タブ・空白混在は IndentationError（CPython の TabError はそのサブクラス。行は一致） |
| B-10 エラーメッセージ全数カタログ | 対象外（全数列挙は M-01 と併せて統合側）。本レーンは発生させた全エラー文言の真因性を B-11／M-01 で照合 |
| B-11 エラー帰属 | 実測：複数行式のエラーは文頭行に帰属（§5 観察7）、関数内エラー・IndexError は正確な行。虚偽原因は F1 で検出・是正 |
| B-12 複合エラー・部分実行（新規重点） | 差分10件：全一致（分解代入の部分実行、評価順序と最初の真因、引数評価中のエラーで関数が呼ばれない、内包表記の途中失敗は全体失敗） |
| B-13 退化入力 | 実測：空プログラム／コメントのみは paths 0件・error なし（捏造なし）、;;; は SyntaxError、空コレクション操作は一致 |
| B-14 貼り付け由来の文字 | 実測8件：トークン間・インデント位置の全角スペース／NBSP／ゼロ幅スペース／全角括弧・イコールは名前つき SyntaxError で一致。行末の全角スペースのみ除去されて受理（§5 観察5）。BOM 先頭はファイル意味論として受理（CPython のファイル読みと一致） |
| B-15 行末・空白の堅牢性 | 実測：CRLF・タブ一貫インデント・バックスラッシュ継続・セミコロンは一致。タブ空白混在は B-09 参照 |
| B-16 Unicode・日本語 | 差分5件：全一致（サロゲートペア＝コードポイント単位、結合文字、絵文字の反転、全角半角） |
| B-17 制御フロー脱出・継続 | 差分9件：全一致（二重ループ break、ループ else、finally の return 上書き、except 内 break） |
| C-01 パス列挙の完全性 | 実測：分岐爆発（未知条件12連）で上限2,000 以内＋truncated＋理由を確認。パス条件の独立導出との全数照合は統合側のテンプレート監査の範囲 |
| C-02 パス条件ラベル | 保持確認の範囲：既存回帰のパス別出力照合で担保。新規の不一致なし |
| C-03 最終状態の正直さ | 実測：ループ上限・打ち切り時の最終状態が実 CPython と一致（range(150) 後の i＝149、蓄積100,000 件等）。F2 の math.pi は本角度でも検出対象だった（読みの誤値） |
| C-04 無言の打ち切り総点検（新規重点） | 実測：分岐爆発・深い再帰・巨大ソースのいずれも truncated＋理由または明示エラーで、黙った打ち切りなし |
| C-05 ループ上限の告知一貫性（新規重点） | 実測：for は実働で完走し最終状態一致、while はステップ予算で truncated＋理由。形式による不整合は「完走か告知つき打ち切り」のいずれかで正直 |
| C-06 資源境界（新規重点） | 実測：limits は paths 2,000／operations 100,000／milliseconds 1,200／steps 600／iterations 100／source 100,000／depth 64 を結果オブジェクトで確認。巨大式（1+…3,000項）は両者とも正しく 3001、ソース上限超過は明示エラー |
| C-07 合成プログラム（新規重点） | 差分8件：実質一致（ジェネレータ関数本体は名前つき未対応の停止、§5 観察3。io.StringIO の with は §5 観察8）。クラス＋例外＋内包、再帰＋メモ化、デコレータ、多重継承＋super、自作例外の合成で干渉なし（自作例外は F1 是正後に一致） |
| C-08 慣用形・逐語例コーパス | 対象外：公式教材の逐語例はテンプレート監査（他レーン）。エンジン意味論は差分バッテリーで代替 |
| C-09 応用教材コーパス | 対象外：同上 |
| C-10 組み込み関数バッテリー | 差分12件：全一致（型変換の端、sorted 安定性、pow 3引数、format、isinstance 合成、getattr 既定値等） |
| C-11 公式カタログ完全性 | 対象外：PY-REF／CATALOG レーン |
| C-12 宣言と振る舞いのマトリクス | 対象外（主担当は他レーン）。本レーンでは宣言と食い違う挙動として F1・F2・F3 を検出 |
| C-13 メタモルフィック | 差分5件：全一致（ソート冪等、逆転の逆転、合計の分割、文字列往復、集合の冪等） |
| C-14 再実行の状態漏れ（新規重点・網羅掃引） | §2.1 のとおり網羅掃引＋新鮮形状プローブを実施。漏れの新規検出なし（F2 は漏れではなく読み経路の欠陥として是正） |
| C-15 大きな状態 | 実測：200要素リストの表示が実値と完全一致、50要素辞書の集計一致 |
| C-16 パスソート | 対象外：UI（BROWSER レーン） |
| D-01〜D-17 | 対象外：実ブラウザ・UI は BROWSER レーン（D-15 は宣言により対象外） |
| E-01〜E-06、E-08〜E-11 | 対象外：保存・PWA・ファイル入出力・公開整合は STORAGE／BROWSER／統合の範囲（E-08 は最終配信時に統合側） |
| E-07 テスト実測 | 実施：§6 参照 |
| F-01 関数挙動の全数検証 | 実施（エンジン核の範囲）：組み込み関数バッテリー（C-10）＋演算子・例外・ハッシュ等の意味論差分が本角度の (a)〜(d) 分類を覆う。stdlib 全関数は PY-REF レーン |
| F-02／F-03／F-04 | 対象外：PY-REF／CATALOG／DOCS レーン |
| T-01 テンプレート説明 | 対象外：テンプレート監査（他レーン） |
| M-01 エラーメッセージ全数監査 | 実測（部分）：本ラウンドで発生・精査した全エラー文言（F1 の虚偽文面、F4 の文面、構文エラー群、math の AttributeError）の真因性を再現で照合。全数列挙は統合側 |
| J-01 日本語文面の校正 | 対象外：DOCS レーン（本レーンの新規文面は既存文面体系に合わせて作成） |
| P-01 性能測定 | 対象外として明記：本 VM は常時 5〜10 倍の CPU スロットリング下にあり、静かな環境での実測という前提を満たせない。病的な固まりは観測されなかった（参考観察） |
| S-01 保存データの堅牢性 | 対象外：STORAGE レーン |
| N-01 説明文の正確性 | 実測（部分）：ステップ文と実挙動の照合を各プローブで実施し、F2 の矛盾（設定したと言うのに効かない）を検出・是正 |
| X-01 追加データ面の表示安全性 | 対象外：BROWSER レーン |

## 5. 観察・申し送り（欠陥と数えないもの）

1. **捕捉したエンジン例外の値モデル**：エンジン内部で発生した例外（this.err 経由）は、except の as 束縛で未確定値になる（excStr を明示的に積んだ送出だけが確定値になる、engine.js の束縛箇所に明記された設計）。このため str(e)／e.args／type(e).__name__ はエンジン例外では未確定になる。ファズ130件の差異は全てこの表面化だった（固定文字列のハンドラでは全一致を再確認）。捏造はなく未確定として正直だが、例外の種別自体はエンジンが確定知っている点で、将来の改善候補として記録する。本ラウンドでは変更しない（全レーンのピンに波及する設計変更のため）。
2. **実装定義・BIG 方針の未確定**：`1 is 1`（CPython でも実装定義＋SyntaxWarning）、2**53 以上の整数と int→float 溢れ（BIG 開示方針）、負数×分数の累乗の複素数結果（コメント付きで未確定に倒す既存方針。結果が複素数である旨の理由表示つき）はいずれも誤値ではなく開示された未確定として裁定。
3. **名前つき未対応の停止**：文字列の % 書式（注記＋未確定）、lambda、ジェネレータ関数本体、exec／eval、\N{...} エスケープ、@dataclass デコレータ（make_dataclass は対応）、abc.ABC 等の標準ライブラリクラスを基底にする継承、__import__。いずれも理由を名指しする正直な停止であり、宣言済みの模型範囲として記録。
4. **defaultdict の repr 表示**：工場の表示が CPython の `<class 'int'>` でなく「組み込み関数 int」になる（アプリ既存の表示慣行）。意味論は一致。PY-REF の表示表面として申し送る。
5. **行末の全角スペース**：行末に限り除去されて受理される（CPython は SyntaxError）。トークン間・インデント位置では名前つき SyntaxError で一致しており、行末の不可視文字の寛容として軽微な観察に留める。
6. **PEP 585 の添字形（list[int] 等）**：エンジン未実装であることが impl-advanced-typing.js に明記された既知の制約。types.GenericAlias コンストラクタ形は対応し値ハッシュも整合する。停止文面は一般的な TypeError 文であり「未対応」とは書かれていない点を含め、統合側の判断材料として記録する（本ラウンドの新規欠陥とは数えない）。
7. **複数行式のエラー行帰属**：括弧で継続した式内のエラーは文頭行に帰属する（CPython はトークンの行）。種別・対象は正確であり、文単位のステップ模型と一貫するため観察に留める。
8. **io.StringIO／BytesIO の with**：標準ライブラリのネイティブ値の __enter__／__exit__ を呼ばない模型制約（第3試行で decimal.localcontext について裁定済み。そちらは注意文が出る）の帰結として、StringIO では as 束縛が未確定になり、終了後の close も行われない。ただし StringIO の def には __enter__ が無いため注意文自体が出ない。io の def 表面（__enter__／__exit__ の項目化）の問題として **PY-REF レーンへ申し送る**（再現：`import io` → `with io.StringIO() as b:` で b.getvalue() が未確定、with 後も closed が False）。
9. **logging.root**：`logging.root` 属性がモジュールに無い（AttributeError）。公開属性の項目化は PY-REF の表面として申し送る（disable のリセット自体は既存回帰で担保）。

## 6. テスト実測（E-07）

- 新規回帰：tests/muse-conv-r5-pyengine.test.js（15件）— F1／F2／F3／F4 と保持ピンを固定。**15/15 合格**。
- 保持回帰：muse-conv-r2／r3／r4-pyengine＋muse-conv-r4-integration46 — **83/83 合格**。
- フルスイート（npm test、全8,560件＝土台8,545＋新規15）：
  - **JST：pass 8,559／fail 0／skip 1**（skip は既知の RG-684）。
  - UTC：2回実行し fail 4件／2件。いずれも CMD エンジンのパス上限テスト（cmd path cap is explicit…／default maximum is exactly 2000 paths）で、各テストが約10秒を要する全スイート実行時の負荷フレークと裁定した。根拠：(1) 当該2ファイルを単体実行すると自ツリー・土台ツリー（repo-reffix）の双方で 84/84 合格、(2) 本レーンの差分は Python の6ファイルのみで CMD エンジンに触れていない、(3) 失敗件数が実行ごとに変動する。Python 関係の失敗は両タイムゾーンとも0件。

## 7. 作業中の事故と復旧（記録）

作業中、VM の EPERM 書き込み障害が重なり、コピー操作の連鎖で `js/types/python/engine.js` が 0 バイト化した。土台（repo-reffix の 7c347bd）から復旧した上で、本レーンの engine.js への全編集（pyHash 是正、例外機械、math 定数、属性フォールバック等）を再適用し、再適用後に全バッテリー（ChainMap 17件、ユーザー例外14件、保持回帰83件、新規回帰15件）を再実行して同一の結果を確認した。impl 側5ファイルと collections の是正は無事だったことを個別に確認済み。最終ファイルは 589,989 バイト、node --check 合格、CONV-R5-PYENGINE マーカー13箇所。

## 8. 変更ファイル

- js/types/python/engine.js（F1、F2、F3 の pyHash 是正）
- js/types/python/impl-advanced-collections.js（F3 の ChainMap hash、F4 の pop 文面）
- js/types/python/impl-advanced-types.js（F3 の SimpleNamespace hash）
- js/types/python/impl-advanced-sys.js（F3 の sys.implementation hash）
- js/types/python/impl-advanced-traceback.js（F3 の FrameSummary hash）
- js/types/python/impl-advanced-configparser.js（F3 の SectionProxy hash）
- tests/muse-conv-r5-pyengine.test.js（新規回帰15件）
- docs/audit/CONV-R5-PYENGINE.md（本報告書）

GitHub 書き込みコール数：0件。

**コミット状態：未コミット。** git の loose object 書き込みが EPERM で継続的に失敗し、間隔を空けた再試行（45秒／90秒／120秒）でも解消しなかったため、作業ツリーは完成状態のまま未コミットで残す（変更6ファイル＋新規2ファイルは git status で全て確認済み、engine.js は node --check 合格）。EPERM 解消後に本ツリーでそのままコミットできる状態である。
