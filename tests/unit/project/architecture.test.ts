import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

const eslint = new ESLint({
  overrideConfig: { languageOptions: { parserOptions: { projectService: false } } },
  // The rules about types need real files. The code in this test exists only here.
  ruleFilter: ({ ruleId }) => /no-restricted-(paths|imports|globals|properties)$/.test(ruleId),
});

async function countProblems(filePath: string, code: string): Promise<number> {
  const [result] = await eslint.lintText(code, { filePath });

  return result?.errorCount ?? 0;
}

// The first check loads ESLint with all its plugins. On a small machine, that takes a while.
describe('the borders between the layers', { timeout: 300_000 }, () => {
  it.each([
    ['src/lib/api/client.ts', "import '@/stores/ui.store';"],
    ['src/hooks/useMediaQuery.ts', "import '../components/ui/button';"],
    ['src/components/ui/button.tsx', "import '@/features/users';"],
    ['src/features/users/index.ts', "import '@/app/App';"],
    ['src/features/users/index.ts', "import '@/mocks/database';"],
    ['src/features/users/index.ts', "import '../auth/components/LoginForm';"],
    ['src/features/users/index.ts', "await import('@/features/auth/components/LoginForm');"],
    ['src/app/App.tsx', "import '@/features/auth/components/LoginForm';"],
    ['src/mocks/session.ts', "import '../features/auth';"],
    ['src/mocks/session.ts', "import '@/lib/../stores/ui.store';"],
  ])('%s must not contain %s', async (filePath, code) => {
    expect(await countProblems(filePath, code)).toBe(1);
  });

  it.each([
    ['src/app/App.tsx', "import '@/features/auth';"],
    ['src/features/users/index.ts', "import '@/features/auth';"],
    ['src/features/users/index.ts', "import './components/UsersPage';"],
    ['src/features/users/hooks/useUpdateUser.ts', "import '../api/users.api';"],
    ['src/components/ui/button.tsx', "import '@/hooks/useMediaQuery';"],
    ['src/mocks/session.ts', "import type { Session } from '@/features/auth';"],
  ])('%s may contain %s', async (filePath, code) => {
    expect(await countProblems(filePath, code)).toBe(0);
  });
});

describe('the storage of the browser', { timeout: 300_000 }, () => {
  it.each([
    "localStorage.setItem('token', 'abc');",
    'window.localStorage.clear();',
    "sessionStorage.getItem('token');",
    'globalThis.sessionStorage.clear();',
    "document.cookie = 'token=abc';",
  ])('is off limits for %s', async (code) => {
    expect(await countProblems('src/features/users/index.ts', code)).toBe(1);
  });

  it('has one module that may use it', async () => {
    const code = 'window.localStorage.clear();';

    expect(await countProblems('src/lib/utils/browserStorage.ts', code)).toBe(0);
  });
});
