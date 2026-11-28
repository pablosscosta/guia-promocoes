/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Backend API base URL, without trailing slash. See .env.example. */
  readonly VITE_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
