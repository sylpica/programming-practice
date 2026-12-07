import { simulatePowerShell } from "./engine.js";
import { tokenizePS } from "./parser.js";
import { sampleFiles } from "../shell/model.js";
const moduleURL = "https://learn.microsoft.com/en-us/powershell/module/",
  about = moduleURL + "microsoft.powershell.core/about/";
const data = [
  [
    "Write-Output",
    "出力",
    "Write-Output 値",
    "値を成功ストリームへ出力し、次のパイプラインへ渡します。別名echoでも同じ処理をします。",
    "Write-Output 1,2,3",
    "microsoft.powershell.utility/write-output",
    "出力したオブジェクト列",
  ],
  [
    "Write-Host",
    "出力",
    "Write-Host 値",
    "画面表示へ出力します。成功ストリームの値には含めません。構文行の基本形のほかに、複数の値を区切る-Separatorも実装されています。",
    'Write-Host "画面のみ"\nWrite-Output "パイプライン"',
    "microsoft.powershell.utility/write-host",
    "成功ストリームへの戻り値なし",
  ],
  [
    "Read-Host",
    "入力",
    'Read-Host "質問"',
    "入力モデルの文字列を読みます。未指定の値は実行時に決まります。",
    '$name=Read-Host "Name"\nWrite-Output $name',
    "microsoft.powershell.utility/read-host",
    "入力文字列（このモデルでは未確定値／候補を使用）",
  ],
  [
    "Get-ChildItem",
    "ファイル",
    "Get-ChildItem [-Path パス] [-Filter パターン]",
    "仮想FSの子項目をプロパティを持つオブジェクトとして列挙します。別名gci・ls・dirでも同じ処理をします。構文行の基本形のほかに、下位フォルダまでたどる-Recurse、ファイルだけ／フォルダだけに絞る-File・-Directoryも実装されています。",
    'Get-ChildItem -Filter "*.txt"',
    "microsoft.powershell.management/get-childitem",
    "FileInfo／DirectoryInfoに相当するモデルオブジェクト列",
  ],
  [
    "Where-Object",
    "パイプライン",
    "入力 | Where-Object { 条件 }",
    "入力オブジェクトごとに条件を評価し、真になるオブジェクトを渡します。別名where・?でも同じ処理をします。",
    "1..5 | Where-Object { $_ -gt 2 }",
    "microsoft.powershell.core/where-object",
    "条件を満たす入力オブジェクト列",
  ],
  [
    "ForEach-Object",
    "パイプライン",
    "入力 | ForEach-Object { 処理 }",
    "各入力を$_／$PSItemで参照し、ブロックが出力したオブジェクトを渡します。別名foreach・%でも同じ処理をします。",
    "1..3 | ForEach-Object { $_ * 2 }",
    "microsoft.powershell.core/foreach-object",
    "ブロックの成功ストリーム出力列",
  ],
  [
    "Select-Object",
    "パイプライン",
    "入力 | Select-Object プロパティ [-First N]",
    "プロパティの選択または先頭・末尾・スキップによる件数選択を行います。別名selectでも同じ処理をします。構文行の基本形のほかに、プロパティの値そのものを取り出す-ExpandProperty、末尾を選ぶ-Last、読み飛ばす-Skipも実装されています。",
    "Get-ChildItem | Select-Object Name,FullName -First 2",
    "microsoft.powershell.utility/select-object",
    "選択したオブジェクト、プロパティ選択時は新しいオブジェクト",
  ],
  [
    "Sort-Object",
    "パイプライン",
    "入力 | Sort-Object [-Property 名前] [-Descending]",
    "プロパティまたは値を並べ替えます。モデルの文字列カルチャはen-USです。別名sortでも同じ処理をします。",
    "@(3,1,2) | Sort-Object",
    "microsoft.powershell.utility/sort-object",
    "並べ替えたオブジェクト列",
  ],
  [
    "Measure-Object",
    "パイプライン",
    "入力 | Measure-Object [-Property 名前] [-Sum]",
    "個数を数え、指定時は数値の合計・平均・最大・最小を求めます。別名measureでも同じ処理をします。構文行の基本形のほかに、平均を求める-Average、最大値を求める-Maximum、最小値を求める-Minimumも実装されています。",
    "1..3 | Measure-Object -Sum",
    "microsoft.powershell.utility/measure-object",
    "Count・Sum等を持つ集計オブジェクト",
  ],
  [
    "Set-Location",
    "ファイル",
    "Set-Location パス",
    "仮想FSの現在フォルダを変更します。別名cdでも同じ処理をします。",
    "Set-Location logs\nGet-Location",
    "microsoft.powershell.management/set-location",
    "通常は成功ストリームへの出力なし",
  ],
  [
    "Get-Location",
    "ファイル",
    "Get-Location",
    "モデルの現在フォルダを返します。別名pwdでも同じ処理をします。",
    "Get-Location",
    "microsoft.powershell.management/get-location",
    "Path・ProviderPath・Drive・Providerを持つモデルPathInfo",
  ],
  [
    "Get-Content",
    "ファイル",
    "Get-Content パス [-Raw]",
    "モデルに明示したファイルの内容を行ごとに返します。-Rawは全体を1文字列で返します。別名cat・gcでも同じ処理をします。予約デバイス名NULは空のファイルとして読み（即EOFのため内容なし）、CONなどのデバイスは名前を挙げて停止します。",
    "Get-Content notes.txt",
    "microsoft.powershell.management/get-content",
    "文字列の列。-Rawは1つの文字列",
  ],
  [
    "Set-Content",
    "ファイル",
    "Set-Content パス -Value 値",
    "仮想ファイルの内容を置き換えます。モデルはUTF-8・Windowsの改行を使用します。構文行の基本形のほかに、末尾の改行を付けない-NoNewlineも実装されています。書き込み先が予約デバイス名の場合、NULは内容を破棄してファイルを作らず、CON／CONOUT$は画面へ出力し、それ以外のデバイスは名前を挙げて停止します。",
    'Set-Content out.txt -Value "Hello"\nGet-Content out.txt',
    "microsoft.powershell.management/set-content",
    "成功ストリームへの出力なし",
  ],
  [
    "Add-Content",
    "ファイル",
    "Add-Content パス -Value 値",
    "仮想ファイルへ内容を追記します。別名acでも同じ処理をします。構文行の基本形のほかに、末尾の改行を付けない-NoNewlineも実装されています。書き込み先が予約デバイス名の場合、NULは内容を破棄してファイルを作らず、CON／CONOUT$は画面へ出力し、それ以外のデバイスは名前を挙げて停止します。",
    'Set-Content out.txt "A"\nAdd-Content out.txt "B"\nGet-Content out.txt',
    "microsoft.powershell.management/add-content",
    "成功ストリームへの出力なし",
  ],
  [
    "New-Item",
    "ファイル",
    "New-Item -Path パス [-Name 名前] -ItemType File/Directory",
    "仮想FSにファイルまたはフォルダを作成します。ファイル・フォルダのどちらの作成でも、パス中の親フォルダがなければ自動で作成します。別名niでも同じ処理をします。構文行の基本形のほかに、既存項目がある場合に上書きする-Force、ファイルの初期内容を指定する-Valueも実装されています。予約デバイス名はファイル／フォルダ名として使えず、名前を挙げて停止します。",
    "New-Item -Path extra -ItemType Directory",
    "microsoft.powershell.management/new-item",
    "作成したモデル項目",
  ],
  [
    "Remove-Item",
    "ファイル",
    "Remove-Item パス [-Recurse] [-Force]",
    "モデルからファイル・フォルダを削除します。別名ri・rmでも同じ処理をします。フォルダとその中身をまとめて削除する-Recurse、隠し項目・読み取り専用項目の削除も許可する-Forceも実装されています（-Forceは確認そのものを省略するものではありません）。",
    "New-Item temp.txt -ItemType File\nRemove-Item temp.txt",
    "microsoft.powershell.management/remove-item",
    "成功ストリームへの出力なし",
  ],
  [
    "Rename-Item",
    "ファイル",
    "Rename-Item パス -NewName 名前",
    "仮想FSの項目名を変更します。新しい名前はパスでなく名前を指定します。別名renでも同じ処理をします。新しい名前が予約デバイス名の場合は、名前を挙げて停止します。",
    "Copy-Item notes.txt copy.txt\nRename-Item copy.txt renamed.txt",
    "microsoft.powershell.management/rename-item",
    "通常は成功ストリームへの出力なし",
  ],
  [
    "Copy-Item",
    "ファイル",
    "Copy-Item 元 -Destination 先",
    "モデル内で単一ファイルをコピーします。別名cpでも同じ処理をします。構文行の基本形のほかに、上書きする-Forceも実装されています。コピー先が予約デバイス名の場合、NULは内容を破棄してファイルを作らず、CON／CONOUT$は内容を画面へ出力し、それ以外のデバイスは名前を挙げて停止します。コピー元が予約デバイス名NULの場合は空の内容としてコピーし、CONなどの場合は名前を挙げて停止します。",
    "Copy-Item notes.txt copied.txt",
    "microsoft.powershell.management/copy-item",
    "通常は成功ストリームへの出力なし",
  ],
  [
    "Move-Item",
    "ファイル",
    "Move-Item 元 -Destination 先",
    "モデル内で項目を移動します。別名mvでも同じ処理をします。構文行の基本形のほかに、上書きする-Forceも実装されています。移動先が予約デバイス名の場合、NULは内容を破棄してファイルを作らず元を削除し、CON／CONOUT$は内容を画面へ出力して元を削除し、それ以外のデバイスは名前を挙げて停止します。移動元が予約デバイス名の場合も名前を挙げて停止します。",
    "Copy-Item notes.txt copied.txt\nMove-Item copied.txt moved.txt",
    "microsoft.powershell.management/move-item",
    "通常は成功ストリームへの出力なし",
  ],
  [
    "Test-Path",
    "ファイル",
    "Test-Path パス [-PathType Leaf/Container]",
    "モデル内のパスの存在を判定します。-PathType Leafを指定するとファイルのときだけ、Containerを指定するとフォルダのときだけTrueになります（省略時はどちらでも、存在すればTrueです）。",
    "Test-Path notes.txt",
    "microsoft.powershell.management/test-path",
    "Boolean",
  ],
];
const constructs = [
  [
    "if",
    "if ($条件) { … } elseif (...) { … } else { … }",
    "条件をPowerShellの真偽規則で判定します。",
    'if (2 -gt 1) { "yes" } else { "no" }',
    "about_if",
  ],
  [
    "foreach",
    "foreach ($item in 配列) { … }",
    "コレクションの項目ごとに本体を実行します。",
    "foreach ($n in 1..3) { $n * 2 }",
    "about_foreach",
  ],
  [
    "for",
    "for (初期化; 条件; 更新) { … }",
    "初期化、条件判定、更新を伴う繰り返しです。",
    "for ($i=0; $i -lt 3; $i++) { $i }",
    "about_for",
  ],
  [
    "while",
    "while (条件) { … }",
    "条件が真の間、繰り返します。",
    "$i=0\nwhile ($i -lt 3) { $i; $i++ }",
    "about_while",
  ],
  [
    "do-while",
    "do { … } while (条件)",
    "本体を最低1回実行してから条件を判定します。",
    "$i=0\ndo { $i++; $i } while ($i -lt 2)",
    "about_do",
  ],
  [
    "switch",
    "switch (値) { 値 { … } default { … } }",
    "一致する各条件の本体を実行します。基本のリテラル条件に対応します。",
    'switch (2) { 1 { "one" } 2 { "two" } default { "other" } }',
    "about_switch",
  ],
  [
    "break",
    "break",
    "現在のループまたはswitchを抜けます。",
    "foreach ($n in 1..5) { if ($n -gt 2) { break }; $n }",
    "about_break",
  ],
  [
    "continue",
    "continue",
    "現在の繰り返しの残りを飛ばし、次へ進みます。",
    "foreach ($n in 1..3) { if ($n -eq 2) { continue }; $n }",
    "about_continue",
  ],
  [
    "function",
    "function 名前 { param($引数) … }",
    "ブロックが成功ストリームへ出力したオブジェクトが関数の出力になります。",
    "function Add { param($a,$b) $a+$b }\nAdd 2 3",
    "about_functions",
  ],
  [
    "param",
    "param($x, $y)",
    "関数の仮引数を定義し、位置または名前で受け取ります。",
    'function Say { param($name) "Hello $name" }\nSay Alice',
    "about_functions_advanced_parameters",
  ],
  [
    "return",
    "return [値]",
    "任意の値を成功ストリームへ出力し、現在の関数／スクリプトから戻ります。以前に出力した値も残ります。",
    "function Values { 1; return 2; 3 }\nValues",
    "about_return",
  ],
  [
    "変数",
    "$name = 値",
    "変数名は大文字小文字を区別しません。未定義変数は、この非StrictModeモデルでは$nullです。組み込みの定数として、真を表す$true、偽を表す$false、値がないことを表す$nullがあります（$nullは未定義変数の値でもあります）。",
    '$Name="Alice"\n$name',
    "about_variables",
  ],
  [
    "文字列",
    '"$x" / \'$x\' / "$(式)"',
    "二重引用符では変数と部分式を展開し、単一引用符では展開しません。バッククォートでエスケープします。",
    "$x=3\n\"value=$x; next=$($x+1)\"\n'$x'",
    "about_quoting_rules",
    { inventoryNames: ["$( )"] },
  ],
  [
    "配列",
    "@(値,値) / 1..3",
    "配列を作成し、成功ストリームへ出すと項目が列挙されます。",
    "$a=@(2,4,6)\n$a[1]\n$a.Count",
    "about_arrays",
    { inventoryNames: ["@( )", "[ ]"] },
  ],
  [
    "ハッシュテーブル",
    "@{ 名前=値; 名前=値 }",
    "キーと値を対応づけます。ハッシュテーブル自体は1つのオブジェクトです。",
    '$h=@{Name="Alice"; Score=80}\n$h["Name"]',
    "about_hash_tables",
    { inventoryNames: ["@{}"] },
  ],
  [
    "プロパティ",
    ".Name / .FullName / .Length / .Count / .Extension / .Keys / .Values / .PSIsContainer / .Path",
    "オブジェクトのプロパティを参照します。Nameはファイル・フォルダの名前のみ（パスを含みません）、FullNameはフルパスです。Lengthは文字列・配列の長さ（フォルダなど長さを持たないオブジェクトでは$null）、Countは要素数（単一のオブジェクトでは1、$nullでは0）です。Extensionはファイル名の拡張子、Keys／Valuesはハッシュテーブルのキー／値の一覧、PSIsContainerはフォルダかどうか、Pathは場所を表すオブジェクトのパスです。存在しないプロパティは$nullになります。",
    '$h=@{A=1; B=2}\n$h.Keys\n$h.Values\n"abc".Length\n@(1,2,3).Count\n(Get-Location).Path\n$f=Get-ChildItem -File | Select-Object -First 1\n$f.Name\n$f.FullName',
    "about_properties",
  ],
  [
    "比較演算子",
    "-eq -ne -gt -ge -lt -le -like -notlike -match -notmatch -ceq -cne -cgt -cge -clt -cle -clike -cnotlike -cmatch -cnotmatch -ieq -ine -igt -ige -ilt -ile -ilike -inotlike -imatch -inotmatch",
    "左辺の型に応じて比較します。基本形は-eq・-ne・-gt・-ge・-lt・-le・-like・-matchの8つで、否定形の-notlike・-notmatchもあります。文字列比較の既定は大文字小文字を区別しません。全ての比較演算子には、大文字小文字を区別する-c接頭辞の形（-ceq・-cne・-cgt・-cge・-clt・-cle・-clike・-cnotlike・-cmatch・-cnotmatch）と、区別しないことを明示する-i接頭辞の形（-ieq・-ine・-igt・-ige・-ilt・-ile・-ilike・-inotlike・-imatch・-inotmatch）があり、接頭辞なしの形は-i形と同じく区別しません。",
    '"Hello" -eq "hello"\n"abc.txt" -like "*.txt"\n"abc123" -match "[0-9]+"\n"a" -cgt "B"\n"ABC" -clike "a*"',
    "about_comparison_operators",
  ],
  [
    "包含演算子",
    "-contains -ccontains -icontains -notcontains -cnotcontains -inotcontains -in -cin -iin -notin -cnotin -inotin",
    "コレクションに要素が含まれるかどうかを判定し、結果は常に真偽値（$true／$false）です。-containsは左辺のコレクションに右辺の要素が含まれるかを、-notcontainsは含まれないかを判定します。-inは左右が逆で、左辺の要素が右辺のコレクションに含まれるかを、-notinは含まれないかを判定します。要素の照合は比較演算子の-eqと同じ規則で行い、-c接頭辞（-ccontains・-cnotcontains・-cin・-cnotin）は大文字小文字を区別し、-i接頭辞（-icontains・-inotcontains・-iin・-inotin）と接頭辞なしの形は区別しません。左辺がコレクションのときに一致要素を取り出す比較演算子のフィルタ動作とは異なり、包含演算子は単一の真偽値を返します。",
    "@(1,2,3) -contains 2\n2 -in @(1,2,3)\n@(1,2,3) -notcontains 5\n\"b\" -in @(\"a\",\"b\")",
    "about_comparison_operators",
  ],
  [
    "パイプライン",
    "値 | コマンド | コマンド",
    "文字列ではなくオブジェクトが次段へ流れます。",
    "1..3 | ForEach-Object { $_ * 2 }",
    "about_pipelines",
  ],
  [
    "$_",
    "$_",
    "自動変数です。パイプライン処理のブロックの中で、現在処理しているオブジェクトを表します。switchの節の中では判定中の値を表すなど、パイプライン以外の場面でも現在のオブジェクトを表します。$PSItemと同じ値です。",
    "1..3 | ForEach-Object { $_ * 2 }",
    "about_automatic_variables",
  ],
  [
    "$PSItem",
    "$PSItem",
    "自動変数です。パイプライン処理のブロックの中で、現在処理しているオブジェクトを表します。switchの節の中では判定中の値を表すなど、パイプライン以外の場面でも現在のオブジェクトを表します。$_と同じ値です。",
    "1..3 | ForEach-Object { $PSItem + 1 }",
    "about_automatic_variables",
  ],
  [
    "$?",
    "$?",
    "自動変数です。直前に実行したコマンドやパイプラインが成功したかどうかを、$true（成功）または$false（失敗）で保持します。",
    'Write-Output "done"\n$?',
    "about_automatic_variables",
  ],
  [
    "$LASTEXITCODE",
    "$LASTEXITCODE",
    "自動変数です。最後に実行した外部プログラムの終了コードを保持します。このモデルでは外部プログラムを実行しないため、モデルで明示した初期値のみを保持します。",
    "$LASTEXITCODE",
    "about_automatic_variables",
  ],
  [
    "$args",
    "$args",
    "自動変数です。関数で、宣言した引数に割り当てられなかった余分な引数を配列として保持します。",
    'function Show { $args[0] }\nShow "extra"',
    "about_automatic_variables",
  ],
  [
    "$Matches",
    "$Matches",
    "自動変数です。-match演算子が一致したときに、一致全体とキャプチャグループを保持するハッシュテーブルで、$Matches[0]が一致全体、$Matches[1]以降が各グループの文字列です。-notmatchや、一致しなかった-matchでは更新されません。",
    '"abc123" -match "[0-9]+"\n$Matches[0]',
    "about_automatic_variables",
  ],
  [
    "$PWD",
    "$PWD",
    "自動変数です。現在の場所（カレントフォルダ）を表すPathInfoオブジェクトで、Pathプロパティが現在のフォルダのパス、ProviderPathも同じパス、Driveは現在のドライブを表すオブジェクト（Nameがドライブ名）です。Set-Locationで移動すると追随します。Get-Locationの戻り値と同じ内容です。",
    "$PWD.Path",
    "about_automatic_variables",
  ],
  [
    "$PSVersionTable",
    "$PSVersionTable",
    "自動変数です。PowerShellのバージョン情報を保持する読み取り専用のハッシュテーブルです。このモデルではPSVersion（このモデルの根拠とする7.4）とPSEdition（Core）を保持します。PSVersionはバージョンオブジェクトで、Major（7）・Minor（4）などの数値プロパティを持ち、文字列としては7.4と表示されます。",
    "$PSVersionTable.PSVersion",
    "about_automatic_variables",
  ],
  [
    "$HOME",
    "$HOME",
    "自動変数です。現在のユーザのホームフォルダのパスを表します。実環境で決まる値のため、このモデルでは値を固定せず、実行時に決まる値として扱います。",
    "$HOME",
    "about_automatic_variables",
  ],
  [
    "型変換（キャスト）",
    "[string]値 / [int]値 / [int32]値 / [double]値 / [bool]値 / [boolean]値 / [pscustomobject]@{…}",
    "値の前に型名を角括弧で書くと、その型へ変換します。[string]は文字列化、[int]（[int32]とも書けます）は整数化、[double]は小数化、[bool]（[boolean]とも書けます）は真偽値化します。[pscustomobject]はハッシュテーブルをプロパティを持つオブジェクトへ変換します。",
    '[int]"42" + 1\n[string]7\n[pscustomobject]@{Name="A"}',
    "about_type_operators",
  ],
  [
    "論理演算子",
    "条件 -and 条件 / 条件 -or 条件 / -not 条件 / !条件",
    "真偽値を組み合わせます。-andは両方が真のとき真、-orは少なくとも一方が真のとき真です。-notと!は同じ意味で、真偽を反転します。",
    "$true -and $false\n$true -or $false\n-not $true\n!$false",
    "about_logical_operators",
    {
      caution:
        "未対応の形式は名称・行を示して停止します。モデルでは -and が -or／-xor より強く結合します（実 PowerShell では -and／-or／-xor は同格で左結合です）。",
    },
  ],
  [
    "三項演算子",
    "$条件 ? 真の場合の値 : 偽の場合の値",
    "三項演算子（条件演算子）?: です。条件が真のときは ? の後の値を、偽のときは : の後の値を返します。選ばれた側だけを評価します（短絡）。優先順位は二項演算子より低く、右結合です。PowerShell 7 以降で使えます。",
    '$x = 5\nWrite-Output ($x -gt 3 ? "big" : "small")',
    "about_operators",
    { inventoryNames: ["? :"] },
  ],
  [
    "算術・代入演算子",
    "値 + 値 / 値 - 値 / 値 * 値 / 値 / 値 / 値 % 値 / $x += 値 / $x -= 値 / $x *= 値 / $x /= 値 / $x %= 値 / $x++ / $x-- / ++$x / --$x",
    "加算+、減算-、乗算*、除算/、剰余%で計算します。+=・-=・*=・/=・%=は計算結果を変数へ代入する複合代入です。++は変数を1増やし、--は1減らします（前置形式 ++$x・--$x と後置形式 $x++・$x-- の両方に対応します。前置形式では増減後の値、後置形式では増減前の値が式の値になります）。数値リテラルには、16進形式（0x1F＝31）や、単位接尾辞KB／MB／GB／TB／PBを付けた形式（1KB＝1024、2MB＝2097152）も書けます。",
    "$x=10\n$x += 5\n$x\n$x++\n$x\n0x1F\n1KB",
    "about_arithmetic_operators",
    { inventoryNames: ["( )"] },
  ],
];
export const definition = {
  id: "powershell",
  name: "PowerShell",
  extensions: [".ps1", ".psm1"],
  syntax: {
    name: "PowerShell 7 のWindowsモデル",
    caseSensitive: false,
    lineComment: "#",
  },
  reference: [
    ...data.map(
      ([name, category, syntax, description, example, url, returns]) => ({
        name,
        category,
        syntax,
        description,
        example,
        source: moduleURL + url + "?view=powershell-7.4",
        returns,
        caution:
          "仮想FS・明示モデル内の対応部分集合です。実プロセス・実ファイル・実ホストには接続しません。",
        supported: true,
      }),
    ),
    ...constructs.map(([name, syntax, description, example, page, extra]) => ({
      name,
      category: "構文・用語",
      syntax,
      description,
      example,
      source: about + page + "?view=powershell-7.4",
      returns: "構文に従って変数・制御・成功ストリームを更新",
      caution: extra?.caution ?? "未対応の形式は名称・行を示して停止します。",
      supported: true,
      // FIX-PS-B（T4-D11）: 棚卸し名の正式な綴りでの検索到達性。
      // app.js の refSearchText が inventoryNames を索引に含める。
      ...(extra?.inventoryNames
        ? { inventoryNames: extra.inventoryNames }
        : {}),
    })),
  ],
  templates: [
    {
      id: "ps-hello",
      title: "画面表示とパイプライン出力",
      level: "基礎",
      code: '$name="Alice"\nWrite-Host "画面: $name"\nWrite-Output "Hello $name"',
      intro:
        "Write-Hostは画面への表示、Write-Outputは成功ストリームへの出力です。両者を分けて表示します。",
      refs: ["変数", "文字列", "Write-Host", "Write-Output"],
    },
    {
      id: "ps-values",
      title: "配列とハッシュテーブル",
      level: "基礎",
      code: '$record=@{Name="Alice"; Score=80}\n$numbers=@(2,4,6)\n$record["Name"]\n$numbers[1]\n$numbers.Count',
      intro: "キーによる参照と0始まりの添字を使います。結果はAlice・4・3です。",
      refs: ["配列", "ハッシュテーブル", "変数", "プロパティ"],
    },
    {
      id: "ps-files",
      title: "ファイルオブジェクトを絞り込む",
      level: "実践",
      code: 'Get-ChildItem -File | Where-Object { $_.Extension -eq ".txt" } | Sort-Object Name | Select-Object Name,Length',
      intro:
        "モデルの.txtファイルをオブジェクトのまま絞り、名前で並べてプロパティを選びます。",
      refs: [
        "Get-ChildItem",
        "Where-Object",
        "Sort-Object",
        "Select-Object",
        "比較演算子",
        "パイプライン",
        "プロパティ",
      ],
    },
    {
      id: "ps-total",
      title: "繰り返しと集計",
      level: "実践",
      code: "$values=@()\nfor ($i=1; $i -le 4; $i++) { $values += $i * 2 }\n$values | Measure-Object -Sum",
      intro:
        "2・4・6・8の4件を作り、Count=4・Sum=20となる集計オブジェクトを返します。",
      refs: ["for", "配列", "Measure-Object", "パイプライン"],
    },
    {
      id: "ps-function",
      title: "関数から複数の値を返す",
      level: "応用",
      code: "function Double {\n param($values)\n foreach ($v in $values) { $v * 2 }\n}\n$result=Double @(1,2,3)\n$result",
      intro:
        "returnを使わずに出力した2・4・6が関数の出力です。代入すると配列になり、再び出力すると各項目へ展開されます。",
      refs: ["function", "param", "foreach", "配列", "変数"],
    },
    {
      id: "ps-input",
      title: "実行時の入力で分岐する",
      level: "応用",
      code: '$answer=Read-Host "Answer"\nif ($answer -eq "yes") {\n Write-Output "accepted"\n} else {\n Write-Output "other input"\n}',
      intro:
        "Read-Hostは文字列を返します。未指定の入力を捏造せず、到達する2つの分岐を表示します。",
      refs: ["Read-Host", "if", "比較演算子", "Write-Output"],
    },
    {
      id: "ps-transform",
      title: "オブジェクトを作って変換する",
      level: "実践",
      code: '$rows=@(\n [pscustomobject]@{Name="A"; N=2}\n [pscustomobject]@{Name="B"; N=4}\n)\n$rows | ForEach-Object { [pscustomobject]@{Name=$_.Name; N=$_.N*3} }',
      intro:
        "各オブジェクトのNを3倍にし、N=6とN=12を持つ新しいオブジェクトを返します。",
      refs: ["ForEach-Object", "ハッシュテーブル", "パイプライン"],
    },
    {
      id: "ps-file-write",
      title: "モデルファイルを作成・追記・移動",
      level: "応用",
      code: 'New-Item -Path output -ItemType Directory\nSet-Content output\\result.txt "first"\nAdd-Content output\\result.txt "second"\nMove-Item output\\result.txt output\\moved.txt\nGet-Content output\\moved.txt',
      intro:
        "仮想FSだけを変更します。ファイルを移動した後、firstとsecondの2行を読み出します。",
      refs: [
        "New-Item",
        "Set-Content",
        "Add-Content",
        "Move-Item",
        "Get-Content",
      ],
    },
  ],
  glossary: [
    [
      "パイプライン",
      "前段のオブジェクトを次段へ渡す仕組みです。テキストの連結ではありません。",
    ],
    ["コマンドレット", "Get-ChildItem等のPowerShellコマンドです。"],
    [
      "成功ストリーム",
      "関数の戻り値や次のパイプラインになるオブジェクト列です。",
    ],
    [
      "自動変数",
      "$_／$PSItemは現在のパイプライン項目を表します。$?は直近の成功状態、$LASTEXITCODEは外部プロセスの終了コードで、このモデルでは初期値を保持します。$PWDは現在のフォルダ、$PSVersionTableはバージョン情報、$HOMEはホームフォルダを表します。",
    ],
    ["仮想FS", "入力モデルに明示したフォルダとファイルだけを操作します。"],
    [
      "ハッシュテーブル",
      "@{キー = 値}で作る、キーと値の対応の集まりです。値は$変数[キー]や$変数.キーで取り出します。",
    ],
    [
      "未確定（値）",
      "実行時に決まる値のことです。このアプリでは値を仮定して作らず、未確定のまま扱って、到達可能な分岐をすべて表示します。",
    ],
  ],
  model: {
    kind: "json",
    title: "モデル変数・現在フォルダ・ファイル",
    hint: "PowerShell 7.4相当・Windowsパス・UTF-8・CRLFのモデル。実ファイルへ接続しません。inputsは質問文字列→入力値または候補配列。未指定入力は実行時に決まります。",
    defaults: {
      variables: {},
      cwd: "C:\\Practice",
      files: sampleFiles(),
      inputs: {},
      lastExitCode: null,
    },
  },
  semantics: {
    description:
      "式・コマンド引数・オブジェクトパイプラインを分け、成功ストリームと画面出力を区別する部分モデルです。",
    support:
      "掲載コマンドレットと構文の基本形。$_/$PSItem、$?、初期値の$LASTEXITCODE、$PWD、$PSVersionTable、実行時に決まる$HOME。未対応：外部コマンド、モジュール、並列／非同期、一般の.NETメソッド、プロバイダー、.NET固有正規表現、複雑なパラメータセット、数値範囲外、未確定値を変換する複雑な式。ファイル系はモデル上の仮想ファイルシステムで動作します。",
    sources: [
      {
        title: "Microsoft PowerShell 7.4",
        url:
          moduleURL +
          "microsoft.powershell.core/about/about_pipelines?view=powershell-7.4",
      },
      {
        title: "Microsoft about Functions",
        url: about + "about_functions?view=powershell-7.4",
      },
    ],
  },
  scan(code) {
    try {
      const names = new Set(),
        tokens = tokenizePS(code);
      for (const t of tokens) {
        if (t.k === "var") names.add("変数");
        if (t.k === "string") names.add("文字列");
        // FIX-SH（T5-D01 是正）: 照合先は「いま有効なカタログ」。
        // 機構が合成カタログ（definition.__catalogReference）を差し込んだ
        // 場合はそれを使い（高度専用コマンドレットも拾う）、未設定の
        // 環境では基礎カタログ（従来どおり）。cmd／Python の先例に従う。
        const catalog = definition.__catalogReference || definition.reference;
        const canonical = catalog.find(
          (r) => r.name.toLowerCase() === t.v.toLowerCase(),
        );
        if (canonical) names.add(canonical.name);
        if (t.v === "|") names.add("パイプライン");
        if (["@(", ".."].includes(t.v)) names.add("配列");
        if (t.v === "@{") names.add("ハッシュテーブル");
      }
      return [...names];
    } catch {
      return [];
    }
  },
  simulate: simulatePowerShell,
};
