const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

function loadEnv() {
  const envPath = path.join(process.cwd(), ".env.local");
  const raw = fs.readFileSync(envPath, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const m = line.match(/^\s*([^#=\s]+)\s*=\s*(.*)\s*$/);
    if (!m) continue;
    let val = m[2].trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[m[1]]) process.env[m[1]] = val;
  }
}

loadEnv();

const LIB_DIR = "C:/Users/pc/AppData/Local/npm-cache/_npx/7750544ccf494d8b/node_modules/firebase-tools/lib";
const PROJECT_ID = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "carla-v5";

async function getAccessToken() {
  const auth = require(`${LIB_DIR}/auth`);
  const account = auth.getGlobalDefaultAccount() || auth.getAllAccounts()[0];
  if (!account) {
    throw new Error("Nenhuma conta autenticada encontrada em firebase-tools.");
  }
  const tokenObj = await auth.getAccessToken(
    account.tokens.refresh_token,
    (account.tokens.scope || "").split(" ")
  );
  return tokenObj.access_token;
}

async function deployRules() {
  const rulesText = fs.readFileSync(path.join(process.cwd(), "firestore.rules"), "utf8");
  const token = await getAccessToken();

  // 1. Validate & create ruleset
  const createRes = await fetch(
    `https://firebaserules.googleapis.com/v1/projects/${PROJECT_ID}/rulesets`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        source: {
          files: [{ name: "firestore.rules", content: rulesText }],
        },
      }),
    }
  );
  const createData = await createRes.json();
  if (!createRes.ok) {
    throw new Error("Erro ao validar/criar ruleset: " + JSON.stringify(createData));
  }
  console.log("Ruleset criado:", createData.name);

  // 2. Release to cloud.firestore
  const releaseName = `projects/${PROJECT_ID}/releases/cloud.firestore`;
  const patchRes = await fetch(
    `https://firebaserules.googleapis.com/v1/${releaseName}`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        release: {
          name: releaseName,
          rulesetName: createData.name,
        },
      }),
    }
  );
  const patchData = await patchRes.json();
  if (!patchRes.ok) {
    throw new Error("Erro ao publicar release cloud.firestore: " + JSON.stringify(patchData));
  }
  console.log("Firestore Rules publicadas com sucesso em", patchData.name);
}

function toFirestoreValue(val) {
  if (val === null || val === undefined) return { nullValue: null };
  if (typeof val === "boolean") return { booleanValue: val };
  if (typeof val === "number") {
    return Number.isInteger(val) ? { integerValue: String(val) } : { doubleValue: val };
  }
  if (typeof val === "string") return { stringValue: val };
  if (Array.isArray(val)) {
    return { arrayValue: { values: val.map((item) => toFirestoreValue(item)) } };
  }
  if (typeof val === "object") {
    const fields = {};
    for (const [k, v] of Object.entries(val)) {
      if (v !== undefined) fields[k] = toFirestoreValue(v);
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(val) };
}

function toFirestoreFields(obj) {
  const fields = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) fields[k] = toFirestoreValue(v);
  }
  return fields;
}

async function fetchYouTubePlaylistAulas(playlistId, fallbackVideoId) {
  const apiKey = process.env.NEXT_PUBLIC_YOUTUBE_API_KEY;
  if (!apiKey) {
    return [
      {
        id: fallbackVideoId,
        titulo: "Aula 1 — Introdução",
        youtubeId: fallbackVideoId,
        duracao: "",
        gratuita: true,
      },
    ];
  }

  try {
    const res = await fetch(
      `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&maxResults=50&playlistId=${playlistId}&key=${apiKey}`
    );
    const data = await res.json();
    if (!res.ok || !Array.isArray(data.items) || data.items.length === 0) {
      throw new Error("Playlist vazia ou erro YouTube");
    }

    const aulas = [];
    for (let i = 0; i < data.items.length; i++) {
      const snip = data.items[i].snippet;
      const vid = snip?.resourceId?.videoId;
      const title = snip?.title;
      if (!vid || title === "Private video" || title === "Deleted video") continue;
      aulas.push({
        id: vid,
        titulo: title || `Aula ${i + 1}`,
        youtubeId: vid,
        duracao: "",
        gratuita: aulas.length === 0,
      });
    }
    return aulas.length > 0
      ? aulas
      : [
          {
            id: fallbackVideoId,
            titulo: "Aula 1 — Introdução",
            youtubeId: fallbackVideoId,
            duracao: "",
            gratuita: true,
          },
        ];
  } catch (err) {
    console.warn("Fallback YouTube playlist:", playlistId, err.message);
    return [
      {
        id: fallbackVideoId,
        titulo: "Aula 1 — Introdução",
        youtubeId: fallbackVideoId,
        duracao: "",
        gratuita: true,
      },
    ];
  }
}

async function firestorePatchDoc(token, collectionName, docId, obj) {
  const url = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/${collectionName}/${encodeURIComponent(docId)}`;
  const res = await fetch(url, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ fields: toFirestoreFields(obj) }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`PATCH ${collectionName}/${docId} falhou (${res.status}): ${text}`);
  }
}

async function firestoreUpdateFields(token, docName, fieldsObj) {
  const fieldPaths = Object.keys(fieldsObj);
  const qs = fieldPaths.map((p) => `updateMask.fieldPaths=${encodeURIComponent(p)}`).join("&");
  const url = `https://firestore.googleapis.com/v1/${docName}?${qs}`;
  const res = await fetch(url, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ fields: toFirestoreFields(fieldsObj) }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Update ${docName} falhou (${res.status}): ${text}`);
  }
}

async function runMigration() {
  const token = await getAccessToken();
  const nowIso = new Date().toISOString();

  // 1. config/marketplace
  await firestorePatchDoc(token, "config", "marketplace", {
    comissaoPadrao: 20,
    aprovacaoAutomaticaVendedor: false,
    garantiaDias: 3,
    saqueMinimo: 250,
    atualizadoEm: nowIso,
  });
  console.log("config/marketplace gravado.");

  // 2. vendedores/sabedoria-oficial
  await firestorePatchDoc(token, "vendedores", "sabedoria-oficial", {
    usuarioId: "sabedoria-oficial",
    nomeLoja: "Sabedoria Digital",
    slug: "sabedoria-digital",
    bio: "Curadoria oficial da Sabedoria Digital: livros digitais, guias práticos e formações em vídeo para desenvolvimento pessoal e negócios em Moçambique.",
    especialidade: "Educação Digital, Negócios & Desenvolvimento Pessoal",
    cidade: "Maputo, Moçambique",
    status: "ativo",
    criadoEm: "2026-01-01T00:00:00.000Z",
    atualizadoEm: nowIso,
  });
  console.log("vendedores/sabedoria-oficial gravado.");

  // 3. Migrar os 2 cursos existentes mantendo os mesmos IDs
  const [forexAulas, dropshipAulas] = await Promise.all([
    fetchYouTubePlaylistAulas("PLuAV1DdzdhUZuNioOkcUsCy_vP1PQaRfH", "d3f6dgIAInI"),
    fetchYouTubePlaylistAulas("PLnZYFysZKTEw3rpytHVDTo5ph-DbfjjBS", "o05s1jny60A"),
  ]);

  await firestorePatchDoc(token, "cursos", "PLuAV1DdzdhUZuNioOkcUsCy_vP1PQaRfH", {
    titulo: "Curso de FOREX 2026 - Do Zero para Iniciantes",
    subtitulo: "Análise técnica, gestão de risco e operacional completo para iniciantes e intermédios.",
    descricao: "Formação prática do zero sobre o mercado cambial FOREX: estrutura de mercado, zonas de liquidez, gestão de risco profissional e psicologia operacional.",
    categoria: "Trading & Investimentos",
    preco: 950,
    nivel: "Iniciante ao Intermédio",
    capaUrl: "https://img.youtube.com/vi/d3f6dgIAInI/hqdefault.jpg",
    youtubePlaylistId: "PLuAV1DdzdhUZuNioOkcUsCy_vP1PQaRfH",
    modulos: [
      {
        id: "mod-1",
        titulo: "Aulas do Curso de FOREX 2026",
        aulas: forexAulas,
      },
    ],
    vendedorId: "sabedoria-oficial",
    vendedorNome: "Sabedoria Digital",
    vendedorSlug: "sabedoria-digital",
    statusModeracao: "aprovado",
    ativo: true,
    criadoEm: "2026-02-01T00:00:00.000Z",
    atualizadoEm: nowIso,
  });

  await firestorePatchDoc(token, "cursos", "PLnZYFysZKTEw3rpytHVDTo5ph-DbfjjBS", {
    titulo: "Curso de Dropshipping Nacional em Moçambique",
    subtitulo: "Monte a sua operação de vendas online em Moçambique sem precisar de stock inicial.",
    descricao: "Aprenda a encontrar fornecedores locais fiáveis, estruturar páginas de alta conversão, gerir entregas em Moçambique e receber via M-Pesa e e-Mola.",
    categoria: "E-commerce & Negócios",
    preco: 950,
    nivel: "Do Zero à Primeira Venda",
    capaUrl: "https://img.youtube.com/vi/o05s1jny60A/hqdefault.jpg",
    youtubePlaylistId: "PLnZYFysZKTEw3rpytHVDTo5ph-DbfjjBS",
    modulos: [
      {
        id: "mod-1",
        titulo: "Aulas de Dropshipping Nacional",
        aulas: dropshipAulas,
      },
    ],
    vendedorId: "sabedoria-oficial",
    vendedorNome: "Sabedoria Digital",
    vendedorSlug: "sabedoria-digital",
    statusModeracao: "aprovado",
    ativo: true,
    criadoEm: "2026-02-15T00:00:00.000Z",
    atualizadoEm: nowIso,
  });
  console.log(`2 cursos migrados (FOREX: ${forexAulas.length} aulas, Dropshipping: ${dropshipAulas.length} aulas).`);

  // 4. Atualizar todos os livros sem statusModeracao / vendedorId
  let pageToken = "";
  let updatedCount = 0;
  do {
    const qs = new URLSearchParams({ pageSize: "200" });
    if (pageToken) qs.set("pageToken", pageToken);
    const listRes = await fetch(
      `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/livros?${qs.toString()}`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    const listData = await listRes.json();
    for (const d of listData.documents || []) {
      const f = d.fields || {};
      const patch = {};
      if (!f.vendedorId) patch.vendedorId = "sabedoria-oficial";
      if (!f.vendedorNome) patch.vendedorNome = "Sabedoria Digital";
      if (!f.vendedorSlug) patch.vendedorSlug = "sabedoria-digital";
      if (!f.statusModeracao) patch.statusModeracao = "aprovado";
      if (!f.ativo) patch.ativo = true;
      if (Object.keys(patch).length > 0) {
        await firestoreUpdateFields(token, d.name, patch);
        updatedCount++;
      }
    }
    pageToken = listData.nextPageToken || "";
  } while (pageToken);

  console.log(`Livros atualizados para marketplace: ${updatedCount}`);
}

async function main() {
  await deployRules();
  await runMigration();
  console.log("SUCESSO TOTAL na migração e deploy das regras.");
}

main().catch((err) => {
  console.error("ERRO:", err);
  process.exit(1);
});
