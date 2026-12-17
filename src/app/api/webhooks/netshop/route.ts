import { NextResponse } from "next/server";
import crypto from "crypto";
import { collection, addDoc } from "firebase/firestore";
import { db } from "@/services/firebase";
import { unlockCompraIfNeeded } from "@/utils/pagamentos";

function verifyHmac(rawBody: string, signature: string | null, secret: string): boolean {
  if (!signature || !secret) return false;
  try {
    const clean = signature.replace(/^sha256=/i, "").trim();
    const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
    if (clean.length !== expected.length) return false;
    return crypto.timingSafeEqual(Buffer.from(clean, "hex"), Buffer.from(expected, "hex"));
  } catch {
    return false;
  }
}

export async function POST(req: Request) {
  try {
    const secret = process.env.NETSHOP_WEBHOOK_SECRET;
    if (!secret) {
      return NextResponse.json(
        { error: "Gateway NetShop desativado em favor do ZumboPay." },
        { status: 410 }
      );
    }

    const rawBody = await req.text();
    const signature = req.headers.get("x-netshop-signature") || req.headers.get("x-webhook-signature");
    if (!verifyHmac(rawBody, signature, secret)) {
      return NextResponse.json({ error: "Assinatura inválida" }, { status: 401 });
    }

    const payload = JSON.parse(rawBody);
    const event = payload.event;
    const data = payload.data || payload;

    if (event === "charge.paid" || data.status === "paid" || data.status === "successful") {
      const chargeId = data.id || data.charge_id;
      const metadata = data.metadata || {};
      const amount = data.amount || 0;
      const customer = data.customer || {};

      await addDoc(collection(db, "vendas"), {
        clienteNome: customer.name || "Cliente",
        clienteEmail: customer.email || "cliente@gmail.com",
        clienteTelefone: customer.phone || "",
        usuarioId: metadata.usuarioId || null,
        materialId: metadata.materialId || "geral",
        itemTitulo: metadata.titulo || "Material Sabedoria Digital",
        itemTipo: "livro",
        valor: Number(amount),
        metodoPagamento: data.payment_method?.includes("emola") ? "e-Mola" : "M-Pesa",
        referencia: chargeId || `NETSHOP-${Date.now()}`,
        status: "aprovado",
        data: new Date().toISOString(),
      });

      if (metadata.usuarioId && metadata.materialId) {
        await unlockCompraIfNeeded({
          usuarioId: metadata.usuarioId,
          materialId: metadata.materialId,
          titulo: metadata.titulo || "Material Adquirido",
          tipo: "livro",
        });
      }

      return NextResponse.json({ received: true, status: "liberado" });
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error("Erro ao processar webhook NetShop:", err);
    return NextResponse.json({ error: "Erro no webhook" }, { status: 500 });
  }
}
