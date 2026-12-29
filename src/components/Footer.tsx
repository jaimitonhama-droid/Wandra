"use client";

import Link from "next/link";
import Image from "next/image";

export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer
      id="main-footer"
      style={{
        background: "#101726",
        borderTop: "1px solid rgba(255,255,255,0.09)",
        padding: "48px 40px 32px",
      }}
    >
      <div
        style={{
          maxWidth: "1200px",
          margin: "0 auto",
        }}
      >
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "2fr 1fr 1fr 1fr",
            gap: "40px",
            marginBottom: "40px",
          }}
          className="footer-grid"
        >
          {/* Marca */}
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "16px" }}>
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: "10px",
                  overflow: "hidden",
                  border: "1px solid rgba(201, 168, 76, 0.25)",
                  background: "#c9a84c",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  position: "relative",
                  flexShrink: 0,
                }}
              >
                <Image
                  src="/logo.png"
                  alt="Logo KHARINA"
                  width={36}
                  height={36}
                  style={{ objectFit: "cover", width: "100%", height: "100%" }}
                />
              </div>
              <span
                style={{
                  fontFamily: "var(--font-playfair), Georgia, serif",
                  fontWeight: 700,
                  fontSize: "1.15rem",
                  color: "#ffffff",
                  letterSpacing: "0.04em",
                }}
              >
                <span style={{ color: "#3B82F6" }}>K</span>HARINA
              </span>
            </div>
            <p style={{ color: "#9baab8", fontSize: "0.88rem", lineHeight: 1.7, maxWidth: "280px" }}>
              A sua plataforma e marketplace de conhecimento em Moçambique. Aprenda ou publique os seus livros e cursos com qualidade.
            </p>
          </div>

          {/* Links Plataforma */}
          <div>
            <h4 style={{ color: "#f0f4f8", fontWeight: 700, fontSize: "0.9rem", marginBottom: "16px", letterSpacing: "0.03em" }}>
              Plataforma
            </h4>
            {[
              { label: "Livros", href: "/livros" },
              { label: "Cursos", href: "/cursos" },
              { label: "E-books", href: "/ebooks" },
              { label: "Quero Vender", href: "/quero-vender" },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                style={{ display: "block", color: "#9baab8", textDecoration: "none", fontSize: "0.88rem", marginBottom: "10px", transition: "color 0.2s" }}
                onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.color = "#c9a84c"; }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.color = "#9baab8"; }}
              >
                {item.label}
              </Link>
            ))}
          </div>

          {/* Links Conta */}
          <div>
            <h4 style={{ color: "#f0f4f8", fontWeight: 700, fontSize: "0.9rem", marginBottom: "16px", letterSpacing: "0.03em" }}>
              Conta
            </h4>
            {[
              { label: "Criar Conta", href: "/criar-conta" },
              { label: "Entrar", href: "/entrar" },
              { label: "Minha Biblioteca", href: "/minha-conta" },
              { label: "Painel do Vendedor", href: "/vendedor" },
            ].map((item) => (
              <Link
                key={item.label}
                href={item.href}
                style={{ display: "block", color: "#9baab8", textDecoration: "none", fontSize: "0.88rem", marginBottom: "10px", transition: "color 0.2s" }}
                onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.color = "#c9a84c"; }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.color = "#9baab8"; }}
              >
                {item.label}
              </Link>
            ))}
          </div>

          {/* Suporte */}
          <div>
            <h4 style={{ color: "#f0f4f8", fontWeight: 700, fontSize: "0.9rem", marginBottom: "16px", letterSpacing: "0.03em" }}>
              Suporte
            </h4>
            {[
              { label: "Explorar Categorias", href: "/#categorias" },
              { label: "Depoimentos", href: "/#depoimentos" },
              { label: "Garantia e Segurança", href: "/#confianca" },
              { label: "Painel do Aluno", href: "/minha-conta" },
            ].map((item) => (
              <Link
                key={item.label}
                href={item.href}
                style={{ display: "block", color: "#9baab8", textDecoration: "none", fontSize: "0.88rem", marginBottom: "10px", transition: "color 0.2s" }}
                onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.color = "#c9a84c"; }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.color = "#9baab8"; }}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>

        {/* Divider e Copyright */}
        <div
          style={{
            borderTop: "1px solid rgba(255,255,255,0.14)",
            paddingTop: "24px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "12px",
          }}
        >
          <p style={{ color: "#9baab8", fontSize: "0.82rem" }}>
            © {year} KHARINA. Todos os direitos reservados. Moçambique
          </p>
          <p style={{ color: "#9baab8", fontSize: "0.82rem" }}>
            Pagamentos seguros via{" "}
            <span style={{ color: "#c9a84c", fontWeight: 700 }}>M-Pesa & e-Mola</span>
          </p>
        </div>
      </div>

      <style>{`
        @media (max-width: 768px) {
          #main-footer {
            padding: 36px 16px 24px !important;
          }
          .footer-grid {
            grid-template-columns: 1fr 1fr !important;
            gap: 28px !important;
          }
        }
        @media (max-width: 480px) {
          .footer-grid {
            grid-template-columns: 1fr !important;
            gap: 24px !important;
          }
        }
      `}</style>
    </footer>
  );
}
