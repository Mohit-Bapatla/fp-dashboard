import type { PoolConfig } from "pg";
import { previewRoots } from "./supabase-ca";
import { productionRoot } from "./supabase-production-ca";

const POSTGRES_PROTOCOLS = new Set(["postgres:", "postgresql:"]);
const SUPABASE_POOLER_SUFFIX = ".pooler.supabase.com";
const SUPABASE_PROJECT_REF_PATTERN = /^[a-z0-9]{20}$/;

export const STAGING_SUPABASE_PROJECT_REF = "fjagysinaodnpxcdgogp";
export const PRODUCTION_SUPABASE_PROJECT_REF = "ksuzzfzufotrwrxdrynl";

export const RUNTIME_DATABASE_POOL_CONFIG = Object.freeze({
  max: 1,
  min: 0,
  connectionTimeoutMillis: 5_000,
  idleTimeoutMillis: 10_000,
  maxLifetimeSeconds: 300,
  allowExitOnIdle: true,
} satisfies Omit<PoolConfig, "connectionString" | "application_name">);

type RuntimeDatabaseEnvironment = {
  [name: string]: string | undefined;
  DATABASE_URL?: string;
  DIRECT_URL?: string;
  SUPABASE_URL?: string;
  VERCEL_ENV?: string;
};

function refusePreviewConfiguration(reason: string): never {
  throw new Error(`Unsafe Preview database configuration: ${reason}`);
}

function parsePostgresUrl(
  rawValue: string | undefined,
  variableName: "DATABASE_URL" | "DIRECT_URL",
) {
  if (!rawValue?.trim()) {
    refusePreviewConfiguration(`${variableName} is required.`);
  }

  let parsed: URL;

  try {
    parsed = new URL(rawValue);
  } catch {
    refusePreviewConfiguration(
      `${variableName} must be a valid PostgreSQL URL.`,
    );
  }

  if (!POSTGRES_PROTOCOLS.has(parsed.protocol)) {
    refusePreviewConfiguration(
      `${variableName} must use the PostgreSQL protocol.`,
    );
  }

  return parsed;
}

function projectRefFromPoolerUsername(parsed: URL) {
  const username = decodeURIComponent(parsed.username);
  const separatorIndex = username.lastIndexOf(".");

  return separatorIndex === -1 ? undefined : username.slice(separatorIndex + 1);
}

function isSupabasePoolerHost(hostname: string) {
  return hostname.endsWith(SUPABASE_POOLER_SUFFIX);
}

function createPreviewTransactionUrl(sourceUrl: URL) {
  const transactionUrl = new URL(sourceUrl);
  transactionUrl.port = "6543";
  transactionUrl.searchParams.set("pgbouncer", "true");
  // A compatibility flag may change the driver meaning of "require". Always
  // verify the pooled server certificate and the approved hostname.
  transactionUrl.searchParams.delete("uselibpqcompat");
  transactionUrl.searchParams.set("sslmode", "verify-full");

  return transactionUrl;
}

function previewProjectRefFromSupabaseUrl(rawValue: string | undefined) {
  if (!rawValue?.trim()) {
    refusePreviewConfiguration(
      "SUPABASE_URL is required as the approved Preview identity.",
    );
  }

  let parsed: URL;

  try {
    parsed = new URL(rawValue);
  } catch {
    refusePreviewConfiguration("SUPABASE_URL must be a valid URL.");
  }

  if (parsed.protocol !== "https:") {
    refusePreviewConfiguration("SUPABASE_URL must use HTTPS.");
  }

  const hostnameParts = parsed.hostname.split(".");
  const projectRef =
    hostnameParts.length === 3 &&
    hostnameParts[1] === "supabase" &&
    hostnameParts[2] === "co"
      ? hostnameParts[0]
      : undefined;

  if (!projectRef || !SUPABASE_PROJECT_REF_PATTERN.test(projectRef)) {
    refusePreviewConfiguration(
      "SUPABASE_URL must identify the approved Supabase Preview project.",
    );
  }

  return projectRef;
}

function assertProjectRef(
  actualProjectRef: string | undefined,
  expectedProjectRef: string,
  variableName: "DATABASE_URL" | "DIRECT_URL",
) {
  if (actualProjectRef !== expectedProjectRef) {
    refusePreviewConfiguration(
      `${variableName} does not target the approved Preview project.`,
    );
  }
}

export function validatePreviewDatabaseIsolation(
  environment: RuntimeDatabaseEnvironment,
) {
  if (environment.VERCEL_ENV !== "preview") {
    return;
  }

  const expectedProjectRef = previewProjectRefFromSupabaseUrl(
    environment.SUPABASE_URL,
  );

  if (expectedProjectRef === PRODUCTION_SUPABASE_PROJECT_REF) {
    refusePreviewConfiguration(
      "the approved Preview project must be isolated from Production.",
    );
  }

  if (
    expectedProjectRef !== STAGING_SUPABASE_PROJECT_REF ||
    environment.SUPABASE_URL?.trim().replace(/\/$/, "") !==
      "https://" + STAGING_SUPABASE_PROJECT_REF + ".supabase.co"
  ) {
    refusePreviewConfiguration(
      "Unexpected staging project. Preview must use the approved staging project.",
    );
  }
  const runtimeUrl = parsePostgresUrl(environment.DATABASE_URL, "DATABASE_URL");

  if (!isSupabasePoolerHost(runtimeUrl.hostname)) {
    refusePreviewConfiguration(
      "DATABASE_URL must use the Supabase transaction pooler.",
    );
  }

  if (runtimeUrl.port !== "5432" && runtimeUrl.port !== "6543") {
    refusePreviewConfiguration(
      "DATABASE_URL must use a supported Supabase pooler credential.",
    );
  }

  assertProjectRef(
    projectRefFromPoolerUsername(runtimeUrl),
    expectedProjectRef,
    "DATABASE_URL",
  );

  const directUrl = parsePostgresUrl(environment.DIRECT_URL, "DIRECT_URL");
  // Validate option values without logging any part of the credentials.
  // Neither pg-connection-string nor Prisma may take connection targets,
  // local certificate paths or startup commands from arbitrary query strings.
  const numeric = /^\d{1,7}$/;
  const options: Record<string, RegExp> = {
    pgbouncer: /^(true|false)$/,
    schema: /^public$/,
    sslmode: /^(require|verify-ca|verify-full)$/,
    ssl: /^(true|1)$/,
    sslaccept: /^strict$/,
    uselibpqcompat: /^(true|false)$/,
    channel_binding: /^(require|prefer)$/,
    application_name: /^[a-zA-Z0-9_.:/ -]{1,63}$/,
    client_encoding: /^utf-?8$/i,
    connection_limit: numeric,
    pool_timeout: numeric,
    connect_timeout: numeric,
    socket_timeout: numeric,
    statement_timeout: numeric,
    statement_cache_size: numeric,
  };
  for (const [label, db] of [
    ["runtime", runtimeUrl],
    ["direct", directUrl],
  ] as const) {
    if (db.pathname !== "/postgres" || db.hash)
      refusePreviewConfiguration(
        label + " must identify the postgres database without a fragment.",
      );
    for (const [key, value] of db.searchParams) {
      if (!Object.hasOwn(options, key))
        refusePreviewConfiguration(
          label +
            " has an unsupported connection option. Target overrides are forbidden.",
        );
      if (db.searchParams.getAll(key).length !== 1 || !options[key].test(value))
        refusePreviewConfiguration(
          label + " has an invalid connection option for " + key + ".",
        );
    }
  }
  const effectiveRuntimeUrl = createPreviewTransactionUrl(runtimeUrl);

  if (directUrl.toString() === effectiveRuntimeUrl.toString()) {
    refusePreviewConfiguration(
      "DIRECT_URL must be separate from the transaction-pooled runtime URL.",
    );
  }

  if (directUrl.port !== "5432") {
    refusePreviewConfiguration(
      "DIRECT_URL must use the direct or session-pooled migration port 5432.",
    );
  }

  if (isSupabasePoolerHost(directUrl.hostname)) {
    assertProjectRef(
      projectRefFromPoolerUsername(directUrl),
      expectedProjectRef,
      "DIRECT_URL",
    );
    return;
  }

  if (directUrl.hostname !== `db.${expectedProjectRef}.supabase.co`) {
    refusePreviewConfiguration(
      "DIRECT_URL does not target the approved Preview project.",
    );
  }
}

export function resolveRuntimeDatabaseUrl(
  environment: RuntimeDatabaseEnvironment,
  fallbackDatabaseUrl: string,
) {
  const sourceUrl = environment.DATABASE_URL ?? fallbackDatabaseUrl;

  if (environment.VERCEL_ENV !== "preview") {
    return sourceUrl;
  }

  validatePreviewDatabaseIsolation(environment);

  return createPreviewTransactionUrl(new URL(sourceUrl)).toString();
}

function createProductionPoolConfig(
  config: PoolConfig,
  connectionString: string,
): PoolConfig {
  let databaseUrl: URL;
  try {
    databaseUrl = new URL(connectionString);
  } catch {
    throw new Error("Invalid Production database endpoint.");
  }

  const productionPooler =
    /^aws-[0-9]+-us-east-2\.pooler\.supabase\.com$/.test(
      databaseUrl.hostname,
    ) &&
    databaseUrl.username.endsWith("." + PRODUCTION_SUPABASE_PROJECT_REF) &&
    ["", "5432", "6543"].includes(databaseUrl.port);
  const productionDirect =
    databaseUrl.hostname ===
      `db.${PRODUCTION_SUPABASE_PROJECT_REF}.supabase.co` &&
    ["", "5432"].includes(databaseUrl.port);
  if (
    !POSTGRES_PROTOCOLS.has(databaseUrl.protocol) ||
    !(productionPooler || productionDirect) ||
    databaseUrl.pathname !== "/postgres" ||
    !databaseUrl.password
  ) {
    throw new Error("Invalid Production database endpoint.");
  }

  // node-postgres URI options take precedence over PoolConfig fields.
  // Let the deployed runtime define the target, timeout, and trust policy.
  databaseUrl.search = "";
  databaseUrl.hash = "";
  return {
    ...config,
    connectionString: databaseUrl.toString(),
    ssl: { ca: productionRoot, rejectUnauthorized: true },
  };
}

export function createRuntimePoolConfig(
  connectionString: string,
  environment: RuntimeDatabaseEnvironment = process.env,
): PoolConfig {
  const config: PoolConfig = {
    connectionString,
    ...RUNTIME_DATABASE_POOL_CONFIG,
    application_name: "fp-dashboard-runtime",
  };
  if (environment.VERCEL_ENV === "production")
    return createProductionPoolConfig(config, connectionString);
  if (environment.VERCEL_ENV !== "preview") return config;
  const approved = resolveRuntimeDatabaseUrl(environment, "");
  if (approved !== connectionString)
    refusePreviewConfiguration(
      "The pool connection must match the verified runtime.",
    );
  const url = new URL(approved);
  // node-postgres parses URL options after the explicit PoolConfig and its
  // sslmode option would replace the complete trust configuration below.
  for (const key of ["ssl", "sslmode", "sslaccept", "uselibpqcompat"])
    url.searchParams.delete(key);
  return {
    ...config,
    connectionString: url.toString(),
    ssl: {
      ca: [...previewRoots],
      rejectUnauthorized: true,
      servername: url.hostname,
    },
  };
}
