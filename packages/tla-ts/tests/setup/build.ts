import { execFileSync } from "node:child_process";
import { join } from "node:path";

const run = (command: string, args: string[], cwd: string) => {
  if (process.platform === "win32") {
    execFileSync(process.env.ComSpec ?? "cmd.exe", ["/d", "/s", "/c", command, ...args], {
      cwd,
      stdio: "ignore",
    });
    return;
  }
  execFileSync(command, args, { cwd, stdio: "ignore" });
};

export default () => {
  const cwd = join(import.meta.dirname, "../..");
  run("pnpm", ["exec", "vp", "pack"], cwd);
  execFileSync("bun", ["scripts/dist-runtime.ts"], { cwd, stdio: "ignore" });
};
