import { NextResponse } from "next/server";
import crypto from "crypto";
import { collection, addDoc, doc, updateDoc, query, where, getDocs } from "firebase/firestore";
import { db } from "@/services/firebase";
import { normalizePaymentStatus, unlockCompraIfNeeded } from "@/utils/pagamentos";

function verifySignature(rawBody: string, signature: string | null, secret: string): boolean {
  if (!signature || !secret) return false;
  try {
    const cleanSig = signature.replace(/^sha256=/i, "").trim();
    const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
    if (cleanSig.length !== expected.length) return false;
    return crypto.timingSafeEqual(Buffer.from(cleanSig, "hex"), Buffer.from(expected, "hex"));
  } catch {
    return false;
  }
}

async function verifyChargeWithZumboPay(
  reference: string
): Promise<"aprovado" | "pendente" | "rejeitado" | null> {
  if (!reference) return null;
  const apiKey = process.env.ZUMBOPAY_API_KEY || "zk_live_b415f9ff054c56011f58685bc22fcc61155672ce4b8d51f7";
  const merchantId = process.env.ZUMBOPAY_MERCHANT_ID || "MCH_5303E8B8B7";
  const apiUrl = process.env.ZUMBOPAY_API_URL || "https://zumbopay.com/api/public/v1";

  try {
    const res = await fetch(`${apiUrl}/charges/${encodeURIComponent(reference)}`, {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "X-Merchant-Id": merchantId,
      },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const json = await res.json();
    return normalizePaymentStatus(json?.data?.status || json?.status);
  } catch {
    return null;
  }
}

export async function POST(req: Request) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get("x-zumbopay-signature");
    const secret =
      process.env.ZUMBOPAY_WEBHOOK_SECRET || "whsec_d6f269df87625d7b6004d619cf6b13b62726141c19965eda";

    const payload = JSON.parse(rawBody);
    const event = String(payload.event || "");
    const data = payload.data || payload;

    const reference = String(data.reference || data.id || "");
    const sourceId = String(data.source_id || "");
    let statusFinal = normalizePaymentStatus(
      event === "payment.succeeded"
        ? "succeeded"
        : event === "payment.failed"
        ? "failed"
        : String(data.status || "")
    );

    const signatureValid = verifySignature(rawBody, signature, secret);
    if (!signatureValid) {
      const remoteStatus = await verifyChargeWithZumboPay(reference);
      if (!remoteStatus || remoteStatus !== statusFinal) {
        console.warn("⚠️ [ZumboPay Webhook] Assinatura inválida e verificação remota não confirmada.");
        return NextResponse.json({ error: "Assinatura inválida" }, { status: 401 });
      }
      statusFinal = remoteStatus;
    }

    if (!reference && !sourceId) {
      return NextResponse.json({ received: true });
    }

    let snap = reference
      ? await getDocs(query(collection(db, "vendas"), where("referencia", "==", reference)))
      : null;

    if ((!snap || snap.empty) && sourceId) {
      snap = await getDocs(query(collection(db, "vendas"), where("sourceId", "==", sourceId)));
    }

    const metadata = data.metadata || {};
    let usuarioId = metadata.usuarioId as string | undefined;
    let materialId = metadata.materialId as string | undefined;
    let itemTitulo = (metadata.titulo as string | undefined) || "Material KHARINA";
    let itemTipo = (metadata.tipo as string | undefined) || "livro";
    let vendedorId = (metadata.vendedorId as string | undefined) || "sabedoria-oficial";

    if (snap && !snap.empty) {
      const vendaDoc = snap.docs[0];
      const vendaData = vendaDoc.data();
      usuarioId = usuarioId || vendaData.usuarioId;
      materialId = materialId || vendaData.materialId;
      itemTitulo = metadata.titulo || vendaData.itemTitulo || itemTitulo;
      itemTipo = metadata.tipo || vendaData.itemTipo || itemTipo;
      vendedorId = vendaData.vendedorId || vendedorId;

      await updateDoc(doc(db, "vendas", vendaDoc.id), {
        status: statusFinal,
        atualizadoEm: new Date().toISOString(),
      });
    } else if (statusFinal === "aprovado") {
      const amount = Number(data.amount || data.net_amount || 0);
      const msisdn = data.msisdn || data.customer?.phone || "";
      const customerName = data.customer_name || data.customer?.name || "Cliente";

      await addDoc(collection(db, "vendas"), {
        clienteNome: customerName,
        clienteEmail: data.customer?.email || "cliente@gmail.com",
        clienteTelefone: msisdn,
        usuarioId: usuarioId || null,
        materialId: materialId || null,
        itemTitulo,
        itemTipo,
        vendedorId,
        valor: amount,
        valorBruto: amount,
        percentualComissao: 0,
        valorPlataforma: amount,
        valorLiquidoVendedor: 0,
        metodoPagamento: String(data.wallet_method || "").toLowerCase() === "emola" ? "e-Mola" : "M-Pesa",
        referencia: reference || sourceId || `ZUMBO-${Date.now()}`,
        status: "aprovado",
        data: new Date().toISOString(),
      });
    }

    if (statusFinal === "aprovado" && usuarioId && materialId) {
      await unlockCompraIfNeeded({
        usuarioId,
        materialId,
        titulo: itemTitulo,
        tipo: itemTipo,
        vendedorId,
      });
    }

    return NextResponse.json({ received: true, status: statusFinal });
  } catch (err) {
    console.error("Erro ao processar webhook ZumboPay:", err);
    return NextResponse.json({ error: "Erro no webhook" }, { status: 500 });
  }
}
