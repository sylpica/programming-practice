/* 高度モード B7 G6：time モジュールのリファレンス項目（全55件・正規形＋status）。
 * 一次情報：公式ドキュメント 3.15 library/time と CPython 3.12.3 実走。 */
export const referenceAdvanced = [
 {
  "name": "time.CLOCK_BOOTTIME",
  "category": "標準ライブラリ",
  "syntax": "time.CLOCK_BOOTTIME",
  "description": "clock_gettime 等で使うクロック識別子（int）。",
  "example": "import time\nprint(time.CLOCK_BOOTTIME)",
  "caution": "値はモデルプラットフォーム（Linux）のクロック ID の実測値に固定しています。他のプラットフォームでは値や有無が異なります。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/time.html#time.CLOCK_BOOTTIME"
 },
 {
  "name": "time.CLOCK_HIGHRES",
  "category": "標準ライブラリ",
  "syntax": "time.CLOCK_HIGHRES",
  "description": "clock_gettime 等で使うクロック識別子（int）。",
  "example": "import time\nprint(time.CLOCK_HIGHRES)",
  "caution": "モデルプラットフォーム（Linux）には存在しないクロック ID です（macOS／BSD 系の定数）。アクセスすると AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/time.html#time.CLOCK_HIGHRES"
 },
 {
  "name": "time.CLOCK_MONOTONIC",
  "category": "標準ライブラリ",
  "syntax": "time.CLOCK_MONOTONIC",
  "description": "clock_gettime 等で使うクロック識別子（int）。",
  "example": "import time\nprint(time.CLOCK_MONOTONIC)",
  "caution": "値はモデルプラットフォーム（Linux）のクロック ID の実測値に固定しています。他のプラットフォームでは値や有無が異なります。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/time.html#time.CLOCK_MONOTONIC"
 },
 {
  "name": "time.CLOCK_MONOTONIC_RAW",
  "category": "標準ライブラリ",
  "syntax": "time.CLOCK_MONOTONIC_RAW",
  "description": "clock_gettime 等で使うクロック識別子（int）。",
  "example": "import time\nprint(time.CLOCK_MONOTONIC_RAW)",
  "caution": "値はモデルプラットフォーム（Linux）のクロック ID の実測値に固定しています。他のプラットフォームでは値や有無が異なります。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/time.html#time.CLOCK_MONOTONIC_RAW"
 },
 {
  "name": "time.CLOCK_MONOTONIC_RAW_APPROX",
  "category": "標準ライブラリ",
  "syntax": "time.CLOCK_MONOTONIC_RAW_APPROX",
  "description": "clock_gettime 等で使うクロック識別子（int）。",
  "example": "import time\nprint(time.CLOCK_MONOTONIC_RAW_APPROX)",
  "caution": "モデルプラットフォーム（Linux）には存在しないクロック ID です（macOS／BSD 系の定数）。アクセスすると AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/time.html#time.CLOCK_MONOTONIC_RAW_APPROX"
 },
 {
  "name": "time.CLOCK_PROCESS_CPUTIME_ID",
  "category": "標準ライブラリ",
  "syntax": "time.CLOCK_PROCESS_CPUTIME_ID",
  "description": "clock_gettime 等で使うクロック識別子（int）。",
  "example": "import time\nprint(time.CLOCK_PROCESS_CPUTIME_ID)",
  "caution": "値はモデルプラットフォーム（Linux）のクロック ID の実測値に固定しています。他のプラットフォームでは値や有無が異なります。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/time.html#time.CLOCK_PROCESS_CPUTIME_ID"
 },
 {
  "name": "time.CLOCK_PROF",
  "category": "標準ライブラリ",
  "syntax": "time.CLOCK_PROF",
  "description": "clock_gettime 等で使うクロック識別子（int）。",
  "example": "import time\nprint(time.CLOCK_PROF)",
  "caution": "モデルプラットフォーム（Linux）には存在しないクロック ID です（macOS／BSD 系の定数）。アクセスすると AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/time.html#time.CLOCK_PROF"
 },
 {
  "name": "time.CLOCK_REALTIME",
  "category": "標準ライブラリ",
  "syntax": "time.CLOCK_REALTIME",
  "description": "clock_gettime 等で使うクロック識別子（int）。",
  "example": "import time\nprint(time.CLOCK_REALTIME)",
  "caution": "値はモデルプラットフォーム（Linux）のクロック ID の実測値に固定しています。他のプラットフォームでは値や有無が異なります。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/time.html#time.CLOCK_REALTIME"
 },
 {
  "name": "time.CLOCK_TAI",
  "category": "標準ライブラリ",
  "syntax": "time.CLOCK_TAI",
  "description": "clock_gettime 等で使うクロック識別子（int）。",
  "example": "import time\nprint(time.CLOCK_TAI)",
  "caution": "値はモデルプラットフォーム（Linux）のクロック ID の実測値に固定しています。他のプラットフォームでは値や有無が異なります。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/time.html#time.CLOCK_TAI"
 },
 {
  "name": "time.CLOCK_THREAD_CPUTIME_ID",
  "category": "標準ライブラリ",
  "syntax": "time.CLOCK_THREAD_CPUTIME_ID",
  "description": "clock_gettime 等で使うクロック識別子（int）。",
  "example": "import time\nprint(time.CLOCK_THREAD_CPUTIME_ID)",
  "caution": "値はモデルプラットフォーム（Linux）のクロック ID の実測値に固定しています。他のプラットフォームでは値や有無が異なります。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/time.html#time.CLOCK_THREAD_CPUTIME_ID"
 },
 {
  "name": "time.CLOCK_UPTIME",
  "category": "標準ライブラリ",
  "syntax": "time.CLOCK_UPTIME",
  "description": "clock_gettime 等で使うクロック識別子（int）。",
  "example": "import time\nprint(time.CLOCK_UPTIME)",
  "caution": "モデルプラットフォーム（Linux）には存在しないクロック ID です（macOS／BSD 系の定数）。アクセスすると AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/time.html#time.CLOCK_UPTIME"
 },
 {
  "name": "time.CLOCK_UPTIME_RAW",
  "category": "標準ライブラリ",
  "syntax": "time.CLOCK_UPTIME_RAW",
  "description": "clock_gettime 等で使うクロック識別子（int）。",
  "example": "import time\nprint(time.CLOCK_UPTIME_RAW)",
  "caution": "モデルプラットフォーム（Linux）には存在しないクロック ID です（macOS／BSD 系の定数）。アクセスすると AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/time.html#time.CLOCK_UPTIME_RAW"
 },
 {
  "name": "time.CLOCK_UPTIME_RAW_APPROX",
  "category": "標準ライブラリ",
  "syntax": "time.CLOCK_UPTIME_RAW_APPROX",
  "description": "clock_gettime 等で使うクロック識別子（int）。",
  "example": "import time\nprint(time.CLOCK_UPTIME_RAW_APPROX)",
  "caution": "モデルプラットフォーム（Linux）には存在しないクロック ID です（macOS／BSD 系の定数）。アクセスすると AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/time.html#time.CLOCK_UPTIME_RAW_APPROX"
 },
 {
  "name": "time.altzone",
  "category": "標準ライブラリ",
  "syntax": "time.altzone",
  "description": "夏時間適用時のローカルタイムゾーンの UTC オフセット（秒、西向きが正）。",
  "example": "import time\nprint(time.altzone)",
  "caution": "現地タイムゾーン設定と現在時刻に依存するため確定できません。未検証です。",
  "status": "unverified",
  "source": "https://docs.python.org/ja/3.15/library/time.html#time.altzone"
 },
 {
  "name": "time.asctime",
  "category": "標準ライブラリ",
  "syntax": "time.asctime([t])",
  "description": "struct_time や9要素タプルを「Tue Jan  2 03:04:05 2024」形式の文字列にする。",
  "example": "import time\nprint(time.asctime((2024, 1, 2, 3, 4, 5, 1, 2, -1)))",
  "caution": "引数を省略すると現在のローカル時刻を使うため、本アプリでは結果が未確定値として扱われます。曜日・月名は英語（C ロケール）。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/time.html#time.asctime"
 },
 {
  "name": "time.clock_getres",
  "category": "標準ライブラリ",
  "syntax": "time.clock_getres(clk_id)",
  "description": "指定クロックの分解能（秒、float）を返す。",
  "example": "import time\nprint(time.clock_getres(time.CLOCK_MONOTONIC))",
  "caution": "時刻源の分解能はプラットフォームで決まるため確定できません。未検証です。",
  "status": "unverified",
  "source": "https://docs.python.org/ja/3.15/library/time.html#time.clock_getres"
 },
 {
  "name": "time.clock_gettime",
  "category": "標準ライブラリ",
  "syntax": "time.clock_gettime(clk_id)",
  "description": "指定クロックの現在値（秒、float）を返す。",
  "example": "import time\nprint(time.clock_gettime(time.CLOCK_REALTIME))",
  "caution": "時刻源の実測値で、値が確定できません。未検証です。",
  "status": "unverified",
  "source": "https://docs.python.org/ja/3.15/library/time.html#time.clock_gettime"
 },
 {
  "name": "time.clock_gettime_ns",
  "category": "標準ライブラリ",
  "syntax": "time.clock_gettime_ns(clk_id)",
  "description": "指定クロックの現在値をナノ秒（int）で返す。",
  "example": "import time\nprint(time.clock_gettime_ns(time.CLOCK_REALTIME))",
  "caution": "時刻源の実測値で、値が確定できません。未検証です。",
  "status": "unverified",
  "source": "https://docs.python.org/ja/3.15/library/time.html#time.clock_gettime_ns"
 },
 {
  "name": "time.clock_settime",
  "category": "標準ライブラリ",
  "syntax": "time.clock_settime(clk_id, secs)",
  "description": "指定クロックの現在値を設定する。",
  "example": "import time\ntime.clock_settime(time.CLOCK_REALTIME, 0)",
  "caution": "本アプリの高度モードでは未対応です。システム時計を変更する副作用があるため。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/time.html#time.clock_settime"
 },
 {
  "name": "time.clock_settime_ns",
  "category": "標準ライブラリ",
  "syntax": "time.clock_settime_ns(clk_id, secs_ns)",
  "description": "指定クロックの現在値をナノ秒で設定する。",
  "example": "import time\ntime.clock_settime_ns(time.CLOCK_REALTIME, 0)",
  "caution": "本アプリの高度モードでは未対応です。システム時計を変更する副作用があるため。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/time.html#time.clock_settime_ns"
 },
 {
  "name": "time.ctime",
  "category": "標準ライブラリ",
  "syntax": "time.ctime([secs])",
  "description": "タイムスタンプをローカル時刻の文字列にする。",
  "example": "import time\nprint(time.ctime(0))",
  "caution": "現地タイムゾーン設定と現在時刻に依存するため確定できません。未検証です。",
  "status": "unverified",
  "source": "https://docs.python.org/ja/3.15/library/time.html#time.ctime"
 },
 {
  "name": "time.daylight",
  "category": "標準ライブラリ",
  "syntax": "time.daylight",
  "description": "ローカルタイムゾーンに夏時間があるか（0／非0）。",
  "example": "import time\nprint(time.daylight)",
  "caution": "現地タイムゾーン設定と現在時刻に依存するため確定できません。未検証です。",
  "status": "unverified",
  "source": "https://docs.python.org/ja/3.15/library/time.html#time.daylight"
 },
 {
  "name": "time.get_clock_info",
  "category": "標準ライブラリ",
  "syntax": "time.get_clock_info(name)",
  "description": "クロックの実装情報（implementation／monotonic／adjustable／resolution）を返す。",
  "example": "import time\nprint(time.get_clock_info('monotonic'))",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。resolution は clock_gettime の分解能です。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/time.html#time.get_clock_info"
 },
 {
  "name": "time.gmtime",
  "category": "標準ライブラリ",
  "syntax": "time.gmtime([secs])",
  "description": "タイムスタンプを UTC の struct_time に変換する。秒の小数部は切り捨て方向に処理される。",
  "example": "import time\nprint(time.gmtime(0).tm_year)",
  "caution": "引数を省略すると現在の時刻を使うため、本アプリでは結果が未確定値として扱われます。",
  "status": "supported",
  "returns": "struct_time",
  "source": "https://docs.python.org/ja/3.15/library/time.html#time.gmtime"
 },
 {
  "name": "time.localtime",
  "category": "標準ライブラリ",
  "syntax": "time.localtime([secs])",
  "description": "タイムスタンプをローカル時刻の struct_time に変換する。",
  "example": "import time\nprint(time.localtime(0))",
  "caution": "現地タイムゾーン設定と現在時刻に依存するため確定できません。未検証です。",
  "status": "unverified",
  "source": "https://docs.python.org/ja/3.15/library/time.html#time.localtime"
 },
 {
  "name": "time.mktime",
  "category": "標準ライブラリ",
  "syntax": "time.mktime(t)",
  "description": "ローカル時刻の struct_time から POSIX タイムスタンプを返す。",
  "example": "import time\nprint(time.mktime((2024, 1, 2, 3, 4, 5, 1, 2, -1)))",
  "caution": "現地タイムゾーン設定と現在時刻に依存するため確定できません。未検証です。",
  "status": "unverified",
  "source": "https://docs.python.org/ja/3.15/library/time.html#time.mktime"
 },
 {
  "name": "time.monotonic",
  "category": "標準ライブラリ",
  "syntax": "time.monotonic()",
  "description": "単調クロックの現在値を返す。",
  "example": "import time\nprint(time.monotonic())",
  "caution": "時刻源の実測値で、値が確定できません。未検証です。",
  "status": "unverified",
  "source": "https://docs.python.org/ja/3.15/library/time.html#time.monotonic"
 },
 {
  "name": "time.monotonic_ns",
  "category": "標準ライブラリ",
  "syntax": "time.monotonic_ns()",
  "description": "単調クロック（ナノ秒）の現在値を返す。",
  "example": "import time\nprint(time.monotonic_ns())",
  "caution": "時刻源の実測値で、値が確定できません。未検証です。",
  "status": "unverified",
  "source": "https://docs.python.org/ja/3.15/library/time.html#time.monotonic_ns"
 },
 {
  "name": "time.perf_counter",
  "category": "標準ライブラリ",
  "syntax": "time.perf_counter()",
  "description": "性能カウンタの現在値を返す。",
  "example": "import time\nprint(time.perf_counter())",
  "caution": "時刻源の実測値で、値が確定できません。未検証です。",
  "status": "unverified",
  "source": "https://docs.python.org/ja/3.15/library/time.html#time.perf_counter"
 },
 {
  "name": "time.perf_counter_ns",
  "category": "標準ライブラリ",
  "syntax": "time.perf_counter_ns()",
  "description": "性能カウンタ（ナノ秒）の現在値を返す。",
  "example": "import time\nprint(time.perf_counter_ns())",
  "caution": "時刻源の実測値で、値が確定できません。未検証です。",
  "status": "unverified",
  "source": "https://docs.python.org/ja/3.15/library/time.html#time.perf_counter_ns"
 },
 {
  "name": "time.process_time",
  "category": "標準ライブラリ",
  "syntax": "time.process_time()",
  "description": "プロセス CPU 時間の現在値を返す。",
  "example": "import time\nprint(time.process_time())",
  "caution": "時刻源の実測値で、値が確定できません。未検証です。",
  "status": "unverified",
  "source": "https://docs.python.org/ja/3.15/library/time.html#time.process_time"
 },
 {
  "name": "time.process_time_ns",
  "category": "標準ライブラリ",
  "syntax": "time.process_time_ns()",
  "description": "プロセス CPU 時間（ナノ秒）の現在値を返す。",
  "example": "import time\nprint(time.process_time_ns())",
  "caution": "時刻源の実測値で、値が確定できません。未検証です。",
  "status": "unverified",
  "source": "https://docs.python.org/ja/3.15/library/time.html#time.process_time_ns"
 },
 {
  "name": "time.thread_time",
  "category": "標準ライブラリ",
  "syntax": "time.thread_time()",
  "description": "スレッド CPU 時間の現在値を返す。",
  "example": "import time\nprint(time.thread_time())",
  "caution": "時刻源の実測値で、値が確定できません。未検証です。",
  "status": "unverified",
  "source": "https://docs.python.org/ja/3.15/library/time.html#time.thread_time"
 },
 {
  "name": "time.thread_time_ns",
  "category": "標準ライブラリ",
  "syntax": "time.thread_time_ns()",
  "description": "スレッド CPU 時間（ナノ秒）の現在値を返す。",
  "example": "import time\nprint(time.thread_time_ns())",
  "caution": "時刻源の実測値で、値が確定できません。未検証です。",
  "status": "unverified",
  "source": "https://docs.python.org/ja/3.15/library/time.html#time.thread_time_ns"
 },
 {
  "name": "time.time",
  "category": "標準ライブラリ",
  "syntax": "time.time()",
  "description": "現在の時刻（POSIX タイムスタンプ）の現在値を返す。",
  "example": "import time\nprint(time.time())",
  "caution": "時刻源の実測値で、値が確定できません。未検証です。",
  "status": "unverified",
  "source": "https://docs.python.org/ja/3.15/library/time.html#time.time"
 },
 {
  "name": "time.time_ns",
  "category": "標準ライブラリ",
  "syntax": "time.time_ns()",
  "description": "現在の時刻（ナノ秒）の現在値を返す。",
  "example": "import time\nprint(time.time_ns())",
  "caution": "時刻源の実測値で、値が確定できません。未検証です。",
  "status": "unverified",
  "source": "https://docs.python.org/ja/3.15/library/time.html#time.time_ns"
 },
 {
  "name": "time.pthread_getcpuclockid",
  "category": "標準ライブラリ",
  "syntax": "time.pthread_getcpuclockid(thread_id)",
  "description": "スレッドの CPU クロック ID を返す。",
  "example": "import time, threading\nprint(time.pthread_getcpuclockid(threading.get_ident()))",
  "caution": "スレッドの CPU 時間クロック ID の取得は本アプリの高度モードでは未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/time.html#time.pthread_getcpuclockid"
 },
 {
  "name": "time.sleep",
  "category": "標準ライブラリ",
  "syntax": "time.sleep(secs)",
  "description": "指定秒数だけ実行を止める。",
  "example": "import time\ntime.sleep(1)",
  "caution": "本アプリの高度モードでは未対応です。実時間の待機という副作用があり、シミュレーションでは再現しないため。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/time.html#time.sleep"
 },
 {
  "name": "time.strftime",
  "category": "標準ライブラリ",
  "syntax": "time.strftime(format[, t])",
  "description": "struct_time や9要素タプルを書式文字列で整形する。%z／%Z はタプルの tm_gmtoff／tm_zone を使う。名前は C ロケール（英語）。",
  "example": "import time\nprint(time.strftime('%Y-%m-%d %a', (2024, 1, 2, 3, 4, 5, 1, 2, -1)))",
  "caution": "タプルを省略すると現在のローカル時刻を使うため、本アプリでは結果が未確定値として扱われます。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/time.html#time.strftime"
 },
 {
  "name": "time.strptime",
  "category": "標準ライブラリ",
  "syntax": "time.strptime(string, format)",
  "description": "文字列を書式で解析して struct_time を返す。曜日・通算日は解析した日付から再計算され、tm_isdst は -1。",
  "example": "import time\nprint(time.strptime('2024-02-29', '%Y-%m-%d').tm_yday)",
  "caution": "",
  "status": "supported",
  "returns": "struct_time",
  "source": "https://docs.python.org/ja/3.15/library/time.html#time.strptime"
 },
 {
  "name": "time.struct_time",
  "category": "標準ライブラリ",
  "syntax": "time.struct_time(iterable)",
  "description": "時刻を表す名前付きタプル互換の型。9要素（tm_year〜tm_isdst）で添字・反復ができ、11要素まで受け付ける（tm_zone／tm_gmtoff）。",
  "example": "import time\nst = time.struct_time((2024, 1, 2, 3, 4, 5, 1, 2, -1))\nprint(st.tm_year)",
  "caution": "",
  "status": "supported",
  "returns": "struct_time",
  "source": "https://docs.python.org/ja/3.15/library/time.html#time.struct_time"
 },
 {
  "name": "time.struct_time.tm_gmtoff",
  "category": "標準ライブラリ",
  "syntax": "struct_time.tm_gmtoff",
  "description": "struct_time の属性：UTC オフセット（秒、東向きが正）。11要素で作った場合のみ値を持つ。",
  "example": "import time\nst = time.struct_time((2024, 1, 2, 3, 4, 5, 1, 2, -1, \"UTC\", 0))\nprint(st.tm_gmtoff)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/time.html#time.struct_time.tm_gmtoff"
 },
 {
  "name": "time.struct_time.tm_hour",
  "category": "標準ライブラリ",
  "syntax": "struct_time.tm_hour",
  "description": "struct_time の属性：時（0〜23）。",
  "example": "import time\nprint(time.gmtime(0).tm_hour)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/time.html#time.struct_time.tm_hour"
 },
 {
  "name": "time.struct_time.tm_isdst",
  "category": "標準ライブラリ",
  "syntax": "struct_time.tm_isdst",
  "description": "struct_time の属性：夏時間フラグ（1／0／不明なら -1）。",
  "example": "import time\nprint(time.gmtime(0).tm_isdst)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/time.html#time.struct_time.tm_isdst"
 },
 {
  "name": "time.struct_time.tm_mday",
  "category": "標準ライブラリ",
  "syntax": "struct_time.tm_mday",
  "description": "struct_time の属性：日（1〜31）。",
  "example": "import time\nprint(time.gmtime(0).tm_mday)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/time.html#time.struct_time.tm_mday"
 },
 {
  "name": "time.struct_time.tm_min",
  "category": "標準ライブラリ",
  "syntax": "struct_time.tm_min",
  "description": "struct_time の属性：分（0〜59）。",
  "example": "import time\nprint(time.gmtime(0).tm_min)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/time.html#time.struct_time.tm_min"
 },
 {
  "name": "time.struct_time.tm_mon",
  "category": "標準ライブラリ",
  "syntax": "struct_time.tm_mon",
  "description": "struct_time の属性：月（1〜12）。",
  "example": "import time\nprint(time.gmtime(0).tm_mon)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/time.html#time.struct_time.tm_mon"
 },
 {
  "name": "time.struct_time.tm_sec",
  "category": "標準ライブラリ",
  "syntax": "struct_time.tm_sec",
  "description": "struct_time の属性：秒（0〜61）。",
  "example": "import time\nprint(time.gmtime(0).tm_sec)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/time.html#time.struct_time.tm_sec"
 },
 {
  "name": "time.struct_time.tm_wday",
  "category": "標準ライブラリ",
  "syntax": "struct_time.tm_wday",
  "description": "struct_time の属性：曜日（月曜=0〜日曜=6）。",
  "example": "import time\nprint(time.gmtime(0).tm_wday)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/time.html#time.struct_time.tm_wday"
 },
 {
  "name": "time.struct_time.tm_yday",
  "category": "標準ライブラリ",
  "syntax": "struct_time.tm_yday",
  "description": "struct_time の属性：通算日（1〜366）。",
  "example": "import time\nprint(time.gmtime(0).tm_yday)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/time.html#time.struct_time.tm_yday"
 },
 {
  "name": "time.struct_time.tm_year",
  "category": "標準ライブラリ",
  "syntax": "struct_time.tm_year",
  "description": "struct_time の属性：年。",
  "example": "import time\nprint(time.gmtime(0).tm_year)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/time.html#time.struct_time.tm_year"
 },
 {
  "name": "time.struct_time.tm_zone",
  "category": "標準ライブラリ",
  "syntax": "struct_time.tm_zone",
  "description": "struct_time の属性：タイムゾーン名。11要素で作った場合のみ値を持つ。",
  "example": "import time\nst = time.struct_time((2024, 1, 2, 3, 4, 5, 1, 2, -1, \"UTC\", 0))\nprint(st.tm_zone)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/time.html#time.struct_time.tm_zone"
 },
 {
  "name": "time.timezone",
  "category": "標準ライブラリ",
  "syntax": "time.timezone",
  "description": "標準時のローカルタイムゾーンの UTC オフセット（秒、西向きが正）。",
  "example": "import time\nprint(time.timezone)",
  "caution": "現地タイムゾーン設定と現在時刻に依存するため確定できません。未検証です。",
  "status": "unverified",
  "source": "https://docs.python.org/ja/3.15/library/time.html#time.timezone"
 },
 {
  "name": "time.tzname",
  "category": "標準ライブラリ",
  "syntax": "time.tzname",
  "description": "（標準時, 夏時間）のタイムゾーン名のタプル。",
  "example": "import time\nprint(time.tzname)",
  "caution": "現地タイムゾーン設定と現在時刻に依存するため確定できません。未検証です。",
  "status": "unverified",
  "source": "https://docs.python.org/ja/3.15/library/time.html#time.tzname"
 },
 {
  "name": "time.tzset",
  "category": "標準ライブラリ",
  "syntax": "time.tzset()",
  "description": "環境変数 TZ に基づいてタイムゾーン設定を再読み込みする（Unix）。",
  "example": "import time\ntime.tzset()",
  "caution": "本アプリの高度モードでは未対応です。プロセスのタイムゾーン設定を変更する副作用があるため。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/time.html#time.tzset"
 }
];
