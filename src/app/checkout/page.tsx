"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { onAuthStateChanged, User } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "@/services/firebase";
import { CURSOS_CONFIG } from "@/utils/pagamentos";
import { IconLock, IconCheck, IconEbook, IconAlert } from "@/components/Icons";

interface CheckoutItem {
  id: string;
  titulo: string;
  preco: number;
  tipo: "livro" | "ebook" | "curso";
}

function CheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const livroId = searchParams.get("livroId");
  const cursoId = searchParams.get("cursoId");

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [item, setItem] = useState<CheckoutItem | null>(null);
  const [loading, setLoading] = useState(true);

  const [metodo, setMetodo] = useState<"M-Pesa" | "e-Mola">("M-Pesa");
  const [telefone, setTelefone] = useState("");
  const [valorFixo, setValorFixo] = useState<number>(0);
  const [processando, setProcessando] = useState(false);
  const [aguardandoPin, setAguardandoPin] = useState(false);
  const [chargeRef, setChargeRef] = useState<string | null>(null);
  const [aguardandoTimeout, setAguardandoTimeout] = useState(false);
  const [sucesso, setSucesso] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);

      try {
        if (livroId) {
          const snap = await getDoc(doc(db, "livros", livroId));
          if (snap.exists()) {
            const dados = snap.data();
            const preco = Number(dados.preco) || 0;
            setItem({
              id: snap.id,
              titulo: String(dados.titulo || "Material Digital"),
              preco,
              tipo: dados.tipo === "ebook" ? "ebook" : "livro",
            });
            setValorFixo(preco);
          } else {
            setItem(null);
          }
        } else if (cursoId && CURSOS_CONFIG[cursoId]) {
          const curso = CURSOS_CONFIG[cursoId];
          setItem({
            id: curso.id,
            titulo: curso.titulo,
            preco: curso.preco,
            tipo: "curso",
          });
          setValorFixo(curso.preco);
        } else {
          setItem(null);
        }
      } catch (err) {
        console.error("Erro ao carregar produto:", err);
        setItem(null);
      } finally {
        setLoading(false);
      }
    });

    return () => unsub();
  }, [livroId, cursoId]);

  useEffect(() => {
    if (!aguardandoPin || !chargeRef) return;

    let cancelled = false;
    let attempts = 0;
    const maxAttempts = 20; // ~60 segundos

    const verificarStatus = async () => {
      try {
        const res = await fetch(`/api/pagamento?ref=${encodeURIComponent(chargeRef)}`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled) return;

        if (data.status === "aprovado") {
          setAguardandoPin(false);
          setAguardandoTimeout(false);
          setSucesso(true);
        } else if (data.status === "rejeitado") {
          setAguardandoPin(false);
          setAguardandoTimeout(false);
          setErro("Transação falhada ou cancelada. Tente novamente.");
        }
      } catch {
        // Ignora falha momentânea de rede durante polling
      }
    };

    const interval = setInterval(() => {
      attempts += 1;
      if (attempts >= maxAttempts) {
        clearInterval(interval);
        setAguardandoTimeout(true);
        return;
      }
      verificarStatus();
    }, 3000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [aguardandoPin, chargeRef]);

  const handleVerificarNovamente = async () => {
    if (!chargeRef) return;
    setAguardandoTimeout(false);
    try {
      const res = await fetch(`/api/pagamento?ref=${encodeURIComponent(chargeRef)}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (data.status === "aprovado") {
        setAguardandoPin(false);
        setSucesso(true);
      } else if (data.status === "rejeitado") {
        setAguardandoPin(false);
        setErro("Transação falhada ou cancelada. Tente novamente.");
      } else {
        setAguardandoTimeout(true);
      }
    } catch {
      setAguardandoTimeout(true);
    }
  };

  const handleIniciarPagamento = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro(null);

    if (!user?.uid || !item) {
      setErro("Sessão inválida. Entre na sua conta para continuar.");
      return;
    }

    const limpo = telefone.replace(/\D/g, "");
    if (!limpo || limpo.length < 9) {
      setErro("Número inválido. Digite os 9 dígitos do seu telemóvel.");
      return;
    }

    try {
      setProcessando(true);
      setAguardandoTimeout(false);

      const res = await fetch("/api/pagamento", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          telefone: limpo,
          valor: Number(valorFixo),
          metodo,
          materialId: item.id,
          titulo: item.titulo,
          clienteNome: user.displayName || "Cliente",
          clienteEmail: user.email || "cliente@gmail.com",
          usuarioId: user.uid,
        }),
      });

      const dataRes = await res.json();

      if (!res.ok || !dataRes.success) {
        throw new Error(dataRes?.error || "Transação falhada. Tente novamente.");
      }

      if (dataRes.status === "aprovado") {
        setSucesso(true);
      } else {
        setChargeRef(String(dataRes.chargeId));
        setAguardandoPin(true);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Transação falhada. Tente novamente.";
      console.error("Erro ao processar compra:", err);
      setErro(msg);
      setAguardandoPin(false);
    } finally {
      setProcessando(false);
    }
  };

  if (loading || !authReady) {
    return (
      <div className="min-h-screen bg-[#080c14] flex items-center justify-center text-[#c9a84c] text-xs font-sans">
        Carregando...
      </div>
    );
  }

  if (!item) {
    return (
      <div className="min-h-screen bg-[#080c14] text-white flex items-center justify-center p-4 font-sans">
        <div className="w-full max-w-sm bg-[#0f172a] border border-white/10 rounded-2xl p-6 text-center shadow-2xl space-y-4">
          <div className="w-12 h-12 rounded-full bg-amber-500/15 text-amber-400 flex items-center justify-center mx-auto">
            <IconAlert size={24} />
          </div>
          <h2 className="text-base font-bold font-serif">Produto não encontrado</h2>
          <p className="text-xs text-[#9baab8]">
            Selecione um livro, e-book ou curso válido no catálogo antes de avançar para o pagamento.
          </p>
          <Link
            href="/livros"
            className="block w-full py-2.5 rounded-xl bg-gradient-to-r from-[#c9a84c] to-[#b8902a] text-[#0a0d14] text-xs font-bold text-center text-decoration-none"
          >
            Voltar ao Catálogo
          </Link>
        </div>
      </div>
    );
  }

  const currentCheckoutPath = livroId
    ? `/checkout?livroId=${encodeURIComponent(livroId)}`
    : `/checkout?cursoId=${encodeURIComponent(cursoId || "")}`;

  if (!user) {
    return (
      <div className="min-h-screen bg-[#080c14] text-white flex items-center justify-center p-4 font-sans">
        <div className="w-full max-w-sm bg-[#0f172a] border border-[#c9a84c]/30 rounded-2xl p-6 text-center shadow-2xl space-y-4">
          <div className="w-12 h-12 rounded-full bg-[#c9a84c]/15 text-[#c9a84c] flex items-center justify-center mx-auto">
            <IconLock size={22} />
          </div>
          <div>
            <h2 className="text-base font-bold font-serif mb-1">Entre na sua conta para continuar</h2>
            <p className="text-xs text-[#9baab8] leading-relaxed">
              Para liberar o download imediato e guardar <strong className="text-white">{item.titulo}</strong> ({valorFixo} MT) na sua biblioteca vitalícia, entre ou crie a sua conta gratuita.
            </p>
          </div>
          <div className="space-y-2.5 pt-1">
            <Link
              href={`/entrar?redirect=${encodeURIComponent(currentCheckoutPath)}`}
              className="block w-full py-2.5 rounded-xl bg-gradient-to-r from-[#c9a84c] to-[#b8902a] text-[#0a0d14] text-xs font-bold text-center text-decoration-none"
            >
              Entrar na Minha Conta
            </Link>
            <Link
              href={`/criar-conta?redirect=${encodeURIComponent(currentCheckoutPath)}`}
              className="block w-full py-2.5 rounded-xl bg-white/[0.06] border border-white/10 text-white text-xs font-semibold text-center text-decoration-none"
            >
              Criar Conta Gratuita
            </Link>
            <button
              type="button"
              onClick={() => router.back()}
              className="w-full py-1.5 text-xs text-[#9baab8] hover:text-white cursor-pointer"
            >
              ← Voltar
            </button>
          </div>
        </div>
      </div>
    );
  }

  // TELA DE ESPERA DO POP-UP / PIN NO CELULAR
  if (aguardandoPin) {
    return (
      <div className="min-h-screen bg-[#080c14] text-white flex items-center justify-center p-4 font-sans">
        <div className="w-full max-w-sm bg-[#0f172a] border border-[#c9a84c]/30 rounded-2xl p-6 text-center shadow-2xl">
          <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center mx-auto mb-4 text-amber-400">
            <IconEbook size={28} />
          </div>
          <h2 className="text-base font-bold font-serif mb-1 text-white">
            Verifique o seu telemóvel
          </h2>
          <p className="text-xs text-[#9baab8] mb-4 leading-relaxed">
            Uma solicitação foi enviada para o número <strong className="text-white">{telefone}</strong>.<br />
            Digite o seu <strong className="text-amber-400">PIN do {metodo}</strong> para autorizar o valor de <strong className="text-white">{valorFixo} MT</strong>.
          </p>
          {!aguardandoTimeout ? (
            <div className="inline-flex items-center gap-2 text-xs text-[#c9a84c] bg-[#c9a84c]/10 px-3.5 py-1.5 rounded-full border border-[#c9a84c]/20">
              <div className="w-3.5 h-3.5 border-2 border-[#c9a84c] border-t-transparent rounded-full animate-spin" />
              <span>Aguardando confirmação do PIN...</span>
            </div>
          ) : (
            <div className="space-y-2.5">
              <p className="text-[11px] text-amber-300">
                Ainda não recebemos a confirmação automática. Se já digitou o PIN, clique abaixo para verificar:
              </p>
              <button
                type="button"
                onClick={handleVerificarNovamente}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#c9a84c] to-[#b8902a] text-[#0a0d14] text-xs font-bold cursor-pointer"
              >
                Já digitei o PIN — Verificar
              </button>
              <button
                type="button"
                onClick={() => {
                  setAguardandoPin(false);
                  setAguardandoTimeout(false);
                }}
                className="w-full py-2 rounded-xl bg-white/5 text-[#9baab8] text-xs cursor-pointer"
              >
                Tentar outro número
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // TELA DE SUCESSO COM BOTÃO DE DOWNLOAD IMEDIATO
  if (sucesso) {
    const isCurso = item.tipo === "curso";
    const primeiraAula = isCurso ? CURSOS_CONFIG[item.id]?.primeiraAulaId : undefined;
    return (
      <div className="min-h-screen bg-[#080c14] text-white flex items-center justify-center p-4 font-sans">
        <div className="w-full max-w-sm bg-[#0f172a] border border-emerald-500/30 rounded-2xl p-6 text-center shadow-2xl">
          <div className="w-14 h-14 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto mb-3 ring-2 ring-emerald-500/30">
            <IconCheck size={26} />
          </div>
          <h2 className="text-base font-bold font-serif mb-1">Pagamento Aprovado! 🎉</h2>
          <p className="text-xs text-[#9baab8] mb-1">
            {isCurso
              ? "O seu acesso às vídeo-aulas foi activado com sucesso."
              : "O seu livro está pronto para download imediato."}
          </p>

          <p className="text-[11px] text-emerald-400 font-semibold mb-5 px-2 truncate">
            {item.titulo}
          </p>

          <div className="space-y-2.5">
            {!isCurso && item.id && user.uid && (
              <a
                href={`/api/livros/download?id=${item.id}&uid=${user.uid}`}
                className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-sm text-decoration-none shadow-lg shadow-emerald-500/25 transition-all active:scale-[0.98]"
              >
                <span>📥</span>
                <span>Baixar Agora (PDF)</span>
              </a>
            )}

            {isCurso && item.id && (
              <Link
                href={primeiraAula ? `/cursos/${item.id}/aula/${primeiraAula}` : `/cursos/${item.id}`}
                className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-[#4a9eff] hover:brightness-110 text-white font-bold text-sm text-decoration-none shadow-lg transition-all active:scale-[0.98]"
              >
                <span>🎓</span>
                <span>Começar o Curso Agora →</span>
              </Link>
            )}

            <Link
              href="/minha-conta"
              className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-gradient-to-r from-[#c9a84c] to-[#b8902a] text-black text-xs font-bold text-center text-decoration-none shadow-md"
            >
              📚 Ver Minha Biblioteca
            </Link>

            <Link
              href="/"
              className="block w-full py-2 text-center text-xs text-[#9baab8] hover:text-white"
            >
              Voltar à Loja
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#080c14] text-[#f0f4f8] flex items-center justify-center p-4 relative overflow-hidden font-sans">
      <div className="absolute w-80 h-80 bg-[#c9a84c]/10 rounded-full blur-[100px] pointer-events-none" />

      <div className="w-full max-w-sm relative z-10">
        <div className="bg-[#0f172a]/95 backdrop-blur-xl border border-white/10 rounded-2xl p-5 shadow-2xl">
          
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-white/5">
            <button
              onClick={() => router.back()}
              className="text-xs text-[#9baab8] hover:text-white flex items-center gap-1 cursor-pointer transition-colors"
            >
              ← Voltar
            </button>
            <span className="text-[11px] font-semibold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20 flex items-center gap-1">
              <IconLock size={12} /> Pagamento Seguro
            </span>
          </div>

          <div className="mb-3 px-3 py-2 rounded-lg bg-white/[0.03] border border-white/5">
            <span className="block text-[10px] uppercase tracking-wider text-[#7a8a9a] font-semibold">
              Item selecionado
            </span>
            <span className="text-xs font-bold text-white line-clamp-1">{item.titulo}</span>
          </div>

          {erro && (
            <div className="py-1.5 px-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-[11px] text-center mb-3">
              {erro}
            </div>
          )}

          <form onSubmit={handleIniciarPagamento} className="space-y-3.5">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#9baab8] mb-1.5">
                Forma de Pagamento
              </label>
              
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setMetodo("M-Pesa")}
                  className={`p-2.5 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    metodo === "M-Pesa"
                      ? "bg-red-500/10 border-red-500 ring-2 ring-red-500/30 shadow-md shadow-red-500/10"
                      : "bg-white/[0.02] border-white/10 hover:bg-white/5 opacity-70 hover:opacity-100"
                  }`}
                >
                  <div className="w-11 h-11 rounded-lg overflow-hidden relative shadow-sm bg-transparent">
                    <Image
                      src="/mpesa_logo.png"
                      alt="M-Pesa"
                      fill
                      className="object-contain"
                      unoptimized
                    />
                  </div>
                  <span className={`text-[11px] font-bold ${metodo === "M-Pesa" ? "text-red-400" : "text-[#9baab8]"}`}>
                    M-Pesa
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setMetodo("e-Mola")}
                  className={`p-2.5 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    metodo === "e-Mola"
                      ? "bg-amber-500/10 border-amber-500 ring-2 ring-amber-500/30 shadow-md shadow-amber-500/10"
                      : "bg-white/[0.02] border-white/10 hover:bg-white/5 opacity-70 hover:opacity-100"
                  }`}
                >
                  <div className="w-11 h-11 rounded-lg overflow-hidden relative shadow-sm bg-[#f27e16] p-1">
                    <Image
                      src="/emola_logo.png"
                      alt="e-Mola"
                      fill
                      className="object-cover scale-110"
                      unoptimized
                    />
                  </div>
                  <span className={`text-[11px] font-bold ${metodo === "e-Mola" ? "text-amber-400" : "text-[#9baab8]"}`}>
                    e-Mola
                  </span>
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#9baab8] mb-1">
                Número ({metodo})
              </label>
              <input
                type="tel"
                required
                placeholder={metodo === "M-Pesa" ? "84 XXX XXXX" : "86 XXX XXXX"}
                value={telefone}
                onChange={(e) => setTelefone(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg bg-white/[0.04] border border-white/10 text-white placeholder-[#5a6a7a] text-xs focus:outline-none focus:border-[#c9a84c] transition-colors"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#9baab8] mb-1">
                Valor Total (Fixo)
              </label>
              <div className="w-full px-3.5 py-2.5 rounded-lg bg-white/[0.03] border border-white/10 flex items-center justify-between">
                <span className="text-xs text-[#9baab8] font-medium">Total a debitar:</span>
                <span className="text-sm font-extrabold text-[#f0d080]">
                  {valorFixo.toLocaleString()} MT
                </span>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={processando}
                className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#c9a84c] to-[#b8902a] text-[#0a0d14] font-bold text-xs flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.99] transition-all cursor-pointer shadow-md shadow-[#c9a84c]/20 disabled:opacity-50"
              >
                {processando ? (
                  <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
                ) : (
                  <span>Confirmar</span>
                )}
              </button>
            </div>
          </form>

          <div className="mt-4 pt-3 border-t border-white/5 text-center">
            <p className="text-[11px] font-medium text-amber-200/90 leading-snug">
              Receberá um aviso instantâneo no celular para digitar o PIN
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#080c14]" />}>
      <CheckoutContent />
    </Suspense>
  );
}
