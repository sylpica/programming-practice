# 拡張フェーズ2・ブロック X8 報告書：Python 残置の再棚卸し（仮想 FS 上のファイル API 表面）

- 作業ツリー：`~/workspace/programming-practice-audit/work/exp2-x8/`（正本 repo-reffix HEAD **ed2b80c** のコピー。その中だけで作業）
- 検証基盤：実 CPython 3.12.3（この VM の `/usr/bin/python3`、Linux）。プラットフォーム事実は各項目の caution／description 内に開示（既裁定どおり）
- 共有ファイル（台帳・PROGRESS.md・DEVELOPMENT.md・precache）には一切触れていない。GitHub 書き込みなし

## 1. F-02 件数（独立導出）

カタログ実データ（catalog.js の mergeCatalog と index.js の base 写像をデータファイルから再実装した独立スクリプト）で導出：

| 時点 | 総数 | 対応 | 未対応 | 未検証 |
|---|---|---|---|---|
| 開始時（ed2b80c） | 11,117 | 4,749 | 5,107 | 1,261 |
| 終了時 | 11,117 | **4,825** | **5,030** | **1,262** |
| 差分 | 0 | **+76** | −77 | +1 |

problems（重複・不整合）は開始時・終了時とも 0。内訳：高度差分 10,902 件（対応 4,541→4,617／未対応 5,100→5,023／未検証 1,261→1,262）＋ base 215 件（対応 208／未対応 7、不変）。

## 2. 対応化した項目（76 件）と根拠

前提（E10 裁定）：値・メモリ内状態だけで完結する部分群は「実行開始時に空の仮想 FS」という開示付きモデルで実装可。以下は全て、実 CPython 3.12.3 の意味論を仮想 FS 上で忠実に再現できることを実測（アプリ出力と実機出力の完全一致＋例外クラス一致）で確認したものだけを反転した。

| 群 | 件数 | 項目 | 根拠（実測した意味論） |
|---|---|---|---|
| pathlib.Path の FS 系メソッド | 36 | absolute／chmod／cwd／exists／expanduser／glob／group／is_block_device／is_char_device／is_dir／is_fifo／is_file／is_junction／is_mount／is_socket／is_symlink／iterdir／lchmod／lstat／mkdir／open／owner／read_bytes／read_text／readlink／rename／replace／resolve／rglob／rmdir／samefile／stat／touch／unlink／write_bytes／write_text | モードは umask 0o022・固定ユーザ uid=0/gid=0 で実物どおり（mkdir(0o700)→0o40700 等）。rename／replace は新しい Path を返す、absolute() は正規化しない、resolve(strict) の不在時 FileNotFoundError、glob は隠しファイルを含む、read_text は汎用改行変換、write_text は文字数を返し newline 変換する、等を実機対照で確認。owner()/group() は固定ユーザ 'root' |
| glob | 2 | glob.glob／glob.iglob | '*' は隠しを除外（'.' 始まりか include_hidden=True で含む）、'**' 再帰は基底を '基底/' として含む、root_dir 指定時は接頭辞が付かない、**root_dir は dir_fd がある場合そのディレクトリ基準の相対**（実測で確定。当初の「root_dir 優先」の読みは誤りで実装・コメントとも是正）、bytes パターン対応 |
| filecmp | 20 | cmp／cmpfiles／clear_cache／dircmp クラス＋属性 14 件＋report／report_partial_closure／report_full_closure | shallow 署名は一致時の近道に過ぎず mtime が違えば内容比較に落ちることを実測。report の正確な形式（節見出しの「: 」＝ print 引数区切り由来、非空の節のみ、等）を実測どおり再現。dircmp 構築は遅延（FS に触れない） |
| linecache | 4 | getline／getlines（※）／checkcache／clearcache／lazycache | 読み取り失敗はキャッシュされない、最終行の改行補完、CRLF の汎用改行、lazycache は __name__＋get_source を持つ __loader__ がある場合のみ True、等を実測。※getlines は元から supported のため件数外（実装は同時に見直し） |
| u-os（os／fcntl） | 10 | os.chown／os.fchown／os.lchown／os.readlink／os.sync／os.lockf／os.error／fcntl.fcntl／fcntl.flock／fcntl.lockf | chown は fd も受け −1 は無変更。readlink は対象が存在すれば EINVAL(22)、不在は ENOENT。os.lockf は引数 3 つ必須・戻り値 None・不正 op は errno 22。fcntl は F_DUPFD／F_DUPFD_CLOEXEC／F_GETFD／F_SETFD／F_GETFL（O_LARGEFILE 32768 込みで実測 32770）／F_SETFL を実装し定数を追加。flock は fd＋ノード単位のレジストリで競合を再現。os.error は別名クラスとして登録（送出・捕捉は OSError と同一。`os.error is OSError` が False になる点は caution で開示） |
| shutil | 1 | shutil.chown | 名前解決はモデル DB {'root': 0} のみ。**数値文字列も名前として解決し LookupError**（実測）。名前解決がパス確認より先、引数なしは ValueError |
| hashlib | 1 | hashlib.file_digest | 実物 Lib/hashlib.py の手順どおり：digest 解決 → getbuffer 優先 → readinto かつ readable() を満たさなければ ValueError。テキストモードファイルは readinto を持たず ValueError |
| argparse | 1 | argparse.FileType | 構築時は mode を検証しない（実測）。呼出時に仮想 FS を開き、開けない場合は ArgumentTypeError。'-' はモデルに無いため未対応として開示 |
| xml.dom.minidom | 1 | parse | expatbuilder.parse の実物手順どおり、ファイル名として扱うのは **str だけ**。bytes・PathLike は read(size) を呼ぶ側に落ち、read が無ければ AttributeError（実測）。str は仮想 FS から読む |

あわせて仮想 FS 基盤（impl-advanced-vfs.js）に次を追加：stat の uid/gid（ノード保持、既定 0）の反映、ファイルオブジェクトの **readinto／readinto1**（バイナリのみ。テキストは AttributeError、readonly memoryview は TypeError）。

### 未検証へ分類した項目（1 件）

- **contextlib.chdir**：実装は入れた（構築・__enter__/__exit__ の直接呼び出し・例外時復帰・入れ子は実走照合済み）。ただし本エンジンの with 文は __enter__/__exit__ を呼ばない（B7 G4 の明記された裁定）ため、with 形式では切り替わらない。with での利用が前提の項目を supported と数えるのは虚偽になるため **unverified** とし、caution に制約を開示した。

### 実測で見つけて直した忠実度の欠陥（対応化と同時に是正）

- **pathlib.Path.read_text の newline 引数**：3.12.3 には存在せず実物は TypeError（3.13 で追加）。当初実装は黙って受理していたため、キーワード・位置とも実物どおり TypeError にした。
- **glob の root_dir＋dir_fd 同時指定**：当初「root_dir が優先」と読んでいたが、実測では root_dir は dir_fd 基準の相対（root_dir='sub'＋dir_fd='g' で 'g/sub' の中身）。実装とヘッダコメントを是正。
- **minidom.parse の PathLike／bytes**：当初はファイル名として受理していたが、実物 3.12.3 は AttributeError。expatbuilder の手順（str のみファイル名、それ以外は read(16384) の繰り返し）に合わせた。
- **hashlib.file_digest の受理条件**：当初は readinto の有無だけを見ていたが、実物は readable() の真値も必須（Lib/hashlib.py 一次資料で確認）。

## 3. 残置と具体化した理由

「ホスト必須」の一括りにせず、項目群ごとにボトルネックを具体化した（リファレンスの caution も同内容に更新）：

- **os.walk／os.fwalk／pathlib.Path.walk**：剪定意味論（yield した dirnames の書き換えを、生成器の再開後に再読する）が本質。エンジンの枯渇シンボル（EXH）は impl から取得できず、pull 型遅延イテレータで剪定を表現できない。eager 実体化では剪定が無言で壊れるため反転しない（理由を caution に具体化）。
- **pathlib の copy／copy_into／move／move_into／info と pathlib.types（5 件）**：3.14+ で追加され、モデルプラットフォーム（3.12.3）に存在しない。実測不能であり、土台の方式どおり「3.14 以降で追加」と理由を明示する未対応スタブのまま（呼び出しは理由付きで停止。テストで固定）。
- **リンク系（os.link／os.symlink／pathlib の hardlink_to／symlink_to）**：リンクは仮想 FS モデルの前提外（ノードにリンク種別が無い）。readlink は対象が常に EINVAL になる形でのみ対応化した。
- **pathlib.Path.home**：HOME 環境変数／ユーザ DB がモデルに無く、返す値を確定できない。
- **os.PathLike.__fspath__**：impl は実物どおり NotImplementedError に直したが、標準ライブラリクラスのサブクラス化自体がエンジン未対応で到達不能のため残置のまま（caution をその旨に具体化）。
- **pwd／grp**：ホストのユーザ／グループ DB の列挙・検索そのもの。Path.owner() の 'root' はモデルの単一固定ユーザの内部参照であり、pwd の公開とは区別する。
- **tokenize.open**：符号化宣言の検出が本質で、UTF-8 以外の復号は X1 領分（bytes／codecs）。
- **tabnanny.check／doctest.testfile／logging.handlers／zipfile／tarfile／wave 等**：ファイルを読む側ではなく、ソース解析・テスト実行・圧縮形式・アーカイブ形式・音声形式のエンジンが本質。仮想 FS 化では意味論が完結しない。
- **os.getuid／getpid 等の同一性関数群・supports_*・environ 系、statvfs／uname／sysconf 等のホスト事実、pipe／splice／mkfifo／mknod、eventfd／timerfd 系**：E10 裁定の維持（実ホストの同一性・状態が本質）。なお timerfd 系・statx 等は 3.12.3 のこのプラットフォームに**存在しない**ことを実測済みで、不在のままが正しい。
- **fcntl.ioctl／F_GETLK 等のロック構造体コマンド**：構造体（flock 構造体）の受け渡しが要り、値モデルで表現できない。

## 4. 既知の制限（caution で開示済みのものを含む）

- flock のブロッキング競合は待機を再現できず **BlockingIOError** で代用（LOCK_NB の有無によらない）。文書化されていない op 値（99 等）は実物がビット解釈で成功させるため、文書化された op のみ忠実に再現し、ゴミ入力の divergence は許容と裁定。
- pathlib.read_text／write_text の UTF-8 以外の encoding は名前付き未対応で停止（X1 の codecs 領分）。
- linecache の復号は BOM 除去＋UTF-8＋汎用改行のみ。符号化宣言（coding: 行）は再現しない。
- glob の '..' パターンと pathlib glob の '.' パターンは実物の病理的挙動（'..' をそのまま返す／IndexError になる CPython のバグ）を再現しない。
- os.error は別名を独立クラスとして登録するため `os.error is OSError` が False になる（実物は True）。送出・捕捉の意味論は同一。
- 時刻はモデルの論理時計（実行開始 1,700,000,000 秒・操作ごとに +1ms）で決まる。filecmp の shallow 判定はこの時計と utime の明示指定で決定的になる。

## 5. X1 ブロックとの境界・衝突候補

- **impl-advanced-vfs.js**（X1 衝突候補・最重要）：ノードの uid/gid を stat へ反映、ファイルクラスの readinto／readinto1 追加、ヘッダ前提コメントの所有者記述を更新。X1 が io／bytes 周りで同ファイルを触る場合は統合時に親が調整すること。
- impl-advanced-hashlib.js の file_digest は readinto 意味論に依存（ファイルオブジェクト側は vfs で実装済み。io.BytesIO は X1 領分のため未検証のまま）。
- bytes 型モデル・bytes 依存モジュール（io／struct／codecs）・未検証 1,261 件の再棚卸しは X1 の担当として一切手を付けていない。linecache／read_text の符号化系の残置も X1 領分として理由を明記した。

## 6. 既存テストの調整（旧状態を固定していたもの）

対応化に伴い、旧い未対応状態を固定していた既存テストを新しい実測済みの状態へ更新した（いずれも土台 ed2b80c で全通過していたもの）：

- muse-adv-b7-g13.test.js：状態分布 168/85/8 → **226/27/8**、F-04 の件数 168→226、ERROR_CASES の 5 件（read_text／Path.cwd／glob／cmp／dircmp）を新しい実物どおりの期待（FileNotFoundError、正のケースへの移動）に差し替え、F-04 の照合は複数行出力が本質の report 系に合わせ結合文字列の完全一致に変更（厳密さは維持）。
- muse-adv-b7-g13-expected.js：新規 supported 58 件の期待出力（実 CPython 実走値）を追加。
- muse-adv-b7-g10.test.js：状態分布 528/24/400 → **529/23/400**（minidom.parse の反転分）。
- muse-adv-b7-u.test.js：例外クラスの件数 115＋3 → **114＋4**（os.error の反転分。コメントに経緯を明記）。
- muse-adv-b7-g8.test.js／g8-expected.js：状態分布 495/102/133 → **499/98/133**（linecache 4 件の反転分）、F-04 件数 495→499、linecache の期待出力を追加、ERROR_CASES の getline（不在ファイルで停止する旧期待）を正のケース（実物どおり '' を返す）へ移動、linecache 例題が os 実装に依存するため import を追加。
- muse-adv-b7-g7.test.js：状態分布 348/20/38 → **349/19/38**（hashlib.file_digest の反転分）。
- group-advanced-g13.js：G13 の例題・実装が仮想 FS と os 実装（os.stat_result 等）に依存するようになったため impl-advanced-os.js の import を追加。

## 7. ゲート結果

- 新規テスト `tests/muse-x8-python-vfs.test.js`（＋期待値 `tests/muse-x8-expected.js`）：**5 件全通過**。内容＝対応化 77 件（76＋chdir）の example 実走照合、監査プローブ 17 件（エラー部位／モード／所有権／ロック競合／符号化境界など別手法の再照合）、残置の未対応停止確認、3.14+ 項目の理由付き停止確認、欠落属性の AttributeError 確認。期待値は全て実 CPython 3.12.3 の実走生成。
- 影響する既存テスト：muse-e10-python-u／muse-adv-b7-g7／g8／g10／g12／g13／u／r1／foundation 等の関連分は**全通過**（上記調整分を含む）。
- 全スイート（`npm test`、TZ=Asia/Tokyo）：最終実行で **7,865 件中 7,861 件通過・3 件失敗**。失敗 3 件は全て非 Python エンジンの「2000 path cap」系（cmd／監査マクロ／エンジン既定値）で、いずれも約10秒境界のタイミング性失敗。土台（repo-reffix ed2b80c）対照で裁定済み：当該ファイル群は単体実行では両ツリーとも全通過し、負荷をかけた条件では土台側でも同族の失敗が再現する。**X8 の変更に起因する失敗はゼロ**。Python 関連の失敗もゼロ。
- example／プローブの実機照合：反転 77 件の example と監査プローブ 17 件は、アプリ出力と実 CPython 3.12.3 出力（例外クラス含む）が**全件一致**（テスト外の独立照合でも確認）。

## 8. 変更ファイル一覧

- 実装（12）：impl-advanced-vfs.js／impl-advanced-os.js／impl-advanced-pathlib.js／impl-advanced-glob.js／impl-advanced-filecmp.js／impl-advanced-linecache.js／impl-advanced-shutil.js／impl-advanced-hashlib.js／impl-advanced-argparse.js／impl-advanced-contextlib.js／impl-advanced-xml-dom-minidom.js／group-advanced-g13.js
- リファレンス（11）：reference-advanced-u-os.js／reference-advanced-pathlib.js／reference-advanced-pathlib-types.js／reference-advanced-glob.js／reference-advanced-filecmp.js／reference-advanced-linecache.js／reference-advanced-u-data-files.js／reference-advanced-hashlib.js／reference-advanced-argparse.js／reference-advanced-contextlib.js／reference-advanced-xml-dom-minidom.js
- テスト：新規 muse-x8-python-vfs.test.js／muse-x8-expected.js、既存調整 muse-adv-b7-g7.test.js／muse-adv-b7-g8.test.js／muse-adv-b7-g8-expected.js／muse-adv-b7-g10.test.js／muse-adv-b7-g13.test.js／muse-adv-b7-g13-expected.js／muse-adv-b7-u.test.js
- 作業用ファイル（scratch-x8/、dbg-x8.mjs）はコミットに含めない。
