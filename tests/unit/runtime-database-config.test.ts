import { X509Certificate } from "node:crypto";
import { Client } from "pg";
import { describe, expect, it } from "vitest";

import {
  createRuntimePoolConfig,
  PRODUCTION_SUPABASE_PROJECT_REF,
  resolveRuntimeDatabaseUrl,
  RUNTIME_DATABASE_POOL_CONFIG,
  validatePreviewDatabaseIsolation,
} from "@/lib/db/runtime-database-config";

const previewProjectRef = "fjagysinaodnpxcdgogp";
const previewEnvironment = {
  VERCEL_ENV: "preview",
  SUPABASE_URL: `https://${previewProjectRef}.supabase.co`,
  DATABASE_URL: `postgresql://postgres.${previewProjectRef}:secret@aws-0-ca-central-1.pooler.supabase.com:5432/postgres?sslmode=require`,
  DIRECT_URL: `postgresql://postgres:secret@db.${previewProjectRef}.supabase.co:5432/postgres?sslmode=require`,
} as const;

describe("runtime database configuration", () => {
  it("uses one bounded connection per serverless instance", () => {
    expect(RUNTIME_DATABASE_POOL_CONFIG).toEqual({
      max: 1,
      min: 0,
      connectionTimeoutMillis: 5_000,
      idleTimeoutMillis: 10_000,
      maxLifetimeSeconds: 300,
      allowExitOnIdle: true,
    });

    expect(
      createRuntimePoolConfig("postgresql://example.invalid/database"),
    ).toMatchObject({
      max: 1,
      min: 0,
      connectionTimeoutMillis: 5_000,
      idleTimeoutMillis: 10_000,
      maxLifetimeSeconds: 300,
      allowExitOnIdle: true,
      application_name: "fp-dashboard-runtime",
    });
  });

  it("requires verified TLS for the approved production pooler", () => {
    const url = new URL(previewEnvironment.DATABASE_URL);
    url.hostname = "aws-0-us-east-2.pooler.supabase.com";
    url.username = `postgres.${PRODUCTION_SUPABASE_PROJECT_REF}`;
    url.searchParams.set("sslmode", "disable");
    const config = createRuntimePoolConfig(url.toString(), {
      VERCEL_ENV: "production",
    });

    expect(config.ssl).toMatchObject({
      ca: expect.stringContaining("BEGIN CERTIFICATE"),
      rejectUnauthorized: true,
    });
    expect(new URL(config.connectionString!).search).toBe("");
  });

  it("rejects the staging pooler for production without printing the URL", () => {
    expect(() =>
      createRuntimePoolConfig(previewEnvironment.DATABASE_URL, {
        VERCEL_ENV: "production",
      }),
    ).toThrow("Invalid Production database endpoint.");
  });

  it("accepts an isolated transaction runtime and direct migration path", () => {
    expect(() =>
      validatePreviewDatabaseIsolation(previewEnvironment),
    ).not.toThrow();
  });

  it("derives a transaction-pooled runtime URL from the protected pooler credential", () => {
    const resolved = new URL(
      resolveRuntimeDatabaseUrl(
        previewEnvironment,
        "postgresql://fallback.invalid/database",
      ),
    );

    expect(resolved.port).toBe("6543");
    expect(resolved.searchParams.get("pgbouncer")).toBe("true");
    expect(resolved.hostname).toBe("aws-0-ca-central-1.pooler.supabase.com");
    expect(decodeURIComponent(resolved.username)).toBe(
      `postgres.${previewProjectRef}`,
    );
  });

  it("accepts a session-pooled migration path for the same project", () => {
    expect(() =>
      validatePreviewDatabaseIsolation({
        ...previewEnvironment,
        DIRECT_URL: previewEnvironment.DATABASE_URL,
      }),
    ).not.toThrow();
  });

  it("rejects a direct runtime URL", () => {
    expect(() =>
      validatePreviewDatabaseIsolation({
        ...previewEnvironment,
        DATABASE_URL: previewEnvironment.DIRECT_URL,
      }),
    ).toThrow(/must use the Supabase transaction pooler/);
  });

  it("rejects the production project for Preview", () => {
    expect(() =>
      validatePreviewDatabaseIsolation({
        ...previewEnvironment,
        SUPABASE_URL: `https://${PRODUCTION_SUPABASE_PROJECT_REF}.supabase.co`,
      }),
    ).toThrow(/isolated from Production/);
  });

  it.each([
    ["SUPABASE_URL", undefined],
    ["DATABASE_URL", undefined],
    ["DIRECT_URL", undefined],
  ] as const)("rejects Preview when %s is missing", (key, value) => {
    expect(() =>
      validatePreviewDatabaseIsolation({
        ...previewEnvironment,
        [key]: value,
      }),
    ).toThrow(/Unsafe Preview database configuration/);
  });

  it("rejects a mismatched runtime project without exposing credentials", () => {
    const secret = "do-not-print-this-secret";

    expect(() =>
      validatePreviewDatabaseIsolation({
        ...previewEnvironment,
        DATABASE_URL: previewEnvironment.DATABASE_URL.replace(
          "secret",
          secret,
        ).replace(previewProjectRef, "aaaaaaaaaaaaaaaaaaaa"),
      }),
    ).toThrowError(
      expect.objectContaining({
        message: expect.not.stringContaining(secret),
      }),
    );
  });

  it("rejects a coherent but unrelated project and any host override", () => {
    const wrong = JSON.parse(
      JSON.stringify(previewEnvironment).replaceAll(
        previewProjectRef,
        "aaaaaaaaaaaaaaaaaaaa",
      ),
    );
    expect(() => validatePreviewDatabaseIsolation(wrong)).toThrow(
      /approved staging/,
    );
    expect(() =>
      validatePreviewDatabaseIsolation({
        ...previewEnvironment,
        DATABASE_URL: previewEnvironment.DATABASE_URL + "&host=localhost",
      }),
    ).toThrow(/connection option/);
  });
  it("retains bounded connection metadata while always verifying pooled TLS", () => {
    const url = new URL(
      resolveRuntimeDatabaseUrl(
        {
          ...previewEnvironment,
          DATABASE_URL:
            previewEnvironment.DATABASE_URL +
            "&application_name=fp-dashboard&uselibpqcompat=true&socket_timeout=15",
        },
        "",
      ),
    );
    expect(url.searchParams.get("sslmode")).toBe("verify-full");
    expect(url.searchParams.has("uselibpqcompat")).toBe(false);
    expect(url.searchParams.get("application_name")).toBe("fp-dashboard");
  });
  it.each([
    "host=internal",
    "sslmode=disable",
    "sslrootcert=local",
    "options=-c",
    "schema=private",
    "user=other",
    "port=6543",
    "application_name=%00",
    "client_encoding=unknown",
    "ssl=false",
    "connection_limit=unbounded",
    "__proto__=x",
    "uselibpqcompat=banana",
  ])("refuses conflicting or unsafe connection option %s in both URLs", (q) => {
    for (const k of ["DATABASE_URL", "DIRECT_URL"] as const) {
      expect(() =>
        validatePreviewDatabaseIsolation({
          ...previewEnvironment,
          [k]: previewEnvironment[k] + "&" + q,
        }),
      ).toThrow(/connection option/);
    }
  });
  it("pins Supabase public CAs and hostname in the actual preview pg client", () => {
    const url = resolveRuntimeDatabaseUrl(previewEnvironment, "");
    const config = createRuntimePoolConfig(url, previewEnvironment);
    const client = new Client(config);
    expect(client.ssl).toMatchObject({
      rejectUnauthorized: true,
      servername: "aws-0-ca-central-1.pooler.supabase.com",
    });
    const tls = config.ssl;
    if (!tls || typeof tls !== "object" || !Array.isArray(tls.ca))
      throw new Error("Missing CA");
    expect(
      tls.ca.map((c) =>
        new X509Certificate(c).fingerprint256.replaceAll(":", ""),
      ),
    ).toEqual([
      "807025AD50D4ED219D2C9C7D299C004F824EB00CF7F65AFEF607D07B72E6CAFA",
      "5F9B77951A7AA1303F9B58EEA9BFA89E358CFDC15F9786FF10D4930A722C9AE2",
    ]);
    expect(() =>
      createRuntimePoolConfig(
        previewEnvironment.DIRECT_URL,
        previewEnvironment,
      ),
    ).toThrow(/match the verified runtime/);
  });
  it("does not impose Preview identity rules outside Vercel Preview", () => {
    expect(() =>
      validatePreviewDatabaseIsolation({
        VERCEL_ENV: "production",
      }),
    ).not.toThrow();
  });
});

describe("preview project pin", () => {
  it("rejects a consistent configuration for a different project", () => {
    const other = JSON.parse(
      JSON.stringify(previewEnvironment).replaceAll(
        previewProjectRef,
        "bbbbbbbbbbbbbbbbbbbb",
      ),
    );
    expect(() => validatePreviewDatabaseIsolation(other)).toThrow(
      "Unexpected staging project",
    );
  });
  it.each(["host", "user", "port", "database", "connectionString"])(
    "rejects a target override in %s",
    (field) => {
      expect(() =>
        validatePreviewDatabaseIsolation({
          ...previewEnvironment,
          DATABASE_URL:
            previewEnvironment.DATABASE_URL + "&" + field + "=other",
        }),
      ).toThrow("overrides");
    },
  );
});
