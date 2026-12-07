/* 高度モード B7 G11 リファレンス：pickle モジュール（23件）。プロトコル定数と例外を対応。
 * 一次情報：公式ドキュメント 3.15（docs.python.org/ja/3.15）と CPython 3.12.3 実走。
 * 拡張フェーズ3 Y4：DEFAULT_PROTOCOL を 3.12.3 実測の 4 に是正し、loads／load／
 * Unpickler／PickleBuffer を値だけに閉じる部分集合で対応化（詳細は
 * docs/audit/EXP3-Y4.md）。dumps 系は同一性メモの理由で未対応を維持。 */
export const referenceAdvanced = [
{
 "name": "pickle.DEFAULT_PROTOCOL",
 "category": "標準ライブラリ",
 "syntax": "pickle.DEFAULT_PROTOCOL",
 "description": "dumps／dump の既定プロトコル。本アプリのモデル対象（CPython 3.12.3）では 4 です（3.14 以降は 5）。",
 "example": "import pickle\nprint(pickle.DEFAULT_PROTOCOL)",
 "caution": "値はモデル対象の CPython 3.12.3 実走で確認しました。",
 "status": "supported",
 "returns": "int（4）",
 "source": "https://docs.python.org/ja/3.15/library/pickle.html#pickle.DEFAULT_PROTOCOL"
},
{
 "name": "pickle.HIGHEST_PROTOCOL",
 "category": "標準ライブラリ",
 "syntax": "pickle.HIGHEST_PROTOCOL",
 "description": "対応する最高のプロトコル番号（現在は 5）。",
 "example": "import pickle\nprint(pickle.HIGHEST_PROTOCOL)",
 "caution": "値はドキュメント 3.15 と CPython 3.12.3 実走で確認しました。",
 "status": "supported",
 "returns": "int（5）",
 "source": "https://docs.python.org/ja/3.15/library/pickle.html#pickle.HIGHEST_PROTOCOL"
},
{
 "name": "pickle.PickleBuffer",
 "category": "標準ライブラリ",
 "syntax": "class pickle.PickleBuffer(buffer)",
 "description": "プロトコル 5 の帯域外バッファを受け渡すためのラッパ。",
 "example": "import pickle\nbuf = pickle.PickleBuffer(b\"abc\")\nprint(buf.raw().tobytes())",
 "caution": "bytes／bytearray／memoryview（と PickleBuffer 自身）を包めます。バッファは元のオブジェクトと共有され、bytearray の変更は raw() の memoryview に反映されます。",
 "status": "supported",
 "returns": "PickleBuffer オブジェクト",
 "source": "https://docs.python.org/ja/3.15/library/pickle.html#pickle.PickleBuffer"
},
{
 "name": "pickle.PickleBuffer.raw",
 "category": "標準ライブラリ",
 "syntax": "PickleBuffer.raw()",
 "description": "連続した読み取り専用の memoryview を返します。",
 "example": "import pickle\nbuf = pickle.PickleBuffer(bytearray(b\"ab\"))\nprint(buf.raw().tobytes())",
 "caution": "元のバッファを共有する memoryview を返します。release() の後に呼ぶと ValueError です。",
 "status": "supported",
 "returns": "memoryview",
 "source": "https://docs.python.org/ja/3.15/library/pickle.html#pickle.PickleBuffer.raw"
},
{
 "name": "pickle.PickleBuffer.release",
 "category": "標準ライブラリ",
 "syntax": "PickleBuffer.release()",
 "description": "保持しているバッファを解放します。",
 "example": "import pickle\nbuf = pickle.PickleBuffer(b\"abc\")\nbuf.release()\nprint(\"released\")",
 "caution": "解放後に raw() を呼ぶと ValueError（operation forbidden on released PickleBuffer object）です。",
 "status": "supported",
 "returns": "None",
 "source": "https://docs.python.org/ja/3.15/library/pickle.html#pickle.PickleBuffer.release"
},
{
 "name": "pickle.PickleError",
 "category": "標準ライブラリ",
 "syntax": "class pickle.PickleError",
 "description": "pickle 関連の全例外の基底クラス（Exception のサブクラス）。",
 "example": "from pickle import PickleError\ntry:\n    raise PickleError(\"bad\")\nexcept PickleError:\n    print(\"caught\")",
 "caution": "例外クラスとして対応付け済みで、raise と except に使えます。",
 "status": "supported",
 "returns": "PickleError のインスタンス",
 "source": "https://docs.python.org/ja/3.15/library/pickle.html#pickle.PickleError"
},
{
 "name": "pickle.Pickler",
 "category": "標準ライブラリ",
 "syntax": "class pickle.Pickler(file, protocol=None, *, fix_imports=True, buffer_callback=None)",
 "description": "ファイルへ pickle 書き込みを行うオブジェクト。",
 "example": "import pickle\nwith open(\"data.pkl\", \"wb\") as f:\n    p = pickle.Pickler(f)\n    p.dump([1, 2, 3])",
 "caution": "本アプリの高度モードでは未対応です。出力バイト列は同一オブジェクト（とくに文字列）の同一性に基づくメモ化で決まりますが、エンジンの文字列は値同一性しか持たず、バイト列の完全一致を保証できないためです。加えて書き込み先ストリームへの出力が必要です。",
 "status": "unsupported",
 "returns": "Pickler オブジェクト",
 "source": "https://docs.python.org/ja/3.15/library/pickle.html#pickle.Pickler"
},
{
 "name": "pickle.Pickler.clear_memo",
 "category": "標準ライブラリ",
 "syntax": "Pickler.clear_memo()",
 "description": "メモ（再帰参照の記録）を空にします。",
 "example": "import pickle\nwith open(\"data.pkl\", \"wb\") as f:\n    p = pickle.Pickler(f)\n    p.clear_memo()",
 "caution": "本アプリの高度モードでは未対応です。Pickler 自体が未対応（dumps と同じ同一性メモの問題）のため、その一部も未対応です。",
 "status": "unsupported",
 "returns": "None",
 "source": "https://docs.python.org/ja/3.15/library/pickle.html#pickle.Pickler.clear_memo"
},
{
 "name": "pickle.Pickler.dispatch_table",
 "category": "標準ライブラリ",
 "syntax": "Pickler.dispatch_table",
 "description": "型ごとの reduce 関数の登録表（copyreg.dispatch_table のコピー）。属性として保持します。",
 "example": "import pickle\nwith open(\"data.pkl\", \"wb\") as f:\n    p = pickle.Pickler(f)\n    print(type(p.dispatch_table))",
 "caution": "本アプリの高度モードでは未対応です。Pickler 自体が未対応のため。加えて、型ごとの reduce 関数の登録表は関数値の保持・差し替えの機構を前提とします。",
 "status": "unsupported",
 "returns": "dict",
 "source": "https://docs.python.org/ja/3.15/library/pickle.html#pickle.Pickler.dispatch_table"
},
{
 "name": "pickle.Pickler.dump",
 "category": "標準ライブラリ",
 "syntax": "Pickler.dump(obj)",
 "description": "オブジェクトを書き込みます。",
 "example": "import pickle\nwith open(\"data.pkl\", \"wb\") as f:\n    pickle.Pickler(f).dump({\"a\": 1})",
 "caution": "本アプリの高度モードでは未対応です。Pickler 自体が未対応（dumps と同じ同一性メモの問題）のため、その一部も未対応です。",
 "status": "unsupported",
 "returns": "None",
 "source": "https://docs.python.org/ja/3.15/library/pickle.html#pickle.Pickler.dump"
},
{
 "name": "pickle.Pickler.fast",
 "category": "標準ライブラリ",
 "syntax": "Pickler.fast",
 "description": "高速モードのフラグ（後方互換のために残された属性で、現在は効果がありません）。",
 "example": "import pickle\nwith open(\"data.pkl\", \"wb\") as f:\n    p = pickle.Pickler(f)\n    p.fast = 1",
 "caution": "本アプリの高度モードでは未対応です。Pickler 自体が未対応（dumps と同じ同一性メモの問題）のため、その一部も未対応です。",
 "status": "unsupported",
 "returns": "int",
 "source": "https://docs.python.org/ja/3.15/library/pickle.html#pickle.Pickler.fast"
},
{
 "name": "pickle.Pickler.persistent_id",
 "category": "標準ライブラリ",
 "syntax": "Pickler.persistent_id(obj)",
 "description": "永続 ID を返すためにサブクラスで上書きするメソッド。既定では None を返します。",
 "example": "import pickle\nclass MyPickler(pickle.Pickler):\n    def persistent_id(self, obj):\n        return None",
 "caution": "本アプリの高度モードでは未対応です。サブクラスで上書きして使うメソッドで、エンジンに標準ライブラリクラスの継承・メソッド上書きの機構がありません。",
 "status": "unsupported",
 "returns": "永続 ID または None",
 "source": "https://docs.python.org/ja/3.15/library/pickle.html#pickle.Pickler.persistent_id"
},
{
 "name": "pickle.Pickler.reducer_override",
 "category": "標準ライブラリ",
 "syntax": "Pickler.reducer_override(obj)",
 "description": "型ごとの変換を上書きするためにサブクラスで定義するメソッド（3.8 で追加）。",
 "example": "import pickle\nclass MyPickler(pickle.Pickler):\n    def reducer_override(self, obj):\n        return NotImplemented",
 "caution": "本アプリの高度モードでは未対応です。サブクラスで上書きして使うメソッドで、エンジンに標準ライブラリクラスの継承・メソッド上書きの機構がありません。",
 "status": "unsupported",
 "returns": "reduce 用のタプルまたは NotImplemented",
 "source": "https://docs.python.org/ja/3.15/library/pickle.html#pickle.Pickler.reducer_override"
},
{
 "name": "pickle.PicklingError",
 "category": "標準ライブラリ",
 "syntax": "class pickle.PicklingError",
 "description": "オブジェクトを pickle 化できないときに送出される例外（PickleError のサブクラス）。",
 "example": "from pickle import PicklingError\ntry:\n    raise PicklingError(\"cannot pickle\")\nexcept PicklingError:\n    print(\"caught\")",
 "caution": "例外クラスとして対応付け済みで、raise と except に使えます。",
 "status": "supported",
 "returns": "PicklingError のインスタンス",
 "source": "https://docs.python.org/ja/3.15/library/pickle.html#pickle.PicklingError"
},
{
 "name": "pickle.Unpickler",
 "category": "標準ライブラリ",
 "syntax": "class pickle.Unpickler(file, *, fix_imports=True, encoding=\"ASCII\", errors=\"strict\", buffers=None)",
 "description": "ファイルから pickle 読み込みを行うオブジェクト。",
 "example": "import pickle, io\nu = pickle.Unpickler(io.BytesIO(b'\\x80\\x04\\x95\\x06\\x00\\x00\\x00\\x00\\x00\\x00\\x00\\x8c\\x02hi\\x94.'))\nprint(u.load())",
 "caution": "読み込み元はバイナリのファイルオブジェクト（io.BytesIO や仮想 FS のファイル）です。対応範囲は loads と同じ値だけに閉じる部分集合です。",
 "status": "supported",
 "returns": "Unpickler オブジェクト",
 "source": "https://docs.python.org/ja/3.15/library/pickle.html#pickle.Unpickler"
},
{
 "name": "pickle.Unpickler.find_class",
 "category": "標準ライブラリ",
 "syntax": "Unpickler.find_class(module, name)",
 "description": "グローバル（クラスや関数）を名前から取得します。サブクラスで制限できます。",
 "example": "import pickle\nclass MyUnpickler(pickle.Unpickler):\n    def find_class(self, module, name):\n        return super().find_class(module, name)",
 "caution": "本アプリの高度モードでは未対応です。モジュールと名前からクラス・関数を解決する名前解決機構がエンジンにありません。",
 "status": "unsupported",
 "returns": "クラスまたは関数",
 "source": "https://docs.python.org/ja/3.15/library/pickle.html#pickle.Unpickler.find_class"
},
{
 "name": "pickle.Unpickler.load",
 "category": "標準ライブラリ",
 "syntax": "Unpickler.load()",
 "description": "オブジェクトを 1 つ読み込んで返します。",
 "example": "import pickle, io\nu = pickle.Unpickler(io.BytesIO(b'\\x80\\x04\\x95\\x06\\x00\\x00\\x00\\x00\\x00\\x00\\x00\\x8c\\x02hi\\x94.\\x80\\x04K*.'))\nprint(u.load())\nprint(u.load())",
 "caution": "対応範囲は loads と同じ値だけに閉じる部分集合です。データが尽きると EOFError です。",
 "status": "supported",
 "returns": "読み込まれたオブジェクト",
 "source": "https://docs.python.org/ja/3.15/library/pickle.html#pickle.Unpickler.load"
},
{
 "name": "pickle.Unpickler.persistent_load",
 "category": "標準ライブラリ",
 "syntax": "Unpickler.persistent_load(pid)",
 "description": "永続 ID からオブジェクトを返すためにサブクラスで上書きするメソッド。既定では UnpicklingError を送出します。",
 "example": "import pickle\nclass MyUnpickler(pickle.Unpickler):\n    def persistent_load(self, pid):\n        raise pickle.UnpicklingError(\"unsupported\")",
 "caution": "本アプリの高度モードでは未対応です。永続 ID からオブジェクトを解決する機構がエンジンにありません（既定でも UnpicklingError です）。",
 "status": "unsupported",
 "returns": "オブジェクト",
 "source": "https://docs.python.org/ja/3.15/library/pickle.html#pickle.Unpickler.persistent_load"
},
{
 "name": "pickle.UnpicklingError",
 "category": "標準ライブラリ",
 "syntax": "class pickle.UnpicklingError",
 "description": "壊れた pickle データを復元しようとしたときに送出される例外（PickleError のサブクラス）。",
 "example": "from pickle import UnpicklingError\ntry:\n    raise UnpicklingError(\"bad data\")\nexcept UnpicklingError:\n    print(\"caught\")",
 "caution": "例外クラスとして対応付け済みで、raise と except に使えます。",
 "status": "supported",
 "returns": "UnpicklingError のインスタンス",
 "source": "https://docs.python.org/ja/3.15/library/pickle.html#pickle.UnpicklingError"
},
{
 "name": "pickle.dump",
 "category": "標準ライブラリ",
 "syntax": "pickle.dump(obj, file, protocol=None, *, fix_imports=True, buffer_callback=None)",
 "description": "オブジェクトを pickle 形式でファイルへ書き込みます。",
 "example": "import pickle\nwith open(\"data.pkl\", \"wb\") as f:\n    pickle.dump([1, 2, 3], f)",
 "caution": "本アプリの高度モードでは未対応です。出力バイト列は同一オブジェクト（とくに文字列）の同一性に基づくメモ化で決まりますが、エンジンの文字列は値同一性しか持たず、バイト列の完全一致を保証できないためです。加えて書き込み先ストリームへの出力が必要です。",
 "status": "unsupported",
 "returns": "None",
 "source": "https://docs.python.org/ja/3.15/library/pickle.html#pickle.dump"
},
{
 "name": "pickle.dumps",
 "category": "標準ライブラリ",
 "syntax": "pickle.dumps(obj, protocol=None, *, fix_imports=True, buffer_callback=None)",
 "description": "オブジェクトを pickle 形式の bytes に変換します。",
 "example": "import pickle\nprint(len(pickle.dumps([1, 2, 3])))",
 "caution": "本アプリの高度モードでは未対応です。出力バイト列は同一オブジェクト（とくに文字列）の同一性に基づくメモ化で決まりますが、エンジンの文字列は値同一性しか持たず、バイト列の完全一致を保証できないためです。",
 "status": "unsupported",
 "returns": "bytes",
 "source": "https://docs.python.org/ja/3.15/library/pickle.html#pickle.dumps"
},
{
 "name": "pickle.load",
 "category": "標準ライブラリ",
 "syntax": "pickle.load(file, *, fix_imports=True, encoding=\"ASCII\", errors=\"strict\", buffers=None)",
 "description": "ファイルから pickle 形式のオブジェクトを読み込みます。",
 "example": "import pickle, io\nprint(pickle.load(io.BytesIO(b'\\x80\\x04\\x95\\x06\\x00\\x00\\x00\\x00\\x00\\x00\\x00\\x8c\\x02hi\\x94.')))",
 "caution": "読み込み元はバイナリのファイルオブジェクト（io.BytesIO や仮想 FS のファイル）です。対応範囲は loads と同じ値だけに閉じる部分集合で、連結した複数オブジェクトの継続読み込みにも対応します。",
 "status": "supported",
 "returns": "読み込まれたオブジェクト",
 "source": "https://docs.python.org/ja/3.15/library/pickle.html#pickle.load"
},
{
 "name": "pickle.loads",
 "category": "標準ライブラリ",
 "syntax": "pickle.loads(data, /, *, fix_imports=True, encoding=\"ASCII\", errors=\"strict\", buffers=None)",
 "description": "pickle 形式の bytes からオブジェクトを復元します。",
 "example": "import pickle\nprint(pickle.loads(b'\\x80\\x04\\x95\\x0b\\x00\\x00\\x00\\x00\\x00\\x00\\x00]\\x94(K\\x01K\\x02K\\x03e.'))",
 "caution": "対応範囲は値だけに閉じる部分集合です（プロトコル0〜5の値と、builtins の complex／bytearray／bytes／set／frozenset の復元まで）。クラス・関数の復元や帯域外バッファに出会うと未対応として停止します。整数はエンジンの数値モデルで正確に表せる範囲に限ります。",
 "status": "supported",
 "returns": "復元されたオブジェクト",
 "source": "https://docs.python.org/ja/3.15/library/pickle.html#pickle.loads"
}
];
