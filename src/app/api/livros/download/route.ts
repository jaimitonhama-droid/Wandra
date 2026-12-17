import { NextResponse } from "next/server";
import { firestoreGet, firestoreQuery, parseFirestoreValue } from "@/utils/firestoreRest";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const livroId = searchParams.get("id");
    const userId = searchParams.get("uid");

    if (!livroId || !userId) {
      return NextResponse.json({ error: "Parâmetros inválidos." }, { status: 400 });
    }

    // 1. Verificar compra na coleção "compras"
    const comprasResult = await firestoreQuery("compras", [
      { field: "usuarioId", value: userId },
      { field: "materialId", value: livroId },
    ]);

    let autorizado = comprasResult.length > 0;

    // 2. Fallback: verificar em "vendas" com status aprovado
    if (!autorizado) {
      const vendasResult = await firestoreQuery("vendas", [
        { field: "usuarioId", value: userId },
        { field: "materialId", value: livroId },
        { field: "status", value: "aprovado" },
      ]);
      autorizado = vendasResult.length > 0;
    }

    if (!autorizado) {
      return new Response(
        `<!DOCTYPE html>
        <html lang="pt">
        <head><meta charset="UTF-8"><title>Acesso Negado</title>
        <style>body{font-family:sans-serif;background:#060910;color:#f0f4f8;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;text-align:center;}
        .box{max-width:400px;padding:40px;background:#0a0d14;border:1px solid rgba(201,168,76,0.3);border-radius:16px;}
        h2{color:#c9a84c;margin-bottom:12px;}p{color:#9baab8;margin-bottom:24px;}
        a{display:inline-block;padding:12px 24px;background:linear-gradient(135deg,#c9a84c,#b8902a);color:#0a0d14;font-weight:700;border-radius:10px;text-decoration:none;}
        </style></head>
        <body><div class="box">
        <div style="font-size:2.5rem;margin-bottom:16px">🔒</div>
        <h2>Acesso Restrito</h2>
        <p>Este material não está na sua biblioteca. Adquira-o para ter acesso ao download.</p>
        <a href="/livros">Ver Catálogo</a>
        </div></body></html>`,
        { status: 403, headers: { "Content-Type": "text/html; charset=utf-8" } }
      );
    }

    // 3. Buscar os dados do livro (pdfUrl e título)
    const livroDoc = await firestoreGet("livros", livroId);
    if (!livroDoc || !livroDoc.fields) {
      return NextResponse.json({ error: "Material não encontrado." }, { status: 404 });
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
      const pdfRes = await fetch(pdfUrl, { headers: { "User-Agent": "Sabedoria-Digital/1.0" } });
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
