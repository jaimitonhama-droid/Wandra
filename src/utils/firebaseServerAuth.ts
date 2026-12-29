import crypto from "crypto";

export interface VerifiedFirebaseUser {
  uid: string;
  email: string;
  name?: string;
}

const FIREBASE_PROJECT_ID =
  process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "carla-v5";
const FIREBASE_API_KEY =
  process.env.NEXT_PUBLIC_FIREBASE_API_KEY ||
  "AIzaSyBq22BlwDCEO7fDqbEmFMbXznKqQF2BV14";

const CERTS_URL =
  "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";

let cachedCerts: { certs: Record<string, string>; expiresAt: number } | null = null;

async function getGooglePublicCerts(): Promise<Record<string, string>> {
  if (cachedCerts && Date.now() < cachedCerts.expiresAt) {
    return cachedCerts.certs;
  }

  const res = await fetch(CERTS_URL, { cache: "no-store" });
  if (!res.ok) {
    throw new Error("Não foi possível obter chaves públicas do Firebase.");
  }

  const cacheControl = res.headers.get("cache-control") || "";
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const ttlMs = maxAgeMatch ? Number(maxAgeMatch[1]) * 1000 : 3600 * 1000;

  const certs = (await res.json()) as Record<string, string>;
  cachedCerts = {
    certs,
    expiresAt: Date.now() + ttlMs,
  };
  return certs;
}

function decodeBase64Url(input: string): Buffer {
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
  const padLen = (4 - (normalized.length % 4)) % 4;
  return Buffer.from(normalized + "=".repeat(padLen), "base64");
}

async function verifyJwtLocally(
  idToken: string
): Promise<VerifiedFirebaseUser | null> {
  const parts = idToken.split(".");
  if (parts.length !== 3) return null;

  const [headerB64, payloadB64, sigB64] = parts;
  const header = JSON.parse(decodeBase64Url(headerB64).toString("utf8")) as {
    alg?: string;
    kid?: string;
  };
  const payload = JSON.parse(decodeBase64Url(payloadB64).toString("utf8")) as {
    aud?: string;
    iss?: string;
    sub?: string;
    exp?: number;
    iat?: number;
    auth_time?: number;
    email?: string;
    name?: string;
  };

  if (header.alg !== "RS256" || !header.kid) return null;

  const certs = await getGooglePublicCerts();
  const certPem = certs[header.kid];
  if (!certPem) return null;

  const verified = crypto.verify(
    "RSA-SHA256",
    Buffer.from(`${headerB64}.${payloadB64}`),
    certPem,
    decodeBase64Url(sigB64)
  );
  if (!verified) return null;

  const nowSec = Math.floor(Date.now() / 1000);
  if (!payload.sub || payload.sub.length > 128) return null;
  if (payload.aud !== FIREBASE_PROJECT_ID) return null;
  if (payload.iss !== `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`) return null;
  if (!payload.exp || payload.exp <= nowSec) return null;
  if (payload.iat && payload.iat > nowSec + 300) return null;

  return {
    uid: payload.sub,
    email: payload.email || "",
    name: payload.name,
  };
}

async function verifyViaIdentityToolkit(
  idToken: string
): Promise<VerifiedFirebaseUser | null> {
  if (!FIREBASE_API_KEY) return null;
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(FIREBASE_API_KEY)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken }),
      cache: "no-store",
    }
  );
  if (!res.ok) return null;
  const data = (await res.json()) as {
    users?: Array<{ localId?: string; email?: string; displayName?: string }>;
  };
  const first = data.users?.[0];
  if (!first?.localId) return null;

  return {
    uid: first.localId,
    email: first.email || "",
    name: first.displayName,
  };
}

export async function verifyFirebaseIdToken(
  idToken?: string | null
): Promise<VerifiedFirebaseUser | null> {
  if (!idToken || typeof idToken !== "string") return null;
  const cleanToken = idToken.trim();
  if (!cleanToken) return null;

  try {
    const localResult = await verifyJwtLocally(cleanToken);
    if (localResult) return localResult;
  } catch {
    // Fallback para Identity Toolkit em caso de falha na obtenção das chaves
  }

  try {
    return await verifyViaIdentityToolkit(cleanToken);
  } catch {
    return null;
  }
}

export function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.get("authorization") || req.headers.get("Authorization");
  if (authHeader && authHeader.toLowerCase().startsWith("bearer ")) {
    return authHeader.slice(7).trim();
  }
  return null;
}

export async function verifyFirebaseRequest(
  req: Request,
  fallbackToken?: string | null
): Promise<VerifiedFirebaseUser | null> {
  const token = extractBearerToken(req) || fallbackToken;
  return verifyFirebaseIdToken(token);
}
