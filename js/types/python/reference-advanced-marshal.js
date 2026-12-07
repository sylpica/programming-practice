/* 高度モード B7 G11 リファレンス：marshal モジュール（5件）。version のみ対応。
 * 一次情報：公式ドキュメント 3.15（docs.python.org/ja/3.15）と CPython 3.12.3 実走。 */
export const referenceAdvanced = [
{
 "name": "marshal.dump",
 "category": "標準ライブラリ",
 "syntax": "marshal.dump(value, file, version=version)",
 "description": "オブジェクトを marshal 形式でファイルへ書き込みます。",
 "example": "import marshal\nwith open(\"data.bin\", \"wb\") as f:\n    marshal.dump([1, 2, 3], f)",
 "caution": "本アプリの高度モードでは未対応です。ファイルオブジェクトへの書き込みを対象とし、エンジンに実ファイルシステムがありません。",
 "status": "unsupported",
 "returns": "None",
 "source": "https://docs.python.org/ja/3.15/library/marshal.html#marshal.dump"
},
{
 "name": "marshal.dumps",
 "category": "標準ライブラリ",
 "syntax": "marshal.dumps(value, version=version)",
 "description": "オブジェクトを marshal 形式の bytes に変換します。",
 "example": "import marshal\nprint(len(marshal.dumps([1, 2, 3])))",
 "caution": "本アプリの高度モードでは未対応です。出力バイト列は CPython の参照カウント（共有オブジェクトへの参照フラグ付与）と文字列のインターン状態に依存し、エンジンの値モデルでは追跡できないため未対応です。",
 "status": "unsupported",
 "returns": "bytes",
 "source": "https://docs.python.org/ja/3.15/library/marshal.html#marshal.dumps"
},
{
 "name": "marshal.load",
 "category": "標準ライブラリ",
 "syntax": "marshal.load(file)",
 "description": "ファイルから marshal 形式のオブジェクトを読み込みます。",
 "example": "import marshal, io\nprint(marshal.load(io.BytesIO(b'[\\x02\\x00\\x00\\x00\\xe9\\x01\\x00\\x00\\x00\\xe9\\x02\\x00\\x00\\x00')))",
 "caution": "読み込み元はバイナリのファイルオブジェクト（io.BytesIO や仮想 FS のファイル）が対象です。変換の中核は loads と同一で、連結した複数オブジェクトの継続読み込みにも対応します。",
 "status": "supported",
 "returns": "読み込まれたオブジェクト",
 "source": "https://docs.python.org/ja/3.15/library/marshal.html#marshal.load"
},
{
 "name": "marshal.loads",
 "category": "標準ライブラリ",
 "syntax": "marshal.loads(bytes)",
 "description": "marshal 形式の bytes からオブジェクトを復元します。",
 "example": "import marshal\nprint(marshal.loads(marshal.dumps(1) if False else bytes.fromhex('e92a000000')))",
 "caution": "形式バージョン4の読み取りです。コードオブジェクトを含むデータは復元できません。",
 "status": "supported",
 "returns": "復元されたオブジェクト",
 "source": "https://docs.python.org/ja/3.15/library/marshal.html#marshal.loads"
},
{
 "name": "marshal.version",
 "category": "標準ライブラリ",
 "syntax": "marshal.version",
 "description": "marshal 形式のバージョン（現在は 4）。dump 系の既定値です。",
 "example": "import marshal\nprint(marshal.version)",
 "caution": "値はドキュメント 3.15 と CPython 3.12.3 実走で確認しました。",
 "status": "supported",
 "returns": "int（4）",
 "source": "https://docs.python.org/ja/3.15/library/marshal.html#marshal.version"
}
];
