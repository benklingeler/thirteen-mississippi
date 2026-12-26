// Fails if a document names a file or a pnpm script that no longer exists.
import { existsSync, globSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

process.chdir(join(dirname(fileURLToPath(import.meta.url)), ".."));

const { scripts } = JSON.parse(readFileSync("package.json", "utf8"));
const PNPM_COMMANDS = ["add", "exec", "install", "outdated", "setup", "update"];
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
  const commands = [...code.join("\n").matchAll(/\bpnpm (?:run )?([a-z][\w:-]*)/g)]
    .map(([, command]) => command)
    .filter((command) => !(command in scripts) && !PNPM_COMMANDS.includes(command))
    .map((command) => `pnpm ${command}`);
  return [...links, ...paths, ...commands].map((gone) => `${name}: ${gone}`);
});

if (problems.length > 0) {
  console.error(`Named in the documents, but gone:\n  ${problems.join("\n  ")}`);
  process.exit(1);
}
