import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import ts from 'typescript';
import { describe, expect, it } from 'vitest';

/*
 * Keeps the documentation true. Every TypeScript block starts with a comment that names its file:
 *
 * - The file exists: the block quotes it and has to say the same. "// ..." stands for a gap.
 * - The file does not exist: the block is an example of a new file and has to compile.
 *
 * A second word turns the check off: "tsx incorrect" shows what to avoid, and "tsx unchecked" is for
 * code that cannot compile on its own, such as a new route that the router has not registered yet.
 */
interface CodeBlock {
  document: string;
  file: string;
  code: string;
}

const CODE_BLOCK = /^```tsx?\n(?:\/\/ (\S+)\n)?(.*?)^```$/gms;
const GAP = /^ *\/\/ \.\.\.$/m;
const LINK = /\]\((?!https?:)([^)\s]+)\)/g;
const HEADING = /^#+ (.+)$/gm;
const FILE_NAME = /`((?:\.github|\.storybook|config|docs|public|src|tests)\/[\w$./-]+\.\w+)`/g;
const EXAMPLE_SECTIONS = [
  'Problem',
  'Incorrect implementation',
  'Recommended implementation',
  'Explanation',
  'When to use',
  'When not to use',
  'Working TypeScript example',
];

const documents = [
  'README.md',
  'AGENTS.md',
  ...readdirSync('docs', { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('.md'))
    .map((file) => `docs/${file.replaceAll('\\', '/')}`),
];
const examples = documents.filter((document) => document.startsWith('docs/examples/'));
const codeBlocks = documents.flatMap((document): CodeBlock[] =>
  [...read(document).matchAll(CODE_BLOCK)].map(([, file = '', code = '']) => ({
    document,
    file,
    code,
  })),
);
const quotes = codeBlocks.filter(({ file }) => file !== '' && existsSync(file));
const newFiles = codeBlocks.filter(({ file }) => file !== '' && !existsSync(file));

function read(file: string): string {
  return readFileSync(file, 'utf8');
}

/** Prettier formats code in Markdown as well. A quote can then have other line breaks than its source. */
function joinLines(code: string): string {
  return code.replaceAll(/\s+/g, ' ').trim();
}

/** Returns the address of a heading, the way GitHub creates it. */
function toAnchor(heading: string): string {
  return heading
    .toLowerCase()
    .replaceAll(/[^\p{L}\p{N} _-]/gu, '')
    .replaceAll(' ', '-');
}

function hasTarget(document: string, link: string): boolean {
  const [linkedFile = '', anchor] = link.split('#');
  const file = linkedFile === '' ? document : path.join(path.dirname(document), linkedFile);
  if (!existsSync(file) || anchor === undefined) return existsSync(file);

  return [...read(file).matchAll(HEADING)].some(([, heading = '']) => toAnchor(heading) === anchor);
}

function toAbsolutePath(file: string): string {
  return path.resolve(file).replaceAll('\\', '/');
}

/** Compiles the new files as if they were part of the project. */
function findTypeErrors(blocks: readonly CodeBlock[]): string[] {
  const codeByPath = new Map(blocks.map(({ file, code }) => [toAbsolutePath(file), code]));
  const { options } = ts.parseJsonConfigFileContent(
    ts.readConfigFile('tsconfig.test.json', read).config,
    ts.sys,
    process.cwd(),
  );
  const host = ts.createCompilerHost(options, true);
  const readFromDisk = host.readFile.bind(host);
  host.readFile = (file) => codeByPath.get(toAbsolutePath(file)) ?? readFromDisk(file);
  host.fileExists = (file) => codeByPath.has(toAbsolutePath(file)) || existsSync(file);
  // Some examples belong in a folder that does not exist yet.
  host.directoryExists = () => true;

  const program = ts.createProgram({
    // The second and third file tell the compiler about the variables and the routes of the app.
    rootNames: [...codeByPath.keys(), 'src/types/env.d.ts', 'src/app/router/router.ts'],
    options,
    host,
  });

  return blocks.flatMap(({ document, file }) =>
    ts
      .getPreEmitDiagnostics(program, program.getSourceFile(toAbsolutePath(file)))
      .map(({ messageText, start = 0, file: source }) => {
        const line = (source?.getLineAndCharacterOfPosition(start).line ?? 0) + 1;
        return `${document}, ${file}:${line}: ${ts.flattenDiagnosticMessageText(messageText, '\n')}`;
      }),
  );
}

describe('the code in the documentation', () => {
  it('names its file', () => {
    expect(codeBlocks.filter(({ file }) => file === '')).toEqual([]);
  });

  it.each(quotes)('in $document is the same as in $file', ({ file, code }) => {
    const source = joinLines(read(file));

    for (const part of code.split(GAP)) expect(source).toContain(joinLines(part));
  });

  it('describes every new file only once', () => {
    const fileNames = newFiles.map(({ file }) => file);

    expect(fileNames).toEqual([...new Set(fileNames)]);
  });

  // The compiler reads the whole project, which takes a busy computer longer than a normal test may.
  it('compiles', { timeout: 300_000 }, () => {
    expect(findTypeErrors(newFiles)).toEqual([]);
  });
});

describe.each(documents)('%s', (document) => {
  it('links to files and headings that exist', () => {
    const links = [...read(document).matchAll(LINK)].map(([, link = '']) => link);

    expect(links.filter((link) => !hasTarget(document, link))).toEqual([]);
  });

  it('mentions only files that exist', () => {
    const exampleFiles = newFiles.map(({ file }) => file);
    const fileNames = [...read(document).matchAll(FILE_NAME)].map(([, file = '']) => file);

    expect(fileNames.filter((file) => !existsSync(file) && !exampleFiles.includes(file))).toEqual(
      [],
    );
  });
});

describe.each(examples)('%s', (example) => {
  it('has every section', () => {
    const sections = [...read(example).matchAll(/^## (.+)$/gm)].map(([, title]) => title);

    expect(sections).toEqual(EXAMPLE_SECTIONS);
  });
});
