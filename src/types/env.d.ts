/** The variables from .env.example. An unknown name on import.meta.env is a type error. */
interface ViteTypeOptions {
  strictImportMetaEnv: unknown;
}

interface ImportMetaEnv {
  readonly VITE_APP_NAME?: string;
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_API_TIMEOUT_MS?: string;
  readonly VITE_ENABLE_API_MOCKING?: string;
  readonly VITE_PRODUCTION_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
