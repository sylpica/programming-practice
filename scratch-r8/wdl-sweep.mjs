import { d, reference, wdl } from "./wdlprobe.mjs";
let total = 0, supported = 0, errs = [];
for (const item of reference) {
  total++;
  const status = item.supported === false ? "unsupported" : "supported";
  if (status === "supported") supported++;
  const ex = item.example;
  if (!ex) { errs.push([item.name, "NO-EXAMPLE", status]); continue; }
  const got = await wdl(ex);
  const isErr = typeof got === "string" && got.startsWith("ERR:");
  if (status === "supported" && isErr) errs.push([item.name, "SUPPORTED-BUT-ERR: " + got, ex]);
  if (status !== "supported" && !isErr) errs.push([item.name, "STOPPED-BUT-RAN: " + JSON.stringify(got), ex]);
}
console.log(`WDL items: ${total}, supported: ${supported}`);
for (const e of errs) console.log("ANOMALY", JSON.stringify(e));
console.log("anomalies:", errs.length);
