"use client";

import Link from "next/link";
import Image from "next/image";
import { useState, use, useEffect } from "react";
import Header from "@/components/Header";
import VideoPlayer from "@/components/VideoPlayer";
import { onAuthStateChanged, User } from "firebase/auth";
import { collection, doc, getDoc, query, where, getDocs } from "firebase/firestore";
import { auth, db } from "@/services/firebase";
import { isAdminEmail } from "@/utils/authRoles";
import { getPlaylistVideos } from "@/services/youtube";

interface AulaPlayerItem {
  id: string;
  titulo: string;
  duracao: string;
  youtubeId: string;
  descricao?: string;
  gratuita?: boolean;
}

interface ModuloPlayerItem {
  id: string;
  titulo: string;
  aulas: AulaPlayerItem[];
}

interface CursoPlayerData {
  id: string;
  titulo: string;
  preco: number;
  vendedorId?: string;
  youtubePlaylistId?: string;
  modulos: ModuloPlayerItem[];
}

// Base de dados das Playlists reais
const cursosDB: Record<string, CursoPlayerData> = {
  "PLuAV1DdzdhUZuNioOkcUsCy_vP1PQaRfH": {
    id: "PLuAV1DdzdhUZuNioOkcUsCy_vP1PQaRfH",
    titulo: "Curso de FOREX 2026 - Do Zero para Iniciantes",
    preco: 950,
    modulos: [
      {
        id: "m1",
        titulo: "Lista de Reprodução",
        aulas: [
          { id: "d3f6dgIAInI", titulo: "Forex para Iniciantes: A Estratégia que Funciona de Verdade", duracao: "Vídeo", youtubeId: "d3f6dgIAInI" },
          { id: "0atYMBvHQA4", titulo: "CHOCH e BOS Explicados: Nunca Mais Entre Contra a Tendência", duracao: "Vídeo", youtubeId: "0atYMBvHQA4" },
        ],
      }
    ],
  },
  "PLnZYFysZKTEw3rpytHVDTo5ph-DbfjjBS": {
    id: "PLnZYFysZKTEw3rpytHVDTo5ph-DbfjjBS",
    titulo: "Curso de Dropshipping Nacional em Moçambique",
    preco: 950,
    modulos: [
      {
        id: "m1",
        titulo: "Lista de Reprodução",
        aulas: [
          { id: "o05s1jny60A", titulo: "COMO GANHAR DINHEIRO NA INTERNET EM MOÇAMBIQUE", duracao: "Vídeo", youtubeId: "o05s1jny60A" },
          { id: "2hqGZt7wjLw", titulo: "2 - Plataforma de Dropshipping", duracao: "Vídeo", youtubeId: "2hqGZt7wjLw" },
        ],
      }
    ],
  }
};

export default function AulaPage({ params }: { params: Promise<{ id: string; aulaId: string }> }) {
  const resolvedParams = use(params);
  const { id, aulaId } = resolvedParams;

  const [user, setUser] = useState<User | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [loadingCurso, setLoadingCurso] = useState(true);
  const [temAcesso, setTemAcesso] = useState(false);
  const [cursoAtual, setCursoAtual] = useState<CursoPlayerData>(cursosDB[id] || Object.values(cursosDB)[0]);
  const [sidebarAberto, setSidebarAberto] = useState(true);

  // 1. Carregar definição do curso no Firestore (suporta cursos de vendedores e cursos migrados)
  useEffect(() => {
    let ativo = true;
    (async () => {
      try {
        const snap = await getDoc(doc(db, "cursos", id)).catch(() => null);
        if (ativo && snap?.exists()) {
          const data = snap.data();
          const mods = Array.isArray(data.modulos) ? data.modulos : [];
          if (mods.length > 0) {
            setCursoAtual({
              id: snap.id,
              titulo: String(data.titulo || "Curso Online"),
              preco: Number(data.preco) || 0,
              vendedorId: String(data.vendedorId || "sabedoria-oficial"),
              youtubePlaylistId: data.youtubePlaylistId ? String(data.youtubePlaylistId) : undefined,
              modulos: mods,
            });
          }
        }
      } catch {
        // mantem fallback cursosDB
      } finally {
        if (ativo) setLoadingCurso(false);
      }
    })();
    return () => {
      ativo = false;
    };
  }, [id]);

  // 2. Verificar autenticação e posse
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);

      if (!currentUser) {
        setLoadingAuth(false);
        setTemAcesso(false);
        return;
      }

      if (isAdminEmail(currentUser.email)) {
        setTemAcesso(true);
        setLoadingAuth(false);
        return;
      }

      try {
        if (cursoAtual?.vendedorId && cursoAtual.vendedorId === currentUser.uid) {
          setTemAcesso(true);
          setLoadingAuth(false);
          return;
        }

        const comprasQuery = query(
          collection(db, "compras"),
          where("usuarioId", "==", currentUser.uid),
          where("materialId", "==", id)
        );
        const comprasSnap = await getDocs(comprasQuery);

        if (!comprasSnap.empty) {
          setTemAcesso(true);
        } else {
          const vendasQuery = query(
            collection(db, "vendas"),
            where("usuarioId", "==", currentUser.uid),
            where("materialId", "==", id),
            where("status", "==", "aprovado")
          );
          const vendasSnap = await getDocs(vendasQuery);
          setTemAcesso(!vendasSnap.empty);
        }
      } catch (err) {
        console.error("Erro ao verificar acesso:", err);
        setTemAcesso(false);
      } finally {
        setLoadingAuth(false);
      }
    });
    return () => unsub();
  }, [id, cursoAtual?.vendedorId]);

  // 3. Carregar lista de vídeos da playlist apenas para playlists YouTube legadas se precisar
  useEffect(() => {
    if (!temAcesso) return;
    const playlistId = cursoAtual?.youtubePlaylistId || (cursosDB[id] ? id : null);
    if (!playlistId) return;

    let isMounted = true;
    getPlaylistVideos(playlistId).then((videos) => {
      if (isMounted && videos.length > 0) {
        setCursoAtual((prev: CursoPlayerData) => {
          const totalAulas = (prev?.modulos || []).reduce(
            (acc: number, m: ModuloPlayerItem) => acc + (m.aulas?.length || 0),
            0
          );
          if (totalAulas > 2) return prev;
          return {
            ...prev,
            modulos: [
              {
                id: "m1",
                titulo: "Lista de Reprodução",
                aulas: videos,
              },
            ],
          };
        });
      }
    });
    return () => {
      isMounted = false;
    };
  }, [id, temAcesso, cursoAtual?.youtubePlaylistId]);

  // Encontrar os dados da aula atual
  let aulaAtual: AulaPlayerItem = cursoAtual?.modulos?.[0]?.aulas?.[0] || {
    id: aulaId,
    titulo: "Aula do Curso",
    duracao: "Vídeo",
    youtubeId: aulaId,
    gratuita: false,
  };
  let moduloAtualTitulo = cursoAtual?.modulos?.[0]?.titulo || "Aulas";

  (cursoAtual?.modulos || []).forEach((modulo: ModuloPlayerItem) => {
    (modulo.aulas || []).forEach((aula: AulaPlayerItem) => {
      if (aula.id === aulaId) {
        aulaAtual = aula;
        moduloAtualTitulo = modulo.titulo;
      }
    });
  });

  const podeAssistir = temAcesso || Boolean(aulaAtual?.gratuita);

  // ====== ESTADO: Carregando verificação de acesso ======
  if (loadingAuth || loadingCurso) {
    return (
      <>
        <Header />
        <div style={{ minHeight: "100vh", background: "#080c14", display: "flex", alignItems: "center", justifyContent: "center", marginTop: "72px" }}>
          <div style={{ textAlign: "center", color: "#9baab8" }}>
            <div style={{ width: "36px", height: "36px", border: "3px solid #c9a84c", borderTopColor: "transparent", borderRadius: "50%", animation: "spin 0.8s linear infinite", margin: "0 auto 16px" }} />
            <p style={{ fontSize: "0.9rem" }}>A verificar o seu acesso...</p>
          </div>
          <style jsx>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </div>
      </>
    );
  }

  // ====== ESTADO: Não tem acesso e não é aula gratuita ======
  if (!podeAssistir) {
    const cursoInfo = cursoAtual || cursosDB[id] || { titulo: "Curso Completo", preco: 950 };
    return (
      <>
        <Header />
        <div style={{ minHeight: "100vh", background: "#080c14", display: "flex", alignItems: "center", justifyContent: "center", padding: "20px", marginTop: "72px" }}>
          <div style={{
            maxWidth: "480px",
            width: "100%",
            background: "#0d1320",
            border: "1px solid rgba(255,255,255,0.09)",
            borderRadius: "20px",
            padding: "40px 32px",
            textAlign: "center",
            boxShadow: "0 12px 32px rgba(0, 0, 0, 0.35)",
          }}>
            <div style={{
              width: "72px", height: "72px",
              background: "rgba(201,168,76,0.15)",
              border: "1px solid rgba(201,168,76,0.3)",
              borderRadius: "50%",
              display: "flex", alignItems: "center", justifyContent: "center",
              margin: "0 auto 20px",
              fontSize: "2rem"
            }}>
              🔒
            </div>

            <h2 style={{ color: "#f0f4f8", fontSize: "1.35rem", fontWeight: 700, marginBottom: "10px" }}>
              Conteúdo Exclusivo para Alunos
            </h2>
            <p style={{ color: "#9baab8", fontSize: "0.9rem", lineHeight: 1.6, marginBottom: "28px" }}>
              Para assistir a esta vídeo-aula e ter acesso ao curso completo{" "}
              <strong style={{ color: "#f0f4f8" }}>&ldquo;{cursoInfo.titulo}&rdquo;</strong>,
              você precisa adquirir o acesso.
            </p>

            <Link
              href={`/checkout?cursoId=${id}`}
              style={{
                display: "block",
                width: "100%",
                padding: "14px 20px",
                background: "#c9a84c",
                color: "#0a0d14",
                fontWeight: 700,
                fontSize: "1rem",
                borderRadius: "12px",
                textDecoration: "none",
                textAlign: "center",
                marginBottom: "12px",
              }}
            >
              🎓 Desbloquear Curso Completo ({cursoInfo.preco} MT)
            </Link>

            {!user && (
              <Link
                href={`/entrar?redirect=/cursos/${id}/aula/${aulaId}`}
                style={{
                  display: "block",
                  width: "100%",
                  padding: "12px 20px",
                  background: "#080c14",
                  border: "1px solid rgba(255,255,255,0.14)",
                  color: "#f0f4f8",
                  fontWeight: 600,
                  fontSize: "0.9rem",
                  borderRadius: "12px",
                  textDecoration: "none",
                  textAlign: "center",
                  marginBottom: "16px",
                }}
              >
                Já tenho conta — Entrar
              </Link>
            )}

            <Link
              href="/cursos"
              style={{ fontSize: "0.84rem", color: "#c9a84c", fontWeight: 600, textDecoration: "none" }}
            >
              ← Ver todos os cursos
            </Link>

            <div style={{ marginTop: "24px", paddingTop: "20px", borderTop: "1px solid rgba(255,255,255,0.07)", display: "flex", flexDirection: "column", gap: "8px", textAlign: "left" }}>
              {[
                "✅ Acesso imediato a todas as vídeo-aulas",
                "✅ Conteúdo atualizado regularmente",
                "✅ Acesso vitalício na sua área de estudante",
                "✅ Pagamento seguro via M-Pesa e e-Mola",
              ].map((b) => (
                <p key={b} style={{ color: "#9baab8", fontSize: "0.83rem", margin: 0 }}>{b}</p>
              ))}
            </div>
          </div>
        </div>
      </>
    );
  }

  // ====== ESTADO: Tem acesso — exibir o player normalmente ======
  return (
    <>
      <Header />
      <div className="aula-layout-wrapper">
        
        {/* Main Content Area (Vídeo) */}
        <main className="aula-main-content">
          <div style={{ width: "100%", maxWidth: "1000px" }}>
            <div style={{ marginBottom: "16px", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "12px" }}>
              <h1 className="aula-title" style={{ color: "#f0f4f8", fontSize: "1.55rem", fontWeight: 700, margin: 0, lineHeight: 1.3 }}>
                {aulaAtual.titulo}
              </h1>
              <button
                onClick={() => setSidebarAberto(!sidebarAberto)}
                style={{
                  background: "rgba(201,168,76,0.15)",
                  border: "1px solid rgba(201,168,76,0.3)",
                  color: "#f0d080",
                  padding: "8px 16px",
                  borderRadius: "10px",
                  cursor: "pointer",
                  fontWeight: 700,
                  fontSize: "0.85rem",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <span>{sidebarAberto ? "📋 Ocultar Aulas" : "📋 Ver Todas as Aulas"}</span>
              </button>
            </div>
            
            <p style={{ color: "#c9a84c", fontSize: "0.9rem", marginBottom: "18px", fontWeight: 700 }}>
              {moduloAtualTitulo}
            </p>

            {/* Player de Vídeo (Moldura escura só em volta do iframe) */}
            <div id="video-player-section" style={{ width: "100%", borderRadius: "14px", overflow: "hidden", background: "#0F172A", boxShadow: "0 12px 32px rgba(22,34,24,0.12)" }}>
              <VideoPlayer youtubeId={aulaAtual.youtubeId} title={aulaAtual.titulo} />
            </div>
            
            <div
              style={{
                marginTop: "22px",
                padding: "20px",
                background: "#0d1320",
                borderRadius: "14px",
                border: "1px solid rgba(255,255,255,0.09)"
              }}
            >
              <h3 style={{ color: "#f0f4f8", marginBottom: "8px", fontSize: "1.05rem" }}>Materiais e Detalhes da Aula</h3>
              <p style={{ color: "#9baab8", fontSize: "0.88rem", lineHeight: 1.6, margin: 0 }}>
                Os recursos adicionais, PDFs e apontamentos desta aula encontram-se disponíveis na sua área de estudante.
                Aproveite o conteúdo e avance para a próxima aula na lista.
              </p>
            </div>
          </div>
        </main>

        {/* Sidebar com lista de aulas */}
        {sidebarAberto && (
          <aside className="aula-sidebar-content">
            <div style={{ padding: "20px 22px", borderBottom: "1px solid rgba(255,255,255,0.09)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <Link href="/cursos" style={{ color: "#c9a84c", fontSize: "0.82rem", fontWeight: 600, textDecoration: "none", display: "inline-block", marginBottom: "6px" }}>
                  ← Voltar a Cursos
                </Link>
                <h2 style={{ color: "#f0f4f8", fontSize: "1.08rem", fontWeight: 700, margin: 0 }}>
                  {cursoAtual.titulo}
                </h2>
              </div>
            </div>

            <div style={{ flex: 1 }}>
              {cursoAtual.modulos.map((modulo: ModuloPlayerItem) => (
                <div key={modulo.id} style={{ borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
                  <div style={{ padding: "13px 20px", background: "#080c14" }}>
                    <h3 style={{ color: "#f0f4f8", fontSize: "0.88rem", fontWeight: 700, margin: 0 }}>
                      {modulo.titulo}
                    </h3>
                  </div>
                  <div>
                    {modulo.aulas.map((aula: AulaPlayerItem) => {
                      const isActive = aula.id === aulaId;
                      return (
                        <Link
                          key={aula.id}
                          href={`/cursos/${id}/aula/${aula.id}`}
                          onClick={() => {
                            if (typeof window !== "undefined") {
                              window.scrollTo({ top: 0, behavior: "smooth" });
                            }
                          }}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "12px",
                            padding: "13px 20px",
                            textDecoration: "none",
                            background: isActive ? "rgba(201,168,76,0.15)" : "transparent",
                            borderLeft: isActive ? "4px solid #c9a84c" : "4px solid transparent",
                            transition: "background 0.2s"
                          }}
                        >
                          <div
                            style={{
                              position: "relative",
                              width: "86px",
                              height: "52px",
                              borderRadius: "8px",
                              overflow: "hidden",
                              flexShrink: 0,
                              border: isActive ? "2px solid #c9a84c" : "1px solid rgba(255,255,255,0.12)"
                            }}
                          >
                            <Image
                              src={`https://img.youtube.com/vi/${aula.youtubeId}/hqdefault.jpg`}
                              alt={aula.titulo}
                              fill
                              unoptimized
                              style={{ objectFit: "cover" }}
                            />
                            {isActive && (
                              <div style={{ position: "absolute", inset: 0, background: "rgba(201, 168, 76, 0.45)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                                <span style={{ color: "#fff", fontSize: "1.05rem" }}>▶</span>
                              </div>
                            )}
                          </div>
                          <div style={{ flex: 1, overflow: "hidden" }}>
                            <p style={{ 
                                color: isActive ? "#f0d080" : "#f0f4f8", 
                                fontSize: "0.85rem", 
                                margin: "0 0 4px 0", 
                                fontWeight: isActive ? 700 : 500,
                                whiteSpace: "nowrap",
                                overflow: "hidden",
                                textOverflow: "ellipsis"
                            }}>
                              {aula.titulo}
                            </p>
                            <p style={{ color: "#6b7280", fontSize: "0.72rem", margin: 0, fontWeight: 600 }}>
                              ⏱ {aula.duracao === "Vídeo" ? "Vídeo Aula" : aula.duracao}
                            </p>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </aside>
        )}
      </div>

      <style jsx>{`
        .aula-layout-wrapper {
          display: flex;
          height: calc(100vh - 68px);
          margin-top: 68px;
          background: #080c14;
        }
        .aula-main-content {
          flex: 1;
          overflow-y: auto;
          padding: 28px;
          display: flex;
          flex-direction: column;
          align-items: center;
        }
        .aula-sidebar-content {
          width: 350px;
          flex-shrink: 0;
          background: #0d1320;
          border-left: 1px solid rgba(255,255,255,0.09);
          overflow-y: auto;
          display: flex;
          flex-direction: column;
        }
        @media (max-width: 900px) {
          .aula-layout-wrapper {
            flex-direction: column !important;
            height: auto !important;
            min-height: 100vh;
            margin-top: 60px !important;
          }
          .aula-main-content {
            width: 100% !important;
            padding: 16px 12px 24px !important;
            overflow-y: visible !important;
          }
          .aula-sidebar-content {
            width: 100% !important;
            border-left: none !important;
            border-top: 1px solid rgba(255,255,255,0.09) !important;
            overflow-y: visible !important;
          }
        }
      `}</style>
    </>
  );
}
