import {
  collection,
  addDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  query,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "@/services/firebase";

export interface CursoConfig {
  id: string;
  titulo: string;
  preco: number;
  primeiraAulaId: string;
}

export const CURSOS_CONFIG: Record<string, CursoConfig> = {
  PLuAV1DdzdhUZuNioOkcUsCy_vP1PQaRfH: {
    id: "PLuAV1DdzdhUZuNioOkcUsCy_vP1PQaRfH",
    titulo: "Curso de FOREX 2026 - Do Zero para Iniciantes",
    preco: 950,
    primeiraAulaId: "d3f6dgIAInI",
  },
  "PLnZYFysZKTEw3rpytHVDTo5ph-DbfjjBS": {
    id: "PLnZYFysZKTEw3rpytHVDTo5ph-DbfjjBS",
    titulo: "Curso de Dropshipping Nacional em Moçambique",
    preco: 950,
    primeiraAulaId: "o05s1jny60A",
  },
};

export function normalizePaymentStatus(
  status?: string | null
): "aprovado" | "pendente" | "rejeitado" {
  const s = (status || "").toLowerCase();
  if (
    s === "succeeded" ||
    s === "success" ||
    s === "paid" ||
    s === "completed" ||
    s === "aprovado"
  ) {
    return "aprovado";
  }
  if (
    s === "failed" ||
    s === "cancelled" ||
    s === "canceled" ||
    s === "rejected" ||
    s === "expired" ||
    s === "rejeitado"
  ) {
    return "rejeitado";
  }
  return "pendente";
}

export async function unlockCompraIfNeeded(params: {
  usuarioId?: string | null;
  materialId?: string | null;
  titulo?: string | null;
  tipo?: string | null;
  vendedorId?: string | null;
}) {
  const { usuarioId, materialId, titulo, tipo, vendedorId } = params;
  if (!usuarioId || !materialId) return;

  const existingSnap = await getDocs(
    query(
      collection(db, "compras"),
      where("usuarioId", "==", usuarioId),
      where("materialId", "==", materialId)
    )
  );

  if (!existingSnap.empty) return;

  await addDoc(collection(db, "compras"), {
    usuarioId,
    materialId,
    titulo: titulo || "Material KHARINA",
    tipo: tipo || "livro",
    vendedorId: vendedorId || "sabedoria-oficial",
    compradoEm: new Date().toISOString(),
    status: "liberado",
  });

  // Incrementar contagem de vendas no item e no perfil público do vendedor (best-effort)
  const itemCollection = tipo === "curso" ? "cursos" : "livros";
  try {
    const itemRef = doc(db, itemCollection, materialId);
    const itemSnap = await getDoc(itemRef);
    if (itemSnap.exists()) {
      await updateDoc(itemRef, { vendasCount: increment(1) });
    }
  } catch {
    // Non-fatal counter increment
  }

  if (vendedorId) {
    try {
      const sellerRef = doc(db, "vendedores", vendedorId);
      const sellerSnap = await getDoc(sellerRef);
      if (sellerSnap.exists()) {
        await updateDoc(sellerRef, { totalVendas: increment(1) });
      }
    } catch {
      // Non-fatal counter increment
    }
  }
}
