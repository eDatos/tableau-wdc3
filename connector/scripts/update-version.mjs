import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const pomPath = path.join(__dirname, "..", "..", "pom.xml");
const pomContent = fs.readFileSync(pomPath, "utf8");

const versionMatch = pomContent.match(/<version>(.*?)<\/version>/);
if (!versionMatch) {
  console.error("Could not find version in pom.xml");
  process.exit(1);
}

let version = versionMatch[1];
console.log(`Found version in pom.xml: ${version}`);

version = version.replace(/-SNAPSHOT$/, "");
console.log(`Cleaned version: ${version}`);

const connectorPath = path.join(__dirname, "..", "connector.json");
const connectorContent = fs.readFileSync(connectorPath, "utf8");
const connectorJson = JSON.parse(connectorContent);

const oldVersion = connectorJson.version;
connectorJson.version = version;

fs.writeFileSync(connectorPath, JSON.stringify(connectorJson, null, 4) + "\n", "utf8");

console.log(`✓ Updated connector.json version from ${oldVersion} to ${version}`);
