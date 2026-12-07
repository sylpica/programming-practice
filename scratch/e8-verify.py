# 拡張 E8 の独立検証器（生成器とは別実装・別言語で description をパースして戻し、
# 仕様 JSON / docsOnly データと全件照合する）。
#
# 使い方: python3 scratch/e8-verify.py <spec.json>
# 前提: カレントディレクトリ = リポジトリルート。旧データは git の df9ca59 から読む。
import json
import re
import subprocess
import sys

SPEC = json.load(open(sys.argv[1]))
DOCS = json.load(open("scratch/e8-docsonly.json"))["resources"]
RT, PT = SPEC["ResourceTypes"], SPEC["PropertyTypes"]


def load_js_array(text):
    s = text[text.index("[\n") : text.rindex("]") + 1]
    return json.loads(s)


def git_show(path):
    return subprocess.run(
        ["git", "show", f"df9ca59:{path}"], capture_output=True, text=True, check=True
    ).stdout


old_items = []
for i in (1, 2, 3):
    old_items += load_js_array(
        git_show(f"js/types/cloudformation/reference-advanced-part{i}.js")
    )

manifest = open("js/types/cloudformation/advanced-manifest.js").read()
part_files = re.findall(r'"(reference-advanced-part\d+\.js)"', manifest)
new_items = []
for f in part_files:
    new_items += load_js_array(open(f"js/types/cloudformation/{f}").read())

errors = []


def render(d):
    if "PrimitiveType" in d:
        return d["PrimitiveType"]
    t = d.get("Type")
    if t == "List":
        return "List<%s>" % (d.get("ItemType") or d.get("PrimitiveItemType"))
    if t == "Map":
        return "Map<%s>" % (d.get("ItemType") or d.get("PrimitiveItemType"))
    return t


def expected(name):
    if name in RT:
        props = sorted(
            (n, d.get("Required") is True, render(d))
            for n, d in RT[name].get("Properties", {}).items()
        )
        pts = {}
        for k, v in PT.items():
            if k.startswith(name + "."):
                short = k[len(name) + 1 :]
                pts[short] = sorted(
                    (n, d.get("Required") is True, render(d))
                    for n, d in v.get("Properties", {}).items()
                )
        # 大域プロパティタイプ "Tag"（名前空間なしの単独キー）への参照がある場合
        all_defs = list(RT[name].get("Properties", {}).values()) + [
            d
            for k, v in PT.items()
            if k.startswith(name + ".")
            for d in v.get("Properties", {}).values()
        ]
        if any(d.get("Type") == "Tag" or d.get("ItemType") == "Tag" for d in all_defs):
            pts["Tag"] = sorted(
                (n, d.get("Required") is True, render(d))
                for n, d in PT["Tag"].get("Properties", {}).items()
            )
        return props, dict(sorted(pts.items()))
    d = DOCS[name]
    props = sorted(tuple(p) for p in d["properties"])
    pts = {
        k: sorted(tuple(x) for x in v) for k, v in sorted(d["propertyTypes"].items())
    }
    return [tuple(p) for p in props], pts


ENTRY = re.compile(r"^(.+?)（(必須・)?(.+?)）$")


def parse_entries(text):
    out = []
    for e in text.split("、"):
        m = ENTRY.match(e)
        if not m:
            return None
        out.append((m.group(1), bool(m.group(2)), m.group(3)))
    return out


def parse_description(name, desc):
    """(props, {short: sublist}) を返す。形式が合わなければ None。"""
    prefix = f"{name} を作成するリソースタイプです。"
    if not desc.startswith(prefix):
        return None
    rest = desc[len(prefix) :]
    props = []
    m = re.match(r"全プロパティ（全(\d+)件）：([^。]*)。", rest)
    if m:
        if int(m.group(1)) != len(m.group(2).split("、")):
            return None
        props = parse_entries(m.group(2))
        if props is None:
            return None
        rest = rest[m.end() :]
    pts = {}
    while rest:
        m = re.match(r"([^。]+?)型のサブプロパティ（全(\d+)件）：([^。]*)。", rest)
        if m:
            sub = parse_entries(m.group(3))
            if sub is None or int(m.group(2)) != len(sub):
                return None
            pts[m.group(1)] = sub
            rest = rest[m.end() :]
            continue
        m = re.match(r"([^。]+?)型のサブプロパティ（全0件）。", rest)
        if m:
            pts[m.group(1)] = []
            rest = rest[m.end() :]
            continue
        return None
    return props, pts


# 1. 件数・順序・名前
if len(new_items) != 1798:
    errors.append(f"new item count {len(new_items)} != 1798")
if [i["name"] for i in new_items] != [i["name"] for i in old_items]:
    errors.append("item order/names differ from df9ca59")

KEYS = {"name", "category", "syntax", "description", "example", "caution", "status", "returns", "source"}
total_entries = 0
zero_kept = 0
for old, new in zip(old_items, new_items):
    n = new["name"]
    if set(new.keys()) != KEYS:
        errors.append(f"{n}: keys {sorted(new.keys())}")
    if new["status"] != "supported":
        errors.append(f"{n}: status {new['status']}")
    # 2. description 以外は不変
    for k in KEYS - {"description"}:
        if new[k] != old[k]:
            errors.append(f"{n}: field {k} changed")
    # 3. description の全件照合
    if old["description"].endswith("このリソースタイプにはプロパティがありません。"):
        if new["description"] != old["description"]:
            errors.append(f"{n}: zero-prop description changed")
        else:
            zero_kept += 1
        continue
    parsed = parse_description(n, new["description"])
    if parsed is None:
        errors.append(f"{n}: description parse failed")
        continue
    exp_props, exp_pts = expected(n)
    got_props, got_pts = parsed
    if [tuple(x) for x in got_props] != [tuple(x) for x in exp_props]:
        errors.append(f"{n}: resource props mismatch")
    if {k: [tuple(x) for x in v] for k, v in got_pts.items()} != {
        k: [tuple(x) for x in v] for k, v in exp_pts.items()
    }:
        errors.append(f"{n}: property types mismatch")
    total_entries += len(got_props) + sum(len(v) for v in got_pts.values())
    # 4. 例が実在プロパティのみを使うこと
    valid = {p[0] for p in exp_props}
    if "Properties:" in new["example"]:
        for line in new["example"].split("Properties:")[1].split("\n"):
            mm = re.match(r"^\s{4}([A-Za-z0-9]+):", line)
            if mm and mm.group(1) not in valid:
                errors.append(f"{n}: example uses unknown property {mm.group(1)}")

print(f"items: {len(new_items)}, zero-prop kept: {zero_kept}")
print(f"total enumerated entries in descriptions: {total_entries}")
print(f"errors: {len(errors)}")
for e in errors[:20]:
    print("  ", e)
sys.exit(1 if errors else 0)
