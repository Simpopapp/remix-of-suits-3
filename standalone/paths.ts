import { resolve, sep } from "node:path";

export function privateDataDirectory(directory: string, webRoot: string): string {
  const privateRoot = resolve(directory);
  const publicRoot = resolve(webRoot);
  if (privateRoot === publicRoot || privateRoot.startsWith(publicRoot + sep)) {
    throw new Error("VERDICT_DATA_DIR deve ficar fora da pasta pública do aplicativo.");
  }
  return privateRoot;
}
