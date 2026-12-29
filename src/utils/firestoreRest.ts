import { DEFAULT_MARKETPLACE_CONFIG, MarketplaceConfig } from "@/utils/authRoles";
import {
  AvaliacaoItem,
  CursoMarketplace,
  ModuloCurso,
  VendedorPublico,
} from "@/utils/marketplace";
import { CURSOS_CONFIG } from "@/utils/pagamentos";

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
  vendedorId?: string;
  vendedorNome?: string;
  vendedorSlug?: string;
  statusModeracao?: string;
  ativo?: boolean;
  avaliacaoMedia?: number;
  totalAvaliacoes?: number;
}

export interface FirestoreRestValue {
  stringValue?: string;
  integerValue?: string;
  doubleValue?: number;
  booleanValue?: boolean;
  nullValue?: null;
  arrayValue?: { values?: FirestoreRestValue[] };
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
  if ("arrayValue" in val && val.arrayValue) {
    return (val.arrayValue.values || []).map((item) => parseFirestoreValue(item));
  }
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

export async function fetchPublicLivros(includeUnpublished = false): Promise<LivroItem[]> {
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
        const statusModeracao = parsed.statusModeracao ? String(parsed.statusModeracao) : undefined;
        const ativo = parsed.ativo !== false;

        if (!includeUnpublished) {
          const isApproved = !statusModeracao || statusModeracao === "aprovado";
          if (!isApproved || !ativo) continue;
        }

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
          vendedorId: parsed.vendedorId ? String(parsed.vendedorId) : undefined,
          vendedorNome: parsed.vendedorNome ? String(parsed.vendedorNome) : undefined,
          vendedorSlug: parsed.vendedorSlug ? String(parsed.vendedorSlug) : undefined,
          statusModeracao,
          ativo,
          avaliacaoMedia:
            typeof parsed.avaliacaoMedia === "number" ? parsed.avaliacaoMedia : undefined,
          totalAvaliacoes:
            typeof parsed.totalAvaliacoes === "number" ? parsed.totalAvaliacoes : undefined,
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

function mapCursoDoc(parsed: Record<string, unknown>): CursoMarketplace {
  const modulosRaw = Array.isArray(parsed.modulos) ? parsed.modulos : [];
  const modulos: ModuloCurso[] = modulosRaw.map((mod, idx) => {
    const m = (mod || {}) as Record<string, unknown>;
    const aulasRaw = Array.isArray(m.aulas) ? m.aulas : [];
    return {
      id: String(m.id || `mod-${idx + 1}`),
      titulo: String(m.titulo || `Módulo ${idx + 1}`),
      aulas: aulasRaw.map((a, aIdx) => {
        const aula = (a || {}) as Record<string, unknown>;
        return {
          id: String(aula.id || `aula-${idx + 1}-${aIdx + 1}`),
          titulo: String(aula.titulo || `Aula ${aIdx + 1}`),
          youtubeId: String(aula.youtubeId || ""),
          duracao: aula.duracao ? String(aula.duracao) : undefined,
          gratuita: Boolean(aula.gratuita),
        };
      }),
    };
  });

  return {
    id: String(parsed.id || ""),
    titulo: String(parsed.titulo || "Curso Online"),
    subtitulo: parsed.subtitulo ? String(parsed.subtitulo) : undefined,
    descricao: parsed.descricao ? String(parsed.descricao) : undefined,
    categoria: String(parsed.categoria || "Negócios & Empreendedorismo"),
    preco: Number(parsed.preco) || 0,
    nivel: parsed.nivel ? String(parsed.nivel) : undefined,
    capaUrl: parsed.capaUrl ? String(parsed.capaUrl) : undefined,
    youtubePlaylistId: parsed.youtubePlaylistId ? String(parsed.youtubePlaylistId) : undefined,
    modulos,
    vendedorId: String(parsed.vendedorId || "sabedoria-oficial"),
    vendedorNome: String(parsed.vendedorNome || "KHARINA"),
    vendedorSlug: parsed.vendedorSlug ? String(parsed.vendedorSlug) : "sabedoria-digital",
    statusModeracao: (parsed.statusModeracao as CursoMarketplace["statusModeracao"]) || "aprovado",
    ativo: parsed.ativo !== false,
    motivoRejeicao: parsed.motivoRejeicao ? String(parsed.motivoRejeicao) : undefined,
    vendasCount: typeof parsed.vendasCount === "number" ? parsed.vendasCount : undefined,
    avaliacaoMedia: typeof parsed.avaliacaoMedia === "number" ? parsed.avaliacaoMedia : undefined,
    totalAvaliacoes: typeof parsed.totalAvaliacoes === "number" ? parsed.totalAvaliacoes : undefined,
    criadoEm: String(parsed.criadoEm || ""),
    atualizadoEm: parsed.atualizadoEm ? String(parsed.atualizadoEm) : undefined,
  };
}

export async function fetchPublicCursos(includeUnpublished = false): Promise<CursoMarketplace[]> {
  try {
    const url = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/cursos?pageSize=200`;
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) return [];
    const data = (await res.json()) as { documents?: FirestoreRestDocument[] };
    const cursos: CursoMarketplace[] = [];

    for (const doc of data.documents || []) {
      const parsed = parseFirestoreDocument(doc);
      const item = mapCursoDoc(parsed);
      if (!includeUnpublished) {
        const isApproved = !item.statusModeracao || item.statusModeracao === "aprovado";
        if (!isApproved || item.ativo === false) continue;
      }
      cursos.push(item);
    }

    cursos.sort((a, b) => (b.criadoEm || "").localeCompare(a.criadoEm || ""));
    return cursos;
  } catch (err) {
    console.error("Erro ao carregar cursos via REST:", err);
    return [];
  }
}

export async function fetchCursoById(cursoId: string): Promise<CursoMarketplace | null> {
  const doc = await firestoreGet("cursos", cursoId);
  if (doc?.fields) {
    return mapCursoDoc(parseFirestoreDocument(doc));
  }
  const legacy = CURSOS_CONFIG[cursoId];
  if (legacy) {
    return {
      id: legacy.id,
      titulo: legacy.titulo,
      categoria: legacy.id === "PLuAV1DdzdhUZuNioOkcUsCy_vP1PQaRfH" ? "Trading & Investimentos" : "E-commerce & Negócios",
      preco: legacy.preco,
      youtubePlaylistId: legacy.id,
      capaUrl: `https://img.youtube.com/vi/${legacy.primeiraAulaId}/hqdefault.jpg`,
      modulos: [
        {
          id: "mod-1",
          titulo: "Conteúdo do Curso",
          aulas: [
            {
              id: legacy.primeiraAulaId,
              titulo: "Aula Introdutória",
              youtubeId: legacy.primeiraAulaId,
              gratuita: false,
            },
          ],
        },
      ],
      vendedorId: "sabedoria-oficial",
      vendedorNome: "KHARINA",
      vendedorSlug: "sabedoria-digital",
      statusModeracao: "aprovado",
      ativo: true,
      criadoEm: "2026-01-01T00:00:00.000Z",
    };
  }
  return null;
}

export async function fetchVendedorBySlug(slug: string): Promise<VendedorPublico | null> {
  const docs = await firestoreQuery("vendedores", [{ field: "slug", value: slug }], 1);
  if (!docs.length) return null;
  const parsed = parseFirestoreDocument(docs[0]);
  return {
    id: String(parsed.id || ""),
    usuarioId: String(parsed.usuarioId || parsed.id || ""),
    nomeLoja: String(parsed.nomeLoja || "Autor"),
    slug: String(parsed.slug || slug),
    bio: parsed.bio ? String(parsed.bio) : undefined,
    avatarUrl: parsed.avatarUrl ? String(parsed.avatarUrl) : undefined,
    especialidade: parsed.especialidade ? String(parsed.especialidade) : undefined,
    cidade: parsed.cidade ? String(parsed.cidade) : undefined,
    whatsappContato: parsed.whatsappContato ? String(parsed.whatsappContato) : undefined,
    status: (parsed.status as VendedorPublico["status"]) || "ativo",
    totalVendas: typeof parsed.totalVendas === "number" ? parsed.totalVendas : undefined,
    criadoEm: String(parsed.criadoEm || ""),
    atualizadoEm: parsed.atualizadoEm ? String(parsed.atualizadoEm) : undefined,
  };
}

export async function fetchVendedorById(uid: string): Promise<VendedorPublico | null> {
  const doc = await firestoreGet("vendedores", uid);
  if (!doc?.fields) return null;
  const parsed = parseFirestoreDocument(doc);
  return {
    id: String(parsed.id || uid),
    usuarioId: String(parsed.usuarioId || uid),
    nomeLoja: String(parsed.nomeLoja || "Autor"),
    slug: String(parsed.slug || ""),
    bio: parsed.bio ? String(parsed.bio) : undefined,
    avatarUrl: parsed.avatarUrl ? String(parsed.avatarUrl) : undefined,
    especialidade: parsed.especialidade ? String(parsed.especialidade) : undefined,
    cidade: parsed.cidade ? String(parsed.cidade) : undefined,
    whatsappContato: parsed.whatsappContato ? String(parsed.whatsappContato) : undefined,
    status: (parsed.status as VendedorPublico["status"]) || "ativo",
    totalVendas: typeof parsed.totalVendas === "number" ? parsed.totalVendas : undefined,
    criadoEm: String(parsed.criadoEm || ""),
    atualizadoEm: parsed.atualizadoEm ? String(parsed.atualizadoEm) : undefined,
  };
}

export async function fetchMarketplaceConfig(): Promise<MarketplaceConfig> {
  try {
    const doc = await firestoreGet("config", "marketplace");
    if (!doc?.fields) return DEFAULT_MARKETPLACE_CONFIG;
    const parsed = parseFirestoreDocument(doc);
    return {
      comissaoPadrao:
        typeof parsed.comissaoPadrao === "number"
          ? parsed.comissaoPadrao
          : DEFAULT_MARKETPLACE_CONFIG.comissaoPadrao,
      aprovacaoAutomaticaVendedor:
        typeof parsed.aprovacaoAutomaticaVendedor === "boolean"
          ? parsed.aprovacaoAutomaticaVendedor
          : DEFAULT_MARKETPLACE_CONFIG.aprovacaoAutomaticaVendedor,
      garantiaDias:
        typeof parsed.garantiaDias === "number"
          ? parsed.garantiaDias
          : DEFAULT_MARKETPLACE_CONFIG.garantiaDias,
      saqueMinimo:
        typeof parsed.saqueMinimo === "number"
          ? parsed.saqueMinimo
          : DEFAULT_MARKETPLACE_CONFIG.saqueMinimo,
    };
  } catch {
    return DEFAULT_MARKETPLACE_CONFIG;
  }
}

export async function fetchAvaliacoesByMaterial(materialId: string): Promise<AvaliacaoItem[]> {
  try {
    const docs = await firestoreQuery(
      "avaliacoes",
      [{ field: "materialId", value: materialId }],
      100
    );
    return docs
      .map((d) => {
        const parsed = parseFirestoreDocument(d);
        return {
          id: String(parsed.id || ""),
          materialId: String(parsed.materialId || materialId),
          materialTipo: parsed.materialTipo === "curso" ? "curso" : "livro",
          usuarioId: String(parsed.usuarioId || ""),
          usuarioNome: String(parsed.usuarioNome || "Leitor Verificado"),
          nota: Number(parsed.nota) || 5,
          comentario: String(parsed.comentario || ""),
          criadoEm: String(parsed.criadoEm || ""),
        } as AvaliacaoItem;
      })
      .sort((a, b) => (b.criadoEm || "").localeCompare(a.criadoEm || ""));
  } catch {
    return [];
  }
}

