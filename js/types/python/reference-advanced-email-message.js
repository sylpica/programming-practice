/* 高度モード B7 G10：email.message のリファレンス差分（97件、生成＋分類は b7-g10 報告書参照）。
 * 形式は高度モード契約の正規形。 */
export const referenceAdvanced = [
 {
  "name": "email.message.EmailMessage",
  "category": "標準ライブラリ",
  "syntax": "email.message.EmailMessage",
  "description": "基本的なメッセージオブジェクトのクラス（新しい EmailPolicy 系で使う形式）。RFC 2822 ヘッダの集まりとペイロードを持ち、エンベロープヘッダを持つこともある。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.message.html#email.message.EmailMessage"
 },
 {
  "name": "email.message.EmailMessage.__bytes__",
  "category": "標準ライブラリ",
  "syntax": "email.message.EmailMessage.__bytes__()",
  "description": "メッセージ全体を整形し、バイト列オブジェクトとして返す（bytes() の実装）。",
  "example": "import email.message",
  "caution": "MIME 構造の組み立て／バイト直列化は再現できないため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.message.html#email.message.EmailMessage.__bytes__"
 },
 {
  "name": "email.message.EmailMessage.__contains__",
  "category": "標準ライブラリ",
  "syntax": "email.message.EmailMessage.__contains__()",
  "description": "指定した名前のヘッダがメッセージに含まれているかどうかを判定する（in 演算子の実装）。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.message.html#email.message.EmailMessage.__contains__"
 },
 {
  "name": "email.message.EmailMessage.__delitem__",
  "category": "標準ライブラリ",
  "syntax": "email.message.EmailMessage.__delitem__()",
  "description": "指定した名前のヘッダをすべて削除する。ヘッダが無くても例外は送出しない。",
  "example": "import email.message",
  "caution": "本アプリでも動作します（del でヘッダーが削除されることを確認済み）。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.message.html#email.message.EmailMessage.__delitem__"
 },
 {
  "name": "email.message.EmailMessage.__getitem__",
  "category": "標準ライブラリ",
  "syntax": "email.message.EmailMessage.__getitem__()",
  "description": "ヘッダの値を返す。ヘッダが無ければ例外ではなく None を返す。ヘッダが複数回現れた場合は、そのうち正確に1つだけが返される。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.message.html#email.message.EmailMessage.__getitem__"
 },
 {
  "name": "email.message.EmailMessage.__len__",
  "category": "標準ライブラリ",
  "syntax": "email.message.EmailMessage.__len__()",
  "description": "重複を含めたヘッダの総数を返す。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.message.html#email.message.EmailMessage.__len__"
 },
 {
  "name": "email.message.EmailMessage.__setitem__",
  "category": "標準ライブラリ",
  "syntax": "email.message.EmailMessage.__setitem__()",
  "description": "ヘッダの値を設定する。同名ヘッダは上書きされないため、置き換えたい場合は先に削除してから設定する。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.message.html#email.message.EmailMessage.__setitem__"
 },
 {
  "name": "email.message.EmailMessage.__str__",
  "category": "標準ライブラリ",
  "syntax": "email.message.EmailMessage.__str__()",
  "description": "メッセージ全体を整形し、文字列として返す（str() の実装）。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.message.html#email.message.EmailMessage.__str__"
 },
 {
  "name": "email.message.EmailMessage.add_alternative",
  "category": "標準ライブラリ",
  "syntax": "email.message.EmailMessage.add_alternative()",
  "description": "メッセージへ代替パート（同じ内容の別表現）を追加し、multipart/alternative 化する。コンテンツマネージャ経由で内容が設定される。",
  "example": "import email.message",
  "caution": "MIME 構造の組み立て／バイト直列化は再現できないため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.message.html#email.message.EmailMessage.add_alternative"
 },
 {
  "name": "email.message.EmailMessage.add_attachment",
  "category": "標準ライブラリ",
  "syntax": "email.message.EmailMessage.add_attachment()",
  "description": "メッセージへ添付パートを追加し、multipart/mixed 化する。コンテンツマネージャ経由で内容が設定される。",
  "example": "import email.message",
  "caution": "MIME 構造の組み立て／バイト直列化は再現できないため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.message.html#email.message.EmailMessage.add_attachment"
 },
 {
  "name": "email.message.EmailMessage.add_header",
  "category": "標準ライブラリ",
  "syntax": "email.message.EmailMessage.add_header()",
  "description": "拡張ヘッダ設定。指定したヘッダフィールドを追加し、キーワード引数でヘッダの追加パラメータを設定できる。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.message.html#email.message.EmailMessage.add_header"
 },
 {
  "name": "email.message.EmailMessage.add_related",
  "category": "標準ライブラリ",
  "syntax": "email.message.EmailMessage.add_related()",
  "description": "メッセージへ関連パート（本文から参照される画像など）を追加し、multipart/related 化する。コンテンツマネージャ経由で内容が設定される。",
  "example": "import email.message",
  "caution": "MIME 構造の組み立て／バイト直列化は再現できないため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.message.html#email.message.EmailMessage.add_related"
 },
 {
  "name": "email.message.EmailMessage.as_bytes",
  "category": "標準ライブラリ",
  "syntax": "email.message.EmailMessage.as_bytes()",
  "description": "メッセージ全体を整形し、バイト列オブジェクトとして返す。unixfrom を真にすると Unix From_ エンベロープヘッダを含め、ポリシーを指定できる。",
  "example": "import email.message",
  "caution": "MIME 構造の組み立て／バイト直列化は再現できないため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.message.html#email.message.EmailMessage.as_bytes"
 },
 {
  "name": "email.message.EmailMessage.as_string",
  "category": "標準ライブラリ",
  "syntax": "email.message.EmailMessage.as_string()",
  "description": "メッセージ全体を整形し、文字列として返す。unixfrom を真にすると Unix From_ エンベロープヘッダを含める。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.message.html#email.message.EmailMessage.as_string"
 },
 {
  "name": "email.message.EmailMessage.clear",
  "category": "標準ライブラリ",
  "syntax": "email.message.EmailMessage.clear()",
  "description": "すべてのヘッダとペイロードを取り除き、メッセージを空にする。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.message.html#email.message.EmailMessage.clear"
 },
 {
  "name": "email.message.EmailMessage.clear_content",
  "category": "標準ライブラリ",
  "syntax": "email.message.EmailMessage.clear_content()",
  "description": "ペイロード（コンテンツ）だけを取り除き、ヘッダは残す。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.message.html#email.message.EmailMessage.clear_content"
 },
 {
  "name": "email.message.EmailMessage.defects",
  "category": "標準ライブラリ",
  "syntax": "email.message.EmailMessage.defects",
  "description": "このメッセージ（とサブパート）の解析で見つかった欠陥（defect）のリストを保持する属性。",
  "example": "import email.message\nprint(email.message.EmailMessage().defects)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.message.html#email.message.EmailMessage.defects"
 },
 {
  "name": "email.message.EmailMessage.del_param",
  "category": "標準ライブラリ",
  "syntax": "email.message.EmailMessage.del_param()",
  "description": "Content-Type ヘッダから指定したパラメータを完全に削除する。ヘッダはパラメータとその値なしで書き換えられる。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.message.html#email.message.EmailMessage.del_param"
 },
 {
  "name": "email.message.EmailMessage.epilogue",
  "category": "標準ライブラリ",
  "syntax": "email.message.EmailMessage.epilogue",
  "description": "マルチパートの最後の境界の後ろにあるテキストを保持する属性。",
  "example": "import email.message\nprint(email.message.EmailMessage().epilogue)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.message.html#email.message.EmailMessage.epilogue"
 },
 {
  "name": "email.message.EmailMessage.get",
  "category": "標準ライブラリ",
  "syntax": "email.message.EmailMessage.get()",
  "description": "ヘッダの値を返す。__getitem__ と同様だが、フィールドが無い場合は None の代わりに failobj を返す。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.message.html#email.message.EmailMessage.get"
 },
 {
  "name": "email.message.EmailMessage.get_all",
  "category": "標準ライブラリ",
  "syntax": "email.message.EmailMessage.get_all()",
  "description": "指定した名前のフィールドの値をすべてリストで返す。元のメッセージに現れた順に並び、重複も含まれ得る。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.message.html#email.message.EmailMessage.get_all"
 },
 {
  "name": "email.message.EmailMessage.get_body",
  "category": "標準ライブラリ",
  "syntax": "email.message.EmailMessage.get_body()",
  "description": "表示用の本文として最適な MIME パートを返す。自身から深さ優先で探索し、preference リストの各要素に最初に一致したパートを返す。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.message.html#email.message.EmailMessage.get_body"
 },
 {
  "name": "email.message.EmailMessage.get_boundary",
  "category": "標準ライブラリ",
  "syntax": "email.message.EmailMessage.get_boundary()",
  "description": "ペイロードに関連付けられた境界文字列を返す。Content-Type ヘッダの boundary パラメータから取り出される。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.message.html#email.message.EmailMessage.get_boundary"
 },
 {
  "name": "email.message.EmailMessage.get_charsets",
  "category": "標準ライブラリ",
  "syntax": "email.message.EmailMessage.get_charsets()",
  "description": "このメッセージで使われている文字セットのリストを返す。各要素は Content-Type ヘッダの charset パラメータを表す。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.message.html#email.message.EmailMessage.get_charsets"
 },
 {
  "name": "email.message.EmailMessage.get_content",
  "category": "標準ライブラリ",
  "syntax": "email.message.EmailMessage.get_content()",
  "description": "コンテンツマネージャを使い、このメッセージのコンテンツ（本文や添付の実データ）を取り出す。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.message.html#email.message.EmailMessage.get_content"
 },
 {
  "name": "email.message.EmailMessage.get_content_charset",
  "category": "標準ライブラリ",
  "syntax": "email.message.EmailMessage.get_content_charset()",
  "description": "Content-Type ヘッダの charset パラメータを返す。返される文字列は常に小文字化される。Content-Type ヘッダが無い場合は failobj を返す。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.message.html#email.message.EmailMessage.get_content_charset"
 },
 {
  "name": "email.message.EmailMessage.get_content_disposition",
  "category": "標準ライブラリ",
  "syntax": "email.message.EmailMessage.get_content_disposition()",
  "description": "メッセージの Content-Disposition を返す。値は inline、attachment、または無ければ None。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.message.html#email.message.EmailMessage.get_content_disposition"
 },
 {
  "name": "email.message.EmailMessage.get_content_maintype",
  "category": "標準ライブラリ",
  "syntax": "email.message.EmailMessage.get_content_maintype()",
  "description": "メッセージのメインコンテンツタイプを返す。get_content_type() が返す文字列の maintype 部分。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.message.html#email.message.EmailMessage.get_content_maintype"
 },
 {
  "name": "email.message.EmailMessage.get_content_subtype",
  "category": "標準ライブラリ",
  "syntax": "email.message.EmailMessage.get_content_subtype()",
  "description": "メッセージのサブコンテンツタイプを返す。get_content_type() が返す文字列の subtype 部分。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.message.html#email.message.EmailMessage.get_content_subtype"
 },
 {
  "name": "email.message.EmailMessage.get_content_type",
  "category": "標準ライブラリ",
  "syntax": "email.message.EmailMessage.get_content_type()",
  "description": "メッセージのコンテンツタイプを返す。文字列は小文字化され maintype/subtype の形式になる。Content-Type ヘッダが無ければ既定のタイプを返す。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.message.html#email.message.EmailMessage.get_content_type"
 },
 {
  "name": "email.message.EmailMessage.get_default_type",
  "category": "標準ライブラリ",
  "syntax": "email.message.EmailMessage.get_default_type()",
  "description": "既定のコンテンツタイプを返す。多くのメッセージでは text/plain だが、multipart/digest のサブパートでは message/rfc822 になる。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.message.html#email.message.EmailMessage.get_default_type"
 },
 {
  "name": "email.message.EmailMessage.get_filename",
  "category": "標準ライブラリ",
  "syntax": "email.message.EmailMessage.get_filename()",
  "description": "ペイロードに関連付けられたファイル名を返す。Content-Disposition ヘッダの filename パラメータから取り出される。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.message.html#email.message.EmailMessage.get_filename"
 },
 {
  "name": "email.message.EmailMessage.get_unixfrom",
  "category": "標準ライブラリ",
  "syntax": "email.message.EmailMessage.get_unixfrom()",
  "description": "Unix From_ エンベロープヘッダの文字列を返す。設定されていなければ None。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.message.html#email.message.EmailMessage.get_unixfrom"
 },
 {
  "name": "email.message.EmailMessage.is_attachment",
  "category": "標準ライブラリ",
  "syntax": "email.message.EmailMessage.is_attachment()",
  "description": "このパートが添付ファイル（Content-Disposition が attachment）であれば True を返す。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.message.html#email.message.EmailMessage.is_attachment"
 },
 {
  "name": "email.message.EmailMessage.is_multipart",
  "category": "標準ライブラリ",
  "syntax": "email.message.EmailMessage.is_multipart()",
  "description": "メッセージが複数のパートから構成されていれば True を返す。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.message.html#email.message.EmailMessage.is_multipart"
 },
 {
  "name": "email.message.EmailMessage.items",
  "category": "標準ライブラリ",
  "syntax": "email.message.EmailMessage.items()",
  "description": "メッセージの全ヘッダフィールドと値を取得する。元のメッセージに現れた順、または追加された順に並ぶ。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.message.html#email.message.EmailMessage.items"
 },
 {
  "name": "email.message.EmailMessage.iter_attachments",
  "category": "標準ライブラリ",
  "syntax": "email.message.EmailMessage.iter_attachments()",
  "description": "マルチパートの本文以外のパートを反復するイテレータを返す。各出現の最初の text/plain・text/html・multipart/related などは本文としてスキップされる。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.message.html#email.message.EmailMessage.iter_attachments"
 },
 {
  "name": "email.message.EmailMessage.iter_parts",
  "category": "標準ライブラリ",
  "syntax": "email.message.EmailMessage.iter_parts()",
  "description": "マルチパートの直下のサブパートすべてを反復するイテレータを返す。マルチパートでなければ空のイテレータを返す。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.message.html#email.message.EmailMessage.iter_parts"
 },
 {
  "name": "email.message.EmailMessage.keys",
  "category": "標準ライブラリ",
  "syntax": "email.message.EmailMessage.keys()",
  "description": "メッセージの全ヘッダフィールド名のリストを返す。元のメッセージに現れた順、または追加された順に並ぶ。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.message.html#email.message.EmailMessage.keys"
 },
 {
  "name": "email.message.EmailMessage.make_alternative",
  "category": "標準ライブラリ",
  "syntax": "email.message.EmailMessage.make_alternative()",
  "description": "メッセージを multipart/alternative 化する。境界文字列を指定できる。",
  "example": "import email.message",
  "caution": "MIME 構造の組み立て／バイト直列化は再現できないため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.message.html#email.message.EmailMessage.make_alternative"
 },
 {
  "name": "email.message.EmailMessage.make_mixed",
  "category": "標準ライブラリ",
  "syntax": "email.message.EmailMessage.make_mixed()",
  "description": "メッセージを multipart/mixed 化する。境界文字列を指定できる。",
  "example": "import email.message",
  "caution": "MIME 構造の組み立て／バイト直列化は再現できないため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.message.html#email.message.EmailMessage.make_mixed"
 },
 {
  "name": "email.message.EmailMessage.make_related",
  "category": "標準ライブラリ",
  "syntax": "email.message.EmailMessage.make_related()",
  "description": "メッセージを multipart/related 化する。境界文字列を指定できる。",
  "example": "import email.message",
  "caution": "MIME 構造の組み立て／バイト直列化は再現できないため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.message.html#email.message.EmailMessage.make_related"
 },
 {
  "name": "email.message.EmailMessage.preamble",
  "category": "標準ライブラリ",
  "syntax": "email.message.EmailMessage.preamble",
  "description": "マルチパートの最初の境界の前にあるテキストを保持する属性。",
  "example": "import email.message\nprint(email.message.EmailMessage().preamble)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.message.html#email.message.EmailMessage.preamble"
 },
 {
  "name": "email.message.EmailMessage.replace_header",
  "category": "標準ライブラリ",
  "syntax": "email.message.EmailMessage.replace_header()",
  "description": "ヘッダを置き換える。最初に一致したヘッダを、ヘッダの順序と大文字小文字を保ったまま置き換える。一致するヘッダが無ければ KeyError。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.message.html#email.message.EmailMessage.replace_header"
 },
 {
  "name": "email.message.EmailMessage.set_boundary",
  "category": "標準ライブラリ",
  "syntax": "email.message.EmailMessage.set_boundary()",
  "description": "Content-Type の boundary パラメータを指定した境界文字列に設定する。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.message.html#email.message.EmailMessage.set_boundary"
 },
 {
  "name": "email.message.EmailMessage.set_content",
  "category": "標準ライブラリ",
  "syntax": "email.message.EmailMessage.set_content()",
  "description": "コンテンツマネージャを使い、このメッセージへコンテンツ（本文や添付の実データ）を設定する。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.message.html#email.message.EmailMessage.set_content"
 },
 {
  "name": "email.message.EmailMessage.set_default_type",
  "category": "標準ライブラリ",
  "syntax": "email.message.EmailMessage.set_default_type()",
  "description": "既定のコンテンツタイプを設定する。ctype は text/plain または message/rfc822 であるべきだが、強制はされない。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.message.html#email.message.EmailMessage.set_default_type"
 },
 {
  "name": "email.message.EmailMessage.set_param",
  "category": "標準ライブラリ",
  "syntax": "email.message.EmailMessage.set_param()",
  "description": "Content-Type ヘッダのパラメータを設定する。パラメータが既に存在すれば値が置き換えられる。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.message.html#email.message.EmailMessage.set_param"
 },
 {
  "name": "email.message.EmailMessage.set_unixfrom",
  "category": "標準ライブラリ",
  "syntax": "email.message.EmailMessage.set_unixfrom()",
  "description": "Unix From_ エンベロープヘッダの文字列を設定する。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.message.html#email.message.EmailMessage.set_unixfrom"
 },
 {
  "name": "email.message.EmailMessage.values",
  "category": "標準ライブラリ",
  "syntax": "email.message.EmailMessage.values()",
  "description": "メッセージの全ヘッダ値のリストを返す。元のメッセージに現れた順、または追加された順に並ぶ。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.message.html#email.message.EmailMessage.values"
 },
 {
  "name": "email.message.EmailMessage.walk",
  "category": "標準ライブラリ",
  "syntax": "email.message.EmailMessage.walk()",
  "description": "メッセージツリーをたどり、各サブパートを順に生成する。深さ優先の順序でたどるジェネレータメソッド。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.message.html#email.message.EmailMessage.walk"
 },
 {
  "name": "email.message.MIMEPart",
  "category": "標準ライブラリ",
  "syntax": "email.message.MIMEPart",
  "description": "MIME パートを表すメッセージオブジェクトのクラス。EmailMessage と同様に、ヘッダの集まりとペイロードを持つ基本的なメッセージオブジェクト。",
  "example": "import email.message",
  "caution": "例題の動作は実 CPython 3.12.3 と一致することを確認済みです。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.message.html#email.message.MIMEPart"
 },
 {
  "name": "email.message.Message",
  "category": "標準ライブラリ",
  "syntax": "email.message.Message",
  "description": "基本的なメッセージオブジェクトのクラス（互換ポリシー compat32 での形式）。RFC 2822 ヘッダの集まりとペイロードを持ち、エンベロープヘッダを持つこともある。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.compat32-message.html#email.message.Message"
 },
 {
  "name": "email.message.Message.__bytes__",
  "category": "標準ライブラリ",
  "syntax": "email.message.Message.__bytes__()",
  "description": "メッセージ全体を整形し、バイト列オブジェクトとして返す（bytes() の実装）。",
  "example": "import email.message",
  "caution": "MIME 構造の組み立て／バイト直列化は再現できないため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.compat32-message.html#email.message.Message.__bytes__"
 },
 {
  "name": "email.message.Message.__contains__",
  "category": "標準ライブラリ",
  "syntax": "email.message.Message.__contains__()",
  "description": "指定した名前のヘッダがメッセージに含まれているかどうかを判定する（in 演算子の実装）。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.compat32-message.html#email.message.Message.__contains__"
 },
 {
  "name": "email.message.Message.__delitem__",
  "category": "標準ライブラリ",
  "syntax": "email.message.Message.__delitem__()",
  "description": "指定した名前のヘッダをすべて削除する。ヘッダが無くても例外は送出しない。",
  "example": "import email.message",
  "caution": "本アプリでも動作します（del でヘッダーが削除されることを確認済み）。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.compat32-message.html#email.message.Message.__delitem__"
 },
 {
  "name": "email.message.Message.__getitem__",
  "category": "標準ライブラリ",
  "syntax": "email.message.Message.__getitem__()",
  "description": "ヘッダの値を返す。ヘッダが無ければ例外ではなく None を返す。ヘッダが複数回現れた場合は、そのうち正確に1つだけが返される。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.compat32-message.html#email.message.Message.__getitem__"
 },
 {
  "name": "email.message.Message.__len__",
  "category": "標準ライブラリ",
  "syntax": "email.message.Message.__len__()",
  "description": "重複を含めたヘッダの総数を返す。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.compat32-message.html#email.message.Message.__len__"
 },
 {
  "name": "email.message.Message.__setitem__",
  "category": "標準ライブラリ",
  "syntax": "email.message.Message.__setitem__()",
  "description": "ヘッダの値を設定する。同名ヘッダは上書きされないため、置き換えたい場合は先に削除してから設定する。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.compat32-message.html#email.message.Message.__setitem__"
 },
 {
  "name": "email.message.Message.__str__",
  "category": "標準ライブラリ",
  "syntax": "email.message.Message.__str__()",
  "description": "メッセージ全体を整形し、文字列として返す（str() の実装）。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.compat32-message.html#email.message.Message.__str__"
 },
 {
  "name": "email.message.Message.add_header",
  "category": "標準ライブラリ",
  "syntax": "email.message.Message.add_header()",
  "description": "拡張ヘッダ設定。指定したヘッダフィールドを追加し、キーワード引数でヘッダの追加パラメータを設定できる。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.compat32-message.html#email.message.Message.add_header"
 },
 {
  "name": "email.message.Message.as_bytes",
  "category": "標準ライブラリ",
  "syntax": "email.message.Message.as_bytes()",
  "description": "メッセージ全体を整形し、バイト列オブジェクトとして返す。unixfrom を真にすると Unix From_ エンベロープヘッダを含め、ポリシーを指定できる。",
  "example": "import email.message",
  "caution": "MIME 構造の組み立て／バイト直列化は再現できないため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.compat32-message.html#email.message.Message.as_bytes"
 },
 {
  "name": "email.message.Message.as_string",
  "category": "標準ライブラリ",
  "syntax": "email.message.Message.as_string()",
  "description": "メッセージ全体を整形し、文字列として返す。unixfrom を真にすると Unix From_ エンベロープヘッダを含める。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.compat32-message.html#email.message.Message.as_string"
 },
 {
  "name": "email.message.Message.attach",
  "category": "標準ライブラリ",
  "syntax": "email.message.Message.attach()",
  "description": "与えられたペイロードを現在のペイロードへ追加する。このメソッドを呼んだ後は、現在のペイロードは常にオブジェクトのリストになる。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.compat32-message.html#email.message.Message.attach"
 },
 {
  "name": "email.message.Message.defects",
  "category": "標準ライブラリ",
  "syntax": "email.message.Message.defects",
  "description": "このメッセージ（とサブパート）の解析で見つかった欠陥（defect）のリストを保持する属性。",
  "example": "import email.message\nprint(email.message.Message().defects)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.compat32-message.html#email.message.Message.defects"
 },
 {
  "name": "email.message.Message.del_param",
  "category": "標準ライブラリ",
  "syntax": "email.message.Message.del_param()",
  "description": "Content-Type ヘッダから指定したパラメータを完全に削除する。ヘッダはパラメータとその値なしで書き換えられる。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.compat32-message.html#email.message.Message.del_param"
 },
 {
  "name": "email.message.Message.epilogue",
  "category": "標準ライブラリ",
  "syntax": "email.message.Message.epilogue",
  "description": "マルチパートの最後の境界の後ろにあるテキストを保持する属性。",
  "example": "import email.message\nprint(email.message.Message().epilogue)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.compat32-message.html#email.message.Message.epilogue"
 },
 {
  "name": "email.message.Message.get",
  "category": "標準ライブラリ",
  "syntax": "email.message.Message.get()",
  "description": "ヘッダの値を返す。__getitem__ と同様だが、フィールドが無い場合は None の代わりに failobj を返す。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.compat32-message.html#email.message.Message.get"
 },
 {
  "name": "email.message.Message.get_all",
  "category": "標準ライブラリ",
  "syntax": "email.message.Message.get_all()",
  "description": "指定した名前のフィールドの値をすべてリストで返す。元のメッセージに現れた順に並び、重複も含まれ得る。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.compat32-message.html#email.message.Message.get_all"
 },
 {
  "name": "email.message.Message.get_boundary",
  "category": "標準ライブラリ",
  "syntax": "email.message.Message.get_boundary()",
  "description": "ペイロードに関連付けられた境界文字列を返す。Content-Type ヘッダの boundary パラメータから取り出される。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.compat32-message.html#email.message.Message.get_boundary"
 },
 {
  "name": "email.message.Message.get_charset",
  "category": "標準ライブラリ",
  "syntax": "email.message.Message.get_charset()",
  "description": "メッセージのペイロードに関連付けられた Charset インスタンスを返す。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.compat32-message.html#email.message.Message.get_charset"
 },
 {
  "name": "email.message.Message.get_charsets",
  "category": "標準ライブラリ",
  "syntax": "email.message.Message.get_charsets()",
  "description": "このメッセージで使われている文字セットのリストを返す。各要素は Content-Type ヘッダの charset パラメータを表す。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.compat32-message.html#email.message.Message.get_charsets"
 },
 {
  "name": "email.message.Message.get_content_charset",
  "category": "標準ライブラリ",
  "syntax": "email.message.Message.get_content_charset()",
  "description": "Content-Type ヘッダの charset パラメータを返す。返される文字列は常に小文字化される。Content-Type ヘッダが無い場合は failobj を返す。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.compat32-message.html#email.message.Message.get_content_charset"
 },
 {
  "name": "email.message.Message.get_content_disposition",
  "category": "標準ライブラリ",
  "syntax": "email.message.Message.get_content_disposition()",
  "description": "メッセージの Content-Disposition を返す。値は inline、attachment、または無ければ None。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.compat32-message.html#email.message.Message.get_content_disposition"
 },
 {
  "name": "email.message.Message.get_content_maintype",
  "category": "標準ライブラリ",
  "syntax": "email.message.Message.get_content_maintype()",
  "description": "メッセージのメインコンテンツタイプを返す。get_content_type() が返す文字列の maintype 部分。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.compat32-message.html#email.message.Message.get_content_maintype"
 },
 {
  "name": "email.message.Message.get_content_subtype",
  "category": "標準ライブラリ",
  "syntax": "email.message.Message.get_content_subtype()",
  "description": "メッセージのサブコンテンツタイプを返す。get_content_type() が返す文字列の subtype 部分。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.compat32-message.html#email.message.Message.get_content_subtype"
 },
 {
  "name": "email.message.Message.get_content_type",
  "category": "標準ライブラリ",
  "syntax": "email.message.Message.get_content_type()",
  "description": "メッセージのコンテンツタイプを返す。文字列は小文字化され maintype/subtype の形式になる。Content-Type ヘッダが無ければ既定のタイプを返す。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.compat32-message.html#email.message.Message.get_content_type"
 },
 {
  "name": "email.message.Message.get_default_type",
  "category": "標準ライブラリ",
  "syntax": "email.message.Message.get_default_type()",
  "description": "既定のコンテンツタイプを返す。多くのメッセージでは text/plain だが、multipart/digest のサブパートでは message/rfc822 になる。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.compat32-message.html#email.message.Message.get_default_type"
 },
 {
  "name": "email.message.Message.get_filename",
  "category": "標準ライブラリ",
  "syntax": "email.message.Message.get_filename()",
  "description": "ペイロードに関連付けられたファイル名を返す。Content-Disposition ヘッダの filename パラメータから取り出される。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.compat32-message.html#email.message.Message.get_filename"
 },
 {
  "name": "email.message.Message.get_param",
  "category": "標準ライブラリ",
  "syntax": "email.message.Message.get_param()",
  "description": "Content-Type ヘッダに指定したパラメータがあればその値を返す。Content-Type ヘッダが無い、またはパラメータが無い場合は failobj を返す。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.compat32-message.html#email.message.Message.get_param"
 },
 {
  "name": "email.message.Message.get_params",
  "category": "標準ライブラリ",
  "syntax": "email.message.Message.get_params()",
  "description": "メッセージの Content-Type パラメータをリストで返す。各要素は = 記号で分割されたキーと値の2要素タプル。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.compat32-message.html#email.message.Message.get_params"
 },
 {
  "name": "email.message.Message.get_payload",
  "category": "標準ライブラリ",
  "syntax": "email.message.Message.get_payload()",
  "description": "ペイロードへの参照を返す。ペイロードはリストオブジェクトまたは文字列のいずれか。インデックスを指定するとそのサブパートを返し、decode を真にするとデコードした内容を返す。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.compat32-message.html#email.message.Message.get_payload"
 },
 {
  "name": "email.message.Message.get_unixfrom",
  "category": "標準ライブラリ",
  "syntax": "email.message.Message.get_unixfrom()",
  "description": "Unix From_ エンベロープヘッダの文字列を返す。設定されていなければ None。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.compat32-message.html#email.message.Message.get_unixfrom"
 },
 {
  "name": "email.message.Message.is_multipart",
  "category": "標準ライブラリ",
  "syntax": "email.message.Message.is_multipart()",
  "description": "メッセージが複数のパートから構成されていれば True を返す。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.compat32-message.html#email.message.Message.is_multipart"
 },
 {
  "name": "email.message.Message.items",
  "category": "標準ライブラリ",
  "syntax": "email.message.Message.items()",
  "description": "メッセージの全ヘッダフィールドと値を取得する。元のメッセージに現れた順、または追加された順に並ぶ。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.compat32-message.html#email.message.Message.items"
 },
 {
  "name": "email.message.Message.keys",
  "category": "標準ライブラリ",
  "syntax": "email.message.Message.keys()",
  "description": "メッセージの全ヘッダフィールド名のリストを返す。元のメッセージに現れた順、または追加された順に並ぶ。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.compat32-message.html#email.message.Message.keys"
 },
 {
  "name": "email.message.Message.preamble",
  "category": "標準ライブラリ",
  "syntax": "email.message.Message.preamble",
  "description": "マルチパートの最初の境界の前にあるテキストを保持する属性。",
  "example": "import email.message\nprint(email.message.Message().preamble)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.compat32-message.html#email.message.Message.preamble"
 },
 {
  "name": "email.message.Message.replace_header",
  "category": "標準ライブラリ",
  "syntax": "email.message.Message.replace_header()",
  "description": "ヘッダを置き換える。最初に一致したヘッダを、ヘッダの順序と大文字小文字を保ったまま置き換える。一致するヘッダが無ければ KeyError。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.compat32-message.html#email.message.Message.replace_header"
 },
 {
  "name": "email.message.Message.set_boundary",
  "category": "標準ライブラリ",
  "syntax": "email.message.Message.set_boundary()",
  "description": "Content-Type の boundary パラメータを指定した境界文字列に設定する。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.compat32-message.html#email.message.Message.set_boundary"
 },
 {
  "name": "email.message.Message.set_charset",
  "category": "標準ライブラリ",
  "syntax": "email.message.Message.set_charset()",
  "description": "ペイロードの文字セットを指定した文字セットに設定する。Charset インスタンス、文字セット名の文字列、または None を指定できる。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.compat32-message.html#email.message.Message.set_charset"
 },
 {
  "name": "email.message.Message.set_default_type",
  "category": "標準ライブラリ",
  "syntax": "email.message.Message.set_default_type()",
  "description": "既定のコンテンツタイプを設定する。ctype は text/plain または message/rfc822 であるべきだが、強制はされない。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.compat32-message.html#email.message.Message.set_default_type"
 },
 {
  "name": "email.message.Message.set_param",
  "category": "標準ライブラリ",
  "syntax": "email.message.Message.set_param()",
  "description": "Content-Type ヘッダのパラメータを設定する。パラメータが既に存在すれば値が置き換えられる。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.compat32-message.html#email.message.Message.set_param"
 },
 {
  "name": "email.message.Message.set_payload",
  "category": "標準ライブラリ",
  "syntax": "email.message.Message.set_payload()",
  "description": "ペイロードを与えられた値に設定する。文字セットを指定するとメッセージの既定の文字セットも設定される。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.compat32-message.html#email.message.Message.set_payload"
 },
 {
  "name": "email.message.Message.set_type",
  "category": "標準ライブラリ",
  "syntax": "email.message.Message.set_type()",
  "description": "Content-Type ヘッダのメインタイプとサブタイプを設定する。type は maintype/subtype 形式の文字列でなければならず、そうでなければ ValueError が送出される。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.compat32-message.html#email.message.Message.set_type"
 },
 {
  "name": "email.message.Message.set_unixfrom",
  "category": "標準ライブラリ",
  "syntax": "email.message.Message.set_unixfrom()",
  "description": "Unix From_ エンベロープヘッダの文字列を設定する。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.compat32-message.html#email.message.Message.set_unixfrom"
 },
 {
  "name": "email.message.Message.values",
  "category": "標準ライブラリ",
  "syntax": "email.message.Message.values()",
  "description": "メッセージの全ヘッダ値のリストを返す。元のメッセージに現れた順、または追加された順に並ぶ。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.compat32-message.html#email.message.Message.values"
 },
 {
  "name": "email.message.Message.walk",
  "category": "標準ライブラリ",
  "syntax": "email.message.Message.walk()",
  "description": "メッセージツリーをたどり、各サブパートを順に生成する。深さ優先の順序でたどるジェネレータメソッド。",
  "example": "import email.message",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.compat32-message.html#email.message.Message.walk"
 }
];
