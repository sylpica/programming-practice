# 集中ラウンド F19 報告書（バッチ93是正の検証）

- 土台：**fa22419**（バッチ93完了形）。回帰対照：**9671221**（バッチ92完了形）。
- 証跡：`work/focus-f19-evidence/`（レーン報告20件、全件着地を統括が実物確認）。
- **結論：集中集合はクリーンではない。新規の実質的欠陥は固有37件（P1 0／P2 32／P3 5）、うちバッチ93起因の宣言範囲回帰は2件（F19-COEX-01、F19-R-02）。** 収束判定は行っていない。次手はバッチ94（本37件の是正）→ F20 となる。
- 構図：バッチ93の宣言形そのものはほぼ全域で保持された（消費者表 v3 の表内、CP0-2 の宣言表面、TYPE-01、XSEM-01、CFN-01、PYE-01、R-01 対象セルは各独立レーンで保持を確認）。欠陥は (1) 直積表の外側に実在した担体種（namedtuple／UserList／特殊 dict 所有者の深部形）、(2) 宣言列挙の外側の消費者（dictcomp の any/all 等、実体化の set()/dict()/join、refeed）、(3) 格納経路（setitem）と言語意味の細部（ChainMap の遮蔽・ライブビュー、三項の分岐型統一）に集中した。母集合の再設計は前進したが、「担体種の列挙根拠＝生成経路の全数」自体にもまだ外側があった（動的生成観測で namedtuple／UserList が表外と判明）。

## §1 家族別内訳（レーン生検出を重複排除した固有単位）

| 家族 | 件数 | 要点 |
|---|---|---|
| PYENGINE-HASH／担体一般 | 22（P2 19／P3 3、うち回帰1） | setitem 格納経路の要素喪失、表外担体（namedtuple／UserList）、ChainMap の遮蔽・衝突・ビュー、特殊 dict 所有者の等値・引き、deque 等値、キー衝突世界の見落とし（回帰） |
| pvCons・内包消費者 | 5（P2 4／P3 1） | dictcomp の列挙外消費者、setcomp／genexpr 担体の同型漏れ、直接所属の捏造 |
| PYENGINE（IfExp・実体化） | 5（P2 4／P3 1） | set()/dict()/join 実体化の未接続、等値・count・index・any/all 消費者の世界未解決、refeed |
| LEDGER・担体 | 1（P2 1） | keys ビュー実体化の捏造（等値／所属・count／反復／アンパックの4家族） |
| XFUNC-CFN | 2（P2 2） | operator.indexOf の相関針、update 構築担体の基数消費者 |
| XFUNC-FX | 1（P2 1） | enum の二重ボクシング（一般形は enum のみに画定） |
| XPARSE-B | 1（P2 1） | 三項演算子の分岐型統一の欠落による虚偽受理 |
| R | 2（P2 2、うち回帰1） | decimal.mark=list 非文字列形の虚偽拒否、input.d.mark=list 形の虚偽受理化（回帰） |

重複排除の記録：det-g04 の G04-01 と coex-fuzz の COEX-02 は同一形（`ChainMap({u: 1}, {5: 2}).get(5)`）のため1件に統合した。HASH-03（特殊 dict 所有者の深部**キー**構築 ==）と G05-F19-02（同所有者の素 UNK **値**の ==）は位置が異なるため別件とした。PVC-03（genexpr 変数担体の list／max）と PYE-03（list／genexpr 直接形の等値・count・index・any/all）は担体・消費者が異なるため別件とした。HASH-04（リテラル列ソース setcomp の len）と PVC-02 の S7（pvcons 担体の len、接続済み）は構築形が異なるため HASH-04 を別件として存続させた。

## §2 宣言範囲回帰（2件、いずれも土台対照で確定）

1. **F19-COEX-01（P2）**：相関キー x と素 UNK キー u を共存させた dict リテラルで、x==u のキー衝突世界を見落とし確定誤値。`len({x:1,u:2})` → 現行 2 のみ（オラクル {1,2}、土台は未確定）、`==` → True のみ、get(x) → 'a' のみ。独立2経路で確認（F17 再演 ELEM-282/312/316＋変形群6形）。発火はリテラル構築経路のみ（setitem 構築形は安全）。`__unkDictSnapshot`／`dictKeyRelScan93` が衝突世界を走査していないことと整合する。
2. **F19-R-02（P2）**：prettyNum の input.d.mark=list(1)／list(NA_character_)＋decimal.mark=list(",") が、土台では停止だったのに現行では値（",234.5"／"1234.5"）を返す虚偽受理化。実 R は "comparison of these types is not implemented" で停止。バッチ93 R-01 接続の接触面で発生し、リテラル／変数／双方変数の3形態で再現。世代差分は全54セル中13セルのみで内訳が閉合（R-01 対象11セル＋本回帰2セル）。

## §3 新規欠陥（既存分。いずれも両世代で再現し、バッチ93の回帰ではない）

### PYENGINE-HASH／担体一般
- **F19-HC-1（P2、F19-1 の一般形）**：ChainMap 本体 len 家族（本体／new_child／copy／2マップ形）が常時 0（オラクル全世界 1）。dict() 変換経路も同根（`len(dict(ChainMap({u:1})))` = 0 両世代、`len(dict(MappingProxyType({u:1})))` は現行 0・土台 TypeError の種別変化）。keys/items/values の len・実体化・bool・反復は現行で正確定に回復済みで、欠陥は本体 len 家族＋dict() 変換に限局。
- **F19-HC-2（P2、F19-4 の一般形）**：深部 UNK タプル要素を持つ set/frozenset 受信者 × 非集合イテラブル引数（list/tuple/dict/ジェネレータ/複数引数）× {intersection, union, difference, symmetric_difference, issubset, issuperset} で OVER 28件を全件列挙。isdisjoint は全引数種で正常、集合引数形は正常（N1 保持）。
- **F19-HC-3（P2、F19-5 の一般形）**：ChainMap items の `&` のみ未接続（他演算 |/-/^/== は是正済み保持）。値側 ChainMap items `&` と値側 UserDict items `&` も同型。一般形は「写像ビューの items `&` の三値引き未接続」。
- **F19-2 拡大（P2）**：特殊 dict 所有者の setitem が要素自体を喪失する。`d = OrderedDict(); d[u] = 1` の後 len(d)=0（オラクル全世界 1 の常時誤値）、list(d)=[]、get/pop/keys/items/== が全て確定誤値。OrderedDict／defaultdict／Counter／UserDict の setitem が全て同型で、素 dict の setitem は正常。深部タプルキーは格納されるが所属走査が届かない。
- **F19-3 拡大（P2）**：list／tuple == の入れ子 deque が ==・!=・位置・dict 値・入れ子の全表面で False 確定。自己形 `[deque([(u,1)])]==[deque([(u,1)])]` は False でオラクル全世界 True＝常時誤値。count 0 確定・index 無条件 ValueError も同族。直接 deque == と所属は現行 UNK で是正保持（入力 UNK 形）。
- **F19-COEX-04（P2、F19-3 家族の拡張）**：deque 等値の pop 相関形 `deque([x])==deque([1])` → False のみ。入力 UNK 形は是正済みで pop 側のみ残る非対称。
- **F19-12 再裁定分（P2）**：OrderedDict のペアリスト構築入口（`OrderedDict([(u,1)]) == OrderedDict([(5,1)])` ほか in／len／get／自己形／変数束縛ペア／タプル経由）が両世代とも TypeError 単一エラー確定。§4 の裁定を参照。
- **F19-HASH-01（P2）**：namedtuple == が直積表の外側（動的生成観測で表外担体と判明）。
- **F19-HASH-02（P2）**：UserList ==・所属が同く表外。
- **F19-HASH-03（P2）**：Counter／defaultdict／UserDict の深部キー構築 ==（`Counter({(u,1):2}) == Counter({(5,1):2})` → False 確定）。素 dict 同形は UNK（正常）で、所有者ラッパ側で深部キー走査が落ちる。消費者表 v3 行15の ○ の内側の未接続。
- **F19-HASH-04（P3）**：setcomp 担体の len（`len({x for x in [(u,1),(5,1)]})` → 2 確定、オラクル {1,2}）。集合内包の重複排除が世界別に効いていない。
- **F19-G04-01＝COEX-02（P2）**：ChainMap 複数マップ遮蔽の誤確定。`ChainMap({u: 1}, {5: 2}).get(5)` → 2 確定（オラクル {1, 2}、u=5 では先頭マップが遮蔽）。`cm[5]`・変数束縛形・複合形でも再現。CHAIN_INDET93 が chainLookup の後段ヒット早期 return で届かない未接続。
- **F19-G04-02（P2）**：ChainMap setitem の具体キー×UNKキー衝突で担体状態が誤確定。`cm[5] = 9` 後 len=1（オラクル {1,2}）、get(u)=1（オラクル {1,9}）。土台は虚偽 TypeError で、バッチ93のスナップショット受理が開いた表面での新規欠陥（良→悪の回帰には数えない）。
- **F19-COEX-03（P2）**：ChainMap setitem 構築後の所属・get・len が喪失側に確定（`5 in c` False のみ／get None のみ／len 0、正 1）。F19-2 と同根の疑いだが担体・表面が別のため別件。
- **F19-G04-03（P2）**：MappingProxyType の len がラップ元 dict の後段変更を反映しない（`d[7] = 2` 後 len(mp)=1、オラクル全世界 2＝ライブビュー）。get は未確定（安全側）で len のみ不整合。
- **F19-COEX-05（P3）**：int(x) 変換原子のリテラル index 針で虚偽 ValueError（変数経由・count は正常な狭い形）。
- **F19-CFN-01（P2）**：`operator.indexOf([(x, 1)], (x, 1))`（x=pop 相関針）が常時 ValueError（オラクル定数 0）。タプル列・添字1でも再現（計3経路）。バッチ93の三値化は素 UNK 対には到達したが相関針の同一性は未接続。
- **F19-CFN-02（P2）**：update 構築担体の基数消費者が誤確定（`{(u,1)}` に update 後 len が 2 を返すが正しくは {1,2}）。反復件数・二重 update・copy 経由等5経路で再現。update 担体×タプル UNK 要素×基数消費者に局在。土台は同表面が内部エラーだったため良→悪回帰には数えていない。
- **G05-F19-01（P2）**：Counter(反復可能体) 構築が素 UNK 要素を脱落させ空になる（len=0 はオラクル常時 1、表示 `Counter()`、total/values 合計=0、getitem/get は既定値へ誤確定）。リスト形＋ジェネレータ式形の2経路。辞書形 Counter の len は正常。
- **G05-F19-02（P2）**：Counter／defaultdict／UserDict の等値が素 UNK 値で確定 False へ潰れる（`Counter({1: u}) == Counter({1: 1})` = False、オラクル {F,T}）。バッチ93は ChainMap／OrderedDict／MappingProxyType を三値判定へ接続したが残り3担体が未接続。
- **G05-F19-03（P3）**：defaultdict の深部キー引き（getitem／get／in）が確定ミスへ潰れる。平 dict の同形は現行 UNK（安全側）で defaultdict 経路だけが素通り。

### pvCons・内包消費者
- **F19-PVC-01（P2）**：dictcomp 担体の CP0-2 列挙外消費者（any/all・reversed・==・zip・enumerate・set()）が {0,1,2} 捏造。添字形は KeyError 世界を落とす WRONG-MIX。宣言表面（ビュー・集約・反復・入れ子・start）は全件到達を確認済みで、列挙の外側に限局する。
- **F19-PVC-02（P2）**：setcomp 担体の同型漏れ。sum 直接・len・listcomp 供給源以外（max/min/in/sorted/list/start/等値/入れ子/genexpr）が全て捏造。
- **F19-PVC-03（P2）**：genexpr 変数担体は sum のみ接続、list(g)・max(g) が捏造。
- **F19-PVC-04（P3）**：listcomp 担体の sum start 形が未接続（dictcomp では是正済みの経路）。
- **F19-PVC-05（P2）**：`{int(x): 10}` への直接所属（`1 in d`、`in d.items()`）が捏造。フィルタ内所属（CP0-3 接続形）は保持。

### PYENGINE（IfExp・実体化）
- **F19-PYE-01（P2）**：set()／dict() 実体化が未接続（len/sum/get/in 消費者が捏造）。setcomp/dictcomp 直接形は正常と分離。
- **F19-PYE-02（P2）**：str.join 実体化が未接続（len/等値消費者が捏造、listcomp 経由でも）。
- **F19-PYE-03（P2）**：等値・count・index・any・all 消費者が世界未解決（list/genexpr 直接形でも捏造）。バッチ93の接続は len/sum/min/max までと局所化された。
- **F19-PYE-04（P2）**：内包への再投入（refeed）が未接続（tuple/list/set 実体化を反復元にした内包の len/sum が捏造）。
- **F19-PYE-05（P3）**：genexpr フィルタ位置の入れ子 IfExp が未解決（単独形）。

### LEDGER・担体
- **F19-6 一般形（P2）**：keys ビュー実体化の捏造。LC-1 等値家族（list／listcomp／tuple／変数経由／キー変換担体／setcomp 経由／reversed／concat／slice の == が True 確定、短いリストとの == は False 確定、入れ子 == は逆方向に False 確定）、LC-2 所属・count 家族（`3 in list(d.keys())` は False 確定なのに `.count(3)` は 1 確定——消費者同士が矛盾する確定値で、世界別判定機構が共有されていない直接証拠）、LC-3 反復・蓄積家族、LC-4 アンパック家族（`a,b,c = d.keys()` が全世界 TypeError で成功世界での虚偽失敗＋エラー型誤り）。捏造は keys ビュー実体化に限局し、values／items／dict 本体は全件未確定（安全側）。

### XFUNC-FX／XPARSE-B／R
- **F19-9 一般形（P2）**：enum 仮引数の自己二重ボクシング `(object)a == (object)a` が Join 第1／第2・Zip 第1／第2・Select・Any・三項内の全位置でアプリ True（実 csc False）。一般形は **enum のみに残存**（int／long／bool／char／double／decimal／DateTime の自己形はバッチ93で実 csc 一致に是正済み）。無括弧添字相異形・object[] 初期化子要素の自己形を含む3系統で再現。
- **F19-XPARSE-B-01（P2）**：三項演算子の分岐型統一の欠落による虚偽受理。両分岐が暗黙変換の無い型同士（double/decimal 等）で、選択される側の分岐が目標型へ変換できる場合にアプリが受理し値を出す（実 csc は全形 CS0029）。4表面で確認。分岐順を入れ替えると拒否に反転する非対称性から「選択分岐のみで型判定」する機構を特定。D3 ピンの射程外。
- **F19-R-01（P2）**：prettyNum decimal.mark=list の非文字列形の虚偽拒否（list(1)＋big.mark／small.mark、隣接 list(TRUE)／list(NULL)／list(list(",")) を含む。実 R はいずれも値を返す）。文言差サブ形4形を同一単位に併記（§4 の F19-8 裁定）。

## §4 バッチ93 §6 送り13項目の裁定（全件終点に到達）

| # | 項目 | 裁定 |
|---|---|---|
| F19-1 | ChainMap の len 未接続 | **欠陥確定（P2）**。F19-HC-1 として一般形を画定（本体 len 家族＋dict() 変換経路）。 |
| F19-2 | OrderedDict setitem 後の所属誤値 | **欠陥確定（P2）**。実態は所属のみならず要素自体の喪失で、対象は OrderedDict／defaultdict／Counter／UserDict の setitem 全般へ拡大。 |
| F19-3 | list/tuple == の入れ子 deque | **欠陥確定（P2）**。==・!=・位置・dict 値・入れ子の全表面へ拡大。自己形は常時誤値。pop 相関の直接 deque == は F19-COEX-04 として家族拡張。 |
| F19-4 | set メソッド形の非集合引数形 | **欠陥確定（P2）**。F19-HC-2 として OVER 28件を全件列挙。 |
| F19-5 | ChainMap items ビューの `&` | **欠陥確定（P2）**。F19-HC-3 として値側 ChainMap／UserDict の items `&` まで一般化。 |
| F19-6 | D36 keys ビュー等値の捏造 | **欠陥確定（P2）**。keys ビュー実体化に限局し、等値／所属・count／反復・アンパックの4家族へ一般化。 |
| F19-7 | P8/P13 精度残余 | **精度残余として存続、範囲を「直接表示形のみ」へ再画定**。合成スカラ化形 F3–F7 は現行で全件オラクル一致（土台では全件誤値）であり、len の世界別相関が実在することを確認。残余は print 直接表示に限局する。 |
| F19-8 | R-a decimal.mark 非文字列4形 | **形ごとに裁定**：list(1)＋big.mark／small.mark は実 R が値を返す**虚偽拒否（欠陥 P2、F19-R-01）**。list(NA_character_)＋big.mark と list("", ",") 2要素＋big.mark は実 R も停止する**文言差のみ（P3、F19-R-01 のサブ形）**。保持該当なし。免除境界はバッチ93の単一文字列要素 list まで。 |
| F19-9 | FX-a enum ラムダの二重ボクシング | **欠陥確定（P2）**。一般形は enum のみに画定（他値型は是正済み）。 |
| F19-10 | FX-b (object)new T[n][i] の束縛差 | **候補確定（欠陥に数えない）**。実 csc は CS0178 で構文拒否、アプリは束縛して評価するが、現行では値が要素キャスト読みの実値に一致済みで、束縛差自体が生む誤値はなし（enum の True は F19-9 機構に帰属）。実在しない構文の無言評価は教材上の判断を要するため、モデル差ではなく候補とした。 |
| F19-11 | E-9 循環列 | **候補確定の存続、範囲確定**。乖離は「循環到達前の要素が未確定で世界依存に相異する」場合に限局（==／!=／in、位置不問、dict 循環含む）。確定相異先行・自己形・循環先頭形・count はオラクル一致／安全側で範囲外。 |
| F19-12 | OrderedDict 構築入口の虚偽拒否 | **再裁定：ペアリスト構築入口は欠陥確定（P2）**。申告ケース逐語（`OrderedDict([(u,1)]) == OrderedDict([(5,1)])`）と別表面経路（in／len／get／自己形／変数束縛ペア／タプル経由）の独立2経路で、両世代とも TypeError 単一エラー確定を再現した。バッチ93の「再現不能＝申告側の測定誤り」裁定は、verify-a1 の8形が全て dict リテラル形であり、申告根拠のペア形自体が未実測だったことによる誤りだった。dict リテラル入口の分は UNK（安全側）で、非項目裁定のその部分は存続する。 |
| （注記13） | F18 PVC ケースの元コード未保存 | 本ラウンドでは全レーンがケースコードを保存済み（証跡ディレクトリで確認）。申し送りは履行された。 |

## §5 剪定2家族の再参加条件の判定

- **CFAM-CC：再参加（条件(a)該当＝c-family.js に1ハンク・純追加73行）→ 欠陥0件**。当該ハンク（F18-FX-01 の C# (object) キャスト ==/!= 是正）は `if (managed && ...)` 内に閉じ（managed は csharp のみ）、C/C++ に到達しないことを静的確認＋実測261セル新旧完全一致（実 gcc/g++ オラクルとも一致）の2経路で確認。バッテリー671件は両世代全 pass。G-08 も中核機構への到達を独立に裏づけた（CFAM-CC 側の到達判定は「C/C++ には届かない」であり、両者は矛盾しない——ハンク自体は c-family.js の中核部にあるが managed 分岐で C# 専用）。
- **XPARSE-A：不参加（条件不該当）**。script.js の差分は全体でもコミット単位でも0件（G-08 が2経路で裏づけ）。

## §6 守りの結果

- ゲート：両TZとも **13,575件／pass 13,567／fail 0／skip 8** で基準一致（ファイル分割実行、和集合の機械確認済み。skip 8件は棚卸し実物ファイル未配置による条件付きスキップで内訳を実物確認）。native-audit all_passed（356）、precache `[]`。
- 消費者台帳：**接続108／部分4（EQ-10／TR-04／MU-07／MU-08、精度残余のみ）／未接続0**、410件の分類・生出力とも両ツリーで基準と完全一致（MATCH 359／UNK 48／DIFF 1／APP-ERROR 2、変動0行）。バッチ93の是正表面は台帳ケースの外側にあるための実測結果である。
- 4行列：RG-1107 **1,164／1,166**（保持 H 家族2セルのみ、同一セル・同一値）、RG-1108 **194／194**、歩行 **505／505**、伝播 **50／50**。破壊注入は全行列で検出・復帰を確認。
- C-11：**差分ゼロ**（登録名 7,972／exact 5,149／到達 20／none 2,803／pool 2,823／res_real 1,738／stop_real 361／stop_notreal 678／res_notreal 19／統合 res_real 1,756／F-02 30,223／E8 44,055／TPL 153）。出力 JSON 8件全て F18 保存値と md5 バイト一致。out-04 の cwd 依存は測定条件差分として二値で切り分け済み。
- XSEM 格子：**814セル差分0**。§0.2 裁定済み6セルは是正後値（CS0266）で存続し差分に数えていない。D3 ピン10セル存続。バッチ93 XSEM-01 の対土台変化は是正対象4セルのみで宣言範囲内と裁定。
- G-08：バッチ93の全21コミットが宣言対応で混入なし。記録コミットに製品変更の混入なし。precache の再生成分は製品差分と一致。
- バッチ93の宣言形（消費者表 v3 の表内宣言形、CP0-2 宣言表面、CP0-3 所属形・アンパック形、TYPE-01 の24形・10ヘッド、bool 正規化撤廃とピンの一致、XSEM 降下拡張、FX-01〜04、R-01 対象11セル、PYE-01 と sum への一般化、N1／N2／N3 の是正）は各独立レーンで保持を確認した。N1 の隣接（非集合引数）は F19-HC-2 として、N2／N3 の隣接（items `&`）は F19-HC-3 として、それぞれ宣言範囲の外側で欠陥が残った。

## §7 角度台帳

| 角度 | 実施レーン | 結果 |
|---|---|---|
| 宣言形の保持確認（家族別再測定） | 全家族レーン | 宣言形はほぼ全域で保持。回帰2件のみ（§2） |
| 母集合の完全性（表の外からの探査：生成経路の実読＋動的生成観測） | hash-core | 表外担体3件（namedtuple／UserList／特殊 dict 深部形）を検出 |
| 隣接表面・未列挙消費者の探査 | pvcons／pyengine-ifexp／ledger-carrier／hash-consumers | 列挙外消費者の捏造・未接続を複数家族で検出 |
| 状態系列ファズ（G-04、差分接触範囲） | det-g04 | ChainMap／MappingProxy の状態誤確定3件 |
| 併存形ファズ（位置×順序×表面） | coex-fuzz | 回帰1家族＋既存4件 |
| 欠陥機構クラスタ横断（G-05） | g05 | 等値 bool 潰し・担体の素通りの残存3件 |
| 変更差分監査（G-08、21コミット） | g08 | 混入なし、剪定判定を裏づけ |
| 格子・行列・台帳・C-11 の不変検査 | xsem／matrices／ledger-ledger／c11 | 全て基準一致（格子差分0、行列は保持2セルのみ、C-11 差分ゼロ） |
| 両TZゲート＋native＋precache（安全網） | gate | 全通過（13,575件 fail 0） |
| 未確定→誤値化の横断確認 | 全家族レーン | 回帰2件以外で誤値化なし（各レーンが土台対照で確認） |
| 実オラクル世界列挙（CPython／csc／R／gcc・g++） | 全家族レーン | 全欠陥が実オラクル対照つき |
| 送り13項目の裁定 | 担当レーン（hash-core／hash-consumers／ledger-carrier／pvcons／r／fx） | 全件終点に到達（§4） |

## §8 自己検査・注入

- 自己検査（第37号）：レーン合計 **61件**（hash-core 3、hash-consumers 4、ledger-ledger 4、ledger-carrier 3、pvcons 5、fx 5、cfn 4、xsem 3、xparse-b 4、type 4、r 4、pyengine-ifexp 1、det-g04 4、coex-fuzz 3、g05 4、g08 4、matrices 1、c11 0、gate 0、cfam-cc 1）。
- 注入検知：**全20レーンで0件**。騙されたレーンも0件。

## §9 欠陥に数えない記録（候補・精度残余・観測）

- 候補確定2件：F19-10（束縛差、§4）、F19-11（E-9 循環列、範囲確定済み、§4）。
- 精度残余：F19-7 は直接表示形のみへ再画定して存続。ELEM-COEX 系は全件 UNDER のまま存続（誤値化なし）。det-g04 の CM15（del 後の所属 OK→UNK）は安全側の精度低下。
- 観測（次バッチの裁定材料）：(1) det-g04 の複合形 FABRICATE 3件（CM10／N110／SQ02、素 UNK の相関喪失、土台同一または土台の部分集合誤りと同系で回帰ではない——列挙は det-g04 証跡 verdicts19.json）。(2) `len(str(ChainMap({u: 1})))` は現行 24／土台 19／オラクル {16,17} で両世代とも WRONG（根因は UNK キーの repr プレースホルダ長であり len 消費者の問題ではないため、hash-consumers は欠陥に含めず表示側の送り候補として記録）。(3) XSEM の N19-03（Dictionary 添字初期化子でアプリ CS1950／実 csc CS0266、拒否は一致する番号差）は候補級。(4) hash-core の array／bytearray／memoryview 構築入口の TypeError は型レーン正本と競合しうるため P3 候補に留めた。(5) hash-consumers の OVER-ERR 2件（ビューの isdisjoint）は具体形でも一様に「未対応」の表面と実測で確定し欠陥に数えていない。(6) xsem のキャスト内部形は実 csc 自体が受理しアプリも値まで一致（正常）。
- 保持項目の存続：RG-1107 H 家族2セル、D3 ピン10セル、R92-A1-4（保持）、formatC NA の保持範囲、pvCons の設計境界、TypeIs／ReadOnly／TypeForm の未確認（CPython 3.12.3 にオラクルなし）、CFAM-CC の設計境界（UC-CFAM-CC-R31-01/02）は全て再確認のうえ存続。
- 正直な記録：det-g04 は DET 127件表の元ケースファイルが範囲内に所在不明だったため、等価表面＋リポジトリテスト＋ソース検査で再確認した（表そのものの全件再実行ではない）。この留保は本報告書に明記する。

## §10 バッチ94への申し送り

1. 回帰2件（F19-COEX-01、F19-R-02）の最優先是正。COEX-01 は dict リテラル構築経路のキー衝突世界の走査、R-02 は R-01 接続の受理条件の絞り込みが要点。
2. 母集合の列挙根拠の再々設計：担体種の列挙を「生成経路の実読」だけでなく「動的生成の観測で得た担体種の全数」と突合する手順を CP0 に組み込むこと。namedtuple／UserList／特殊 dict 所有者の深部形が今回の表外だった。
3. 消費者の列挙方法：CP0-2 型の一般化が「宣言した列挙」の外側で繰り返し漏れた（dictcomp の any/all 等、実体化の set()/dict()/join、refeed）。消費者列挙は操作面からの直積（担体×消費操作）に加え、実体化経路（set()/dict()/list()/tuple()/join）と再投入（refeed）を独立の軸として立てること。
4. 格納経路の全数確認：setitem の要素喪失は4所有者で同型だった。格納・代入の固定確認は所有者種の全数×経路で実施すること（従来の「格納経路の全経路」に所有者種の軸を追加）。
5. ChainMap の意味論：遮蔽（複数マップの先行優先）、setitem の衝突、ライブビュー（MappingProxy の len）が言語意味の細部で外れた。写像型の意味論は CPython の実挙動の世界列挙で仕様化してから是正すること。
6. F19-12 の教訓：再現不能の裁定は、申告された形そのものの実測を必須とする。過去の「再現不能」裁定（本件を含む）が覆ったのは今回で2度目であり、裁定レーンは申告ケースの逐語再現を証跡に残すこと。
7. §9 の観測6件（特に (2) の repr プレースホルダ長と (1) の複合形 FABRICATE 3件）の CP0 裁定。
