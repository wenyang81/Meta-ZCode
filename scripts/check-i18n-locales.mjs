/**
 * i18n 文案 key 完整性门禁：`formatMessage` 引用的每个静态 id 必须存在于全部语言包。
 *
 * 为什么需要它：语言包没有类型约束，新增 key 只加了个别语言时 typecheck 与 lint 都不报错，
 * 界面会直接渲染出原始 key 字符串（2026-11-20 metarouterSetup.action 五个语言包全缺，
 * 上线前靠人工抽查才发现）。上游同步又会带回只改 zh-CN/en-US 的 key，所以进 push 合同。
 *
 * 提取边界（宁漏报不误报）：
 *   - 只取 `formatMessage({...})` / 局部别名 `format({...})` 首参对象里的字符串字面量与
 *     模板串（含三元分支、多行对象）；`id:` 传变量、常量拼接（I18N_PREFIX + x）与
 *     messageId prop 缺省值不在静态可判定范围内，靠评审把关。
 *   - 模板串取 `${` 前的静态前缀做前缀匹配；常量拼接产生的前缀为空串，自动跳过。
 *   - 非文案字符串（组件 scope、test id）不会进入提取范围，不参与校验。
 *   - 既有缺口登记在 scripts/i18n-locales-baseline.json（id → 缺失的语言包）；
 *     门禁只拦「比基线更差」的引用，基线里已补齐的条目必须删掉，防止清单变成垃圾场。
 */
import { readFile, readdir } from "node:fs/promises";
import { join, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const toPosix = (path) => path.replaceAll("\\", "/");
const SOURCE_EXT = /\.(ts|tsx)$/;
const EXCLUDED_DIR = /(^|\/)(node_modules|dist|out|test|tests|__tests__|__mocks__|fixtures)($|\/)/;
const BASELINE_FILE = "scripts/i18n-locales-baseline.json";

function stripComments(line) {
  let out = "";
  let quote = null;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (quote) {
      out += ch;
      if (ch === "\\") {
        out += line[i + 1] ?? "";
        i += 1;
      } else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") {
      quote = ch;
      out += ch;
      continue;
    }
    if (ch === "/" && (line[i + 1] === "/" || line[i + 1] === "*")) break;
    out += ch;
  }
  return out;
}

function isCommentLine(line) {
  const trimmed = line.trim();
  return (
    !trimmed ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/*") ||
    trimmed.startsWith("*") ||
    trimmed.startsWith("*/")
  );
}

async function* walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      // 语言包目录自身也在 packages/ui/src 下，里面的 key 字面量不是引用。
      if (toPosix(relative(dir, path)) === "i18n") continue;
      if (EXCLUDED_DIR.test(`/${toPosix(path)}/`)) continue;
      yield* walk(path);
    } else if (SOURCE_EXT.test(entry.name)) {
      yield path;
    }
  }
}

async function readLocaleKeys(localesDir) {
  const locales = new Map();
  for (const entry of await readdir(localesDir)) {
    if (!entry.endsWith(".ts")) continue;
    const name = entry.replace(/\.ts$/, "");
    const keys = new Set();
    const lines = (await readFile(join(localesDir, entry), "utf8")).split("\n");
    for (const line of lines) {
      if (isCommentLine(line)) continue;
      const match = stripComments(line).match(/^\s*"([^"]+)":/);
      if (match) keys.add(match[1]);
    }
    if (keys.size > 0) locales.set(name, keys);
  }
  if (locales.size === 0) throw new Error("语言包目录为空或没有可解析的 key");
  return locales;
}

/** 语言包 key 的命名空间 = 前两段；只有两段时取第一段（如 `conversationShare.`）。 */
function namespaceOf(key) {
  const firstDot = key.indexOf(".");
  if (firstDot === -1) return `${key}.`;
  const secondDot = key.indexOf(".", firstDot + 1);
  return secondDot === -1 ? key.slice(0, firstDot + 1) : key.slice(0, secondDot + 1);
}

/** 捕获首参对象（允许一层嵌套，覆盖 values 里带对象的情况之外的常规写法）。 */
function extractFirstArgObjects(source) {
  const objects = [];
  const code = source
    .split("\n")
    .filter((line) => !isCommentLine(line))
    .map(stripComments)
    .join("\n");
  for (const match of code.matchAll(/\b(?:formatMessage|format)\(\s*\{/g)) {
    let depth = 0;
    let start = match.index + match[0].length - 1;
    for (let i = start; i < code.length; i += 1) {
      const ch = code[i];
      if (ch === "{") depth += 1;
      else if (ch === "}") {
        depth -= 1;
        if (depth === 0) {
          objects.push(code.slice(start + 1, i));
          break;
        }
      }
    }
  }
  return objects;
}

/** 取对象顶层 `id:` 属性的表达式（到同层逗号或对象结束），跳过其他属性与嵌套。 */
function topLevelIdExpressions(objectSource) {
  const expressions = [];
  let depth = 0;
  let quote = null;
  let i = 0;
  while (i < objectSource.length) {
    const ch = objectSource[i];
    if (quote) {
      if (ch === "\\") {
        i += 2;
        continue;
      }
      if (ch === quote) quote = null;
      i += 1;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") {
      quote = ch;
      i += 1;
      continue;
    }
    if (ch === "{" || ch === "(" || ch === "[") {
      depth += 1;
      i += 1;
      continue;
    }
    if (ch === "}" || ch === ")" || ch === "]") {
      depth -= 1;
      i += 1;
      continue;
    }
    if (
      depth === 0 &&
      objectSource.startsWith("id", i) &&
      (i === 0 || /[\s{,]/.test(objectSource[i - 1]))
    ) {
      const colon = objectSource.slice(i + 2).match(/^\s*:/);
      if (colon) {
        let j = i + 2 + colon[0].length;
        const start = j;
        let exprDepth = 0;
        let exprQuote = null;
        while (j < objectSource.length) {
          const c = objectSource[j];
          if (exprQuote) {
            if (c === "\\") {
              j += 2;
              continue;
            }
            if (c === exprQuote) exprQuote = null;
            j += 1;
            continue;
          }
          if (c === '"' || c === "'" || c === "`") {
            exprQuote = c;
            j += 1;
            continue;
          }
          if (c === "{" || c === "(" || c === "[") exprDepth += 1;
          else if (c === "}" || c === ")" || c === "]") exprDepth -= 1;
          else if (c === "," && exprDepth === 0) break;
          j += 1;
        }
        expressions.push(objectSource.slice(start, j));
        i = j;
        continue;
      }
    }
    i += 1;
  }
  return expressions;
}

/**
 * 把 id 表达式按顶层三元运算符切成段，返回「分支位置」的段。
 * 条件位置的字符串是操作数（`entry.capability === "grants.grant" ? ...` 的 "grants.grant"），
 * 不是文案，必须剔除；`??` / `?.` 不是三元，跳过。嵌套三元右结合：
 * `a ? b : c ? d : e` 里 c 是条件、d/e 是分支。
 */
function ternaryBranchSegments(expression) {
  const splits = [];
  let depth = 0;
  let quote = null;
  let i = 0;
  while (i < expression.length) {
    const ch = expression[i];
    if (quote) {
      if (ch === "\\") {
        i += 2;
        continue;
      }
      if (ch === quote) quote = null;
      i += 1;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") {
      quote = ch;
      i += 1;
      continue;
    }
    if (ch === "{" || ch === "(" || ch === "[") {
      depth += 1;
      i += 1;
      continue;
    }
    if (ch === "}" || ch === ")" || ch === "]") {
      depth -= 1;
      i += 1;
      continue;
    }
    if (depth === 0 && ch === "?") {
      if (expression[i + 1] === "?" || expression[i + 1] === ".") {
        i += 2;
        continue;
      }
      splits.push({ position: i, type: "?" });
      i += 1;
      continue;
    }
    if (depth === 0 && ch === ":") {
      splits.push({ position: i, type: ":" });
      i += 1;
      continue;
    }
    i += 1;
  }
  if (splits.length === 0) return [expression];
  const tokens = [];
  let previous = 0;
  for (const split of splits) {
    tokens.push(expression.slice(previous, split.position));
    previous = split.position + 1;
  }
  tokens.push(expression.slice(previous));
  const branches = [];
  tokens.forEach((text, index) => {
    let isBranch;
    if (index === 0) {
      isBranch = false;
    } else if (splits[index - 1].type === "?") {
      isBranch = true;
    } else {
      isBranch = !splits.slice(index).some((split) => split.type === "?");
    }
    if (isBranch && text.trim()) branches.push(text);
  });
  return branches;
}

/**
 * 从 id 表达式的分支段提取候选：静态字面量与模板前缀。
 * 分支里的字符串就是候选 id 值，命名空间或「段.段」id 形状任一命中即参与校验；
 * 后者覆盖全新命名空间首次引入、所有语言包都还没有该前缀 key 的场景。
 * 字面量以 `.` 结尾视为常量拼接前缀（如 I18N 基座串），走前缀匹配。
 */
const ID_SHAPE = /^[a-zA-Z][a-zA-Z0-9_]*(\.[A-Za-z0-9_]+)+$/;

function extractIdsFromExpressions(expressions, namespaces) {
  const staticIds = new Set();
  const templatePrefixes = new Set();
  const inNamespace = (value) => namespaces.some((prefix) => value.startsWith(prefix));
  const addLiteral = (value) => {
    if (value.endsWith(".")) {
      if (inNamespace(value)) templatePrefixes.add(value);
    } else if (inNamespace(value) || ID_SHAPE.test(value)) {
      staticIds.add(value);
    }
  };
  for (const expression of expressions) {
    for (const branch of ternaryBranchSegments(expression)) {
      for (const match of branch.matchAll(/"((?:[^"\\]|\\.)*)"/g)) {
        addLiteral(match[1].replaceAll("\\'", "'"));
      }
      for (const match of branch.matchAll(/'([^'\\]*)'/g)) addLiteral(match[1]);
      for (const match of branch.matchAll(/`([^`$]*)\$\{/g)) {
        const prefix = match[1];
        if (prefix && (inNamespace(prefix) || ID_SHAPE.test(prefix.replace(/\.$/, "")))) {
          templatePrefixes.add(prefix);
        }
      }
    }
  }
  return { staticIds, templatePrefixes };
}

async function loadBaseline(root) {
  let raw;
  try {
    raw = JSON.parse(await readFile(join(root, BASELINE_FILE), "utf8"));
  } catch (error) {
    // 基线文件不存在 = 尚无登记的存量缺口；只有解析失败才算配置错误。
    if (error.code === "ENOENT") return new Map();
    throw error;
  }
  const baseline = new Map();
  for (const [id, missingLocales] of Object.entries(raw.entries ?? {})) {
    if (!Array.isArray(missingLocales) || missingLocales.length === 0) {
      throw new Error(`${BASELINE_FILE} 条目格式错误（值须为非空语言包数组）：${id}`);
    }
    baseline.set(id, new Set(missingLocales));
  }
  return baseline;
}

export async function checkI18nLocales(root = process.cwd()) {
  const locales = await readLocaleKeys(resolve(root, "packages/ui/src/i18n/locales"));
  const names = [...locales.keys()].sort();
  const baseline = await loadBaseline(root);

  const namespaces = [
    ...new Set([...locales.values()].flatMap((keys) => [...keys].map(namespaceOf))),
  ];
  const staticIds = new Set();
  const templatePrefixes = new Set();
  for await (const file of walk(resolve(root, "packages/ui/src"))) {
    for (const objectSource of extractFirstArgObjects(await readFile(file, "utf8"))) {
      const expressions = topLevelIdExpressions(objectSource);
      const { staticIds: ids, templatePrefixes: prefixes } = extractIdsFromExpressions(
        expressions,
        namespaces,
      );
      for (const id of ids) staticIds.add(id);
      for (const prefix of prefixes) templatePrefixes.add(prefix);
    }
  }

  const problems = new Set();
  const laggingBaseline = new Set();
  const addProblem = (message) => problems.add(message);
  const report = (id, missing) => {
    const baselined = baseline.get(id);
    if (!baselined) {
      if (missing.length) {
        addProblem(`${id}  缺少于: ${missing.join(", ")}（未登记基线）`);
      }
      return;
    }
    if (missing.length === 0) {
      // 基线只在拖后腿时存在：补齐后必须删条目，否则清单只增不减。
      addProblem(`基线条目已补齐或引用已删除，请从 ${BASELINE_FILE} 删除：${id}`);
      return;
    }
    const unresolved = missing.filter((name) => !baselined.has(name));
    if (unresolved.length) {
      addProblem(
        `${id}  缺少于: ${unresolved.join(", ")}（基线只允许: ${[...baselined].sort().join(", ")}）`,
      );
      return;
    }
    laggingBaseline.add(id);
  };

  for (const id of [...staticIds].sort()) {
    report(
      id,
      names.filter((name) => !locales.get(name).has(id)),
    );
  }
  for (const prefix of [...templatePrefixes].sort()) {
    report(
      `${prefix}*`,
      names.filter((name) => ![...locales.get(name)].some((key) => key.startsWith(prefix))),
    );
  }

  const stale = [...baseline.keys()].filter((id) => !laggingBaseline.has(id));
  for (const id of stale) {
    addProblem(`基线条目已补齐或引用已删除，请从 ${BASELINE_FILE} 删除：${id}`);
  }

  if (problems.size) {
    throw new Error(
      [
        `i18n key 缺失（语言包: ${names.join(", ")}；静态 id ${staticIds.size} 个，模板前缀 ${templatePrefixes.size} 个）：`,
        ...[...problems].sort(),
        "",
        "补齐每个语言包的 key；确属不再使用的引用请直接删除调用点；",
        "次级语言包（ja/ko/ru）暂缓补翻的存量缺口登记进 scripts/i18n-locales-baseline.json 并注明范围。",
      ].join("\n"),
    );
  }
  return `i18n key 完整（${names.length} 个语言包，静态 id ${staticIds.size} 个，模板前缀 ${templatePrefixes.size} 个，基线 ${baseline.size} 条）`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    console.log(`[i18n-locales] ${await checkI18nLocales()}`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
