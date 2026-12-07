# CONV-R8-XPATH — 収束判定ラウンド第7試行 横断レーン XPATH（パス列挙と条件判定）報告書

- 土台：4f2e237（修正バッチ49 統合済みツリー）
- 担当範囲：パス列挙と条件判定。パス上限ちょうど2,000＋通知＋重複なしの全型実測、未確定条件の停止文面（汎用文面の漏出ゼロ）、第6試行で是正した prompt 相関家族の兄弟探し、PracticeError の単一定義の保持確認、静的診断と実行時パスの帰属正確性。
- 進め方：角度カタログの全角度を最初から新鮮に実施（保持確認だけにしない）。欠陥は再現ケースで実証してから自ツリー内で修正し、回帰テストを追加した。

## 判定：新規の実質的欠陥 2 件（XPATH-R8-1、XPATH-R8-2）を発見し、自ツリーで是正した。したがって本試行は収束判定には使えない（未収束）

いずれも第6試行の欠陥 XPATH-R7-1（固定 id の未確定値による虚偽相関）と同根の一般形であり、R7-1 の是正が UI.Vision の prompt 1表面にとどまっていたことの兄弟表面である。

## 欠陥 XPATH-R8-1：固定 id の素の派生未確定値が広範に虚偽相関し、実現可能なパスが列挙から消えていた

### 根

`js/core/contract.js` の `unknown(source)` は `id = source` を既定とする。条件精緻化（`js/core/conditions.js` の refineCondition）は未確定値を id で原子として同一視するため、**同じ source 文字列で作られた独立な派生結果は同一原子として扱われる**。出来事源（prompt・ReadLine 等）は第6試行までに `api.freshUnknown`（発生順 id）へ移行済みだったが、純粋な派生結果（条件演算子の結果、添字参照、文字列・数値関数の戻り値、Parse 結果など）の生成箇所に素の `unknown(source)` が多数残っており、2回の独立な評価が相関して片側の組み合わせのパスが消えていた。

### 是正前（実証済み・全て2分岐×2のプローブで期待 {0,1,2,3} のところ {0,3} の2パスに潰れた）

| 表面 | プローブ |
|---|---|
| JavaScript 条件演算子の結果 ×2 | {0,3} |
| JavaScript `o[k1]`/`o[k2]` 添字参照 ×2 | {0,3} |
| JavaScript Math.random ×2（基本エンジン側の素の生成） | {0,3} |
| AutoHotkey 高度 Random ×2（a.id === b.id === "Randomの結果"） | {0,3} |
| AutoHotkey 高度 StrLen(InputBox) ×2 | {0,3} |
| C++ 条件演算子 ×2 | {0,3} |
| C# 条件演算子 ×2（int.Parse 経由、a.id === b.id === "未確定の文字列の Parse"） | {0,3} |
| R 添字由来・c() 由来の値 ×2 | {0,3} |
| Power Apps Rand ×2（a.id === b.id） | 2パス、x∈{0,3} |
| Power Apps Now() = Now() | **恒真に捏造**（x=1 が決定的に返った） |

### 是正の原則

派生値の同一性はオペランドの同一性の関数とする（コードベース自身の既存慣行：script.js のメンバー参照 `x.id + "." + name`、JS の join `"join:" + u.id`、convertedUnknown、propagateUnknown と同型）。出来事源（乱数・時計読み取り・利用者応答・メモリ確保）は発生ごとに新しい値になるため `api.freshUnknown` とし、純粋な派生は新規ヘルパー `derivedUnknown(source, ...operands)`（`js/core/script.js` に新設・export）でオペランド同一性から id を導く。オペランド同一性は同じく新設の `valueIdentity(v)`（未確定値→ op 木の JSON／id、文字列→長さ＋先頭末尾フィンガープリント、オブジェクト→ WeakMap 同一性、その他→ 値文字列）で測る。**評価ごとのカウンタ発番は派生には使わない**（同じオペランドに対する同じ派生の再評価まで独立化すると過剰列挙になるため。是正後も「同じ三項演算子を2回評価」は2パス {0,3} のままであることを回帰テストで固定）。

### 是正箇所（12ファイル）

- `js/core/script.js`：valueIdentity／derivedUnknown を新設。素の生成8箇所（連結ガード、三項・if 式の結果、添字、論理代入、スプレッド、delete ×2、分割代入）を derivedUnknown 化。baseBinary は op 保持形（JSON にオペランド id を含む）につき健全として据え置き。
- `js/types/javascript/index.js`：methodValueUnknown を（対象，キー）由来に。typeof、実行時プロパティ、添字参照（通常・グローバルオブジェクト経由）、String() 過長、parseInt、JSON 文字列化の未確定入力系、join 過長、Math.abs/floor/round の引数由来を derivedUnknown 化。名前キー形のグローバルオブジェクト値・convertedUnknown・join の既存のオペランド由来 id は健全として据え置き。
- `js/types/javascript/advanced-engine.js`：Math.random／Date()／Date.now() を freshUnknown 化（出来事源）。Reflect.get、memberUnknown の各呼び出し（padStart/padEnd、repeat、Map・Set 系、未確定レシーバのディスパッチ）、guardStringLength を derivedUnknown 化。
- `js/core/c-family.js`：binaryOpVal 過長、文字列イテレータ、cppGetValue、要素読み5箇所、三項演算子、単項マイナス、std::string 初期化リスト、テンプレートリテラル系（文字列メソッド・ライブラリ戻り値・未確定オブジェクトへのメンバー呼び出し×2・任意／ペアのメンバー読み・C# メンバー読み・単項演算・TryParse 64bit 結果）を derivedUnknown 化。モデル状態 `input:`・cin 単例・名前付き64bit境界定数・getline 結果（明示 id "getline-result"）・キャスト系（id 由来済み）は健全として据え置き。
- `js/types/csharp/advanced-engine.js`：handleAdvancedCall の H 構築で `unknown: (source) => derivedUnknown(source, ...values)` とし、配下の全 H.unknown 生成（約80箇所）を引数値由来に一括是正。ラムダ呼び出し結果、未確定レシーバのディスパッチ、GroupBy／ToLookup のキー由来も derivedUnknown 化。単独 export 群（advancedIndexRead 等）は H.unknown を呼ばないことを確認済み。
- `js/types/powerapps/semantics-advanced.js`：Rand／RandBetween／Shuffle／Now／Today／UTCNow／UTCToday／GUID()（引数なし）／Confirm を freshUnknown 化（出来事源）。IsToday／IsUTCToday を引数由来に。**TimeZoneOffset は端末定数（同一セッションで同一値）であり相関した同一性が正しいため素のまま据え置き**。
- `js/types/powerapps/index.js`：コントロールの Default 未確定値にコントロール単位の id を付与（異なる2コントロールの Default が相関しないように）。
- `js/types/autohotkey/semantics-advanced.js`：素の生成 約37箇所を全て derivedUnknown 化（needKnown 補助、Mod、Ord／StrLen／StrLower／StrUpper／StrTitle、SubStr／InStr／StrReplace／StrSplit／StrCompare／VerCompare、Sort、SplitPath、Format、Type／IsObject／HasBase、HasProp 系、RegEx 系ほか）。Random／Sort（Random オプション）／FormatTime（タイムスタンプ省略時＝現在時刻）を freshUnknown 化。Buffer.Ptr は確保ごとのアドレスとして freshUnknown、StrPtr は引数由来。
- `js/types/autohotkey/index.js`：添字読み、連結過長、Send ウィジェット文面、MsgBox ボタン（呼び出しごとの利用者選択＝出来事として freshUnknown）を是正。**新規定数 AHK_BUILTIN_VOLATILE（26名：A_DD〜A_YYYY の日付時刻・経過時間系組込み変数）**：組込み変数の読み取り箇所で揮発性名は freshUnknown、静的な名は従来どおり名前キーの unknown を返す。
- `js/types/r/index.js`：論理演算結果、添字、list、高度組込み伝播、基本呼び出し伝播、c()、sum、seq の8箇所を derivedUnknown 化。
- `js/types/powershell/engine.js`：text() の配列展開・過長文字列、過長配列、連結過長、展開過長、null 条件メンバー／メソッド、三項演算子（条件値と分岐 AST の同一性から導出。AST ノードは WeakMap 同一性により、ループ内再評価では一貫し、異なる三項演算子は独立）を derivedUnknown 化。op 保持形・capUnknownId のオペランド由来・プロパティの v.id 由来・$HOME（明示 id "ps:home"、セッション定数）は健全として据え置き。
- 擬似言語は XPATH-R8-2 として別記。

### 是正後（全プローブ再実行で確認）

JS 三項／添字／Math.random、C++ 三項、C# 三項（Parse id が引数由来で相異）、R 添字／c()、AHK Random／StrLen(InputBox)／A_TickCount はいずれも **4パス {0,1,2,3}**。Power Apps Rand ×2 は4パス、Now() = Now() は名称つき停止（「複数の未確定値・非線形式を組み合わせた比較は未対応です」）となり捏造が消えた。一貫性側も保持：同じ三項演算子・同じ添字式の再評価は2パス {0,3}、AHK の静的組込み変数 A_ScriptName の a = b は1パス x=1、揮発性の A_Now の a = b は名称つき停止（捏造なし）。

## 欠陥 XPATH-R8-2：擬似言語エンジンに条件精緻化が存在せず、自己矛盾するパスを列挙していた

### 根と実証

`js/types/pseudo/engine.js` の branchOnCondition は未確定条件を無条件に真・偽へ割り、仮定の記録（domains）を一切持たなかった。実証（是正前）：同じ条件 `if (p > 10)` を2回書くと4パスが生成され、同一パス内に「真と仮定」と「偽と仮定」が同じ条件文に対して並んだ。逐次矛盾（p>10 の後に p<5）では到達不可能な x=3 が列挙され、複合条件 `p > 10 and p < 5` でも「真と仮定」して x=3 を返すパスが残った。C-01／C-02／N-01 違反。

加えて擬似の未確定値（makeUnknown）は id を一切持たず、共有基盤の原子同一視が効かない構造だった。

### 是正

1. makeUnknown に生成ごとの一意な id（"pseudo:N"）を付与。引数の未確定値は束縛時に1回だけ生成されセルに保持されるため、再読み出しでも同一原子として安定する。配列長由来の2箇所（要素数・行列数）はオペランド由来の id を明示した。
2. 状態に domains を保持（newState で初期化、cloneState で structuredClone）。
3. branchOnCondition で共有基盤 refineCondition を接続。条件木の glyph を読み替える toCoreCondition（≠→!=、≦→<=、≧→>=、×→*）。**÷ は整数では切り捨て除算であり、実数除算として線形化すると実現可能なパスを落としうるため読み替えず述語照合に委ねる**（安全側）。選言的な代替 domains は共有基盤（script.js の choose）と同じくリストのまま1状態が保持する（代替ごとに状態を割ると見た目が同一の重複パスが並ぶため。初期実装で実際に3重複パスを観測し是正した）。
4. refineCondition が扱えない形（未確定値どうしの比較、÷ を含む式など、例外になる形状）では、条件木の構造キー（condKey：op ノードの生成 id を除き、葉の id と演算子だけで構成）を持つ代理原子で述語照合へ切り替え、少なくとも同じ条件の再評価の一貫性を保つ。それも失敗する場合は従来どおり無条件分岐へ倒す（捏造はしない）。

### 是正後（JS 共有基盤の基準挙動と完全一致）

| ケース | 是正前 | 是正後 | JS 基準 |
|---|---|---|---|
| 同じ条件 ×2 | 4パス（自己矛盾ナレーション） | 2パス {0,3} | 2パス |
| 逐次矛盾 p>10 → p<5 | 4パス（x=3 含む） | 3パス {0,1,2} | 3パス {0,1,2} |
| 複合矛盾 p>10 and p<5 | 真側が残る | 1パス {0} | 1パス |
| 入れ子矛盾 | x=3 のパスあり | 2パス（いずれも x=0） | ― |
| 独立な2引数 | 4パス | 4パス {0,1,2,3}（過剰剪定なし） | 4パス |
| 否定の再評価 not (p > 10) | ― | 2パス {1,2} | ― |
| ÷ を含む条件 ×2 | 4パス | 2パス {0,3}（構造照合） | ― |
| while（未確定条件） | ― | 2パスで正常終了（UNKNOWN_LOOP_CAP 保持） | ― |

再実行の状態漏れなし（同一プログラムの2回実行で可視挙動が完全一致、C-14）。

## C-01：パス上限 2,000 の全種別実測（本試行の分）

- 既存スイート再実行で確認：conv-r7-xpath の上限実測（R／PS／C++／C#／C 高度／AHK／PAD／Power Apps／擬似／UI.Vision がちょうど2,000＋告知、Python／ImageJ は時間予算先行の構造確認、WDL 決定性）は全件合格（19/19）。
- 本試行の新規実測：**コマンドプロンプト**（set /p ×11、LIFT）＝ ちょうど2,000、truncated、理由「パス数の上限（2000件）」、可視重複なし（2,000件一意）。**CloudFormation**（ネストマクロ直積 12×2）＝ ちょうど2,000、truncated、理由「変換経路の上限」、可視重複なし。いずれも従来は独立実測がなかった種別。
- JavaScript（conv-r5 C-01）・VBA（conv-r6 C-01）も再実行で合格。
- 告知文言の正確さ：上限以外の予算（時間・操作数）が先に効いた場合にパス上限を虚偽に名乗る表面は、本試行のバッテリー範囲では検出されなかった。

## prompt 相関家族の兄弟探し（全数確認の結果）

入力・ダイアログ源の発生ごと独立性は、全種別でプローブ確認した：JS prompt、Python input／int(input)、R readline／runif、C 高度 scanf（EOF モデル、下記）／rand、C++ rand／cin、C# ReadLine（直接呼び出し）、cmd set /p、VBA InputBox／Len(InputBox)、ImageJ getNumber／getString／Dialog 2フィールド、Power Apps（コントロール単位の同一性は保持され、異なるコントロールは独立）、PowerShell Read-Host、UI.Vision prompt（R7-1 の保持を回帰テストで再確認）、擬似の引数（束縛単位で安定）。いずれも発生ごとに独立であり、かつ同一値の再読み出しの一貫性（ImageJ の同一変数への矛盾条件は3パス {0,1,2} に剪定、PS の同一性剪定、Power Apps の同一コントロール一貫性 {1,10}）も保持されている。**残っていた兄弟はイベント源ではなく派生値側であり、それが XPATH-R8-1 である。**

未確定値生成箇所の最終センサス（js/ 全域、引用符・バッククォート両形、ガードでの除外なしで再集計）：是正後に残る素の生成は、(1) op 保持形（JSON にオペランド id を含む）、(2) 状態単例（モデル状態・cin・UI.Vision の単一フィクスチャ要素・CFN のイベント単位メモ化 requestId）、(3) 名前キー形（グローバル名・変数名・静的組込み変数）、(4) セッション定数（PS $HOME、PA TimeZoneOffset）、(5) 明示 id 付き（getline-result 等）、(6) VBA 系（**VBA の未確定値は id フィールド自体を持たず、精緻化はオブジェクト／op 木単位で行われるため本家族の構造的対象外**。InputBox ×2・Len(InputBox) ×2 が4パスであることを実測）、のいずれかに分類され、条件に関わる派生で固定 id のまま残るものはない。C# 高度の H.unknown 呼び出し（約80箇所）は H 構築点で一括して引数値由来に変換される。

## 未確定条件バッテリー（汎用文面の漏出ゼロ）

新規形状で実施し、「処理中に予期しないエラーが発生しました」の漏出は全件ゼロ：擬似 p = q（未確定値どうし、述語照合へ切替）、擬似 p × p > 10（非線形）、擬似 p ÷ 2 > 3 ×2、JS 派生複合条件（添字×三項の and）、JS prompt どうしの比較（名称つき停止1パス）、R 非線形（名称つき停止）、C# 未確定値どうしの比較（名称つき停止）。第6試行バッテリー表面（AHK ??／??= 撤回後、UI.Vision 複合条件）も conv-r7 スイート再実行で保持を確認。加えて batch 49 表面の AHK ?? は名称つき停止のままである。

## PracticeError 単一定義の保持確認

`class PracticeError` の定義は js/ 全域で **js/core/contract.js:9 の1件のみ**。script.js は再 export、conditions.js は共有クラスを import しており、私有の同名クラスは存在しない（保持）。

## 静的診断と実行時パスの帰属（ImageJ R6-1／R6-2 家族）

conv-r7-xpath スイートの R6-1／R6-2 別経路攻撃テストを再実行し全件合格。是正した派生同一性が診断帰属へ影響する新規経路は、本試行のプローブ範囲では検出されなかった。

## 角度ごとの台帳

| 角度ID | 実施方法と結果 |
|---|---|
| C-01 パス列挙の完全性 | 全種別の上限実測（既存分再実行＋ cmd／CFN 新規）でちょうど2,000＋告知＋可視重複なしを確認。完全性そのものは XPATH-R8-1／R8-2 の是正プローブ（独立2分岐の全組合せ列挙、一貫性側の過剰列挙なし）で検証。**新規欠陥2件を検出・是正** |
| C-02 パス条件ラベルの正確性 | 擬似のトレースが同一パス内で自己矛盾する仮定を並べていた（R8-2）。是正後は全プローブで仮定の一貫性を確認。ImageJ の条件ラベル剪定（3パス {0,1,2}）も再確認 |
| C-03 パスごとの最終状態の正直さ | Power Apps Now() = Now() が x=1 を捏造していた（R8-1）。是正後は名称つき停止。C 高度 scanf／getchar は宣言済み EOF モデル（空 stdin）として一貫（a は初期値のまま、n=-1、getchar 比較は決定的に偽）であり捏造ではないと裁定 |
| C-04 無言の打ち切り総点検 | 上限実測の全件で truncated＋理由の存在を確認。理由文言が実因と食い違う表面は検出されず |
| C-05 ループ・ステップ上限の告知一貫性 | 擬似の UNKNOWN_LOOP_CAP（未確定条件ループ上限）が domains 接続後も保持されることを while プローブで確認。他種別は第6試行までの実測を再実行範囲で保持 |
| C-06 資源境界 | 上限2,000 の直積形状（CFN ネストマクロ、cmd set /p ×11）で実施。深い入れ子等の一般形状は他レーン（XPARSE 等）の担当分と併せて対象外理由に記載 |
| C-07 合成プログラム検証 | 相関プローブ自体が「入力→派生→条件→加算」の合成形であり、全種別で実施 |
| C-08 慣用形・逐語例コーパス | 本レーンの新鮮実施対象は条件・パス形状に限定し、逐語例の意味論照合は A 群担当レーンの範囲として対象外（理由：本レーンの担当範囲はパス列挙と条件判定であり、逐語例コーパスは意味論レーンが全数実施） |
| C-09 応用教材コーパス | 同上、対象外（意味論レーンの範囲） |
| C-10 組み込み関数バッテリー | 条件位置で使う派生源（Parse、StrLen、Rand、sum、c() 等）に限定して実施し R8-1 を検出。全関数の体系照合は F-01／意味論レーンの範囲として対象外 |
| C-11 公式カタログ完全性 | CATALOG レーンの範囲として対象外。本レーンでは生成箇所センサス（実装側の棚卸し）を代替として全数実施 |
| C-12 宣言と振る舞いのマトリクス | 条件・パスに関わる宣言（上限2,000 の告知、未対応の名称つき停止）の範囲で実施。宣言と異なる虚偽の上限名乗りは検出されず |
| C-13 メタモルフィック検証 | 同じ条件の再評価・否定形・交換形（A_ScriptName の a = b、擬似の not 形）で結果不変性を確認。一般の等価変換ファズは XPARSE レーンの範囲として対象外 |
| C-14 実行の独立性・再実行の状態漏れ | 擬似で同一プログラム2回実行の可視挙動完全一致を確認（makeUnknown のモジュールカウンタは内部 id のみに影響し可視出力に出ない）。他種別は同一プロセス内の連続プローブ実行で異常なし |
| C-15 大きな状態での振る舞い | 上限直積（2,048→2,000 打ち切り）で実施。一般の大規模コレクション形状は対象外（意味論レーンの範囲） |
| C-16 パスソート3種の正確性・安定性 | 対象外（理由：パス一覧 UI の表示順は BROWSER レーンの担当。本レーンの是正は列挙されるパス集合そのものに限定され、ソートには触れていない） |
| A-06 型×比較演算子マトリクス | 未確定値どうしの比較（JS／C#／擬似／Power Apps）に限定して実施。JS・C# は名称つき停止、擬似は述語照合、PA は名称つき停止でいずれも捏造なし |
| A-07 条件位置の truthy／falsy | 相関プローブの条件位置全般で実施。新規の誤判定は検出されず |
| A-08 短絡評価・評価順序 | 第6試行で確定した ImageJ の &&／|| 非短絡（一次情報で確定済み）の保持を conv-r7 スイート再実行で確認。本試行では新規表面なし |
| A-14 非決定要素の宣言一貫性 | **本試行の主戦場**。乱数・時刻・入力の全表面で「発生ごとに独立／同一値の再読み出しは一貫」の両方向を全種別プローブで確認し、違反（R8-1）を是正。AHK 揮発性組込み変数26名を新規に分類 |
| A-15 入力の意味論 | prompt 相関家族の兄弟探しとして全種別で実施（上記）。残存違反は派生側（R8-1）のみ |
| A-18 ナレーション表記の一貫性 | 擬似の仮定ナレーションの自己矛盾を R8-2 として検出・是正。一般の表記ゆれ走査は J-01 と併せて対象外（文書レーンの範囲） |
| B-11 エラー帰属バッテリー | R6-1／R6-2 攻撃テストの再実行で保持確認。新規の誤帰属は検出されず |
| M-01 エラーメッセージ全数監査 | 本レーン範囲では未確定条件バッテリー（新規7形状＋第6試行表面）で汎用文面の漏出ゼロを確認。全エンジンの文言全数列挙は DOCS レーンの範囲として対象外 |
| N-01 日本語説明の正確性 | 擬似の分岐ナレーションが実際の仮定と一致することを是正後の全プローブで確認（R8-2 の一部）。他種別のナレーション全数は対象外（各意味論レーンの範囲） |
| F-01(d) 条件式内での関数使用・組み合わせ | 条件位置の派生源に限定して実施（R8-1 の検出経路）。全関数のケース分類全数は対象外（意味論レーンの範囲） |

### 対象外・実施しなかった角度（理由）

- A 群の残り（A-01〜A-05、A-09〜A-13、A-16、A-17）、B 群の残り（B-01〜B-10、B-12〜B-17）：意味論・構文レーン（XSEM／XPARSE／各型レーン）の担当範囲であり、本レーンの是正（同一性と精緻化）はそれらの検証済み挙動を変更しないことを、対象エンジンの既存スイート再実行（下記「検証」）で確認した。
- D 群（UI・表示・連携）全般、E 群（保存・公開・基盤）全般：BROWSER／STORAGE／DOCS レーンの担当範囲。本レーンは表示・保存に触れる変更を含まない。
- F-02／F-03／F-04、T-01、J-01、A-01（アクセシビリティ）、P-01、S-01、D-17、X-01：それぞれ CATALOG／XDATA／BROWSER／STORAGE／DOCS レーンの担当範囲。実機・スクリーンリーダー・印刷はカタログ自体の対象外宣言に従う。

## 観察（欠陥としないもの）

- C 高度 scanf／getchar の EOF モデル：空 stdin の宣言済みモデルとして一貫しており、参考文面とも矛盾しない（第6試行までの裁定を再確認）。
- cmd の未設定 %VAR% ×2 が1パスなのは R26-N23 裁定（リテラル文字列）どおりで正しい。
- VBA MsgBox 戻り値・Rnd の値位置、Python の import random、C# の new Random()、AHK 基本エンジンの Random は、いずれも項目固有の理由を持つ名称つき停止（高度側で扱う範囲）であり欠陥ではない。
- JS の prompt 文字列への % 演算は「型が未確定の算術・文字列演算」として名称つき停止になり、条件以前で止まる。これは型モデルの宣言どおりであり欠陥ではない。
- PowerShell の Read-Host を括弧位置で使う形は宣言済みの未対応位置（項目固有の理由つき）であり、第6試行の観察を保持する。
- 環境観察：xpath 既存スイート3ファイルの同時実行で初回のみ JS C-01 が 1024 パスに打ち切られた（時間予算の先行発動）。土台ツリーでの対照実行は合格、本ツリーの再実行も 39/39 合格であり、競合下の時間予算フレークと裁定する（回帰ではない）。

## EPERM 事故と復旧の記録

作業中、EPERM の点滅下で python バッチ編集の書き込みが `js/types/powerapps/semantics-advanced.js` を0バイトに切り詰めた。exec 経由のファイル複製（git checkout、cp、パイプ経由）は当該内容について約20分間すべて EPERM で失敗し続けたが、読み取りは常に可能だった。復旧は、正本ツリーの同ファイルを muse.read で読み、exec の stdin ペイロードで書き戻す経路で行い、**72,116 バイト、md5 e0a0477298620c45ed50e9df5f70f5d8 が git blob の md5 と完全一致**することを確認してから PA の是正を適用した。以後の編集は全て muse.edit 経由とし、対象12ファイル全てに `node --check` を通した。コミット後にも blob のサイズ・内容の検証を行う。

## 変更ファイル

製品コード12件：js/core/script.js、js/core/c-family.js、js/types/javascript/index.js、js/types/javascript/advanced-engine.js、js/types/csharp/advanced-engine.js、js/types/powerapps/semantics-advanced.js、js/types/powerapps/index.js、js/types/autohotkey/semantics-advanced.js、js/types/autohotkey/index.js、js/types/r/index.js、js/types/powershell/engine.js、js/types/pseudo/engine.js。
テスト新規1件：tests/conv-r8-xpath.test.js（19件）。共有ファイル（台帳・PROGRESS・DEVELOPMENT・precache）への書き込みなし、precache 再生成なし、GitHub 書き込みなし。テスト期待値の変更なし（新規テストの追加のみ）。

## 検証

- 新規回帰テスト tests/conv-r8-xpath.test.js：**19/19 合格**（JST）。
- 既存 XPATH スイート conv-r5／r6／r7-xpath：個別実行で 11＋9＋19＝**39/39 合格**、同時実行の再実行でも 39/39 合格（初回の時間予算フレークは上記観察のとおり）。
- 対象エンジンの既存スイート：擬似 78/78、JavaScript・AutoHotkey・PowerShell・Power Apps・C#・C++ 323/323、R 146/146、第6試行の他レーン回帰（cfam／rjs／small／vbaij／xfunc／xsem）59/59。いずれも JST。
- 上限の新規実測（cmd／CFN）、未確定条件バッテリー（漏出ゼロ）、PracticeError 単一定義（1件）の確認は本文のとおり。
- 全スイート（両 TZ）は統合ゲートの担当であり本レーンでは未実施（未実施であることを明記する）。
