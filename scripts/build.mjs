import { cpSync, mkdirSync, rmSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(process.cwd());
const dist = resolve(root, "dist");

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });

for (const file of ["index.html", "app.js", "styles.css"]) {
  cpSync(resolve(root, file), resolve(dist, file));
}

cpSync(resolve(root, "src"), resolve(dist, "src"), { recursive: true });

console.log("Build complete: dist/");
