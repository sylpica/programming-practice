# EXP-E6-R：拡張フェーズ ブロックE6（R 未対応 1,632件の対応化）報告書

- 作業ツリー：`work/exp-e6-r/`（正本 34f08e9 の clone。正本・台帳・状態ファイル・precache には触れていない）
- 対象：R 高度差分（現行パッケージ範囲 base＋stats＋utils）の未対応項目
- 結論：**27件を対応化**（対応 369 → 396、未対応 1,632 → 1,605、未検証 0 のまま）。残りは理由付きで維持（誤対応化ゼロをブロック内監査で確認）

## 1. 実 R の復旧（成功）

照合用の実 R は VM 入れ替えで消失していたため復旧した。

- apt の候補と同一版の **R 4.3.3-2build2（Ubuntu noble）** を、Ubuntu プールから `r-base-core_4.3.3-2build2_amd64.deb` を直接ダウンロードして展開する経路で復旧した（apt の背景実行は別オーバーレイへ書かれて破棄される問題があり、Posit CDN の単体 .deb は 403 で不可だった）。
- 展開先 `~/workspace/r433/`、ラッパー `~/workspace/r433/Rscript.sh` で `R version 4.3.3 (2024-02-29)` の動作を確認。以後の実測・照合はすべてこの実 R で行った。
- 一次資料として R 4.3.3 のソース一式（nmath／stats の ks.c・ks.test.R／main の format.c 等）も取得し、移植と裁定の根拠にした。

## 2. 対象の実測母数

R 高度差分は全 **2,001項目**（対応 369／未対応 1,632／未検証 0）で、拡張計画 E6 節の母数と一致した（実測で再確認）。

## 3. 対応化した27件と内訳

### 3.1 組み込み定数 8件

pi／letters／LETTERS／month.abb／NA_integer_／NA_real_／NA_character_／p.adjust.methods。

- これらは `get("pi")` 等では従来から解決できていた（baseObject 表に定義済み）が、**裸の名前は「未定義の名前」で停止する実在のギャップ**だった。index.js の read フックに最小ハンクを追加し、利用者変数に影付けされていない場合に限り定数として解決するようにした（同名変数が優先される実 R のスコープ規則どおり。監査テストで積極検証済み）。
- 値は baseObject と同一定義に揃え、p.adjust.methods は baseObject 側にも追加して get／exists と整合させた。型付き NA は値モデルの型なし NA へ写像する（caution で開示）。month.name も定数としては実装したが、独立した参照項目が存在しないためフリップ件数には数えない。NA_complex_ は複素数型が無いため維持。

### 3.2 小物関数 11件

invisible／flush.console／stop／jitter／format.pval／formatDL／all.equal／na.contiguous／droplevels／case.names／variable.names。

- **invisible**：このエンジンにはトップレベル式の自動表示が無い（出力は print／cat のみ）ため、実 R で不可視性が観測される場面が存在せず、恒等関数として忠実と裁定した（B4 の「表示機構に依存し再現できない」という前提はこのエンジンでは成立しない）。
- **stop**：捕捉機構（try／tryCatch）は無いが、stop 自体は api.fail でメッセージ＝.makeMessage の連結（実測：`stop("a", 1, "b")` → `a1b` 等）を再現でき、トップレベルでは観測上忠実なため実装した。
- **jitter**：乱数系の確立した規約（引数検証のうえ全体を未知値）に従う。ただし factor = 0 の決定的ケース（runif(n, 0, 0) = 0 で入力がそのまま返る）だけは値を返す。検証順序・文言は jitter.R 原文と実測で確定した。
- **format.pval／formatDL**：B4 の未対応理由は**いずれも事実誤認**だった（§5）。format.c／format.R／strwrap.R を移植し、実 R と文字列完全一致を確認した。
- **all.equal**：numeric／character／raw／list（データフレーム含む）／default の各法と比較オプションを all.equal.R 原文どおりに実装。tolerance／scale の検証は numeric 法の入口でのみ行い、文言は実測で確定した（"'tolerance' should be numeric" 等）。
- **na.contiguous**：素のベクトルでも動作する default 法を実装（na.action 属性は na.omit 前例どおり付けない）。データフレーム入力は実 R でもエラー（"invalid time series parameters specified"）のため同文言で停止。
- **droplevels**：値モデルに因子が無いため、データフレームは恒等、他は UseMethod エラー。クラス表示は実 R の暗黙クラス（数値ベクトルは `c('double', 'numeric')`）に合わせた。
- **case.names／variable.names**：default 法（データフレームの行名／列名、それ以外は NULL）を実装。

### 3.3 数値移植 8件（旗艦）

besselJ／besselY／besselI／besselK／ptukey／qtukey／psmirnov／qsmirnov。

- R の C ソース（nmath の bessel_*.c・gamma_cody.c・pnorm.c・ptukey.c・qtukey.c、stats の ks.c と ks.test.R）を忠実に JS へ移植した。
- psmirnov／qsmirnov は R 4.3.3 のシグネチャ（two.sided 形式。開発版ヘルプの alternative 形式ではない）で実装し、alternative 指定は実 R と同じく unused argument エラーになる。
- 検証は §4 の密グリッド照合による。

## 4. 照合方法と結果（ブロック内監査）

実 R 4.3.3 とエンジンを同一式で評価し、要素単位で比較した。

- 数値グリッド第1弾 **2,048要素**（Bessel 4種×x・nu グリッド、負の nu・負の x・0・scaled・特殊値、Tukey の q/p×nmeans×df×nranges・lower.tail・log.p、Smirnov の sizes×両側/片側×exact 真偽）：**全件一致**（許容誤差内。最悪相対差は qtukey log.p の 3.7e-14 で、B4S 前例の許容水準を十分下回る）。
- 文字列・整形・エラー系 **108ケース**（値の一致80件＋エラーメッセージの一致28件。format.pval／formatDL／all.equal／na.contiguous／droplevels／case.names／variable.names／stop／定数／警告を含む）：実質全件一致。残った差異は全て裁定済み（§6）。
- 追加グリッド（z・片側・log.p）で**実欠陥2件を発見し修正**した：
  1. **z フラグ列**：NA を除去してから差分を取る誤りと、長さ検証の欠落。正しくは sort の na.last 規則・NA 差分の伝播（any が NA なら "missing value where TRUE/FALSE needed"）まで含めて再現し、相異なる値を含む z が sizes 合計より短い場合（実 R では範囲外参照の未定義動作）は名指し停止にした。修正後の z グリッド **216要素は完全一致（差分 0）**。
  2. **psmirnov の log.p フォールバック**：厳密確率に 0 が含まれると実 R は警告のうえ全体をモンテカルロ近似へ切り替える（乱数依存）。警告文言を出して全体を未知値として返すよう修正した。
- 対応化した27件は全件、example の実走（26件はエラーなし、stop のみ設計どおりのメッセージで停止）と到達可能性（監査テスト §2）を通過。未対応側に到達可能なハンドラが無いことも同テストで確認しており、**誤対応化はゼロ**。

## 5. 旧理由の事実誤認（2件）と前提の検証

- **format.pval**：旧理由「p値の表示整形（属性付き文字化）」は誤り。実測で attributes() は NULL で、属性なしの素の文字列が返る。
- **formatDL**：旧理由「日付型（Date）の整形」は誤り。日付とは無関係の説明リスト整形（strwrap.R が正本）。
- **invisible**：旧理由の前提（自動表示機構の存在）はこのエンジンでは成立しない（§3.2）。

## 6. 裁定済みの残差異（エンジン制約として開示）

- Bessel の定義域警告は要素ごとに重複して出る実 R に対し、エンジンの集約規約どおり同一文言を1回に集約する（「NaNs produced」の二言語併記も既存規約）。
- droplevels(1:3) のクラス表示：実 R の integer 列では `c('integer', 'numeric')` だが、エンジンに integer 型は無く double 列として `c('double', 'numeric')` になる（実 R の double 入力と一致。項目 caution で開示）。
- `call. =` の引数名はパーサが解釈できずプログラム全体が止まる（mean 等でも同じ既存制約）。stop の call. 指定形もこの制約を受ける。
- qsmirnov の p = NULL は実 R ではリストを返すため、値モデルで表現できず名指し停止（日本語文言）。
- all.equal の list 法は実装したが、list() 自体がエンジン未対応のため直接は到達できない（データフレーム経由の list 法は到達可能で照合済み）。
- data.frame 構築時の行数エラーの文言差（末尾の ": 2, 3" の有無）は既存の data.frame 実装分で、E6 の範囲外。

## 7. 却下・維持の裁定（主なもの）

残り 1,605件は全件維持。各項目の理由は既存の description のまま。代表的な裁定：

- **identical**：エンジンが double 一本のため integer／double の区別が無く、忠実に実装不可能。
- **switch／force／stopifnot**：高度ハンドラの引数は評価済みで渡るため遅延評価が再現できない（stopifnot は deparse 用のソース文字列も AST に無い）。
- **na.exclude**：本質的差異が na.action クラスそのもの（値モデルに無い）。
- **sort_by**：R 4.4 以降の関数で、基準版 4.3.3 に存在しない。
- **tsp／time 等の ts 系、row.names、cbind.data.frame／rbind.data.frame／as.data.frame**：ts 型・行名の本格モデルが値モデルに無い。
- **weights／residuals／coef／fitted／logLik 等の抽出子一族**：モデルオブジェクトが値モデルに無く、代表可能入力では実 R でもエラーか空虚。
- その他（htest／power.htest 系、モデル系、dist／hclust 系、ファイル入出力、セッション／GUI／パッケージ／ヘルプ系）：値モデルに無い型・副作用が理由で維持。

## 8. 申し送り：bw.ucv／bw.bcv／bw.SJ の理由文が不正確になっている

3件は今回も見送ったが、現行の未対応理由「内部のビニング済み密度に対する C 実装（bw_ucv）の数式を一次情報で確定できず」は、**R 4.3.3 ソース一式を取得済みの今となっては不正確**である。実装を見送った実際の理由は、ビニング済み密度推定＋畳み込み＋最適化ループという大規模な機械と、その検証コストである。理由文の差し替えを親に申し送る（再文案：「カーネル密度推定の帯域幅選択であり、ビニング済み密度と畳み込み・最適化を含む大規模な数値機械を要し、本ブロックの検証範囲では精度を確定できないため」）。項目自体は未対応のまま据え置いた。

## 9. テストの前提更新（フリップに伴う追随）

status の変更に伴い、以下の既存テストの前提（件数ピン・未対応停止リスト）を E6 の根拠コメント付きで更新した。いずれもアサーションの削除・弱体化ではなく、前提変更に伴う件数の付け替えと、対応化した項目の検証先の変更（名指し停止→実値照合）である。

- `tests/adv-b4-audit-r.test.js`：§1 件数（対応 369→396 等）、§2 到達可能性への定数例外の追加と定数解決の積極検証、スポットチェックの反転（pi／letters／NA_real_／besselI／besselY を未対応一覧から除外し、E6 の27件を対応一覧へ追加）、§3 の定数免除の明示化。
- `tests/adv-b4-r-data2.test.js`：part2 件数 111／356 → 115／352。
- `tests/adv-b4s-sdist.test.js`：tukey／smirnov 4件の名指し停止期待を実値照合へ。
- `tests/adv-b4s-smodel.test.js`：STOP_NAMES から case.names／variable.names／na.contiguous を除去、カタログの supported を7件へ（実装が E6 ファイル側にある旨を明記し集約側で確認）。
- `tests/adv-b4s-stest.test.js`：内訳 対応1／未対応37 → 対応2／未対応36、p.adjust.methods の特殊扱いを対応側へ。
- `tests/adv-b4s-umisc.test.js`：内訳 対応2／未対応282 → 対応3／未対応281、代表リストから flush.console を除去。
- `tests/lane-a4-r-stats.test.js`：RG-633 の tukey／smirnov 分を E6 で再裁定（bw 3件は従来どおり名指し停止を維持）、C-12 件数 129／787 → 138／778（named 759 → 750）。
- 新規 `tests/adv-e6-r.test.js`：対応化27件の検証（実 R 実測値・文言・警告・境界）。

## 10. ゲート結果

自ツリーで `npm test` を両 TZ で実行した。

- **UTC：7,603件・pass 7,600・fail 2**
- **JST（Asia/Tokyo）：7,603件・pass 7,600・fail 2**

fail 2件はいずれも precache テスト（`muse-precache-closure.test.js`）で、原因は新規ファイル `js/types/r/functions-advanced-e6.js` が precache 収載集合にまだ入っていないことのみ。precache の再生成は統合時に親が実施する工程のため、本ブロックでは触れていない。統合時に再生成されれば解消する見込みで、それ以外の全テストは両 TZ とも通過した。

## 11. 統合時の注意（親向け）

- precache の再生成（新規ファイル functions-advanced-e6.js の収載）が必要。
- 台帳への記録：対応化27件（定数8／小物11／数値8）。F-02 総数の再計算では R 高度分の対応が +27 になる。
- RG-633 の tukey／smirnov 開示裁定は E6 で覆した（台帳側の注記更新を推奨）。bw 3件は §8 の申し送りのとおり理由文の差し替えを検討されたい。
