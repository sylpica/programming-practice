/* 高度モード B7 G10：email.policy のリファレンス差分（41件、生成＋分類は b7-g10 報告書参照）。
 * 形式は高度モード契約の正規形。 */
export const referenceAdvanced = [
 {
  "name": "email.policy.Compat32",
  "category": "標準ライブラリ",
  "syntax": "email.policy.Compat32",
  "description": "旧来の互換動作を定めるポリシークラス。メッセージの解釈と整形の方法を制御する。",
  "example": "import email.policy",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.policy.html#email.policy.Compat32"
 },
 {
  "name": "email.policy.Compat32.fold",
  "category": "標準ライブラリ",
  "syntax": "email.policy.Compat32.fold()",
  "description": "ヘッダ名とモデル上の値から、このポリシーに従った折り畳みを実装する行区切り文字を含む文字列を返す。",
  "example": "import email.policy",
  "caution": "ポリシーの折り畳み・ヘッダ工場のモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.policy.html#email.policy.Compat32.fold"
 },
 {
  "name": "email.policy.Compat32.fold_binary",
  "category": "標準ライブラリ",
  "syntax": "email.policy.Compat32.fold_binary()",
  "description": "ヘッダ名と値から、このポリシーに従った折り畳みを実装する行区切り文字を含むバイナリデータを返す。",
  "example": "import email.policy",
  "caution": "ポリシーの折り畳み・ヘッダ工場のモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.policy.html#email.policy.Compat32.fold_binary"
 },
 {
  "name": "email.policy.Compat32.header_fetch_parse",
  "category": "標準ライブラリ",
  "syntax": "email.policy.Compat32.header_fetch_parse()",
  "description": "ヘッダ名とモデル上の値から、そのヘッダを要求したアプリケーションプログラムへ返すべき値を返す。",
  "example": "import email.policy",
  "caution": "ポリシーの折り畳み・ヘッダ工場のモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.policy.html#email.policy.Compat32.header_fetch_parse"
 },
 {
  "name": "email.policy.Compat32.header_source_parse",
  "category": "標準ライブラリ",
  "syntax": "email.policy.Compat32.header_source_parse()",
  "description": "単一ヘッダの行を構成する、行区切りで終わる文字列のリストから、モデルへ格納すべき (名前, 値) のタプルを返す。",
  "example": "import email.policy",
  "caution": "ポリシーの折り畳み・ヘッダ工場のモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.policy.html#email.policy.Compat32.header_source_parse"
 },
 {
  "name": "email.policy.Compat32.header_store_parse",
  "category": "標準ライブラリ",
  "syntax": "email.policy.Compat32.header_store_parse()",
  "description": "ヘッダ名とアプリケーションプログラムが提供した値から、モデルへ格納すべき (名前, 値) を返す。",
  "example": "import email.policy",
  "caution": "ポリシーの折り畳み・ヘッダ工場のモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.policy.html#email.policy.Compat32.header_store_parse"
 },
 {
  "name": "email.policy.Compat32.mangle_from_",
  "category": "標準ライブラリ",
  "syntax": "email.policy.Compat32.mangle_from_",
  "description": "本文中の From で始まる行をエスケープするかどうかを示す属性。compat32 では既定で True。",
  "example": "import email.policy\nprint(email.policy.Compat32.mangle_from_)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.policy.html#email.policy.Compat32.mangle_from_"
 },
 {
  "name": "email.policy.EmailPolicy",
  "category": "標準ライブラリ",
  "syntax": "email.policy.EmailPolicy",
  "description": "新しい形式のポリシークラス。メッセージの解釈と整形の方法を制御し、ヘッダの解析やコンテンツマネージャとの連携を担う。",
  "example": "import email.policy",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.policy.html#email.policy.EmailPolicy"
 },
 {
  "name": "email.policy.EmailPolicy.content_manager",
  "category": "標準ライブラリ",
  "syntax": "email.policy.EmailPolicy.content_manager",
  "description": "このポリシーが使うコンテンツマネージャ（raw_data_manager）を保持する属性。",
  "example": "import email.policy",
  "caution": "ポリシーの折り畳み・ヘッダ工場のモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.policy.html#email.policy.EmailPolicy.content_manager"
 },
 {
  "name": "email.policy.EmailPolicy.fold",
  "category": "標準ライブラリ",
  "syntax": "email.policy.EmailPolicy.fold()",
  "description": "ヘッダ名とモデル上の値から、このポリシーに従った折り畳みを実装する行区切り文字を含む文字列を返す。",
  "example": "import email.policy",
  "caution": "ポリシーの折り畳み・ヘッダ工場のモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.policy.html#email.policy.EmailPolicy.fold"
 },
 {
  "name": "email.policy.EmailPolicy.fold_binary",
  "category": "標準ライブラリ",
  "syntax": "email.policy.EmailPolicy.fold_binary()",
  "description": "ヘッダ名と値から、このポリシーに従った折り畳みを実装する行区切り文字を含むバイナリデータを返す。",
  "example": "import email.policy",
  "caution": "ポリシーの折り畳み・ヘッダ工場のモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.policy.html#email.policy.EmailPolicy.fold_binary"
 },
 {
  "name": "email.policy.EmailPolicy.header_factory",
  "category": "標準ライブラリ",
  "syntax": "email.policy.EmailPolicy.header_factory",
  "description": "このポリシーが使うヘッダファクトリ（HeaderRegistry のインスタンス）を保持する属性。",
  "example": "import email.policy",
  "caution": "ポリシーの折り畳み・ヘッダ工場のモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.policy.html#email.policy.EmailPolicy.header_factory"
 },
 {
  "name": "email.policy.EmailPolicy.header_fetch_parse",
  "category": "標準ライブラリ",
  "syntax": "email.policy.EmailPolicy.header_fetch_parse()",
  "description": "ヘッダ名とモデル上の値から、そのヘッダを要求したアプリケーションプログラムへ返すべき値（解析済みヘッダオブジェクト）を返す。",
  "example": "import email.policy",
  "caution": "ポリシーの折り畳み・ヘッダ工場のモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.policy.html#email.policy.EmailPolicy.header_fetch_parse"
 },
 {
  "name": "email.policy.EmailPolicy.header_max_count",
  "category": "標準ライブラリ",
  "syntax": "email.policy.EmailPolicy.header_max_count()",
  "description": "指定した名前のヘッダの最大許容数を返す。Message オブジェクトへヘッダが追加されるときに呼ばれる。返り値が 0 でも None でもない場合、その数を超える追加は禁止される。",
  "example": "import email.policy",
  "caution": "ポリシーの折り畳み・ヘッダ工場のモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.policy.html#email.policy.EmailPolicy.header_max_count"
 },
 {
  "name": "email.policy.EmailPolicy.header_source_parse",
  "category": "標準ライブラリ",
  "syntax": "email.policy.EmailPolicy.header_source_parse()",
  "description": "単一ヘッダの行を構成する、行区切りで終わる文字列のリストから、モデルへ格納すべき (名前, 値) のタプルを返す。",
  "example": "import email.policy",
  "caution": "ポリシーの折り畳み・ヘッダ工場のモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.policy.html#email.policy.EmailPolicy.header_source_parse"
 },
 {
  "name": "email.policy.EmailPolicy.header_store_parse",
  "category": "標準ライブラリ",
  "syntax": "email.policy.EmailPolicy.header_store_parse()",
  "description": "ヘッダ名とアプリケーションプログラムが提供した値から、モデルへ格納すべき (名前, 値) を返す。名前はそのまま返される。",
  "example": "import email.policy",
  "caution": "ポリシーの折り畳み・ヘッダ工場のモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.policy.html#email.policy.EmailPolicy.header_store_parse"
 },
 {
  "name": "email.policy.EmailPolicy.refold_source",
  "category": "標準ライブラリ",
  "syntax": "email.policy.EmailPolicy.refold_source",
  "description": "生成したヘッダを出力時にどう折り畳み直すかを示す属性。既定値は 'long'。",
  "example": "import email.policy\nprint(email.policy.EmailPolicy.refold_source)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.policy.html#email.policy.EmailPolicy.refold_source"
 },
 {
  "name": "email.policy.EmailPolicy.utf8",
  "category": "標準ライブラリ",
  "syntax": "email.policy.EmailPolicy.utf8",
  "description": "ヘッダを UTF-8 のまま扱うかどうかを示す属性。既定値は False。",
  "example": "import email.policy\nprint(email.policy.EmailPolicy.utf8)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.policy.html#email.policy.EmailPolicy.utf8"
 },
 {
  "name": "email.policy.HTTP",
  "category": "標準ライブラリ",
  "syntax": "email.policy.HTTP",
  "description": "HTTP 用に調整された EmailPolicy のインスタンス。行区切りなどの設定が HTTP 向けになっている。",
  "example": "import email.policy\nprint(email.policy.HTTP)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.policy.html#email.policy.HTTP"
 },
 {
  "name": "email.policy.Policy",
  "category": "標準ライブラリ",
  "syntax": "email.policy.Policy",
  "description": "ポリシーの基底クラス。メッセージの解釈と整形の方法を制御する。多くのクラスやメソッドが Policy オブジェクトを引数に取る。",
  "example": "import email.policy",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.policy.html#email.policy.Policy"
 },
 {
  "name": "email.policy.Policy.clone",
  "category": "標準ライブラリ",
  "syntax": "email.policy.Policy.clone()",
  "description": "指定した属性だけを変更した新しいポリシーインスタンスを返す。現在のオブジェクトと同じ属性値を持ち、指定した変更だけが反映される。",
  "example": "import email.policy",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.policy.html#email.policy.Policy.clone"
 },
 {
  "name": "email.policy.Policy.cte_type",
  "category": "標準ライブラリ",
  "syntax": "email.policy.Policy.cte_type",
  "description": "転送エンコーディングの種類を示す属性。既定値は '8bit'。",
  "example": "import email.policy\nprint(email.policy.Policy.cte_type)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.policy.html#email.policy.Policy.cte_type"
 },
 {
  "name": "email.policy.Policy.fold",
  "category": "標準ライブラリ",
  "syntax": "email.policy.Policy.fold()",
  "description": "ヘッダ名とモデル上の値から、このポリシーに従った折り畳みを実装する行区切り文字を含む文字列を返す。",
  "example": "import email.policy",
  "caution": "ポリシーの折り畳み・ヘッダ工場のモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.policy.html#email.policy.Policy.fold"
 },
 {
  "name": "email.policy.Policy.fold_binary",
  "category": "標準ライブラリ",
  "syntax": "email.policy.Policy.fold_binary()",
  "description": "ヘッダ名と値から、このポリシーに従った折り畳みを実装する行区切り文字を含むバイナリデータを返す。",
  "example": "import email.policy",
  "caution": "ポリシーの折り畳み・ヘッダ工場のモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.policy.html#email.policy.Policy.fold_binary"
 },
 {
  "name": "email.policy.Policy.handle_defect",
  "category": "標準ライブラリ",
  "syntax": "email.policy.Policy.handle_defect()",
  "description": "ポリシーに基づき、欠陥を送出するか register_defect を呼ぶかを決めて処理する。",
  "example": "import email.policy",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.policy.html#email.policy.Policy.handle_defect"
 },
 {
  "name": "email.policy.Policy.header_fetch_parse",
  "category": "標準ライブラリ",
  "syntax": "email.policy.Policy.header_fetch_parse()",
  "description": "ヘッダ名とモデル上の値から、そのヘッダを要求したアプリケーションプログラムへ返すべき値を返す。",
  "example": "import email.policy",
  "caution": "ポリシーの折り畳み・ヘッダ工場のモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.policy.html#email.policy.Policy.header_fetch_parse"
 },
 {
  "name": "email.policy.Policy.header_max_count",
  "category": "標準ライブラリ",
  "syntax": "email.policy.Policy.header_max_count()",
  "description": "指定した名前のヘッダの最大許容数を返す。Message オブジェクトへヘッダが追加されるときに呼ばれる。返り値が 0 でも None でもない場合、その数を超える追加は禁止される。",
  "example": "import email.policy",
  "caution": "ポリシーの折り畳み・ヘッダ工場のモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.policy.html#email.policy.Policy.header_max_count"
 },
 {
  "name": "email.policy.Policy.header_source_parse",
  "category": "標準ライブラリ",
  "syntax": "email.policy.Policy.header_source_parse()",
  "description": "単一ヘッダの行を構成する、行区切りで終わる文字列のリストから、モデルへ格納すべき (名前, 値) のタプルを返す。",
  "example": "import email.policy",
  "caution": "ポリシーの折り畳み・ヘッダ工場のモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.policy.html#email.policy.Policy.header_source_parse"
 },
 {
  "name": "email.policy.Policy.header_store_parse",
  "category": "標準ライブラリ",
  "syntax": "email.policy.Policy.header_store_parse()",
  "description": "ヘッダ名とアプリケーションプログラムが提供した値から、モデルへ格納すべき (名前, 値) を返す。",
  "example": "import email.policy",
  "caution": "ポリシーの折り畳み・ヘッダ工場のモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.policy.html#email.policy.Policy.header_store_parse"
 },
 {
  "name": "email.policy.Policy.linesep",
  "category": "標準ライブラリ",
  "syntax": "email.policy.Policy.linesep",
  "description": "行区切り文字列を示す属性。既定値は改行 '\\n'。",
  "example": "import email.policy\nprint(email.policy.Policy.linesep)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.policy.html#email.policy.Policy.linesep"
 },
 {
  "name": "email.policy.Policy.mangle_from_",
  "category": "標準ライブラリ",
  "syntax": "email.policy.Policy.mangle_from_",
  "description": "本文中の From で始まる行をエスケープするかどうかを示す属性。基底 Policy では既定で False。",
  "example": "import email.policy\nprint(email.policy.Policy.mangle_from_)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.policy.html#email.policy.Policy.mangle_from_"
 },
 {
  "name": "email.policy.Policy.max_line_length",
  "category": "標準ライブラリ",
  "syntax": "email.policy.Policy.max_line_length",
  "description": "行の最大長を示す属性。既定値は 78。None や 0 で無制限になる。",
  "example": "import email.policy\nprint(email.policy.Policy.max_line_length)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.policy.html#email.policy.Policy.max_line_length"
 },
 {
  "name": "email.policy.Policy.message_factory",
  "category": "標準ライブラリ",
  "syntax": "email.policy.Policy.message_factory",
  "description": "メッセージオブジェクトを生成するファクトリ（クラス）を保持する属性。",
  "example": "import email.policy",
  "caution": "ポリシーの折り畳み・ヘッダ工場のモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.policy.html#email.policy.Policy.message_factory"
 },
 {
  "name": "email.policy.Policy.raise_on_defect",
  "category": "標準ライブラリ",
  "syntax": "email.policy.Policy.raise_on_defect",
  "description": "欠陥が見つかったときに例外として送出するかどうかを示す属性。既定値は False。",
  "example": "import email.policy\nprint(email.policy.Policy.raise_on_defect)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.policy.html#email.policy.Policy.raise_on_defect"
 },
 {
  "name": "email.policy.Policy.register_defect",
  "category": "標準ライブラリ",
  "syntax": "email.policy.Policy.register_defect()",
  "description": "オブジェクトへ欠陥を記録する。raise_on_defect が False の場合に handle_defect から呼ばれる。",
  "example": "import email.policy",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.policy.html#email.policy.Policy.register_defect"
 },
 {
  "name": "email.policy.Policy.verify_generated_headers",
  "category": "標準ライブラリ",
  "syntax": "email.policy.Policy.verify_generated_headers",
  "description": "生成したヘッダを検証するかどうかを示す属性。既定値は True。",
  "example": "import email.policy",
  "caution": "ポリシーの折り畳み・ヘッダ工場のモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.policy.html#email.policy.Policy.verify_generated_headers"
 },
 {
  "name": "email.policy.SMTP",
  "category": "標準ライブラリ",
  "syntax": "email.policy.SMTP",
  "description": "SMTP 用に調整された EmailPolicy のインスタンス。行区切りが CRLF になる。",
  "example": "import email.policy\nprint(email.policy.SMTP)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.policy.html#email.policy.SMTP"
 },
 {
  "name": "email.policy.SMTPUTF8",
  "category": "標準ライブラリ",
  "syntax": "email.policy.SMTPUTF8",
  "description": "SMTPUTF8 用に調整された EmailPolicy のインスタンス。utf8 が有効になる。",
  "example": "import email.policy\nprint(email.policy.SMTPUTF8)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.policy.html#email.policy.SMTPUTF8"
 },
 {
  "name": "email.policy.compat32",
  "category": "標準ライブラリ",
  "syntax": "email.policy.compat32",
  "description": "旧来の互換動作を行う Compat32 ポリシーのインスタンス。",
  "example": "import email.policy\nprint(email.policy.compat32)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.policy.html#email.policy.compat32"
 },
 {
  "name": "email.policy.default",
  "category": "標準ライブラリ",
  "syntax": "email.policy.default",
  "description": "既定の EmailPolicy のインスタンス。",
  "example": "import email.policy\nprint(email.policy.default)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.policy.html#email.policy.default"
 },
 {
  "name": "email.policy.strict",
  "category": "標準ライブラリ",
  "syntax": "email.policy.strict",
  "description": "欠陥を例外として送出する設定（raise_on_defect が True）の EmailPolicy のインスタンス。",
  "example": "import email.policy\nprint(email.policy.strict)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.policy.html#email.policy.strict"
 }
];
