// Fails if a document names a file or a Deno task that no longer exists.
import { existsSync, globSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

process.chdir(join(dirname(fileURLToPath(import.meta.url)), ".."));

const { tasks } = JSON.parse(readFileSync("deno.json", "utf8"));
// Releases keep the names that were true at the time.
const documents = globSync(["*.md", "docs/**/*.md", ".github/**/*.md"]).filter(
  (name) => name !== "CHANGELOG.md",
);

const problems = documents.flatMap((name) => {
  const text = readFileSync(name, "utf8");
  const prose = text.replace(/```.*?```/gs, "");
  const links = [
    ...prose.matchAll(/\]\(([^)\s]+)\)/g),
    ...prose.matchAll(/(?:src|srcset|href)="([^"\s]+)"/g),
  ]
    .map(([, target]) => target)
    .filter((target) => !/^([a-z][a-z0-9+.-]*:|#|\/)/i.test(target))
    .map((target) => target.split(/[#?]/)[0])
    .filter((target) => !existsSync(join(dirname(name), target)));
  const paths = [...prose.matchAll(/`(\.?[\w-]+(?:\/[\w.-]+)+)`/g)]
    .map(([, path]) => path)
    .filter((path) => existsSync(path.split("/")[0]) && !existsSync(path));
  const code = text.match(/```.*?```|`[^`\n]+`/gs) ?? [];
  const commands = [...code.join("\n").matchAll(/\bdeno task ([a-z][\w:-]*)/g)]
    .map(([, command]) => command)
    .filter((command) => !(command in tasks))
    .map((command) => `deno task ${command}`);
  return [...links, ...paths, ...commands].map((gone) => `${name}: ${gone}`);
});

if (problems.length > 0) {
  console.error(`Named in the documents, but gone:\n  ${problems.join("\n  ")}`);
  process.exit(1);
}
