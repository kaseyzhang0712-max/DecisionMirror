import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const projectRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));
const workerPath = resolve(projectRoot, "dist/server/index.js");
const manifestPath = resolve(projectRoot, "dist/.openai/hosting.json");

const [source, manifest] = await Promise.all([
  readFile(workerPath, "utf8"),
  readFile(manifestPath, "utf8"),
]);
JSON.parse(manifest);

// A data URL forces ESM parsing even though the generated output has no package.json.
const moduleUrl = `data:text/javascript;base64,${Buffer.from(source).toString("base64")}`;
const workerModule = await import(moduleUrl);
assert.equal(
  typeof workerModule.default?.fetch,
  "function",
  `${pathToFileURL(workerPath)} must export default.fetch`,
);

console.log("Artifact is valid ESM and exports default.fetch");

const api = workerModule.default;
for (const [path, status] of [
  ["/", 200],
  ["/source", 200],
  ["/source/docs/DATA.md", 200],
  ["/source/.env", 404],
  ["/DecisionMirror.git/info/refs?service=git-upload-pack", 200],
  ["/DecisionMirror.git/config", 404],
  ["/DecisionMirror-V3.zip", 200],
  ["/DecisionMirror-V3.bundle", 200],
  ["/api/original?id=unknown", 400],
  ["/intent", 403],
  ["/research", 403],
  ["/market?code=601012.SH&start=2026-01-01&end=2026-02-02", 403],
]) {
  const res = await api.fetch(
    new Request("https://example.invalid" + path, {
      headers: { "oai-authenticated-user-id": "demo" },
    }),
    { DEEPSEEK_API_KEY: "dummy", HITHINK_FINANCE_API_KEY: "dummy" },
  );
  assert.equal(res.status, status, path);
  if (path.includes("/info/refs"))
    assert.match(await res.text(), /refs\/heads\/main/);
  if (path.endsWith(".zip"))
    assert.equal(
      (await res.arrayBuffer()).byteLength,
      (await readFile("dist/DecisionMirror-V3.zip")).length,
    );
}
console.log("Public routes, source allowlist and paid API isolation verified");
