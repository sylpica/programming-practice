// CONV-R9-XPLAT 回帰テスト：BOM の除去は1つだけ（CONV-R9-XPLAT で検出）。
// TextDecoder が復号時に先頭 BOM を1つ消費し、decodeFile の正規表現がもう1つ
// 除去するため、原バイト列に BOM が2つ重なると合成で2つ消えていた。契約は
// 「BOM は除去」＝1つ（tests/conv-r3-storage.test.js／muse-cp932-import の
// ピン）であり、2つ目は文字（U+FEFF）として保持されなければならない。
import { test } from "node:test";
import assert from "node:assert/strict";
import { decodeFile } from "../js/import.js";

const enc = (s) => new TextEncoder().encode(s).buffer;
const u16 = (s, le = true) => {
  const b = [];
  for (const ch of s) {
    const cp = ch.codePointAt(0);
    if (le) b.push(cp & 0xff, cp >> 8);
    else b.push(cp >> 8, cp & 0xff);
  }
  return new Uint8Array(b).buffer;
};

test("single UTF-8 BOM is stripped (unchanged)", () => {
  assert.equal(decodeFile(enc("\uFEFFa"), "a.txt", [".txt"]).text, "a");
});

test("double UTF-8 BOM: exactly one stripped, second kept as U+FEFF", () => {
  assert.equal(
    decodeFile(enc("\uFEFF\uFEFFa"), "a.txt", [".txt"]).text,
    "\uFEFFa",
  );
});

test("triple UTF-8 BOM: exactly one stripped, two kept", () => {
  assert.equal(
    decodeFile(enc("\uFEFF\uFEFF\uFEFFa"), "a.txt", [".txt"]).text,
    "\uFEFF\uFEFFa",
  );
});

test("double UTF-16LE BOM: exactly one stripped, second kept", () => {
  assert.equal(
    decodeFile(u16("\uFEFF\uFEFFa"), "a.txt", [".txt"]).text,
    "\uFEFFa",
  );
});

test("double UTF-16BE BOM: exactly one stripped, second kept", () => {
  assert.equal(
    decodeFile(u16("\uFEFF\uFEFFa", false), "a.txt", [".txt"]).text,
    "\uFEFFa",
  );
});

test("single UTF-16LE BOM is stripped (unchanged)", () => {
  assert.equal(decodeFile(u16("\uFEFFa"), "a.txt", [".txt"]).text, "a");
});

test("BOM-only file imports as empty; double-BOM-only keeps one U+FEFF", () => {
  assert.equal(decodeFile(enc("\uFEFF"), "a.txt", [".txt"]).text, "");
  assert.equal(
    decodeFile(enc("\uFEFF\uFEFF"), "a.txt", [".txt"]).text,
    "\uFEFF",
  );
});

test("mid-file U+FEFF is preserved verbatim (unchanged)", () => {
  assert.equal(decodeFile(enc("a\uFEFFb"), "a.txt", [".txt"]).text, "a\uFEFFb");
});
