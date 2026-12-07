import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { definition } from "../js/types/cloudformation/index.js";
import { applyAdvancedEngine } from "../js/types/cloudformation/advanced-engine.js";

// 修正バッチ53・XFUNC-CFN レーン（収束判定ラウンド第9試行 CFN-R10-01〜03）
// R10-01: YAML 短縮タグの未対応案内が、AWS に存在しない Fn::Ref／
//   Fn::Condition を完全表記として案内していた。AWS 公式では Ref と
//   Condition の完全表記に Fn:: は付かない（Ref ページ／Condition
//   functions ページ）。Fn:: 系はそれ以外の組み込み関数のみ。
// R10-02: advanced-engine のハンドラ判定が先頭行しか見ず、先頭コメント
//   行／空行つき Python ハンドラで台帳外タイプ注記が無言欠落し、scan が
//   ハンドラを YAML として誤パースしていた（RG-69 firstCodeLine と統一）。
// R10-03: AWS 公式 Transform reference の組み込み 6 系統のうち 4 系統が
//   「モデルにマクロ定義がありません」と誤分類されていた。全 6 系統を
//   category: "未対応" の組み込み未対応として名指しで止める。

const cf = getDefinition("cloudformation");
const cfRun = async (code, model) =>
  cf.simulate(code, model ?? structuredClone(cf.model.defaults));

/* ---------------- R10-01: 短縮タグの完全表記の案内 ---------------- */

test("R10-01 !Ref guides to Ref (no Fn:: prefix)", async () => {
  const r = await cfRun(
    "Resources:\n  B:\n    Type: AWS::S3::Bucket\n    Properties:\n      BucketName: !Ref Param1",
  );
  assert.equal(
    r.error.message,
    "未対応：YAML短縮タグ !Ref はこのモデルでは未対応です（Ref のような完全な表記で書いてください）",
  );
});

test("R10-01 !Condition guides to Condition (no Fn:: prefix)", async () => {
  const r = await cfRun("Conditions:\n  A:\n    Fn::And:\n      - !Condition B");
  assert.equal(
    r.error.message,
    "未対応：YAML短縮タグ !Condition はこのモデルでは未対応です（Condition のような完全な表記で書いてください）",
  );
});

test("R10-01 !Sub keeps the Fn::Sub guidance", async () => {
  const r = await cfRun(
    "Resources:\n  B:\n    Type: AWS::S3::Bucket\n    Properties:\n      BucketName: !Sub abc",
  );
  assert.equal(
    r.error.message,
    "未対応：YAML短縮タグ !Sub はこのモデルでは未対応です（Fn::Sub のような完全な表記で書いてください）",
  );
});

test("R10-01 !GetAtt keeps the Fn::GetAtt guidance", async () => {
  const r = await cfRun(
    "Resources:\n  B:\n    Type: AWS::S3::Bucket\n    Properties:\n      BucketName: !GetAtt X.Arn",
  );
  assert.equal(
    r.error.message,
    "未対応：YAML短縮タグ !GetAtt はこのモデルでは未対応です（Fn::GetAtt のような完全な表記で書いてください）",
  );
});

test("R10-01 unknown tag does not invent a full form", async () => {
  const r = await cfRun("Resources:\n  B: !FooBar Thing");
  assert.equal(
    r.error.message,
    "未対応：YAML短縮タグ !FooBar はこのモデルでは未対応です（完全な表記で書いてください）",
  );
});

/* ---------------- R10-03: 組み込み Transform 6 系統 ---------------- */

const BUILT_IN_TRANSFORMS = [
  "AWS::Include",
  "AWS::Serverless",
  "AWS::Serverless-2016-10-31",
  "AWS::LanguageExtensions",
  "AWS::CodeDeployBlueGreen",
  "AWS::SecretsManager-2020-07-23",
  "AWS::SecretsManager-2024-09-16",
  "AWS::ServiceCatalog",
];
for (const name of BUILT_IN_TRANSFORMS) {
  test(`R10-03 built-in Transform ${name} stops as 未対応`, async () => {
    const r = await cfRun(
      JSON.stringify({
        Transform: name,
        Resources: { B: { Type: "AWS::S3::Bucket" } },
      }),
    );
    assert.equal(
      r.error.message,
      "未対応：組込みTransformの実際の変換・外部サービスへの接続は実装していません：" + name,
    );
    assert.equal(r.error.category, "未対応");
  });
}

test("R10-03 unknown macro still stops as 未確認 (not reclassified)", async () => {
  const r = await cfRun(
    JSON.stringify({ Transform: "NoSuchMacroXYZ", Resources: {} }),
  );
  assert.equal(
    r.error.message,
    "未確認：モデルにマクロ定義がありません：NoSuchMacroXYZ",
  );
});

/* ---------------- R10-02: 先頭コメント／空行つきハンドラ ---------------- */

const merged = {
  reference: [...definition.reference, { name: "AWS::S3::Bucket" }],
};
function hookedDefinition() {
  return applyAdvancedEngine({ ...definition }, merged);
}
const HANDLER_BODY =
  'def handler(event, context):\n    return {"requestId": event["requestId"], "status": "success", "fragment": {"Resources": {"B": {"Type": "AWS::S3::Bucket"}}}}';

function ghostModel() {
  const m = structuredClone(definition.model.defaults);
  m.event.fragment = { Resources: { Ghost: { Type: "AWS::NewService::Thing" } } };
  return m;
}

for (const [label, prefix] of [
  ["no prefix", ""],
  ["leading comment", "# comment on line 1\n"],
  ["leading blank line", "\n"],
  ["comment and blank lines", "# c1\n\n# c2\n"],
]) {
  test(`R10-02 handler with ${label} still notes unlisted input type`, async () => {
    const def = hookedDefinition();
    const r = await def.simulate(prefix + HANDLER_BODY, ghostModel());
    assert.ok(!r.error, JSON.stringify(r.error));
    assert.equal((r.notes ?? []).length, 1);
    assert.match(r.notes[0], /AWS::NewService::Thing/);
  });
}

test("R10-02 scan does not mis-parse a handler with leading comment as YAML", () => {
  const def = hookedDefinition();
  const code =
    "# comment\ndef handler(event, context):\n  Resources:\n    X:\n      Type: AWS::Fake::Thing\n";
  const names = def.scan(code);
  assert.equal(names?.notes, undefined);
});

test("R10-02 scan still notes unlisted types in a plain YAML template", () => {
  const def = hookedDefinition();
  const names = def.scan(
    "Resources:\n  X:\n    Type: AWS::Fake::Thing\n",
  );
  assert.equal((names?.notes ?? []).length, 1);
  assert.match(names.notes[0], /AWS::Fake::Thing/);
});
