import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { BSON, MongoClient } from "mongodb";

// These collections were imported copies of Git-backed content. The live site
// reads its curriculum from the repository and does not query these mirrors.
const CONTENT_MIRRORS = [
  "learning_courses",
  "learning_lesson_plans",
  "learning_lesson_drafts",
  "learning_resources",
  "learning_study_guides",
  "learning_study_books",
  "learning_questions",
  "learning_imports",
];
const apply = process.argv.includes("--apply");
const confirmed = process.argv.includes("--confirm-drop-learning-mirrors");

if (apply && !confirmed) {
  console.error("Refusing to drop collections. Add --confirm-drop-learning-mirrors after reviewing the backup plan.");
  process.exit(1);
}
if (!process.env.MONGODB_URI) {
  console.error("Set MONGODB_URI in the private server environment.");
  process.exit(1);
}

let client;
try {
  client = new MongoClient(process.env.MONGODB_URI, { maxPoolSize: 2, serverSelectionTimeoutMS: 10000 });
  await client.connect();
  const db = client.db("openlearning");
  const existing = new Set((await db.listCollections({}, { nameOnly: true }).toArray()).map(({ name }) => name));
  const targets = CONTENT_MIRRORS.filter((name) => existing.has(name));

  if (!targets.length) {
    console.log("No unused learning content mirror collections were found. Account and progress collections were not touched.");
  } else if (!apply) {
    const inventory = [];
    for (const name of targets) inventory.push({ name, documents: await db.collection(name).countDocuments() });
    console.log(JSON.stringify({ mode: "dry-run", database: "openlearning", backupBeforeDrop: true, collections: inventory }, null, 2));
    console.log("To export and then drop only these named mirrors, rerun with --apply --confirm-drop-learning-mirrors.");
  } else {
    const scriptDir = dirname(fileURLToPath(import.meta.url));
    const backupRoot = join(scriptDir, "..", "backups");
    const stamp = new Date().toISOString().replaceAll(":", "-");
    const backupDir = join(backupRoot, `content-mirrors-${stamp}`);
    await mkdir(backupRoot, { recursive: true, mode: 0o700 });
    await mkdir(backupDir, { recursive: false });

    const manifest = { createdAt: new Date().toISOString(), database: "openlearning", format: "MongoDB Extended JSON v2 canonical", collections: [] };
    for (const name of targets) {
      const collection = db.collection(name);
      const documents = await collection.find({}).toArray();
      const beforeCount = await collection.countDocuments();
      if (documents.length !== beforeCount) throw new Error(`Backup count changed while reading ${name}`);

      const contents = BSON.EJSON.stringify(documents, null, 2, { relaxed: false });
      const path = join(backupDir, `${name}.ejson`);
      await writeFile(path, contents, { flag: "wx", mode: 0o600 });
      const saved = await readFile(path, "utf8");
      const restored = BSON.EJSON.parse(saved, { relaxed: false });
      if (!Array.isArray(restored) || restored.length !== beforeCount) throw new Error(`Backup verification failed for ${name}`);

      manifest.collections.push({ name, documents: beforeCount, file: `${name}.ejson`, sha256: createHash("sha256").update(saved).digest("hex") });
    }

    await writeFile(join(backupDir, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`, { flag: "wx", mode: 0o600 });
    for (const { name } of manifest.collections) await db.collection(name).drop();
    console.log(JSON.stringify({ status: "removed", database: "openlearning", backup: backupDir, collections: manifest.collections }, null, 2));
    console.log("The users, progress, email_tokens, and auth_rate_limits collections were not targeted.");
  }
} catch (error) {
  // Avoid exposing connection strings or driver messages in logs.
  console.error(JSON.stringify({ status: "failed", error: error?.name ?? "Error" }));
  process.exitCode = 1;
} finally {
  await client?.close().catch(() => {});
}
