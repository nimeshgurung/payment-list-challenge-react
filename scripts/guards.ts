import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import ts from "typescript";

type Violation = { guard: string; location: string; detail: string };

const frozenFiles: Record<string, string> = {
  "src/App.test.tsx": "48f8a4147057a8119dba7d191858be60d707113d8cc2d6491ecff6fdb394df96",
  "src/constants/i18n.ts": "2d92bd2e130cd765b3d05a16fb719b45b5328c94e7c78605d6af2708d49fd8d6",
  "src/constants/index.ts": "00aa925932c2dda996c211a47a03d16200288981b052deb771b020a08ab20ba6",
  "src/mocks/node.ts": "f01f6795d31b855ad95168ff03acb56abd0abea10c09600cfdc429247d0804fe",
};

const commentExempt = new Set([...Object.keys(frozenFiles), "public/mockServiceWorker.js"]);
const scriptFile = /\.(ts|tsx|js|jsx|mjs|cjs)$/;
const markupFile = /\.(css|html)$/;
const jsonFile = /\.json$/;
const bannedModuleFolder = /^src\/modules\/[^/]+\/(?:.*\/)?(utils|helpers|lib)\//;
const templateKinds = new Set([
  ts.SyntaxKind.NoSubstitutionTemplateLiteral,
  ts.SyntaxKind.TemplateHead,
  ts.SyntaxKind.TemplateMiddle,
  ts.SyntaxKind.TemplateTail,
]);

const projectFiles = execFileSync(
  "git",
  ["ls-files", "--cached", "--others", "--exclude-standard"],
  {
    encoding: "utf8",
  },
)
  .split("\n")
  .filter((file) => file !== "" && existsSync(file));

const parse = (file: string) =>
  ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true);

const lineOf = (source: ts.SourceFile, position: number) =>
  source.getLineAndCharacterOfPosition(position).line + 1;

const templateCommentStarts = (source: ts.SourceFile, node: ts.Node) =>
  node.getText(source).includes("/*") ? [node.getStart(source)] : [];

function triviaCommentStarts(source: ts.SourceFile, node: ts.Node): number[] {
  const leading = ts.getLeadingCommentRanges(source.text, node.getFullStart()) ?? [];
  const trailing = ts.getTrailingCommentRanges(source.text, node.getEnd()) ?? [];
  return [...leading, ...trailing].map((range) => range.pos);
}

function commentStarts(source: ts.SourceFile, node: ts.Node): number[] {
  if (node.kind === ts.SyntaxKind.JsxText) {
    return [];
  }
  return templateKinds.has(node.kind)
    ? templateCommentStarts(source, node)
    : triviaCommentStarts(source, node);
}

function scriptCommentLines(file: string): number[] {
  const source = parse(file);
  const lines = new Set<number>();
  const visit = (node: ts.Node) => {
    for (const start of commentStarts(source, node)) {
      lines.add(lineOf(source, start));
    }
    node.getChildren(source).forEach(visit);
  };
  visit(source);
  return [...lines];
}

function markupCommentLines(file: string): number[] {
  return readFileSync(file, "utf8")
    .split("\n")
    .flatMap((line, index) => (/\/\*|<!--/.test(line) ? [index + 1] : []));
}

function jsonCommentLines(file: string): number[] {
  try {
    JSON.parse(readFileSync(file, "utf8"));
    return [];
  } catch {
    return [1];
  }
}

function commentLines(file: string): number[] {
  if (scriptFile.test(file)) {
    return scriptCommentLines(file);
  }
  if (markupFile.test(file)) {
    return markupCommentLines(file);
  }
  return jsonFile.test(file) ? jsonCommentLines(file) : [];
}

const noComments = (): Violation[] =>
  projectFiles
    .filter((file) => !commentExempt.has(file))
    .flatMap((file) =>
      commentLines(file).map((line) => ({
        guard: "no-comments",
        location: `${file}:${line}`,
        detail: "comments are banned, including suppressions",
      })),
    );

const typeOnlyChecks: ((statement: ts.Statement) => boolean)[] = [
  (statement) => ts.isImportDeclaration(statement) && statement.importClause?.isTypeOnly === true,
  (statement) => ts.isExportDeclaration(statement) && statement.isTypeOnly,
  ts.isTypeAliasDeclaration,
  ts.isInterfaceDeclaration,
];

const isTypeOnlyStatement = (statement: ts.Statement) =>
  typeOnlyChecks.some((check) => check(statement));

const typesOnly = (): Violation[] =>
  projectFiles
    .filter((file) => file.startsWith("shared/types/") && scriptFile.test(file))
    .flatMap((file) => {
      const source = parse(file);
      return source.statements
        .filter((statement) => !isTypeOnlyStatement(statement))
        .map((statement) => ({
          guard: "types-only",
          location: `${file}:${lineOf(source, statement.getStart(source))}`,
          detail: "shared/types may hold only type imports, type exports and type declarations",
        }));
    });

const frozen = (): Violation[] =>
  Object.entries(frozenFiles).flatMap(([file, expected]) => {
    const actual = existsSync(file)
      ? createHash("sha256").update(readFileSync(file)).digest("hex")
      : "missing";
    return actual === expected
      ? []
      : [
          {
            guard: "frozen-files",
            location: file,
            detail: "differs from the evaluator's original",
          },
        ];
  });

const moduleFolders = (): Violation[] =>
  projectFiles
    .filter((file) => bannedModuleFolder.test(file))
    .map((file) => ({
      guard: "module-folders",
      location: file,
      detail: "no utils, helpers or lib folder inside a module",
    }));

const violations = [...noComments(), ...typesOnly(), ...frozen(), ...moduleFolders()];

for (const { guard, location, detail } of violations) {
  process.stdout.write(`${guard}  ${location}  ${detail}\n`);
}

process.stdout.write(`guards: ${violations.length} violation(s)\n`);
process.exitCode = violations.length === 0 ? 0 : 1;
