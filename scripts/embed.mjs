import { readFileSync, writeFileSync } from "node:fs";
const read = (path) => readFileSync(path, "utf8");
const data = Object.fromEntries(
  [
    "index.html",
    "core.js",
    "market.js",
    "meter.js",
    "agent.js",
    "ui.js",
    "ui.css",
  ].map((file) => [file, read("web/" + file)]),
);
writeFileSync(
  "worker/index.js",
  "const originals=" +
    read("originals.json") +
    ";\nconst repo=" +
    read("dist/repo.json") +
    ";\nconst contract=" +
    read("contract.json") +
    ";\nconst assets=" +
    JSON.stringify(data) +
    ";\n" +
    read("worker/handler.mjs"),
);
