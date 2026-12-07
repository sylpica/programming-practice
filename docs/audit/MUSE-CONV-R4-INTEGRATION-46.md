# 統合報告書：修正バッチ46（収束判定ラウンド第3試行の統合）

土台：2500b18（修正バッチ45）。対象：収束判定ラウンド第3試行の10レーン
（各レーンは土台のコピーで作業し、報告書 docs/audit/CONV-R4-<LANE>.md と
1コミットを作成）。本バッチは新規の実質欠陥が5レーンにあり、BROWSER
レーンは基盤崩壊で部分完了（モード不変性が未決着）のため、収束とは
判定しない（試行3）。統合ビルドを対象に第4試行を行う。

## 1. cherry-pick 結果

SMALL 0554350 → 910194c、STORAGE 1de07fa → 2e71f34、R-JS 27b3b61 →
d09842c、DOCS d0dd546 → a557491、CFAM e4ea1da → 55f054e、BROWSER
c0881b7 → be61bb4、CATALOG 533aeb8 → 61caa1e、VBA-IJ 484ba4f →
36fbc70、PY-ENGINE 39a64c7 → b71ccf6、PY-REF 9a77cdb → 735a2cd
（適用順）。DOCS／BROWSER／CATALOG は報告書のみのレーン。

競合は1箇所のみ：js/types/python/engine.js の mappingPairsOf。
PY-ENGINE（39a64c7）は委譲のために署名を (v, env, line) とし、PY-REF
（9a77cdb）はユーザー定義マッピングプロトコルの実装のために署名を
(v, line, env) として同関数を拡張していた。**解決：PY-REF の順序
（値・行・環境）へ統一**した。根拠：(1) PY-REF 側は関数の定義側であり、
その6ハンク（署名と裁定コメント、ChainMap 再帰、dict リテラルの展開、
f(**...)、dict()、update の各呼び出し）が全て (line, env) で一貫して
いた。(2) PY-ENGINE の意図（ChainMap の __getitem__ 解決を dict()／
{**...}／f(**...)／dict.update の4経路へ効かせる）は、関数本体に
自動マージで残った解決ブロックが `this.stdlibCtx(env, line)` を引数名で
参照する形になっており、順序統一後もそのまま意図どおりに効く。
(3) PY-REF 側の update 再構成はペアを1回だけ計算する形で、PY-ENGINE
側の2回呼び出しを包含する。検証：署名が `mappingPairsOf(v, line, env)`
であること、呼び出し側7箇所（再帰・dict リテラル・f(**)・dict()・
frozendict・update を含む）が全て (line, env) であること、`node --check`
合格、js/ 内に他の呼び出し側がないこと、Python 系テスト5ファイル
82件（収束R4 PY-ENGINE 18件・同 PY-REF 8件・収束R3 PY-ENGINE／
PY-REF・統合45の16件を含む）の全合格を統合ツリーで確認した。
推測で片側を捨てた箇所はない。

レーン側の特記事項：CFAM レーンは担当の完了報告が届かなかったため、
統合側（親）が差分全件・新規テスト58件（conv-r4-cfam 14件＋
adv-b5-csharp）・実 dotnet ファズハーネス（/tmp/csfuzz）を直接検証し、
報告書 docs/audit/CONV-R4-CFAM.md を補完した（その旨を報告書に明記）。
DOCS／CFAM／BROWSER／VBA-IJ の4レーンは EPERM 発生期間にコミット
できず、解消後に統合側が一括でコミットした。

## 2. 統合裁定 (A)(B)

### (A) os.path.sep／extsep／altsep のカタログ未宣言 — 項目を追加して是正

PY-REF レーンの申し送り。実 CPython 3.12.3（Linux）の実測：
os.sep='/'、os.extsep='.'、os.altsep=None で、os.path 側も同値
（os.path.sep='/'、os.path.extsep='.'、os.path.altsep=None）。
アプリの是正前は `os.path.sep` が「モジュール「os.path」には属性
「sep」はありません」の AttributeError で、実在する定数が不在と
される虚偽の不在だった（os 側の同名定数は対応で宣言済み）。
処置：(1) カタログ js/types/python/reference-advanced-u-os.js に
os.path.altsep／extsep／sep の3件を対応で追加した（説明・注意書きは
os 側の同名項目と同文体。値はモデルプラットフォームの実測値に固定
する旨の開示 caution つき。挿入位置はアルファベット順）。
(2) 実装側 js/types/python/impl-advanced-os.js の os.path モジュール
data に sep: '/'、extsep: '.'、altsep: NONE を登録した（os 側の
OS_DATA と同値）。検証：属性アクセス・from-import・os 側との同値
比較が全て実測どおり返ること、合成で problems 0 であることを確認
した。件数への影響は §4。

### (B) ChainMap の既存観察3件 — 実測で裁定し、実装できるものは実装

PY-ENGINE レーンの申し送り3件。いずれも実 CPython 3.12.3 で先に
実測し（collections のソースも読んだ）、アプリの是正前挙動と突き
合わせて裁定した。対象は js/types/python/impl-advanced-collections.js
の ChainMapDef。

(1) **pop／setdefault の未実装（虚偽の不在）→ 実装した**。
実物の意味論：pop は maps[0] だけが対象で、`maps[0].pop(key)` の
KeyError を `KeyError: 'Key not found in the first mapping: {key!r}'`
に替えて送出する。既定値があればそれを返す。defaultdict が先頭でも
pop は __missing__ を発火させない。入れ子の ChainMap が先頭なら
その pop を再帰適用する。setdefault は ChainMap 自身には無く
MutableMapping.setdefault で、`self[key]`（__getitem__ 意味論）を
試し、KeyError のときだけ `self[key] = default`（maps[0] への代入）
を行う。実測例：ChainMap(Counter('ab'), {'c':3}).setdefault('c', 9)
→ 0（Counter の __missing__。書き込まない）、同 'z' → 0、
defaultdict(int) が先頭で後方に 'b' がある場合 → 0 かつ部品の
defaultdict 自身に ('b', 0) が挿入される。アプリは是正前、両者とも
「ChainMap オブジェクトには属性「pop」がありません」の虚偽の
AttributeError だった。実装は実物の構造どおり（pop は chainMapPop
ヘルパー、setdefault は chainGetitemLookup の試行＋maps[0] への
dictSet）とし、全実測ケースでアプリと実機が一致することを確認した
（mappingproxy が先頭の場合は実物どおり AttributeError）。

(2) **ChainMap == dict の不一致（無言の誤値）→ __eq__ を実装した**。
実物の ChainMap.__eq__ は collections.abc.Mapping.__eq__ で
`dict(self) == dict(other)`（other が Mapping でなければ
NotImplemented）。dict(self) は keys()＋__getitem__ の解決値であり、
部品の __missing__ まで効く：ChainMap(Counter('ab'), {'c':3}) ==
{'a':1,'b':1,'c':0} は True、ChainMap(defaultdict(int, {'a':1}),
{'b':2}) == {'a':1,'b':2} は False（dict 化で 'b' が 0 に解決
されるため）で、== {'a':1,'b':0} は True。アプリは是正前、eq が
無く無言で False を返していた（実機 True のケースを含む）。
実装上の要点：def.eq はエンジンの静的 ctx（nativeStaticCtx。call が
未確定値を返す設計）で呼ばれるため、chainMergedPairs 経由の解決
では defaultdict の factory 呼び出しが未確定になり、実機で確定
できるケースまで False に落ちる。これを避けるため eq 専用の解決
経路（chainEqResolvedPairs）を設けた：格納値と Counter の 0 は
そのまま解決し、defaultdict の factory が組み込み型（int／float／
bool／str／list／tuple／dict／set。零値が確定し本モジュールで構築
できるもの）の場合は零値で解決して実物どおり部品へ挿入まで行い、
それ以外の factory（ユーザー関数・ラムダ・ネイティブクラス等）は
静的 ctx では確定できないため eq 全体を棄権（null＝NotImplemented
相当）にして、モデルの未確定等価の規約（同一性で False）に落と
す。なおラムダはラムダ自体が本エンジンの名指し停止のため、この
棄権経路には到達しない。検証：両方向の ==、!=、ChainMap 同士、
mappingproxy との比較、非マッピングとの比較、eq の dict 化に伴う
defaultdict への挿入の副作用まで、全実測ケースで一致した。

(3) **等価・abcビュー・SimpleNamespace の保存値意味論 → 乖離なしと
裁定**。実測：SimpleNamespace の等価はアプリと実機で一致
（True／False／False）。ChainMap のビュー（keys／values／items）は
本アプリ全体の「ビュー＝list」模型であり、PY-ENGINE 是正後の
values／items は解決値で実機と一致する。mappingproxy は __missing__
を持たないため格納値意味論が正しい。よって本観察は「保存値で正」
として閉じ、(1)(2) の解決値意味論と矛盾しない。

**新規観察（本バッチでは変更しない）**：ChainMap のハッシュが
未実装で、実 CPython では TypeError（unhashable type: 'ChainMap'）
になるところ、アプリは「実行時に決まる：ハッシュ値」（未確定）を
返し、辞書キーにも使えてしまう。裁定(B) の対象3件には含まれない
ため本バッチでは変更せず、第4試行の PY-ENGINE レーンの裁定事項
として台帳（RG-752）に記録する。

裁定(A)(B) の回帰テストは tests/muse-conv-r4-integration46.test.js
（13件。新規）。期待値は全て実 CPython 3.12.3 の先行実測。

## 3. レーン由来のピン追随

- 裁定(A) に伴う件数ピン：tests/muse-exp3-integration40.test.js と
  tests/muse-exp3-y4.test.js の Python 総数 11,119→11,122、対応
  4,926→4,929（未対応 5,993／未検証 200 は不変）を実測で追随させ、
  理由をコメントに追記した。あわせて u 群ファイルの収載総数を数える
  tests/muse-adv-b7-u.test.js のピン（u-os 596→599、総数 4,899→
  4,902）も実測で追随させた（初回の全テスト実行で検出した追随漏れ。
  追加3件は対応項目で、正規形の検査は対応側の8キー形で合格する）。
  同じく初回実行で検出した2件：tests/fix-python-flow.test.js の
  高度カタログ収載総数のピン（10,904→10,907）を実測で追随させ、
  muse-adv-b7-u の backlog 全件照合は、生成スナップショットに
  含まれない裁定追加3件を名前明示で母集団から分離し、算術
  （スナップショット 4,899＋追加 3＝収載総数 4,902）を固定する形に
  した（スナップショット由来の全項目への照合内容は不変）。
  README.md の合成件数も 30,171→30,174 へ更新した。
- CFAM レーンのピン是正1件（adv-b5-csharp の "{0:P0}" の期待値
  "25 %"→"25%"）は実 .NET（ja-JP）の証拠つきで、レーン側で完了
  済みのものをそのまま取り込んだ。
- PRG-5 ピン（tests/muse-fix-batch9-docs.test.js）を修正バッチ
  45→46 へ追随させた（数値列は基礎側の実測と一致）。

## 4. F-02 前後

統合後にアプリ自身の方法（loadAdvanced＋mergeCatalog＋countByStatus、
全17種別）で独立再導出した。

| | 総数 | 対応 | 未対応 | 未検証 |
|---|---|---|---|---|
| バッチ45（2500b18） | 30,171 | 11,890 | 18,049 | 232 |
| バッチ46（本統合） | 30,174 | 11,893 | 18,049 | 232 |

差分の内訳は裁定(A) の os.path 定数3件の追加（総数 +3／対応 +3）
のみで、全て説明できる。Python は 11,119→11,122（対応 4,926→
4,929／未対応 5,993／未検証 200）。裁定(B) はカタログ項目を持た
ない実装側の是正であり件数は動かしていない。全種別で合成の
problems は 0。

## 5. ゲート結果

全記録編集の完了後に実施した（結果は batch46-utc2.log／
batch46-jst.log／native-audit 出力で裏付け）。

- precache：`node scripts/precache.mjs` で再生成し `--check` 合格。
- 全テスト（npm test）：UTC・JST の両環境とも **8,545件・pass
  8,544・fail 0・skip 1**（skip は既知の RG-684 の1件のみ）。
  初回の UTC 実行では裁定(A) の追随漏れピン3件（muse-adv-b7-u の
  ファイル別件数、fix-python-flow の収載総数、同 backlog 照合の
  母集団）を検出し、実測で追随させてから両環境で再実行して上記の
  全通過を得た。壁時計系の失敗は出なかった。
- native-audit：`python3 tests/native-audit.py`（dotnet を PATH に
  追加し標準入力を閉じて実行）で **all_passed: true**（356 checks、
  C# 実機実行 59/59）。
- CFAM の実 dotnet スポットチェック（第3試行で環境障害のため
  持ち越されていたもの）：ja-JP で (0.125).ToString("F2")="0.12"、
  (2.5).ToString("F0")="2"、(3.5).ToString("F0")="4"、
  (3.14159).ToString("F")="3.142"、(0.25).ToString("P0")="25%"、
  Math.PI.ToString("G5")="3.1416"、(123456).ToString("G3")=
  "1.23E+05"、(255).ToString("x")="ff"、(0.1).ToString("G17")=
  "0.10000000000000001" の9件全てがレーンの主張どおり一致した。

## 6. 残余・未確認（隠さず列挙）

- BROWSER レーンの未実施角度（全画面マトリクス本体、F10 再測定、
  設定の深掘り）と、モード不変性の決着対照（機構は特定済みだが
  低負荷の対照窓が成立せず未決着）は第4試行へ申し送る。脚本は
  work/conv-r4-evidence/ に残置。
- ChainMap のハッシュ未実装（§2 の新規観察）は第4試行の裁定事項。
- SMALL レーンの観察2件（括弧内並置の汎用文面＝M-01 家族、括弧前
  スペースのメンバー呼び出しの名指し停止解決）は欠陥としない。
- R-JS レーンの文言・警告のみの残差（df[[drop=FALSE]] の文面、
  [[ 途中キーの文面、df [ の drop 警告）は値・成否が実物と一致
  するため残置する。
- PY-REF の dict() 外側の境界（Mapping ABC のサブクラス化、
  dict サブクラスのコンストラクタ引数、type() の同一性模型）は
  名指し停止／宣言済み模型として残置する。
- 利用者判断事項（X1／F13／F14／F10a）には触れていない。
  RG-645 は再開していない。AHK BlockInput は据え置き。
