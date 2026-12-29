import { NextResponse } from "next/server";
import { firestoreGet, firestoreQuery, parseFirestoreValue } from "@/utils/firestoreRest";
import { verifyFirebaseRequest } from "@/utils/firebaseServerAuth";
import { isAdminEmail } from "@/utils/authRoles";

function htmlAccessError(status: number, title: string, message: string, ctaHref: string, ctaLabel: string) {
  return new Response(
    `<!DOCTYPE html>
    <html lang="pt">
    <head><meta charset="UTF-8"><title>${title}</title>
    <style>body{font-family:sans-serif;background:#060910;color:#f0f4f8;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;text-align:center;}
    .box{max-width:420px;padding:36px;background:#0a0d14;border:1px solid rgba(201,168,76,0.3);border-radius:16px;}
    h2{color:#c9a84c;margin-bottom:12px;}p{color:#9baab8;margin-bottom:24px;line-height:1.5;}
    a{display:inline-block;padding:12px 24px;background:linear-gradient(135deg,#c9a84c,#b8902a);color:#0a0d14;font-weight:700;border-radius:10px;text-decoration:none;}
    </style></head>
    <body><div class="box">
    <div style="font-size:2.5rem;margin-bottom:16px">🔒</div>
    <h2>${title}</h2>
    <p>${message}</p>
    <a href="${ctaHref}">${ctaLabel}</a>
    </div></body></html>`,
    { status, headers: { "Content-Type": "text/html; charset=utf-8" } }
  );
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const livroId = searchParams.get("id");
    const tokenParam = searchParams.get("token");

    if (!livroId) {
      return NextResponse.json({ error: "Parâmetro id ausente." }, { status: 400 });
    }

    // 1. Verificar token real do Firebase Auth (Authorization header ou ?token=)
    const authUser = await verifyFirebaseRequest(req, tokenParam);
    if (!authUser) {
      return htmlAccessError(
        401,
        "Sessão Necessária",
        "Entre na sua conta antes de transferir este livro em PDF.",
        "/entrar?redirect=/minha-conta",
        "Entrar na Minha Conta"
      );
    }

    // 2. Buscar os dados do livro primeiro (permite autor/admin e fornece pdfUrl)
    const livroDoc = await firestoreGet("livros", livroId);
    if (!livroDoc || !livroDoc.fields) {
      return NextResponse.json({ error: "Material não encontrado." }, { status: 404 });
    }

    const vendedorId = String(parseFirestoreValue(livroDoc.fields.vendedorId) || "");
    let autorizado = isAdminEmail(authUser.email) || (vendedorId !== "" && vendedorId === authUser.uid);

    // 3. Verificar compra na coleção "compras" para o UID verificado
    if (!autorizado) {
      const comprasResult = await firestoreQuery("compras", [
        { field: "usuarioId", value: authUser.uid },
        { field: "materialId", value: livroId },
      ]);
      autorizado = comprasResult.length > 0;
    }

    // 4. Fallback: verificar em "vendas" com status aprovado
    if (!autorizado) {
      const vendasResult = await firestoreQuery("vendas", [
        { field: "usuarioId", value: authUser.uid },
        { field: "materialId", value: livroId },
        { field: "status", value: "aprovado" },
      ]);
      autorizado = vendasResult.length > 0;
    }

    if (!autorizado) {
      return htmlAccessError(
        403,
        "Acesso Restrito",
        "Este material não está na sua biblioteca. Adquira-o para ter acesso ao download.",
        `/livros/${encodeURIComponent(livroId)}`,
        "Ver Obra no Catálogo"
      );
    }

    const titulo = String(parseFirestoreValue(livroDoc.fields.titulo) || "livro");
    const pdfUrlRaw = parseFirestoreValue(livroDoc.fields.pdfUrl);
    const pdfUrl = typeof pdfUrlRaw === "string" ? pdfUrlRaw : "";

    if (!pdfUrl) {
      return NextResponse.json(
        { error: "Arquivo PDF não disponível para este material." },
        { status: 404 }
      );
    }

    // 4. Proxy do PDF com header de download (funciona para URLs UploadThing e locais)
    const slugTitulo = titulo
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9\s-]/g, "")
      .trim()
      .replace(/\s+/g, "-")
      .toLowerCase();
    const nomeArquivo = `${slugTitulo || "livro"}.pdf`;

    if (pdfUrl.startsWith("http")) {
      const pdfRes = await fetch(pdfUrl, { headers: { "User-Agent": "KHARINA/1.0" } });
      if (!pdfRes.ok) {
        return NextResponse.json({ error: "Erro ao obter o arquivo. Tente novamente." }, { status: 502 });
      }

      const headers = new Headers();
      headers.set("Content-Type", "application/pdf");
      headers.set("Content-Disposition", `attachment; filename="${nomeArquivo}"`);
      headers.set("Cache-Control", "no-store, no-cache");
      headers.set("X-Content-Type-Options", "nosniff");

      return new Response(pdfRes.body, { status: 200, headers });
    }

    // URL relativa (public/livros/...) — faz proxy com headers de download para não redirecionar para o path bruto
    const localUrl = new URL(pdfUrl, req.url);
    const localRes = await fetch(localUrl);
    if (localRes.ok) {
      const headers = new Headers();
      headers.set("Content-Type", "application/pdf");
      headers.set("Content-Disposition", `attachment; filename="${nomeArquivo}"`);
      headers.set("Cache-Control", "no-store, no-cache");
      headers.set("X-Content-Type-Options", "nosniff");

      return new Response(localRes.body, { status: 200, headers });
    }

    return NextResponse.redirect(localUrl);
  } catch (error: unknown) {
    console.error("[Download API Error]:", error);
    return NextResponse.json({ error: "Erro interno. Tente novamente." }, { status: 500 });
  }
}
