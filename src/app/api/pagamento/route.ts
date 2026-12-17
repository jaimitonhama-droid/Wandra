import { NextResponse } from "next/server";
import { addDoc, collection, doc, getDoc, getDocs, query, updateDoc, where } from "firebase/firestore";
import { db } from "@/services/firebase";
import { CURSOS_CONFIG, normalizePaymentStatus, unlockCompraIfNeeded } from "@/utils/pagamentos";

interface WalletInfo {
  id: string;
  method?: string;
  is_active?: boolean;
}

function getZumboConfig() {
  return {
    apiKey: process.env.ZUMBOPAY_API_KEY || "zk_live_b415f9ff054c56011f58685bc22fcc61155672ce4b8d51f7",
    merchantId: process.env.ZUMBOPAY_MERCHANT_ID || "MCH_5303E8B8B7",
    apiUrl: process.env.ZUMBOPAY_API_URL || "https://zumbopay.com/api/public/v1",
  };
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { telefone, metodo, materialId, clienteNome, clienteEmail, usuarioId } = body;

    if (!telefone || !materialId) {
      return NextResponse.json(
        { error: "Número de telemóvel e material são obrigatórios." },
        { status: 400 }
      );
    }

    if (!usuarioId || typeof usuarioId !== "string") {
      return NextResponse.json(
        { error: "É necessário iniciar sessão para concluir a compra." },
        { status: 401 }
      );
    }

    // Resolve preço e título autoritativos no servidor
    let itemTitulo = "";
    let itemTipo: "livro" | "ebook" | "curso" = "livro";
    let valorAutoritativo = 0;

    if (CURSOS_CONFIG[materialId]) {
      const curso = CURSOS_CONFIG[materialId];
      itemTitulo = curso.titulo;
      itemTipo = "curso";
      valorAutoritativo = curso.preco;
    } else {
      const livroSnap = await getDoc(doc(db, "livros", String(materialId)));
      if (!livroSnap.exists()) {
        return NextResponse.json({ error: "Material não encontrado." }, { status: 404 });
      }
      const dados = livroSnap.data();
      itemTitulo = String(dados.titulo || "Material Sabedoria Digital");
      itemTipo = dados.tipo === "ebook" ? "ebook" : "livro";
      valorAutoritativo = Number(dados.preco);
    }

    if (!Number.isFinite(valorAutoritativo) || valorAutoritativo <= 0) {
      return NextResponse.json({ error: "Valor do material inválido." }, { status: 400 });
    }

    const { apiKey, merchantId, apiUrl } = getZumboConfig();
    const targetMethod = metodo === "e-Mola" ? "emola" : "mpesa";
    let walletId =
      targetMethod === "emola"
        ? process.env.ZUMBOPAY_WALLET_EMOLA || ""
        : process.env.ZUMBOPAY_WALLET_MPESA || "71ce5cbe-1131-4a8f-916a-34e8cc363de7";

    // Normaliza número de telefone (apenas dígitos)
    let formattedPhone = String(telefone).replace(/\D/g, "");
    if (formattedPhone.length === 9) {
      formattedPhone = "258" + formattedPhone;
    }

    if (formattedPhone.length < 11) {
      return NextResponse.json(
        { error: "Número de telemóvel inválido. Informe 9 dígitos (ex: 84 XXX XXXX)." },
        { status: 400 }
      );
    }

    // Se não tivermos o walletId definido para o método escolhido, busca dinamicamente das carteiras ativas
    if (!walletId) {
      try {
        const walletsRes = await fetch(`${apiUrl}/wallets`, {
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "X-Merchant-Id": merchantId,
          },
        });
        if (walletsRes.ok) {
          const wData = (await walletsRes.json()) as { data?: WalletInfo[] };
          const found = (wData.data || []).find(
            (w) => w.method?.toLowerCase() === targetMethod && w.is_active
          );
          if (found) walletId = found.id;
        }
      } catch (err) {
        console.warn("Falha ao buscar wallets dinamicamente:", err);
      }
    }

    if (!walletId) {
      return NextResponse.json(
        { error: `Carteira ${metodo || "selecionada"} não está ativa no gateway no momento.` },
        { status: 400 }
      );
    }

    const sourceId = `ZUMBO-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;

    const response = await fetch(`${apiUrl}/charges`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
        "X-Merchant-Id": merchantId,
        "Idempotency-Key": sourceId,
      },
      body: JSON.stringify({
        wallet_id: walletId,
        amount: valorAutoritativo,
        msisdn: formattedPhone,
        customer_name: clienteNome || "Cliente Sabedoria Digital",
        source_id: sourceId,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("[ZumboPay Error]:", response.status, data);
      const errMsg = data?.error?.message || data?.message || "Erro ao processar cobrança via ZumboPay.";
      return NextResponse.json({ error: errMsg }, { status: response.status });
    }

    const referencia = String(data?.data?.reference || sourceId);
    const chargeId = String(data?.data?.id || referencia);
    const statusInicial = normalizePaymentStatus(data?.data?.status);

    // Registra a transação vinculada ao usuário e ao material no Firestore
    await addDoc(collection(db, "vendas"), {
      clienteNome: clienteNome || "Cliente",
      clienteEmail: clienteEmail || "cliente@gmail.com",
      clienteTelefone: formattedPhone,
      usuarioId,
      materialId: String(materialId),
      itemTitulo,
      itemTipo,
      valor: valorAutoritativo,
      metodoPagamento: targetMethod === "emola" ? "e-Mola" : "M-Pesa",
      referencia,
      chargeId,
      sourceId,
      status: statusInicial,
      data: new Date().toISOString(),
    });

    if (statusInicial === "aprovado") {
      await unlockCompraIfNeeded({
        usuarioId,
        materialId: String(materialId),
        titulo: itemTitulo,
        tipo: itemTipo,
      });
    }

    return NextResponse.json({
      success: true,
      chargeId: referencia,
      remoteChargeId: chargeId,
      status: statusInicial,
      message: "Solicitação de PIN enviada com sucesso para o telemóvel.",
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Erro interno do servidor ao conectar à gateway.";
    console.error("[ZumboPay Internal Error]:", error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const ref = searchParams.get("ref");
    if (!ref) {
      return NextResponse.json({ error: "Referência ausente." }, { status: 400 });
    }

    let snap = await getDocs(query(collection(db, "vendas"), where("referencia", "==", ref)));
    if (snap.empty) {
      snap = await getDocs(query(collection(db, "vendas"), where("sourceId", "==", ref)));
    }
    if (snap.empty) {
      return NextResponse.json({ status: "pendente" });
    }

    const vendaDoc = snap.docs[0];
    const vendaData = vendaDoc.data();
    const statusAtual = normalizePaymentStatus(String(vendaData.status || "pendente"));

    if (statusAtual === "aprovado") {
      await unlockCompraIfNeeded({
        usuarioId: vendaData.usuarioId,
        materialId: vendaData.materialId,
        titulo: vendaData.itemTitulo,
        tipo: vendaData.itemTipo,
      });
      return NextResponse.json({ status: "aprovado" });
    }

    if (statusAtual === "rejeitado") {
      return NextResponse.json({ status: "rejeitado" });
    }

    // Fallback: consulta estado diretamente no ZumboPay caso o webhook ainda não tenha chegado
    const { apiKey, merchantId, apiUrl } = getZumboConfig();
    const lookupId = String(vendaData.chargeId || ref);

    try {
      const checkRes = await fetch(`${apiUrl}/charges/${encodeURIComponent(lookupId)}`, {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "X-Merchant-Id": merchantId,
        },
        cache: "no-store",
      });

      if (checkRes.ok) {
        const checkJson = await checkRes.json();
        const remoteStatus = normalizePaymentStatus(checkJson?.data?.status || checkJson?.status);
        if (remoteStatus !== "pendente") {
          await updateDoc(doc(db, "vendas", vendaDoc.id), {
            status: remoteStatus,
            atualizadoEm: new Date().toISOString(),
          });
          if (remoteStatus === "aprovado") {
            await unlockCompraIfNeeded({
              usuarioId: vendaData.usuarioId,
              materialId: vendaData.materialId,
              titulo: vendaData.itemTitulo,
              tipo: vendaData.itemTipo,
            });
          }
          return NextResponse.json({ status: remoteStatus });
        }
      }
    } catch (pollErr) {
      console.warn("[ZumboPay Status Fallback]:", pollErr);
    }

    return NextResponse.json({ status: "pendente" });
  } catch (err) {
    console.error("[GET /api/pagamento Error]:", err);
    return NextResponse.json({ status: "pendente" });
  }
}
