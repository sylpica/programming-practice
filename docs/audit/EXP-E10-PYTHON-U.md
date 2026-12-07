# EXP-E10-PYTHON-U：拡張フェーズ第10ブロック E10（Python u 群＝未対応 4,899 件の対応化）報告書

- 実施日：2026-11-19
- 対象：種別 `python` の高度差分のうち u 群 11 ファイル（`js/types/python/reference-advanced-u-*.js`）。土台は正本 repo-reffix HEAD df9ca59（修正バッチ29）のコピー `work/exp-e10-python-u/`。
- 前提裁定（親裁定 2026-11-19）：値とメモリ内状態だけで完結する部分は仮想ファイルシステムモデル（実行開始時は空、内容はモデル内部の状態として保持し、前提を項目 caution に開示。E5 の C stdio メモリ内モデルが前例）で対応化してよい。実ホストが要る部分（プロセス生成・ネットワーク・GUI・実ファイルシステムへの副作用・シグナル・スレッド・実時刻や実環境への依存）は未対応のままとし、理由を項目ごとに具体化する。
- 判定はすべて実 CPython 3.12.3（`/usr/bin/python3`、検証済み）との差分照合。仮想 FS の初期状態は実側でも空の一時ディレクトリ（cwd）に揃え、umask 0o022・stdin は /dev/null・PYTHONHASHSEED=0 の条件で操作列の結果を照合した。

## (a) 母集団の実測と仕分け結果

母集団は **4,899 件**（全件 status `unsupported`）を実測で再確認した。ファイル別：u-tkinter 710／u-os 596／u-asyncio 512／u-term 478／u-net-services 456／u-win 397／u-net 389／u-data-files 389／u-proc 361／u-tkinter-sub 329／u-runtime 282。種別内訳：method 1,714／data 1,091／function 1,059／class 526／attribute 391／exception 118。

仕分けの線は次のとおり。

- **対応化（460 件）**：仮想 FS・実測値・純粋計算だけで完結する群（下記 (b)）。
- **残置（4,439 件）**：実ホスト必須の群。u-os 内の残置は汎用文面を全件廃し、項目ごとの具体的な理由へ置換した（下記 (d)）。他ファイルは B7 時点のモジュール単位の機構理由が既に具体的であるため維持した。

## (b) 対応化 460 件の内訳

| 群 | 件数 | 内容 |
| --- | ---: | --- |
| os データ定数 | 167 | Linux／CPython 3.12.3 の実測値で登録（int／str／bool／None／名前対応表 dict 3 件含む） |
| os 不在データ | 59 | モデルプラットフォームに存在しないデータ名。実物どおり AttributeError になることを対応として反転（E1 の sys.winver 等の前例） |
| os 純粋関数 | 18 | strerror／fsencode／fsdecode／fspath／ctermid／device_encoding／W* 8 件／waitstatus_to_exitcode／major／minor／makedev |
| os 仮想 FS 関数 | 57 | open／close／read／write／pread／pwrite／readv／writev／preadv／pwritev／lseek／dup／dup2／fdopen／fstat／ftruncate／truncate／fsync／fdatasync／get_blocking／set_blocking／get_inheritable／set_inheritable／isatty／ttyname／memfd_create／posix_fadvise／posix_fallocate／sendfile／copy_file_range／getcwd／getcwdb／chdir／fchdir／listdir／scandir／mkdir／makedirs／rmdir／removedirs／remove／unlink／rename／replace／renames／stat／lstat／chmod／fchmod／utime／access／umask／getxattr／setxattr／listxattr／removexattr |
| os.path | 34 | 純粋パス計算 15（join／split／splitext／splitdrive／splitroot／basename／dirname／normpath／normcase／isabs／abspath／realpath／relpath／commonpath／commonprefix）＋FS 照会 14（exists／lexists／isfile／isdir／islink／isjunction／ismount／getsize／getmtime／getatime／getctime／samefile／sameopenfile／samestat のうち実測で確定した形）＋expanduser／expandvars（展開先が定まらない場合の実物どおり「展開しない」）＋データ 3（supports_unicode_filenames=False／ALLOW_MISSING／ALL_BUT_LAST は不在として反転） |
| os のクラス群 | 60 | stat_result（クラス＋属性 26。うち実在 16＋不在 10 を AttributeError として反転）／statvfs_result（クラス＋属性 11）／terminal_size（クラス＋属性 2）／uname_result（クラス＋属性 5）／sched_param（クラス＋属性 1）／DirEntry（クラス＋属性 2＋メソッド 6）／scandir.close／os.PathLike（抽象クラスのため実物どおり TypeError で構築不可） |
| fcntl データ | 4 | LOCK_SH／LOCK_EX／LOCK_NB／LOCK_UN（実測値） |
| __future__ | 13 | 機能フラグ 9（実測の _Feature 値）＋_Feature クラス＋compiler_flag／getOptionalRelease／getMandatoryRelease |
| atexit | 2 | register（引数の関数をそのまま返す）／unregister。コールバックは実行されない（プロセス終了の概念が無い）ことを caution に開示 |
| tempfile | 15 | tempdir／gettempdir／gettempdirb／gettempprefix／gettempprefixb／mkstemp／mkdtemp／mktemp／TemporaryFile／NamedTemporaryFile／SpooledTemporaryFile（＋rollover）／TemporaryDirectory（＋name／cleanup） |
| shutil | 19 | copyfile／copy／copy2／copymode／copystat／copyfileobj／copytree／rmtree／move／get_archive_formats／get_unpack_formats／register・unregister_archive_format／register・unregister_unpack_format／ignore_patterns＋例外 3（Error／SameFileError／SpecialFileError） |
| fileinput | 11 | input／FileInput／filename／lineno／filelineno／isfirstline／isstdin／fileno／nextfile／close／hook_encoded |
| **合計** | **460** | u-os 400／u-runtime 15／u-data-files 45 |

F-02 合成総数への影響（台帳反映は統合時に親が実施）：対応 9,864＋460＝**10,324**、未対応 13,425−460＝**12,965**、未検証 1,303 は不変、総数 24,592 は不変。

## (c) モデルの前提と開示

仮想 FS モデルの前提は、各項目の caution に開示したうえで、再現できない操作は正直に停止させる形で実装した。

- FS は実行開始時に `/` と `/tmp` だけが存在し、カレントディレクトリは `/`。内容はメモリ内に保持し、実ファイルには触れない。
- 権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定する。st_dev は固定値 1、st_ino はモデルが割り当てる連番、ディレクトリの st_size は固定 4096、st_blksize は 4096、st_blocks は空ファイルで 0・それ以外は 4096 バイト単位の割り当てで換算する。
- 時刻はモデルの論理時計（開始値 1,700,000,000 秒、変更操作ごとに +1ms）で決まる。utime で指定した値はそのまま返る。
- リンク（ハード／シンボリック）・マウント・端末は再現しない。ismount はルートだけがマウントポイント、islink／isjunction は常に False、isatty は常に False、ttyname は常に OSError（ENOTTY）、device_encoding は常に None（いずれも実物で該当しない場合の値と一致する形）。
- scandir の項目は呼び出し時点の内容で固定される（スナップショット）。fileinput は内容を input()／FileInput() 生成時点で読み込む。tempfile の名前はモデル内で決定的に生成する（衝突時は実物と同様に引き直す）。
- 標準 fd 0 は読み取りで常に EOF（/dev/null 相当）、fd 1／2 への書き込みはプログラム出力へ送る。fstat での標準 fd は固定のキャラクタデバイス（モード 0o20000｜0o666）として扱う。
- アクセスモード値 3 の fd は、glibc 実測（open は成功し読み書きとも EBADF）どおりに再現した。
- 直接構築した stat_result の ns 系属性と st_blksize／st_blocks／st_rdev は実物どおり None、statvfs_result の f_fsid も構築時は None（いずれも実測）。

既知の表現差異（実害の小さいものとして開示）：

- テキストファイルオブジェクトの型名は `_io.TextIOWrapper`（io モジュール側の未検証プレースホルダが `io.*` 名を所有するため）。TemporaryFile の型 `_io.BufferedRandom` は実物と一致。
- os.uname_result／os.sched_param の構築は posix.* の限定名で値を生成する（repr は実物どおり posix 表記になる）。`type(x) is os.uname_result` の同一性はモデルでは保証しない。
- fileinput の StringIO 相当の扱いは無く、対象は仮想 FS 上のファイルのみ。エンジン全体の制限として `with` 文は __enter__／__exit__ を呼ばないため、例題は明示的な close()／cleanup() で書いた。
- os.environ／os.environb／posix.environ と、プラットフォーム不在の関数名（os.statx 等）は、属性自体を提供しない形（AttributeError）で停止する。理由は各項目の caution に記載した。
- tempfile.gettempdir() は実物どおり tempfile.tempdir へ値を書き戻す（同一プロセス内では実物と同じく残る）。

## (d) 残置 4,439 件の理由分類

| 区分 | 件数 | 理由の要点 |
| --- | ---: | --- |
| u-tkinter／u-tkinter-sub | 1,039 | GUI（実ウィンドウ・イベントループ）が必要 |
| u-asyncio | 512 | イベントループ・スレッド・サブインタプリタ等の実行環境が必要（asyncio／threading／_thread／select／selectors／concurrent を含む） |
| u-term | 478 | 実端末・curses・端末制御が必要 |
| u-net-services | 456 | HTTP／FTP／IMAP／POP3 等のネットワーク通信、サーバ起動が必要 |
| u-win | 397 | Windows 固有 API（モデルプラットフォームに存在しないものを含む） |
| u-net | 389 | ソケット／TLS のネットワーク通信、サーバ起動が必要 |
| u-proc | 361 | 外部プロセス生成、プロセス間通信、シグナル、リソース制限、syslog が必要 |
| u-data-files 残置 | 344 | sqlite3 103（実 DB エンジン）／mailbox 126（実メールボックス形式）／mmap 76（実ファイルとの同期意味論）／dbm 23（実 DB ファイル）／shelve 8（dbm＋pickle 依存）／shutil 7（chown＝所有権、disk_usage＝実容量、which＝実 PATH、make_archive／unpack_archive＝実フォーマット圧縮・展開、get_terminal_size＝実端末、rmtree.avoids_symlink_attacks＝関数オブジェクトの属性）／fileinput.hook_compressed 1（gzip／bzip2 の実デコーダ） |
| u-runtime 残置 | 267 | test.support 192（CPython 自身のテスト支援用で学習題材でない）／sys.monitoring 12（実インタプリタの監視基盤）／profiling.tracing 11（実インタプリタのトレース基盤）／venv 11（実環境の作成）／webbrowser 10（実ブラウザ起動）／encodings 7（コーデック登録機構との結合）／py_compile 6（実ファイルへのバイトコード書き出し）／compileall 3／pickletools 3（pickle 逆アセンブルは本モデルの対象外）／getpass 3（実端末入力）／pty 3（疑似端末）／runpy 2／ensurepip 2／zipapp 2（実ファイル書き出し） |
| u-os 残置 | 196 | 実装済み関数のスタブ 116（プロセス生成・実行・終了 25／ユーザ・グループ DB と資格情報 19／実ホスト構成・負荷・実時刻 10／プロセスグループ・セッション 10／スケジューリング状態 10／他プロセス監視・シグナル 8／環境変数 5／所有権 3／イベント通知 3／スケジューリング優先度 3／リンク 3／walk・fwalk 2／乱数源 2／疑似端末 2／特殊ファイル 2／パイプ 2／名前空間 2／chroot・get_terminal_size・lockf・splice・sync 各 1）＋プラットフォーム不在関数 24（statx／timerfd 系等）＋statx 属性群 35（statx 自体が存在しない）＋個別 21（environ 系 3／supports_* 集合 4／os.error 1／os.PathLike.__fspath__ 1／os.path.isdevdrive・isreserved 2／fcntl 関数 4／pwd 3／grp 3） |

## (e) 実装

新規ファイル 6 件（いずれも `js/types/python/`）：

- `impl-advanced-vfs.js`：仮想 FS の中核（ノード／fd 層／stat_result・DirEntry・scandir イテレータ・ファイルオブジェクト／strerror 全表（errno 0〜139 実測）／UTF-8＋surrogateescape コーデック／OSError サブクラスの errno 対応表）。
- `impl-advanced-os.js`：os／os.path／fcntl の登録（データ 167 件は実測値、純粋関数、VFS 関数 57、structseq クラス群、未対応 116 件は理由付きスタブ）。
- `impl-advanced-future.js`：__future__（_Feature の実測タプル）と atexit。
- `impl-advanced-tempfile.js`、`impl-advanced-shutil.js`、`impl-advanced-fileinput.js`。

基盤修正 1 件：`engine.js` の stdlibCtx に実行単位の状態バッグ `ctx.run` を追加した（B7 の基盤修正 F-A〜F-J と同格の扱い。簡易モードと既存の全実装に対して無影響で、E10 の実装だけが per-run 状態の保持に使う）。`advanced-engine.js` には新規 6 ファイルの import を追加した。簡易モードの挙動は変更していない。

ピンの更新 2 件（いずれも理由をテスト内に明記）：

- `tests/muse-adv-b7-foundation.test.js`：未登録モジュールのピン `import os` を、os の登録に伴い `import socket`（未登録のまま）へ移した。
- `tests/muse-adv-b7-u.test.js`：正規形・特記・backlog 文面の照合を status でスコープした（unsupported は従来どおり全件照合、supported 460 件は example を含む正規形で別途照合。例外件数は unsupported 115＋supported 3 に分けて固定）。件数・名前集合・source・syntax の照合は全件不変。

## (f) ブロック内監査（別手法による再照合）

対応化 460 件の example を実 CPython 3.12.3 で 1 件ずつ実走して得た期待値とアプリ出力を照合するテスト（`tests/muse-e10-python-u.test.js`＋`tests/muse-e10-expected.js`）に加え、example とは別手法の監査プローブ 19 本で再照合した：パス文字列ファズ（str／bytes、数百ケースの join／split／splitext／normpath／relpath／commonpath／commonprefix／splitroot 等）、VFS 操作列 8 本（追記・シーク、rename 連鎖、fd の付け替え、pread／pwrite／readv／writev、truncate・utime、xattr・dir_fd、scandir・DirEntry、sendfile・copy_file_range・memfd）、structseq 構築プローブ、エラー部位 2 本（32 部位で例外クラスと errno を照合）、データ一括ダンプ、__future__／atexit／tempfile／shutil／fileinput／ファイルオブジェクトのモード別読み書き／strerror・wait 状態の変種プローブ。結果は **全件一致・誤対応化ゼロ**。

監査の過程で発見し修正した実欠陥 6 件（いずれも修正後に再照合して一致を確認）：

1. rename でファイル→非空ディレクトリを ENOTEMPTY としていた（実測は EISDIR）。ファイル→ディレクトリは空・非空を問わず EISDIR、ディレクトリ→非空ディレクトリが ENOTEMPTY に是正。
2. copy_file_range が位置引数の offset_src／offset_dst を無視していた。
3. アクセスモード値 3 を EINVAL で拒否していた（glibc 実測は open 成功・読み書き EBADF）。
4. structseq（stat_result／statvfs_result／terminal_size／uname_result）に tuple の count／index が無かった。
5. 構築した stat_result の st_blksize／st_blocks／st_rdev が None でなかった（実測は None）。あわせて st_blocks の換算を 4096 バイト単位の割り当てに是正。
6. scandir イテレータが next() で使えなかった（エンジンの next() は ITER 値を要求する）。csv reader の前例どおり ITER ハイブリッド化し、next／for／list が同じ消費位置を共有するようにした。

また、残置の代表 13 項目（os.getpid／os.uname／os.statvfs／os.walk／os.environ／os.statx／shutil.which／shutil.disk_usage／fileinput.hook_compressed／asyncio／socket／tkinter／subprocess の import）が正直に停止すること（未対応、または属性不在の AttributeError）も同テストで確認した。

## (g) ゲート結果（自ツリー、df9ca59＋E10 変更）

- E10 専用テスト（`tests/muse-e10-python-u.test.js`、3 件）：全通過（460 件の example 実走照合＋監査プローブ 19 本＋残置の停止確認）。
- 全スイート UTC：7,695 件中 pass 7,692／fail 2／skipped 1。fail の内訳は precache 振り分け 1 件（下記）と powershell path-cap 1 件。
- 全スイート JST：7,695 件中 pass 7,691／fail 3／skipped 1。fail の内訳は precache 1 件と path-cap 系 2 件（powershell／cmd）。
- **precache の fail は統合時に親が実施する再生成で解消される前提のもの**（新規 impl 6 ファイルが収載・遅延の振り分け表に未登録。E6 の統合時と同型）。本ブロックでは precache に触れていない。
- path-cap 系 2 件は時刻・負荷依存のフレークと裁定した：powershell は単独実行でベースツリー（df9ca59 素の状態）と自ツリーの双方が通過し、cmd は単独実行でもベースツリーと自ツリーが同一の失敗（10 秒時点でパス数 1≠2000）を示した。すなわち E10 の変更に起因する回帰ではなく、本 VM の CPU スロットリング下でテスト自身の時間予算を使い切る環境性の失敗である。
- B7-U／B7 基盤のピンテストは更新後に全通過。簡易モードのテスト群にも影響は出ていない（エンジン変更は ctx.run の追加のみ）。

## (h) 統合時に親への引き継ぎ

- precache の再生成（新規 impl 6 ファイルの振り分け）が必要。
- 台帳・F-02 への反映：対応＋460（10,324）／未対応 −460（12,965）。対象は u-os／u-runtime／u-data-files の 3 ファイル分。
- 作業用ファイル（照合コーパス生成器・実測ダンプ等）はクローンの `scratch/` に未コミットのまま残してある（成果物ではない）。
