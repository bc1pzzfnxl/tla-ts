import { describe, expect, it } from "vite-plus/test";
import { findPackageDirectory, joinPath, resolveImport } from "../../src/typescript/common-js";
import { getTypelessManifest, isTypelessModule } from "../../src/typescript/spec/resolve";
import type { ProgramSystem } from "../../src/typescript/system";

const getWindowsSystem = (files: Record<string, string>): ProgramSystem => {
  const normalizedFiles = new Map(
    Object.entries(files).map((entry) => [entry[0].replaceAll("\\", "/"), entry[1]]),
  );
  const directories = new Set<string>();
  for (const path of normalizedFiles.keys()) {
    let directory = path.slice(0, path.lastIndexOf("/"));
    while (true) {
      directories.add(directory);
      const slash = directory.lastIndexOf("/");
      if (slash <= 0) break;
      directory = directory.slice(0, slash);
    }
  }
  const normalize = (path: string) => path.replaceAll("\\", "/");
  return {
    isHost: false,
    useCaseSensitiveFileNames: true,
    fileExists: (path) => normalizedFiles.has(normalize(path)),
    directoryExists: (path) => directories.has(normalize(path)),
    getDirectories: () => [],
    readDirectory: () => [],
    readFile: (path) => normalizedFiles.get(normalize(path)),
    realpath: (path) => normalize(path),
    resolvePath: (path) => normalize(path),
    getCurrentDirectory: () => "C:/project",
    getEnvironmentVariable: () => undefined,
    getProcess: () => undefined,
    getNavigator: () => undefined,
    projects: new Map(),
  };
};

describe("Windows paths", () => {
  it("joins relative paths under a drive root and normalizes backslashes", () => {
    expect(joinPath("C:/project", "./src/main.ts")).toBe("C:/project/src/main.ts");
    expect(joinPath("C:\\project", "..\\other\\x.ts")).toBe("C:/other/x.ts");
    expect(joinPath("C:/", "./x.ts")).toBe("C:/x.ts");
    expect(joinPath("/project", "./src/main.ts")).toBe("/project/src/main.ts");
    expect(joinPath("/", "src/main.ts")).toBe("/src/main.ts");
  });

  it("finds the package directory from a Windows path", () => {
    const system = getWindowsSystem({
      "C:/project/package.json": '{ "name": "app" }\n',
      "C:/project/src/main.ts": "export const value = 1;\n",
    });
    expect(findPackageDirectory(system, "C:\\project\\src\\main.ts")).toBe("C:/project");
  });

  it("stops at the drive root when no package.json exists", () => {
    const system = getWindowsSystem({
      "C:/project/src/main.ts": "export const value = 1;\n",
    });
    expect(findPackageDirectory(system, "C:\\project\\src\\main.ts")).toBeUndefined();
    expect(isTypelessModule("C:\\project\\src\\main.ts", system)).toBe(false);
  });

  it("resolves a relative import from a Windows path", () => {
    const system = getWindowsSystem({
      "C:/project/src/main.ts": 'import { value } from "./other.ts";\n',
      "C:/project/src/other.ts": "export const value = 1;\n",
    });
    expect(resolveImport(system, "./other.ts", "C:\\project\\src\\main.ts")).toBe(
      "C:/project/src/other.ts",
    );
  });

  it("classifies a typeless module and returns its manifest from Windows paths", () => {
    const system = getWindowsSystem({
      "C:/project/package.json": '{ "name": "app" }\n',
      "C:/project/src/main.ts": "export const value = 1;\n",
    });
    expect(isTypelessModule("C:\\project\\src\\main.ts", system)).toBe(true);
    expect(
      getTypelessManifest("C:\\project\\src\\main.ts", "export const value = 1;\n", system),
    ).toBe("C:/project/package.json");
  });
});
