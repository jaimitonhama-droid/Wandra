export type StatusModeracao =
  | "rascunho"
  | "em_analise"
  | "aprovado"
  | "rejeitado"
  | "pausado";

export type StatusVendedor = "pendente" | "ativo" | "suspenso";
export type StatusSaque = "pendente" | "solicitado" | "aprovado" | "pago" | "rejeitado";

export interface VendedorPublico {
  id: string;
  usuarioId: string;
  nomeLoja: string;
  slug: string;
  bio?: string;
  fotoUrl?: string;
  avatarUrl?: string;
  especialidade?: string;
  cidade?: string;
  whatsapp?: string;
  whatsappContato?: string;
  status: StatusVendedor;
  verificado?: boolean;
  totalVendas?: number;
  criadoEm?: string;
  atualizadoEm?: string;
}

export interface VendedorFinanceiro {
  id?: string;
  vendedorId?: string;
  usuarioId?: string;
  metodoPagamento?: "M-Pesa" | "e-Mola";
  metodoSaque?: "M-Pesa" | "e-Mola";
  telefonePagamento?: string;
  numeroSaque?: string;
  titularConta?: string;
  nomeTitular?: string;
  comissaoPercentual?: number | null;
  atualizadoEm?: string;
}

export interface LivroMarketplace {
  id: string;
  titulo: string;
  autor: string;
  preco: number;
  tipo?: "livro" | "ebook" | string;
  descricao?: string;
  capaUrl?: string;
  pdfUrl?: string;
  categoria?: string;
  criadoEm?: string;
  atualizadoEm?: string;
  vendedorId?: string;
  vendedorNome?: string;
  vendedorSlug?: string;
  statusModeracao?: StatusModeracao;
  motivoRejeicao?: string;
  ativo?: boolean;
  vendasCount?: number;
}

export interface AulaCurso {
  id: string;
  titulo: string;
  youtubeId: string;
  videoUrl?: string;
  duracao?: string;
  descricao?: string;
  materialPdfUrl?: string;
  gratuita?: boolean;
}

export interface ModuloCurso {
  id: string;
  titulo: string;
  aulas: AulaCurso[];
}

export interface CursoMarketplace {
  id: string;
  titulo: string;
  subtitulo?: string;
  instrutor?: string;
  categoria: string;
  nivel?: "Iniciante" | "Intermédio" | "Avançado" | string;
  preco: number;
  duracao?: string;
  descricao?: string;
  capaUrl?: string;
  youtubeId?: string;
  playlistId?: string;
  youtubePlaylistId?: string;
  modulos: ModuloCurso[];
  cor?: string;
  criadoEm?: string;
  atualizadoEm?: string;
  vendedorId?: string;
  vendedorNome?: string;
  vendedorSlug?: string;
  statusModeracao?: StatusModeracao;
  motivoRejeicao?: string;
  ativo?: boolean;
  vendasCount?: number;
  avaliacaoMedia?: number;
  totalAvaliacoes?: number;
}

export interface VendaMarketplace {
  id: string;
  clienteNome: string;
  clienteEmail: string;
  clienteTelefone?: string;
  usuarioId?: string | null;
  materialId?: string;
  itemTitulo: string;
  itemTipo: "livro" | "ebook" | "curso";
  valor: number;
  valorBruto?: number;
  percentualComissao?: number;
  valorPlataforma?: number;
  valorLiquidoVendedor?: number;
  vendedorId?: string;
  vendedorNome?: string;
  metodoPagamento: "M-Pesa" | "e-Mola" | "Transferência" | "Cartão";
  referencia: string;
  status: "aprovado" | "pendente" | "rejeitado";
  data: string;
}

export interface SaqueItem {
  id: string;
  vendedorId: string;
  vendedorNome: string;
  valor: number;
  metodo?: "M-Pesa" | "e-Mola";
  metodoPagamento?: "M-Pesa" | "e-Mola";
  numeroDestino?: string;
  telefonePagamento?: string;
  nomeTitular?: string;
  titularConta?: string;
  status: StatusSaque;
  comprovativoRef?: string;
  referenciaPagamento?: string;
  observacao?: string;
  motivoRejeicao?: string;
  criadoEm: string;
  processadoEm?: string;
  atualizadoEm?: string;
}

export interface AvaliacaoItem {
  id: string;
  materialId: string;
  materialTipo: "livro" | "ebook" | "curso";
  usuarioId: string;
  usuarioNome: string;
  nota: number;
  comentario: string;
  criadoEm: string;
}

export interface DenunciaItem {
  id: string;
  materialId: string;
  materialTitulo: string;
  materialTipo: "livro" | "ebook" | "curso";
  vendedorId?: string;
  usuarioId?: string | null;
  usuarioEmail?: string;
  motivo: string;
  detalhes: string;
  status: "aberta" | "resolvida";
  criadoEm: string;
}

export function slugifyStoreName(name: string): string {
  return (
    name
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "autor"
  );
}

export function extrairYoutubeId(urlOuId: string): string {
  const input = (urlOuId || "").trim();
  if (!input) return "";
  if (/^[a-zA-Z0-9_-]{11}$/.test(input)) return input;

  try {
    const u = new URL(input);
    if (u.hostname.includes("youtu.be")) {
      return u.pathname.replace("/", "").slice(0, 11);
    }
    const v = u.searchParams.get("v");
    if (v) return v.slice(0, 11);
    const embedMatch = u.pathname.match(/\/embed\/([a-zA-Z0-9_-]{11})/);
    if (embedMatch) return embedMatch[1];
    const shortsMatch = u.pathname.match(/\/shorts\/([a-zA-Z0-9_-]{11})/);
    if (shortsMatch) return shortsMatch[1];
  } catch {
    // Fallback regex
  }

  const m = input.match(/(?:v=|\/embed\/|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  return m ? m[1] : input.slice(0, 20);
}

export function extrairYoutubePlaylistId(urlOuId: string): string {
  const input = (urlOuId || "").trim();
  if (!input) return "";
  if (/^(PL|UU|OL|RD)[a-zA-Z0-9_-]{10,}$/.test(input)) return input;
  try {
    const u = new URL(input);
    return u.searchParams.get("list") || "";
  } catch {
    const m = input.match(/[?&]list=([a-zA-Z0-9_-]+)/);
    return m ? m[1] : "";
  }
}

export function calcularComissao(valorBruto: number, percentualComissao = 20) {
  const bruto = Math.max(0, Number(valorBruto) || 0);
  const pct = Math.min(90, Math.max(0, Number(percentualComissao) || 0));
  const valorPlataforma = Math.round(bruto * (pct / 100));
  const valorLiquidoVendedor = Math.max(0, bruto - valorPlataforma);
  return {
    valorBruto: bruto,
    percentualComissao: pct,
    valorPlataforma,
    valorLiquidoVendedor,
  };
}

export function calcularResumoCarteira(
  vendas: VendaMarketplace[],
  saques: SaqueItem[],
  garantiaDias = 3
) {
  const now = Date.now();
  const garantiaMs = Math.max(0, garantiaDias) * 24 * 60 * 60 * 1000;

  let totalGanhoLiquido = 0;
  let totalLiberadoBruto = 0;
  let saldoPendente = 0;

  for (const v of vendas) {
    if (v.status !== "aprovado") continue;
    const liquido =
      typeof v.valorLiquidoVendedor === "number"
        ? v.valorLiquidoVendedor
        : Math.round((Number(v.valor) || 0) * 0.8);
    totalGanhoLiquido += liquido;

    const dataMs = v.data ? new Date(v.data).getTime() : 0;
    if (!dataMs || now - dataMs >= garantiaMs) {
      totalLiberadoBruto += liquido;
    } else {
      saldoPendente += liquido;
    }
  }

  let totalSacado = 0;
  let totalEmAnaliseSaque = 0;

  for (const s of saques) {
    const val = Number(s.valor) || 0;
    if (s.status === "pago") {
      totalSacado += val;
    } else if (s.status === "pendente" || s.status === "solicitado" || s.status === "aprovado") {
      totalEmAnaliseSaque += val;
    }
  }

  const saldoDisponivel = Math.max(0, totalLiberadoBruto - totalSacado - totalEmAnaliseSaque);

  return {
    totalGanhoLiquido,
    saldoDisponivel,
    saldoPendente,
    totalSacado,
    totalEmAnaliseSaque,
    saquesPendentes: totalEmAnaliseSaque,
  };
}

export function formatarDataMz(iso?: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("pt-MZ", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function maskEmail(email?: string): string {
  if (!email || !email.includes("@")) return "Cliente verificado";
  const [user, domain] = email.split("@");
  const visible = user.slice(0, Math.min(3, user.length));
  return `${visible}***@${domain}`;
}

export const CATEGORIAS_MARKETPLACE = [
  "Negócios",
  "Desenvolvimento Pessoal",
  "Finanças & Riqueza",
  "Marketing Digital",
  "Vendas & Negociação",
  "Filosofia & Estoicismo",
  "Inteligência Emocional",
  "Produtividade & Foco",
  "Liderança & Gestão",
  "Comunicação & Oratória",
] as const;

export const STATUS_MODERACAO_LABEL: Record<
  StatusModeracao,
  { texto: string; label: string; cor: string; color: string; bg: string }
> = {
  rascunho: { texto: "Rascunho", label: "Rascunho", cor: "#9baab8", color: "#9baab8", bg: "rgba(155,170,184,0.15)" },
  em_analise: { texto: "Em Análise", label: "Em Análise", cor: "#fbbf24", color: "#fbbf24", bg: "rgba(251,191,36,0.15)" },
  aprovado: { texto: "Publicado", label: "Publicado", cor: "#34d399", color: "#34d399", bg: "rgba(52,211,153,0.15)" },
  rejeitado: { texto: "Rejeitado", label: "Rejeitado", cor: "#f87171", color: "#f87171", bg: "rgba(248,113,113,0.15)" },
  pausado: { texto: "Pausado", label: "Pausado", cor: "#94a3b8", color: "#94a3b8", bg: "rgba(148,163,184,0.15)" },
};
