"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { addDoc, collection, doc, getDoc, updateDoc } from "firebase/firestore";
import { db } from "@/services/firebase";
import { getPlaylistVideos } from "@/services/youtube";
import { DEFAULT_MARKETPLACE_CONFIG } from "@/utils/authRoles";
import {
  AulaCurso,
  calcularComissao,
  CATEGORIAS_MARKETPLACE,
  extrairYoutubeId,
  extrairYoutubePlaylistId,
  ModuloCurso,
  StatusModeracao,
} from "@/utils/marketplace";
import { uploadFiles } from "@/utils/uploadthing";
import { useAuthProfile } from "@/utils/useAuthProfile";

function NovoCursoContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("editId");

  const { user, vendedorProfile } = useAuthProfile();

  const [titulo, setTitulo] = useState("");
  const [subtitulo, setSubtitulo] = useState("");
  const [categoria, setCategoria] = useState<string>(CATEGORIAS_MARKETPLACE[1]);
  const [nivel, setNivel] = useState("Iniciante");
  const [preco, setPreco] = useState(450);
  const [descricao, setDescricao] = useState("");
  const [capaUrl, setCapaUrl] = useState("");
  const [capaFile, setCapaFile] = useState<File | null>(null);
  const [playlistInput, setPlaylistInput] = useState("");
  const [importandoPlaylist, setImportandoPlaylist] = useState(false);

  const [modulos, setModulos] = useState<ModuloCurso[]>([
    {
      id: "mod-1",
      titulo: "Módulo 1: Introdução",
      aulas: [
        {
          id: "aula-1",
          titulo: "Aula 1: Boas-vindas e objectivos",
          youtubeId: "",
          duracao: "10 min",
          gratuita: true,
        },
      ],
    },
  ]);

  const [comissaoPct, setComissaoPct] = useState(DEFAULT_MARKETPLACE_CONFIG.comissaoPadrao);
  const [loadingEdit, setLoadingEdit] = useState(Boolean(editId));
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    Promise.all([
      getDoc(doc(db, "config", "marketplace")).catch(() => null),
      getDoc(doc(db, "vendedores_financeiro", user.uid)).catch(() => null),
    ]).then(([cfg, fin]) => {
      let pct = DEFAULT_MARKETPLACE_CONFIG.comissaoPadrao;
      if (cfg?.exists() && typeof cfg.data().comissaoPadrao === "number") {
        pct = cfg.data().comissaoPadrao;
      }
      if (fin?.exists() && typeof fin.data().comissaoPercentual === "number") {
        pct = fin.data().comissaoPercentual;
      }
      setComissaoPct(pct);
    });
  }, [user]);

  useEffect(() => {
    if (!editId || !user) return;
    let active = true;
    (async () => {
      try {
        const snap = await getDoc(doc(db, "cursos", editId));
        if (!active || !snap.exists()) return;
        const d = snap.data();
        if (d.vendedorId !== user.uid) {
          setErro("Sem permissão para editar este curso.");
          return;
        }
        setTitulo(String(d.titulo || ""));
        setSubtitulo(String(d.subtitulo || ""));
        setCategoria(String(d.categoria || CATEGORIAS_MARKETPLACE[1]));
        setNivel(String(d.nivel || "Iniciante"));
        setPreco(Number(d.preco) || 450);
        setDescricao(String(d.descricao || ""));
        setCapaUrl(String(d.capaUrl || ""));
        if (Array.isArray(d.modulos) && d.modulos.length > 0) {
          setModulos(d.modulos as ModuloCurso[]);
        }
      } catch (err) {
        console.error("Erro ao carregar curso para edição:", err);
      } finally {
        if (active) setLoadingEdit(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [editId, user]);

  const addModulo = () => {
    const idx = modulos.length + 1;
    setModulos([
      ...modulos,
      {
        id: `mod-${Date.now()}-${idx}`,
        titulo: `Módulo ${idx}: Novo Bloco`,
        aulas: [],
      },
    ]);
  };

  const removeModulo = (mIdx: number) => {
    setModulos(modulos.filter((_, i) => i !== mIdx));
  };

  const updateModuloTitulo = (mIdx: number, val: string) => {
    setModulos(
      modulos.map((m, i) => (i === mIdx ? { ...m, titulo: val } : m))
    );
  };

  const addAula = (mIdx: number) => {
    setModulos(
      modulos.map((m, i) => {
        if (i !== mIdx) return m;
        const nextNum = m.aulas.length + 1;
        return {
          ...m,
          aulas: [
            ...m.aulas,
            {
              id: `aula-${Date.now()}-${nextNum}`,
              titulo: `Aula ${nextNum}`,
              youtubeId: "",
              duracao: "12 min",
              gratuita: false,
            },
          ],
        };
      })
    );
  };

  const removeAula = (mIdx: number, aIdx: number) => {
    setModulos(
      modulos.map((m, i) =>
        i === mIdx ? { ...m, aulas: m.aulas.filter((_, j) => j !== aIdx) } : m
      )
    );
  };

  const updateAula = (mIdx: number, aIdx: number, patch: Partial<AulaCurso>) => {
    setModulos(
      modulos.map((m, i) => {
        if (i !== mIdx) return m;
        return {
          ...m,
          aulas: m.aulas.map((a, j) => (j === aIdx ? { ...a, ...patch } : a)),
        };
      })
    );
  };

  const handleImportarPlaylist = async () => {
    const pid = extrairYoutubePlaylistId(playlistInput);
    if (!pid) {
      setErro("Cole um link ou ID válido de playlist do YouTube (ex: ?list=PL...).");
      return;
    }
    setErro(null);
    setImportandoPlaylist(true);
    try {
      const videos = await getPlaylistVideos(pid);
      if (videos.length === 0) {
        setErro("Não foram encontrados vídeos públicos/não-listados nessa playlist.");
        return;
      }
      setModulos([
        {
          id: "mod-1",
          titulo: "Aulas Importadas da Playlist",
          aulas: videos.map((v: { id: string; titulo: string; youtubeId: string; duracao?: string }, idx: number) => ({
            id: v.id,
            titulo: v.titulo,
            youtubeId: v.youtubeId,
            duracao: v.duracao,
            gratuita: idx === 0,
          })),
        },
      ]);
      if (!capaUrl && videos[0]?.youtubeId) {
        setCapaUrl(`https://img.youtube.com/vi/${videos[0].youtubeId}/hqdefault.jpg`);
      }
    } catch {
      setErro("Erro ao importar playlist do YouTube.");
    } finally {
      setImportandoPlaylist(false);
    }
  };

  const handleSalvar = async (asDraft: boolean) => {
    setErro(null);
    if (!user || !vendedorProfile) return;
    if (!titulo.trim()) {
      setErro("Informe o título do curso.");
      return;
    }

    const sanitizedModulos: ModuloCurso[] = modulos
      .map((m) => ({
        id: m.id,
        titulo: m.titulo.trim() || "Módulo",
        aulas: m.aulas
          .map((a) => {
            const vid = extrairYoutubeId(a.youtubeId);
            if (!vid) return null;
            return {
              id: a.id || vid,
              titulo: a.titulo.trim() || "Aula",
              youtubeId: vid,
              duracao: a.duracao || "Vídeo",
              gratuita: Boolean(a.gratuita),
            };
          })
          .filter(Boolean) as AulaCurso[],
      }))
      .filter((m) => m.aulas.length > 0);

    if (sanitizedModulos.length === 0) {
      setErro("Adicione pelo menos 1 aula com link ou ID válido de vídeo do YouTube.");
      return;
    }

    setSalvando(true);
    try {
      let finalCapaUrl = capaUrl.trim();
      if (capaFile) {
        const res = await uploadFiles("imageUploader", { files: [capaFile] });
        finalCapaUrl = res[0]?.ufsUrl || res[0]?.url || finalCapaUrl;
      }
      if (!finalCapaUrl) {
        const firstVid = sanitizedModulos[0].aulas[0].youtubeId;
        finalCapaUrl = `https://img.youtube.com/vi/${firstVid}/hqdefault.jpg`;
      }

      const nowIso = new Date().toISOString();
      const statusModeracao: StatusModeracao = asDraft ? "rascunho" : "em_analise";

      const payload = {
        titulo: titulo.trim(),
        subtitulo: subtitulo.trim(),
        descricao: descricao.trim(),
        categoria,
        nivel,
        preco: Number(preco) || 150,
        capaUrl: finalCapaUrl,
        modulos: sanitizedModulos,
        vendedorId: user.uid,
        vendedorNome: vendedorProfile.nomeLoja,
        vendedorSlug: vendedorProfile.slug,
        atualizadoEm: nowIso,
      };

      if (editId) {
        const existingSnap = await getDoc(doc(db, "cursos", editId));
        const prevStatus = existingSnap.data()?.statusModeracao as StatusModeracao | undefined;
        const keepApproved = prevStatus === "aprovado" && !asDraft;

        await updateDoc(doc(db, "cursos", editId), {
          ...payload,
          statusModeracao: keepApproved ? "aprovado" : statusModeracao,
          ativo: keepApproved,
        });
      } else {
        await addDoc(collection(db, "cursos"), {
          ...payload,
          statusModeracao,
          ativo: false,
          vendasCount: 0,
          criadoEm: nowIso,
        });
      }

      router.push("/vendedor/cursos");
    } catch (err) {
      console.error("Erro ao guardar curso:", err);
      setErro("Não foi possível guardar o curso. Verifique os dados e tente novamente.");
    } finally {
      setSalvando(false);
    }
  };

  if (loadingEdit) {
    return <p style={{ color: "#9baab8" }}>A carregar estrutura do curso...</p>;
  }

  const split = calcularComissao(Number(preco) || 0, comissaoPct);

  return (
    <div style={{ maxWidth: "860px", display: "flex", flexDirection: "column", gap: "20px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
        <div>
          <h1 style={{ color: "#f0f4f8", fontSize: "20px", fontWeight: 700, margin: "0 0 4px 0" }}>
            {editId ? "Editar Curso & Vídeo-Aulas" : "Criar Novo Curso em Vídeo"}
          </h1>
          <p style={{ color: "#9baab8", fontSize: "13px", margin: 0 }}>
            Publique aulas usando links do YouTube (Recomendado: vídeos em modo &ldquo;Não Listado&rdquo;).
          </p>
        </div>
        <Link href="/vendedor/cursos" style={{ color: "#c9a84c", fontSize: "13px", fontWeight: 600, textDecoration: "none" }}>
          ← Voltar
        </Link>
      </div>

      {erro && (
        <div
          style={{
            padding: "12px 16px",
            borderRadius: "10px",
            background: "rgba(239,68,68,0.12)",
            border: "1px solid rgba(239,68,68,0.35)",
            color: "#fca5a5",
            fontSize: "13px",
          }}
        >
          {erro}
        </div>
      )}

      {/* Dados Principais */}
      <div
        style={{
          background: "#0d1320",
          border: "1px solid rgba(255,255,255,0.09)",
          borderRadius: "18px",
          padding: "22px",
          display: "flex",
          flexDirection: "column",
          gap: "14px",
          boxShadow: "0 4px 12px rgba(0, 0, 0, 0.35)",
        }}
      >
        <div>
          <label style={{ display: "block", fontSize: "12px", color: "#9baab8", fontWeight: 600, marginBottom: "5px" }}>
            Título do Curso *
          </label>
          <input
            type="text"
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            placeholder="Ex: Marketing Digital e Vendas pelo WhatsApp"
            style={{
              width: "100%",
              padding: "11px 13px",
              borderRadius: "10px",
              background: "#080c14",
              border: "1px solid rgba(255,255,255,0.14)",
              color: "#f0f4f8",
            }}
          />
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "12px" }}>
          <div>
            <label style={{ display: "block", fontSize: "12px", color: "#9baab8", fontWeight: 600, marginBottom: "5px" }}>
              Categoria
            </label>
            <select
              value={categoria}
              onChange={(e) => setCategoria(e.target.value)}
              style={{
                width: "100%",
                padding: "11px 12px",
                borderRadius: "10px",
                background: "#080c14",
                border: "1px solid rgba(255,255,255,0.14)",
                color: "#f0f4f8",
              }}
            >
              {CATEGORIAS_MARKETPLACE.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label style={{ display: "block", fontSize: "12px", color: "#9baab8", fontWeight: 600, marginBottom: "5px" }}>
              Nível
            </label>
            <select
              value={nivel}
              onChange={(e) => setNivel(e.target.value)}
              style={{
                width: "100%",
                padding: "11px 12px",
                borderRadius: "10px",
                background: "#080c14",
                border: "1px solid rgba(255,255,255,0.14)",
                color: "#f0f4f8",
              }}
            >
              <option value="Iniciante">Iniciante</option>
              <option value="Intermédio">Intermédio</option>
              <option value="Avançado">Avançado</option>
            </select>
          </div>
          <div>
            <label style={{ display: "block", fontSize: "12px", color: "#9baab8", fontWeight: 600, marginBottom: "5px" }}>
              Preço (MT) *
            </label>
            <input
              type="number"
              min={25}
              value={preco}
              onChange={(e) => setPreco(Number(e.target.value))}
              style={{
                width: "100%",
                padding: "11px 12px",
                borderRadius: "10px",
                background: "#080c14",
                border: "1px solid rgba(255,255,255,0.14)",
                color: "#f0f4f8",
              }}
            />
          </div>
        </div>

        <div
          style={{
            padding: "10px 14px",
            borderRadius: "10px",
            background: "rgba(201,168,76,0.15)",
            border: "1px solid rgba(201,168,76,0.3)",
            display: "flex",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "8px",
            fontSize: "12.5px",
          }}
        >
          <span style={{ color: "#f0d080" }}>Comissão ({comissaoPct}%): {split.valorPlataforma.toFixed(2)} MT</span>
          <strong style={{ color: "#f0d080" }}>Você ganha líquido por aluno: {split.valorLiquidoVendedor.toFixed(2)} MT</strong>
        </div>

        <div>
          <label style={{ display: "block", fontSize: "12px", color: "#9baab8", fontWeight: 600, marginBottom: "5px" }}>
            Descrição do Curso
          </label>
          <textarea
            rows={3}
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            placeholder="Descreva o que os alunos vão dominar ao concluir as aulas..."
            style={{
              width: "100%",
              padding: "11px 13px",
              borderRadius: "10px",
              background: "#080c14",
              border: "1px solid rgba(255,255,255,0.14)",
              color: "#f0f4f8",
            }}
          />
        </div>

        <div>
          <label style={{ display: "block", fontSize: "12px", color: "#9baab8", fontWeight: 600, marginBottom: "5px" }}>
            Imagem de Capa Personalizada (opcional — caso não envie, usa a miniatura da 1ª aula)
          </label>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => setCapaFile(e.target.files?.[0] || null)}
            style={{ color: "#9baab8", fontSize: "12px" }}
          />
        </div>
      </div>

      {/* Importação rápida de Playlist do YouTube */}
      <div
        style={{
          background: "#0d1320",
          border: "1px solid rgba(201,168,76,0.3)",
          borderRadius: "16px",
          padding: "18px",
          display: "flex",
          gap: "10px",
          alignItems: "center",
          flexWrap: "wrap",
        }}
      >
        <input
          type="text"
          value={playlistInput}
          onChange={(e) => setPlaylistInput(e.target.value)}
          placeholder="Opcional: Cole o link de uma Playlist do YouTube para importar todas as aulas de uma vez"
          style={{
            flex: "1 1 280px",
            padding: "10px 12px",
            borderRadius: "10px",
            background: "#080c14",
            border: "1px solid rgba(255,255,255,0.14)",
            color: "#f0f4f8",
            fontSize: "13px",
          }}
        />
        <button
          type="button"
          disabled={importandoPlaylist}
          onClick={handleImportarPlaylist}
          style={{
            padding: "10px 16px",
            borderRadius: "10px",
            background: "rgba(201,168,76,0.15)",
            border: "1px solid rgba(201,168,76,0.3)",
            color: "#f0d080",
            fontWeight: 700,
            fontSize: "12.5px",
            cursor: "pointer",
          }}
        >
          {importandoPlaylist ? "Importando..." : "Importar Playlist"}
        </button>
      </div>

      {/* Módulos e Aulas */}
      <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h2 style={{ color: "#f0f4f8", fontSize: "17px", margin: 0 }}>
            Módulos e Vídeo-Aulas ({modulos.length})
          </h2>
          <button
            type="button"
            onClick={addModulo}
            style={{
              padding: "8px 14px",
              borderRadius: "10px",
              background: "rgba(201,168,76,0.15)",
              border: "1px solid rgba(201,168,76,0.3)",
              color: "#f0d080",
              fontWeight: 700,
              fontSize: "12.5px",
              cursor: "pointer",
            }}
          >
            + Adicionar Módulo
          </button>
        </div>

        {modulos.map((mod, mIdx) => (
          <div
            key={mod.id}
            style={{
              background: "#0d1320",
              border: "1px solid rgba(255,255,255,0.09)",
              borderRadius: "16px",
              padding: "18px",
              display: "flex",
              flexDirection: "column",
              gap: "12px",
            }}
          >
            <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
              <input
                type="text"
                value={mod.titulo}
                onChange={(e) => updateModuloTitulo(mIdx, e.target.value)}
                placeholder="Nome do módulo"
                style={{
                  flex: 1,
                  padding: "9px 12px",
                  borderRadius: "8px",
                  background: "#080c14",
                  border: "1px solid rgba(255,255,255,0.14)",
                  color: "#f0f4f8",
                  fontWeight: 700,
                }}
              />
              <button
                type="button"
                onClick={() => addAula(mIdx)}
                style={{
                  padding: "9px 12px",
                  borderRadius: "8px",
                  background: "rgba(201,168,76,0.15)",
                  color: "#f0d080",
                  border: "none",
                  fontSize: "12px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                + Aula
              </button>
              {modulos.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeModulo(mIdx)}
                  style={{
                    padding: "9px 10px",
                    borderRadius: "8px",
                    background: "rgba(239,68,68,0.15)",
                    color: "#fca5a5",
                    border: "none",
                    fontSize: "12px",
                    cursor: "pointer",
                  }}
                >
                  Remover
                </button>
              )}
            </div>

            {mod.aulas.map((aula, aIdx) => (
              <div
                key={aula.id}
                style={{
                  padding: "12px",
                  borderRadius: "10px",
                  background: "#080c14",
                  border: "1px solid rgba(255,255,255,0.09)",
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
                  gap: "8px",
                  alignItems: "center",
                }}
              >
                <input
                  type="text"
                  value={aula.titulo}
                  onChange={(e) => updateAula(mIdx, aIdx, { titulo: e.target.value })}
                  placeholder="Título da aula"
                  style={{
                    padding: "8px 10px",
                    borderRadius: "8px",
                    background: "#0d1320",
                    border: "1px solid rgba(255,255,255,0.14)",
                    color: "#f0f4f8",
                    fontSize: "12.5px",
                  }}
                />
                <input
                  type="text"
                  value={aula.youtubeId}
                  onChange={(e) => updateAula(mIdx, aIdx, { youtubeId: e.target.value })}
                  placeholder="Link ou ID do YouTube"
                  style={{
                    padding: "8px 10px",
                    borderRadius: "8px",
                    background: "#0d1320",
                    border: "1px solid rgba(255,255,255,0.14)",
                    color: "#f0f4f8",
                    fontSize: "12.5px",
                  }}
                />
                <div style={{ display: "flex", alignItems: "center", gap: "8px", justifyContent: "space-between" }}>
                  <label style={{ display: "flex", alignItems: "center", gap: "6px", color: "#9baab8", fontSize: "12px", cursor: "pointer" }}>
                    <input
                      type="checkbox"
                      checked={Boolean(aula.gratuita)}
                      onChange={(e) => updateAula(mIdx, aIdx, { gratuita: e.target.checked })}
                    />
                    Prévia Grátis
                  </label>
                  <button
                    type="button"
                    onClick={() => removeAula(mIdx, aIdx)}
                    style={{
                      background: "none",
                      border: "none",
                      color: "#fca5a5",
                      fontSize: "12px",
                      cursor: "pointer",
                    }}
                  >
                    ✕
                  </button>
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>

      {/* Botões finais */}
      <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
        <button
          type="button"
          disabled={salvando}
          onClick={() => handleSalvar(false)}
          style={{
            flex: "1 1 220px",
            padding: "14px 20px",
            borderRadius: "12px",
            background: "#c9a84c",
            color: "#0a0d14",
            fontWeight: 700,
            fontSize: "14px",
            border: "none",
            cursor: "pointer",
          }}
        >
          {salvando ? "A guardar..." : editId ? "Guardar Alterações" : "Enviar para Moderação e Publicar"}
        </button>
        <button
          type="button"
          disabled={salvando}
          onClick={() => handleSalvar(true)}
          style={{
            padding: "14px 18px",
            borderRadius: "12px",
            background: "#0d1320",
            border: "1px solid rgba(255,255,255,0.14)",
            color: "#f0f4f8",
            fontWeight: 600,
            fontSize: "13px",
            cursor: "pointer",
          }}
        >
          Guardar Rascunho
        </button>
      </div>
    </div>
  );
}

export default function VendedorNovoCursoPage() {
  return (
    <Suspense fallback={<div style={{ color: "#9baab8" }}>A carregar editor...</div>}>
      <NovoCursoContent />
    </Suspense>
  );
}
