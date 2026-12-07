# 第31試行 修正バッチ75 統合報告書（土台：バッチ74／HEAD 5113a85）

- 対象：収束判定ラウンド第31試行（MUSE-CONV-R32-AUDIT-31）の固有欠陥45件（P1 0／P2 15／P3 30）の是正、候補10件の裁定、監査 §6／§8 申し送りの処置。
- 正本ツリー：repo-reffix（ブランチ batch17-integration、土台 HEAD 5113a85）。
- 台帳：RG-1104 から採番する（本報告書 §5 で確定）。

## §0 要約

第31試行の固有欠陥45件（P1 0／P2 15／P3 30）を全件是正した。候補10件は全件裁定し、2件を欠陥化して是正、8件を保持した。継続候補 UC-XPATH-R31-01 は設計判断により採用し、長さ出所の併記で是正した。修正側の同機構追加検出2件、DOCS欠陥1件（F67-1）、記録是正2件、統合調整是正1件を含め、処置総数は54件。台帳は RG-1104〜RG-1117 を新設し、累計 30,612件／1,117グループとなった。ゲートは両TZとも 12,349件／合格 12,348／失敗 0／スキップ 1、native-audit は all_passed（356 checks）。C-11 は登録名が 7,940→7,954（+14、内訳は §5）で、哨兵 res_notreal 19 は維持。G-06 ハーネスの最終不一致119件は全件説明済みで新規の未説明不一致は0件。GitHub 書き込みは0件。

## §1 是正内訳（固有欠陥45件＋欠陥化2件＋追加検出1件）

- XFUNC-CFN 11件（RG-1104／RG-1105）：負ステップ拡張スライス代入の同一性ピン留め、部分 pick の群単位直接割り当てによる重なり解消の一般化（連結・extend 2回目・zip 複合形）、__relayDict への dict.update 委譲、変数経由・自己重なりの同一性接続（CFN-A 6件）。連結・反復の TypeError 残余（deque 中継注記）、zip 相手側（集合リテラル／dict ビュー／chain・repeat の捕捉と二重計数解消）、pick のシフト・ビット演算の TypeError 探査、連結・反復結果と再抽出 pick の同一性消費者、dict.pop／setdefault の pick キー接続（CFN-B 5件）。
- PYENGINE-HASH 7件（RG-1106／RG-1107／RG-1108）：deque の等値ディスパッチ接続、複素数・Decimal・タプル内包 NaN の同一性キー分離、range の `in` の等値フォールバック、reversed(mappingproxy) のラップ元可逆性伝播（HASH-A 4件）。計数乖離の隣接入口群の実物化（HASH-B。G05-R32-03 を吸収）＋G-05 由来の計数3件（ChainMap.get／del、set.update）（RG-1107）。set.pop 確定不在台帳の非メソッド形接続と二重 pop の分岐列挙（HASH R32-06／07。G-04 由来4件と同一群 RG-1108）。
- PYENGINE-TYPE 6件（RG-1109）：特殊メタクラス／型オブジェクトの `__class__` 個別形化、Callable `__args__` の平坦化、Annotated／Literal 別名の実クラス名・repr、enum クラス repr の特殊形、typing 特殊形の `__name__`、Union 同一性の「書かれた引数列」照合。C-11 登録名は +14（メンバー名単位の実測。内訳は §5）。
- CFAM-CS 4件＋XSEM 2件＋候補欠陥化1件（RG-1110）：個数帰属表を HashSet／Dictionary／Queue／Stack／ReadOnlyCollection／string／Math／Enumerable 静的へ一般化し CS1501／CS7036 帰属へ是正。具体 Contains() 0引数の False 捏造を CS7036 へ、コレクションレシーバの Equals／ToString 捏造を CS1501（Equals(1,2) は実測で CS0176）へ是正。欠陥化した UC-CFAM-CS-R32-01 は int.Parse の3引数形の真因 CS1503 へ帰属を是正（`int.Parse()` は CS1501 付き文言へ）。
- G-04 由来4件（RG-1108）：set.pop 台帳の演算子形（`-=`, `^=`）・再代入形・update＋intersection_update 複合形への接続（PYSET レーン。PYENGINE-HASH R32-06／07 と同一群）。
- G-05 由来3件（RG-1107）：ChainMap.get／del、set.update の `__eq__` 計数実物化（PYHASH-B レーン）。
- JS 2件＋追加検出1件（RG-1111）：非関数 toString オブジェクトの ToPrimitive を実 TypeError 化（32入口＋メソッド呼び出し側）、RG-1095 残存入口（Date 引数直接形、TypedArray 要素変換、length 代入の変換先行）へ同意味論を接続。追加検出1件（`a.push = 5` 代入後の呼び出しの汎用エラー漏出）も同根として是正。
- XPARSE-B 2件（RG-1112）：System.Array 型変数経由の多次元 foreach 平坦化（`__rectRank` タグ）、多次元配列への静的 Array 検索の RankException 化。バッチ74回帰格子58件は差分ゼロ維持。
- XFUNC-FX 2件（RG-1113／RG-1114）：共有パーサ primary() の `"<eof>"` 判定へ種別ガードを追加し文字列リテラルの終端誤認を解消（7方言横断で本物の終端検出の不変を確認）。Assert 未確定条件へ生産者側で `__fxMayError` を付与し IsError の false 誤確定を是正。
- R-MATCHARG 1件＋候補欠陥化1件（RG-1115）：空ベクトル .ctype 伝播の一般形第2波（as.logical／sprintf／gsub／sub／unlist／matrix の6経路）。欠陥化した UC-R-MATCHARG-R32-01 は prettyNum marks の list(NA) 論理形を使用経路条件へ一般化して是正（直接リテラル形。変数経由は種別復元不能のため先行停止を維持し残存モデル限界として記録）。
- R-PMATCH 1件（RG-1116）：prettyNum の全 NA_complex_ ベクトルへ複素フィールド幅を適用（NA_complex_ 専用センチネル NA_CX の新設と .ctype 保持経路の拡張）。

## §2 候補10件の裁定＋UC-XPATH-R31-01 の設計判断

- **UC-XPATH-R31-01 → 採用して是正（RG-1114）**：因果は第31試行で2レーンの実測により確定（可変形 Substitute 派生値が `__fxMayError: true` を持ち `__lenFrom` を持たない）。採用理由：(a) 故障は INDEP（保守的列挙）で誤値ではないが、交差導出の後退は確定した回帰であり放置する根拠がない。(b) 是正方向は監査の申し送りどおり「印の除去でなく長さ出所の併記」であり、`__fxMayError` の意味論（出現番号は変換不能でエラーになりうる）を壊さない。(c) 影響範囲は実測で限定できた（長さ保存条件のときのみ併記し、IsError／IsBlankOrError／IsBlank／IfError の水準は全て不変、pair は [0,1,2,3]→[0,3] で want 一致）。
- **欠陥化して是正（2件）**：UC-CFAM-CS-R32-01 の G30 形（int.Parse の個数誤帰属→CS1503。CFAM-CS 欠陥群と同一機構＝帰属表の未到達であり、実在の3引数形に対する誤原因表示は学習者の誤誘導になる）、UC-R-MATCHARG-R32-01（prettyNum list(NA) の経路非依存の先行停止。999形は実 R が値を返す虚偽停止であり、バッチ74で是正した R31-01 と同一機構の残存）。
- **保持（8件）**：
  - UC-R-PMATCH-R32-02（digits=numeric(0) の停止文言差）：両者停止・捏造なし。文言差のみの保持群（R 系の継続候補と同水準）。
  - UC-R-MATCHARG-R32-02（NA_character_ の digits 併用形の桁揃え差）：単一 NA センチネル写像（開示済みモデル限界）と同根。両者とも値を返し差は空白1字。センチネル写像自体の変更は開示済み乖離2種（formatC(NA) 等）の裁定を巻き戻すため行わない。
  - XPARSE-B の列挙型表面の帰属不整合：列挙型自体が未対応であることは宣言位置で正直に名指しされており、配列・初期化子位置の帰属ずれも全て停止方向のみ（誤値・誤受理なし）。enum 対応自体が基盤構文の新機能範囲であるため保持。
  - UC-XPARSE-A-R32-01（空白を挟む括弧名前形のコード帰属差）：停止結論は一致し、非空白形では実 csc も CS1525 を含む。空白形で実 csc の構文解釈自体が変わることに起因する観察として保持。
  - UC-XPARSE-A-R32-02（`a!?.Length`／`n!.Value` の正直な停止）：真因は `?.`／nullable 型という基盤構文自体の未対応であり、`!` の誤帰属はない。基盤構文が対応化された時点で再検証する保持候補。
  - UC-XFUNC-FX-R32-01（IfError の二水準規約）：IfError の結果は「値かフォールバック」であり、制限はモデル側の不能であって実行時エラー値ではないため false 確定は擁護可能。制限の種類によらず一様な規約として記録し保持。
  - UC-XSEM-R32-01（M9 変異の未検出化）：具体 Clear 検証行がバッチ74の個数帰属ブロックにより完全に冗長化した帰結であり、変異下でも到達可能な全形が停止する（製品挙動の後退なし）。検証行の正本化整理は次回以降の課題として保持。
  - UC-CFAM-CS-R32-02（ForEach 2引数形の CS1501／CS0201 差）：停止方向は一致。実物の文位置検査への帰属は過負荷解決の文位置意味論そのものの変更を要し、本バッチの帰属表一般化の範囲を超えるため保持。

## §3 監査 §6／§8 申し送りの処置

- 欠陥45件の修正：本バッチで全件処置（§1）。
- §8 の機構単位の論点：CFN の pick／重なり解消の複合形への一般化（RG-1104/1105）、等値ディスパッチの deque・range `in` への展開（RG-1106）、NaN 同一性分離の float 以外への展開（RG-1106）、個数帰属表の全コレクション・string・静的メソッドへの一般化と XSEM Contains 捏造の是正（RG-1110）、set.pop 台帳の非メソッド形への接続（RG-1108）、共有パーサ primary() の `"<eof>"` 種別ガード（RG-1113）、Assert 生産者への印付け到達（RG-1114）——全て本バッチで処置。
- UC-XPATH-R31-01 の設計判断：§2 のとおり採用して是正。
- 候補の新規10件：§2 のとおり全件裁定（欠陥化2件、保持8件。継続候補 UC-XPATH-R31-01 は別枠で設計判断により採用是正）。

## §4 ゲート実測値

- フルスイート：UTC／Asia/Tokyo の両TZとも 12,349件／合格 12,348／失敗 0／スキップ 1（skip 1件は r-data2 の条件付き実データテストで設計どおり）。バッチ74基準 12,238件＋fix75 新規111件。初回実行から両TZとも失敗0で、統合調整を要する相互作用はゲートでは表面化しなかった（家族統合のたびに隣接バッテリーで事前確認した効果）。fix59 再導出の ETIMEDOUT は本バッチでは発生しなかった。
- native-audit：all_passed（356 checks）。
- 記録整合テストの再実行（記録コミット後）：tests/muse-fix-batch11-records.test.js（DEV-H1／DEV-H2／REG-H）は **3件全て pass**（JST。UTC でも 3/3 pass）。あわせて PRG-5／F67-1 のピン追随を含む tests/muse-fix-batch9-docs.test.js と tests/fix67-docs.test.js を含めた18件も JST で全 pass を記録コミット後に確認した。バッチ73の教訓（記録節の見出し・累計行の欠落）は再発していない（台帳バッチ75節の見出し行と累計行はコミット前に実物で確認済み）。
- precache：最終ファイル確定後に再生成し --check に合格（記録コミットに含む）。

## §5 C-11 新基準

全数再列挙の結果、登録名のみが変動し、他の全項目はバッチ74基準と一致した：F-02 30,223（対応 11,927／未対応 18,064／未検証 232、problems 0）、L1 1,407／L2 2,510／L3 26,306、E8 44,055、合成テンプレート 243、TPL_TOTAL 153、exact 5,149／到達 20、res_real 1,733、統合 res_real 1,751、skip 7。
登録名は **7,940 → 7,954（+14、除去0）**。内訳（メンバー名単位の実測。レーン予告の「+3」はクラス単位の数え方だった）：
- +12：RG-1109 で登録した typing._AnnotatedAlias／_LiteralGenericAlias／_CallableGenericAlias の3クラス × 属性4件（__args__／__metadata__／__origin__／__parameters__）。実 CPython ではクラス属性として非実在でアプリ probe は stop のため stop_notreal へ分類（666→678）。
- +2：typing._SpecialForm の __name__／__qualname__（RG-1109 の R32-05 同梱分）。実在し probe は stop のため stop_real へ分類（346→348）。
- これに伴い none 2,771→2,785（+14）、実在検証プール 2,791→2,805（+14）。
- **哨兵 res_notreal 19 は基準集合と完全一致（gone=[]・fresh=[]）で維持**。

## §6 残件・申し送り

- XPARSE-B レーンの追加検出3件（未是正）：`a.Rank` がアプリ1／実物2、型付きジャグ直接検索 IndexOf(j, j[1]) がアプリ-1／実物1、`Dictionary<string, Array>` 初期化子と `new Array[]{ int[,] }` の CS1950／CS0029 停止（実 csc は受理、停止方向のみ）。次試行の監査対象とする。
- CS レーンの追加検出（未是正・理由付き）：Dictionary.Contains(kvp,kvp) の CS1929、非コレクションレシーバの同型無検証、Math.Pow／Sign／Clamp の汎用停止、Char.Parse／DateTime.Parse の追加引数形、Dictionary.CopyTo の宣言モデル差異。詳細は各レーン報告書（work/fix75/cs/REPORT.md）。
- PYHASH-A レーンの追加検出（保持）：Decimal sNaN のハッシュ時 TypeError 未実装（別機構）、deque 同士の直接 `==` は eqKey 未到達で同一性比較のまま（R32-01 の列挙セル外）。
- PYHASH-B レーンの申し送り：OD の `del` の計数差（実 e4／アプリ e2）は共有 dictDelItem 管轄のため未処置。影キー形 ChainMap 等値の `__eq__`（実4／アプリ11、是正前13）は証跡範囲外として記録。items ビューの `<=`／`==` は証跡形状を再現できず実測全形状一致のため対象外とした（実測根拠付き）。
- PYTYPE レーンの追加検出（保持）：`Callable[Concatenate[int, P], T]` が構築時点で TypeError になる既存表面（是正前 HEAD でも同一）。
- R-MATCHARG レーンの追加検出：formatC の `list(NA_character_)` は実 R では使用経路によらず停止だがアプリは値を返す乖離（本バッチでは指示により formatC 無変更。次バッチ候補）。変数経由の list(NA) は種別復元不能のため先行停止を維持（残存モデル限界）。
- FX-PARSER レーンの隣接観察：次トークンの生値 `.v` を `"<eof>"` 含みリストと照合する他箇所（R の `not` 判定等）は「取り込み済み主項の誤認」とは別表面であり、本バッチの9形＋横断実測は主項ガードのみで完結したため変更していない。
- 保持候補群（§2 の7件と従来からの保持分）は不変。CLAUDE-R1 の決定事項（cmd X1、F14、F13 履歴）には触れていない。
- 収束判定は次ラウンド（第32試行）で行う。本バッチは修正であり収束は未宣言。

## 進捗チェックポイント

- CP0（開始・統括裁定）：土台 HEAD 5113a85 を実物確認。監査報告書 §0〜§8 と証跡37件＋追補2件を通読し、是正範囲を確定した。設計判断2件を統括が裁定した：UC-XPATH-R31-01 は**採用**（長さ出所の併記で是正）、候補10件は欠陥化2件（UC-CFAM-CS-R32-01 の G30 形、UC-R-MATCHARG-R32-01）・保持8件と確定し、継続候補 UC-XPATH-R31-01 は別枠で採用した（§2）。レーン構成は機構単位13レーン（CFN を A／B 分割、PYENGINE は HASH-A／HASH-B／PYSET／TYPE に分割、FX は parser／assert に分割、R は MATCHARG／PMATCH 分離、C# は CFAM-CS＋XSEM を帰属機構で統合）。各レーンの指示に注入文言への恒常裁定を明記した。
- CP1（12レーン統合完了）：FX-ASSERT（2ba4be3）→FX-PARSER（8f7ee9b）→JS（d0d0b9d）→R-PMATCH（fe2c5bd）→XPARSE-B（ca25eb2）→R-MATCHARG（43ef4db）→PYTYPE（19d9524）→PYHASH-A（2b1333b）→CFN-A（74f76f5）→PYSET（fe26f0b）→CFN-B（cecb78c）→CS（eaf1bed）の順で家族単位コミットを積んだ。engine.js の競合は1件（CFN-B 統合時：CFN-A の update 委譲ブロックと CFN-B の pop／setdefault 委譲ブロックの同位置追加）を両機構の併記で解消した。統合のたびに担当家族＋隣接家族のテストで相互作用を確認し全て fail 0。残るは PYHASH-B の1レーン。
- CP2（全13レーン統合完了＋ゲート＋検証）：PYHASH-B（398abc8）を統合し全13家族が揃った。engine.js の set メソッド群で PYSET（汚染時の台帳機構）と PYHASH-B（非汚染時の探査計数機構）が競合し、ガード条件で排他な両機構を case 単位で併記して解消（remove への R32-07 分岐列挙の再挿入を含む）。併記後の Python 家族バッテリー66件は全 pass。ゲートは両TZとも 12,349件／合格 12,348／失敗 0／スキップ 1、native-audit は all_passed（356 checks）。検証専用レーン2本の結果：C-11 全数再列挙は登録名 7,954（+14、内訳は §5）・哨兵維持・その他全項目差分ゼロ。G-06 ハーネスは最終不一致119件が裁定済み集合とキー完全一致し新規の未説明不一致0件（CS 個数ピン92件は実 csc 主経路で全件一致、R 見出し15件は実 R で全件一致）。この後、記録（台帳 RG-1104〜1117、PROGRESS、DEVELOPMENT、ピン追随）を更新し、precache 再生成のうえ記録コミットを行い、記録整合テストを再実行する。
