export interface LivroItem {
  id: string;
  titulo: string;
  autor: string;
  preco: number;
  tipo?: string;
  descricao?: string;
  capaUrl?: string;
  pdfUrl?: string;
  categoria?: string;
  criadoEm?: string;
}

export interface FirestoreRestValue {
  stringValue?: string;
  integerValue?: string;
  doubleValue?: number;
  booleanValue?: boolean;
  nullValue?: null;
  mapValue?: { fields?: Record<string, FirestoreRestValue> };
}

export interface FirestoreRestDocument {
  name: string;
  fields?: Record<string, FirestoreRestValue>;
}

const FIREBASE_PROJECT_ID =
  process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "carla-v5";

export function parseFirestoreValue(val?: FirestoreRestValue): unknown {
  if (!val) return null;
  if ("stringValue" in val && val.stringValue !== undefined) return val.stringValue;
  if ("integerValue" in val && val.integerValue !== undefined) return Number(val.integerValue);
  if ("doubleValue" in val && val.doubleValue !== undefined) return Number(val.doubleValue);
  if ("booleanValue" in val && val.booleanValue !== undefined) return val.booleanValue;
  if ("nullValue" in val) return null;
  if ("mapValue" in val && val.mapValue) {
    const obj: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val.mapValue.fields || {})) {
      obj[k] = parseFirestoreValue(v);
    }
    return obj;
  }
  return null;
}

export function parseFirestoreDocument(doc: FirestoreRestDocument): Record<string, unknown> {
  const id = doc.name.split("/").pop() || "";
  const result: Record<string, unknown> = { id };
  for (const [k, v] of Object.entries(doc.fields || {})) {
    result[k] = parseFirestoreValue(v);
  }
  return result;
}

export async function firestoreQuery(
  collectionName: string,
  filters: { field: string; value: string }[],
  limit = 1
): Promise<FirestoreRestDocument[]> {
  const structuredQuery = {
    structuredQuery: {
      from: [{ collectionId: collectionName }],
      where: {
        compositeFilter: {
          op: "AND",
          filters: filters.map((f) => ({
            fieldFilter: {
              field: { fieldPath: f.field },
              op: "EQUAL",
              value: { stringValue: f.value },
            },
          })),
        },
      },
      limit,
    },
  };

  const url = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents:runQuery`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(structuredQuery),
    cache: "no-store",
  });

  if (!res.ok) return [];
  const data = (await res.json()) as Array<{ document?: FirestoreRestDocument }>;
  return data
    .map((entry) => entry.document)
    .filter((doc): doc is FirestoreRestDocument => Boolean(doc));
}

export async function firestoreGet(
  collectionName: string,
  docId: string
): Promise<FirestoreRestDocument | null> {
  const url = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/${collectionName}/${encodeURIComponent(docId)}`;
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) return null;
  return (await res.json()) as FirestoreRestDocument;
}

export async function fetchPublicLivros(): Promise<LivroItem[]> {
  try {
    const items: LivroItem[] = [];
    let pageToken = "";

    do {
      const qs = new URLSearchParams({ pageSize: "200" });
      if (pageToken) qs.set("pageToken", pageToken);

      const url = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/livros?${qs.toString()}`;
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) break;

      const data = (await res.json()) as {
        documents?: FirestoreRestDocument[];
        nextPageToken?: string;
      };

      for (const doc of data.documents || []) {
        const parsed = parseFirestoreDocument(doc);
        items.push({
          id: String(parsed.id || ""),
          titulo: String(parsed.titulo || ""),
          autor: String(parsed.autor || ""),
          preco: Number(parsed.preco) || 0,
          tipo: parsed.tipo ? String(parsed.tipo) : undefined,
          descricao: parsed.descricao ? String(parsed.descricao) : undefined,
          capaUrl: parsed.capaUrl ? String(parsed.capaUrl) : undefined,
          pdfUrl: parsed.pdfUrl ? String(parsed.pdfUrl) : undefined,
          categoria: parsed.categoria ? String(parsed.categoria) : undefined,
          criadoEm: parsed.criadoEm ? String(parsed.criadoEm) : undefined,
        });
      }

      pageToken = data.nextPageToken || "";
    } while (pageToken);

    items.sort((a, b) => (b.criadoEm || "").localeCompare(a.criadoEm || ""));
    return items;
  } catch (err) {
    console.error("Erro ao carregar livros via REST:", err);
    return [];
  }
}

