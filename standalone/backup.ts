import { Database } from "bun:sqlite";
import { homedir } from "node:os";
import { resolve } from "node:path";
import { chmodSync, existsSync, mkdirSync } from "node:fs";

const directory = process.env["VERDICT_DATA_DIR"] ?? resolve(homedir(), ".verdict-english");
const backupDirectory = resolve(directory, "backups");
mkdirSync(backupDirectory, { recursive: true, mode: 0o700 });
const source = resolve(directory, "verdict.sqlite");
if (!existsSync(source)) throw new Error("Inicie o aplicativo antes do primeiro backup.");
const target = resolve(
  backupDirectory,
  `verdict-${new Date().toISOString().replace(/[:.]/g, "-")}.sqlite`,
);
const db = new Database(source);
db.query("VACUUM INTO ?").run(target);
db.close();
chmodSync(target, 0o600);
console.log(`Backup privado salvo em ${target}`);
