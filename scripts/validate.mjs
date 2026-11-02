#!/usr/bin/env node

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { basename, dirname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const pluginsDir = join(root, "plugins");
const errors = [];
const kebabCase = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const semver =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[A-Za-z-][0-9A-Za-z-]*)(?:\.(?:0|[1-9]\d*|\d*[A-Za-z-][0-9A-Za-z-]*))*))?(?:\+([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$/;

function fail(message) {
  errors.push(message);
}

function parseJson(path, label) {
  try {
    const value = JSON.parse(readFileSync(path, "utf8"));
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      fail(`${label}: manifest must be a JSON object`);
      return null;
    }
    return value;
  } catch (error) {
    fail(`${label}: invalid JSON (${error.message})`);
    return null;
  }
}

function parseScalar(value, continuation = []) {
  const text = value.trim();
  if (/^[|>][+-]?$/.test(text)) {
    return continuation.map((line) => line.trim()).filter(Boolean).join(" ");
  }
  if (text.startsWith('"')) {
    if (!text.endsWith('"')) return null;
    try {
      const parsed = JSON.parse(text);
      return typeof parsed === "string" ? parsed : null;
    } catch {
      return null;
    }
  }
  if (text.startsWith("'")) {
    if (!text.endsWith("'")) return null;
    return text.slice(1, -1).replace(/''/g, "'");
  }
  return text.replace(/\s+#.*$/, "").trim();
}

function readFrontmatter(path) {
  const text = readFileSync(path, "utf8");
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!match) return null;

  const lines = match[1].split(/\r?\n/);
  const fields = new Map();
  let current;
  for (const line of lines) {
    const fieldMatch = line.match(/^([A-Za-z_][A-Za-z0-9_-]*):(?:[ \t]*(.*))?$/);
    if (fieldMatch) {
      current = {
        value: fieldMatch[2] ?? "",
        continuation: [],
      };
      fields.set(fieldMatch[1], current);
    } else if (current && /^\s+/.test(line)) {
      current.continuation.push(line);
    } else if (current && !line.trim()) {
      current.continuation.push(line);
    }
  }
  return fields;
}

function fieldString(field) {
  if (!field) return null;
  return parseScalar(field.value, field.continuation);
}

function parseFlowList(value) {
  const text = value.trim();
  if (!text.startsWith("[") || !text.endsWith("]")) return null;
  const inner = text.slice(1, -1);
  if (!inner.trim()) return [];

  const items = [];
  let start = 0;
  let quote = null;
  let escaped = false;
  for (let i = 0; i < inner.length; i += 1) {
    const char = inner[i];
    if (quote === '"') {
      if (escaped) escaped = false;
      else if (char === "\\") escaped = true;
      else if (char === '"') quote = null;
    } else if (quote === "'") {
      if (char === "'" && inner[i + 1] === "'") i += 1;
      else if (char === "'") quote = null;
    } else if (char === '"' || char === "'") {
      quote = char;
    } else if (char === ",") {
      items.push(inner.slice(start, i).trim());
      start = i + 1;
    }
  }
  if (quote) return null;
  items.push(inner.slice(start).trim());
  return items.map((item) => parseScalar(item));
}

function parseBlockList(lines) {
  const items = [];
  for (const line of lines) {
    if (!line.trim()) continue;
    const match = line.match(/^\s+-\s*(.*?)(?:\s+#.*)?$/);
    if (!match) return null;
    items.push(parseScalar(match[1]));
  }
  return items;
}

function isStringList(values) {
  return Array.isArray(values) && values.length > 0 &&
    values.every((value) => typeof value === "string" && value.trim().length > 0);
}

function validateSkill(skillDir) {
  const file = join(skillDir, "SKILL.md");
  const label = relative(root, file);
  const directoryName = basename(skillDir);
  if (!existsSync(file)) {
    fail(`${label}: missing SKILL.md`);
    return 0;
  }

  const frontmatter = readFrontmatter(file);
  if (!frontmatter) {
    fail(`${label}: missing YAML frontmatter`);
    return 1;
  }
  const skillName = fieldString(frontmatter.get("name"));
  const description = fieldString(frontmatter.get("description"));
  if (!skillName) fail(`${label}: frontmatter missing "name"`);
  else if (skillName !== directoryName) {
    fail(`${label}: frontmatter name "${skillName}" should match directory "${directoryName}"`);
  }
  if (!description || !description.trim()) {
    fail(`${label}: frontmatter missing non-empty "description"`);
  }
  return 1;
}

function validateRule(file) {
  const label = relative(root, file);
  const frontmatter = readFrontmatter(file);
  if (!frontmatter) {
    fail(`${label}: missing YAML frontmatter`);
    return 1;
  }

  const trigger = fieldString(frontmatter.get("trigger"));
  if (!["always_on", "model_decision", "glob", "manual"].includes(trigger)) {
    fail(`${label}: frontmatter trigger must be one of always_on, model_decision, glob, manual`);
  }
  const description = fieldString(frontmatter.get("description"));
  if (!description || !description.trim()) {
    fail(`${label}: frontmatter missing non-empty "description"`);
  }

  if (trigger === "glob") {
    const globsField = frontmatter.get("globs");
    const globs = globsField
      ? globsField.value.trim()
        ? parseFlowList(globsField.value)
        : parseBlockList(globsField.continuation)
      : null;
    if (!isStringList(globs)) {
      fail(`${label}: "globs" must be a YAML list of non-empty strings`);
    }
  }
  return 1;
}

function checkGitSubdirReferences(rootManifest, pluginDirectories) {
  const referenced = new Set();
  for (const listName of ["requiredPlugins", "optionalPlugins"]) {
    const entries = rootManifest[listName];
    if (entries === undefined) continue;
    if (!Array.isArray(entries)) {
      fail(`.devin-plugin/plugin.json: "${listName}" must be an array`);
      continue;
    }

    for (const entry of entries) {
      if (!entry || typeof entry !== "object" || entry.source !== "git-subdir") continue;
      const label = `.devin-plugin/plugin.json: ${listName} git-subdir entry`;
      if (typeof entry.url !== "string" || !entry.url.trim()) {
        fail(`${label} must have a non-empty "url"`);
      }
      if (typeof entry.path !== "string" || !entry.path.trim()) {
        fail(`${label} must have a non-empty "path"`);
        continue;
      }

      const pluginPath = resolve(root, entry.path);
      const manifestPath = join(pluginPath, ".devin-plugin", "plugin.json");
      const relativeManifest = relative(root, manifestPath);
      if (isAbsolute(relativeManifest) || relativeManifest === ".." ||
          relativeManifest.startsWith(`..${process.platform === "win32" ? "\\" : "/"}`)) {
        fail(`${label} path "${entry.path}" must resolve inside the repository`);
        continue;
      }
      if (!existsSync(manifestPath) || !statSync(manifestPath).isFile()) {
        fail(`${label} path "${entry.path}" does not contain .devin-plugin/plugin.json`);
        continue;
      }

      if (pluginDirectories.includes(pluginPath)) referenced.add(pluginPath);
    }
  }

  for (const pluginPath of pluginDirectories) {
    if (!referenced.has(pluginPath)) {
      fail(`${relative(root, pluginPath)}: not referenced by root requiredPlugins or optionalPlugins`);
    }
  }
}

let pluginCount = 0;
let skillCount = 0;
let ruleCount = 0;
const pluginNames = new Set();
const pluginDirectories = [];
const manifests = [];

const rootManifestPath = join(root, ".devin-plugin", "plugin.json");
if (!existsSync(rootManifestPath)) {
  fail(".devin-plugin/plugin.json: missing root plugin manifest");
} else {
  const manifest = parseJson(rootManifestPath, ".devin-plugin/plugin.json");
  if (manifest) manifests.push({ manifest, label: ".devin-plugin/plugin.json" });
}

if (!existsSync(pluginsDir)) {
  fail("plugins/: directory not found");
} else {
  for (const entry of readdirSync(pluginsDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const pluginPath = join(pluginsDir, entry.name);
    pluginDirectories.push(pluginPath);
    const manifestPath = join(pluginPath, ".devin-plugin", "plugin.json");
    const label = `plugins/${entry.name}/.devin-plugin/plugin.json`;
    if (!existsSync(manifestPath)) {
      fail(`${label}: missing plugin manifest`);
      continue;
    }
    const manifest = parseJson(manifestPath, label);
    if (manifest) manifests.push({ manifest, label });

    const skillsPath = join(pluginPath, "skills");
    if (existsSync(skillsPath)) {
      for (const skill of readdirSync(skillsPath, { withFileTypes: true })) {
        if (skill.isDirectory()) {
          skillCount += validateSkill(join(skillsPath, skill.name));
        }
      }
    }

    const rulesPath = join(pluginPath, "rules");
    if (existsSync(rulesPath)) {
      for (const rule of readdirSync(rulesPath, { withFileTypes: true })) {
        if (rule.isFile() && rule.name.endsWith(".md")) {
          ruleCount += validateRule(join(rulesPath, rule.name));
        }
      }
    }
  }
}

for (const { manifest, label } of manifests) {
  pluginCount += 1;
  if (typeof manifest.name !== "string" || !manifest.name.trim()) {
    fail(`${label}: manifest missing non-empty "name"`);
  } else {
    if (!kebabCase.test(manifest.name)) {
      fail(`${label}: name "${manifest.name}" must be lowercase kebab-case`);
    }
    if (pluginNames.has(manifest.name)) {
      fail(`${label}: duplicate plugin name "${manifest.name}"`);
    }
    pluginNames.add(manifest.name);
  }
  if (typeof manifest.version !== "string" || !semver.test(manifest.version)) {
    fail(`${label}: version "${manifest.version ?? ""}" is not semver`);
  }
  if (typeof manifest.description !== "string" || !manifest.description.trim()) {
    fail(`${label}: manifest missing non-empty "description"`);
  }
}

const rootManifest = manifests.find(({ label }) => label === ".devin-plugin/plugin.json");
if (rootManifest) checkGitSubdirReferences(rootManifest.manifest, pluginDirectories);

if (errors.length > 0) {
  console.error(`Validation failed with ${errors.length} error(s):`);
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}

console.log(`OK: ${pluginCount} plugins, ${skillCount} skills, ${ruleCount} rules.`);
