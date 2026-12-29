"use client";

import Link from "next/link";
import Image from "next/image";
import { useState, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { signOut } from "firebase/auth";
import { auth } from "@/services/firebase";
import { useAuthProfile } from "@/utils/useAuthProfile";
import { IconSearch, IconUser, IconClose, IconMenu } from "@/components/Icons";

export default function Header() {
  const router = useRouter();
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const { user, isAdmin, isVendedor } = useAuthProfile();

  const handleSearchSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const termo = searchQuery.trim();
    setSearchOpen(false);
    setMenuOpen(false);
    router.push(termo ? `/livros?q=${encodeURIComponent(termo)}` : "/livros");
  };

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const navItems = [
    { label: "Início", href: "/", exact: true },
    { label: "Livros", href: "/livros", exact: false },
    { label: "Cursos", href: "/cursos", exact: false },
    { label: "E-books", href: "/ebooks", exact: false },
    {
      label: isVendedor ? "Vender" : "Quero Vender",
      href: isVendedor ? "/vendedor" : "/quero-vender",
      exact: false,
    },
  ];

  return (
    <header
      id="main-header"
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        zIndex: 100,
        transition: "all 0.25s ease",
        background: scrolled ? "rgba(6, 9, 16, 0.96)" : "rgba(6, 9, 16, 0.85)",
        backdropFilter: "blur(16px)",
        WebkitBackdropFilter: "blur(16px)",
        borderBottom: "1px solid rgba(255,255,255,0.09)",
        boxShadow: scrolled ? "0 4px 20px rgba(0, 0, 0, 0.35)" : "none",
        padding: scrolled ? "10px 40px" : "14px 40px",
      }}
    >
      <div
        style={{
          maxWidth: "1200px",
          margin: "0 auto",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "16px",
        }}
      >
        {/* Logo */}
        <Link href="/" style={{ textDecoration: "none", flexShrink: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: "11px",
                overflow: "hidden",
                border: "1px solid rgba(201, 168, 76, 0.25)",
                boxShadow: "0 2px 10px rgba(201, 168, 76, 0.25)",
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
                width={38}
                height={38}
                style={{ objectFit: "cover", width: "100%", height: "100%" }}
                priority
              />
            </div>
            <div>
              <span
                style={{
                  fontFamily: "var(--font-playfair), Georgia, serif",
                  fontWeight: 700,
                  fontSize: "1.18rem",
                  color: "#ffffff",
                  letterSpacing: "0.04em",
                }}
              >
                <span style={{ color: "#3B82F6" }}>K</span>HARINA
              </span>
            </div>
          </div>
        </Link>

        {/* Nav Desktop */}
        <nav
          id="desktop-nav"
          className="hidden-mobile"
          style={{ display: "flex", alignItems: "center", gap: "4px" }}
        >
          {navItems.map((item) => {
            const isActive = item.exact
              ? pathname === item.href
              : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                style={{
                  color: isActive ? "#f0d080" : "#cbd5e1",
                  background: isActive ? "rgba(201,168,76,0.15)" : "transparent",
                  textDecoration: "none",
                  padding: "7px 15px",
                  borderRadius: "10px",
                  fontSize: "0.88rem",
                  fontWeight: isActive ? 700 : 500,
                  transition: "all 0.2s ease",
                }}
                onMouseEnter={(e) => {
                  if (!isActive) {
                    (e.currentTarget as HTMLElement).style.color = "#f0d080";
                    (e.currentTarget as HTMLElement).style.background = "#131b2e";
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isActive) {
                    (e.currentTarget as HTMLElement).style.color = "#cbd5e1";
                    (e.currentTarget as HTMLElement).style.background = "transparent";
                  }
                }}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right side: Search + Auth */}
        <div
          className="hidden-mobile"
          style={{ display: "flex", alignItems: "center", gap: "10px" }}
        >
          {/* Barra de pesquisa expansível */}
          <form onSubmit={handleSearchSubmit} style={{ display: "flex", alignItems: "center" }}>
            {searchOpen && (
              <input
                id="header-search-input"
                autoFocus
                type="search"
                placeholder="Pesquisar livros, autores..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    setSearchOpen(false);
                    setSearchQuery("");
                  }
                }}
                style={{
                  background: "#0d1320",
                  border: "1px solid rgba(255,255,255,0.15)",
                  borderRadius: "12px",
                  padding: "7px 14px",
                  color: "#f0f4f8",
                  fontSize: "0.85rem",
                  outline: "none",
                  width: "210px",
                  marginRight: "8px",
                }}
              />
            )}
            <button
              id="header-search-btn"
              type="button"
              aria-label="Pesquisar"
              onClick={() => {
                if (searchOpen && searchQuery.trim()) {
                  handleSearchSubmit();
                  return;
                }
                setSearchOpen(!searchOpen);
                if (searchOpen) setSearchQuery("");
              }}
              style={{
                background: searchOpen ? "rgba(201,168,76,0.15)" : "rgba(255,255,255,0.05)",
                border: "1px solid rgba(255,255,255,0.12)",
                borderRadius: "10px",
                width: "36px",
                height: "36px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                color: searchOpen ? "#f0d080" : "#9baab8",
                transition: "all 0.2s ease",
              }}
            >
              <IconSearch size={16} />
            </button>
          </form>

          <div
            style={{
              width: "1px",
              height: "22px",
              background: "#2a3346",
            }}
          />
          {user ? (
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              {isAdmin && (
                <Link
                  href="/admin"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "5px",
                    padding: "6px 12px",
                    borderRadius: "10px",
                    background: "rgba(245,158,11,0.15)",
                    border: "1px solid #F59E0B",
                    color: "#fbbf24",
                    textDecoration: "none",
                    fontSize: "0.8rem",
                    fontWeight: 700,
                  }}
                >
                  <span>⚙️</span>
                  <span>Admin</span>
                </Link>
              )}
              {isVendedor && (
                <Link
                  href="/vendedor"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "5px",
                    padding: "6px 12px",
                    borderRadius: "10px",
                    background: "rgba(201,168,76,0.15)",
                    border: "1px solid rgba(201,168,76,0.3)",
                    color: "#f0d080",
                    textDecoration: "none",
                    fontSize: "0.8rem",
                    fontWeight: 700,
                  }}
                >
                  <span>🏪</span>
                  <span>Vendedor</span>
                </Link>
              )}
              <Link
                href="/minha-conta"
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "5px 12px",
                  borderRadius: "12px",
                  background: "#0d1320",
                  border: "1px solid rgba(255,255,255,0.12)",
                  textDecoration: "none",
                }}
              >
                <div
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: "50%",
                    background: "#c9a84c",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#0a0d14",
                    fontSize: "0.75rem",
                    fontWeight: 700,
                  }}
                >
                  {(user.displayName || user.email || "U").charAt(0).toUpperCase()}
                </div>
                <span
                  style={{
                    fontSize: "0.84rem",
                    fontWeight: 600,
                    color: "#f0f4f8",
                    maxWidth: "105px",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {user.displayName || user.email?.split("@")[0]}
                </span>
              </Link>
              <button
                onClick={() => signOut(auth)}
                className="btn-outline"
                style={{
                  padding: "7px 14px",
                  fontSize: "0.8rem",
                  borderRadius: "10px",
                  cursor: "pointer",
                }}
              >
                Sair
              </button>
            </div>
          ) : (
            <>
              <Link
                href="/entrar"
                className="btn-outline"
                style={{ padding: "8px 18px", fontSize: "0.85rem", borderRadius: "11px" }}
              >
                Entrar
              </Link>
              <Link
                href="/criar-conta"
                className="btn-primary"
                style={{ padding: "8px 18px", fontSize: "0.85rem", borderRadius: "11px" }}
              >
                Criar Conta
              </Link>
            </>
          )}
        </div>

        {/* Mobile: Role badge + Search + Burger */}
        <div className="show-mobile" style={{ display: "none", alignItems: "center", gap: "8px" }}>
          {user && isAdmin && (
            <Link
              href="/admin"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "4px",
                padding: "5px 10px",
                borderRadius: "10px",
                background: "rgba(245,158,11,0.15)",
                border: "1px solid #F59E0B",
                color: "#fbbf24",
                fontSize: "0.74rem",
                fontWeight: 700,
                textDecoration: "none",
              }}
            >
              <span>⚙️</span>
              <span>Admin</span>
            </Link>
          )}
          {user && !isAdmin && isVendedor && (
            <Link
              href="/vendedor"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "4px",
                padding: "5px 10px",
                borderRadius: "10px",
                background: "rgba(201,168,76,0.15)",
                border: "1px solid rgba(201,168,76,0.3)",
                color: "#f0d080",
                fontSize: "0.74rem",
                fontWeight: 700,
                textDecoration: "none",
              }}
            >
              <span>🏪</span>
              <span>Vendedor</span>
            </Link>
          )}
          <button
            aria-label="Pesquisar"
            onClick={() => setSearchOpen(!searchOpen)}
            style={{
              background: "#0d1320",
              border: "1px solid rgba(255,255,255,0.12)",
              borderRadius: "9px",
              cursor: "pointer",
              color: "#f0f4f8",
              padding: "7px",
              display: "flex",
              alignItems: "center",
            }}
          >
            <IconSearch size={17} />
          </button>
          <button
            id="mobile-menu-btn"
            aria-label="Abrir menu"
            onClick={() => setMenuOpen(!menuOpen)}
            style={{
              background: "#0d1320",
              border: "1px solid rgba(255,255,255,0.12)",
              borderRadius: "9px",
              cursor: "pointer",
              color: "#f0f4f8",
              padding: "6px",
              display: "flex",
              alignItems: "center",
            }}
          >
            {menuOpen ? <IconClose size={20} /> : <IconMenu size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile search bar */}
      {searchOpen && (
        <form onSubmit={handleSearchSubmit} style={{ padding: "10px 16px", borderTop: "1px solid rgba(255,255,255,0.09)", display: "flex", gap: "8px", marginTop: "8px" }}>
          <input
            autoFocus
            type="search"
            placeholder="Pesquisar livros, autores..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              flex: 1,
              background: "#0d1320",
              border: "1px solid rgba(255,255,255,0.15)",
              borderRadius: "10px",
              padding: "9px 14px",
              color: "#f0f4f8",
              fontSize: "0.9rem",
              outline: "none",
            }}
          />
          <button
            type="submit"
            style={{
              background: "#c9a84c",
              color: "#0a0d14",
              border: "none",
              borderRadius: "10px",
              padding: "0 16px",
              fontWeight: 700,
              fontSize: "0.85rem",
              cursor: "pointer",
            }}
          >
            Ir
          </button>
        </form>
      )}

      {/* Mobile Menu */}
      {menuOpen && (
        <div
          style={{
            background: "#0d1320",
            borderTop: "1px solid rgba(255,255,255,0.09)",
            padding: "16px 20px 24px",
            marginTop: "10px",
            borderRadius: "0 0 16px 16px",
            boxShadow: "0 12px 30px rgba(0, 0, 0, 0.35)",
          }}
        >
          {[
            { label: "Início", href: "/" },
            { label: "Livros Digitais", href: "/livros" },
            { label: "Vídeo-Aulas", href: "/cursos" },
            { label: "E-books", href: "/ebooks" },
            { label: isVendedor ? "Painel do Vendedor" : "Quero Vender", href: isVendedor ? "/vendedor" : "/quero-vender" },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMenuOpen(false)}
              style={{
                display: "block",
                color: pathname === item.href ? "#c9a84c" : "#f0f4f8",
                fontWeight: pathname === item.href ? 700 : 500,
                textDecoration: "none",
                padding: "12px 0",
                borderBottom: "1px solid rgba(255,255,255,0.07)",
                fontSize: "0.98rem",
              }}
            >
              {item.label}
            </Link>
          ))}
          <div style={{ display: "flex", gap: "12px", marginTop: "18px" }}>
            {user ? (
              <div style={{ display: "flex", flexDirection: "column", width: "100%", gap: "10px" }}>
                <div style={{ display: "flex", width: "100%", alignItems: "center", justifyContent: "space-between", padding: "10px 14px", borderRadius: "12px", background: "#0d1320", border: "1px solid rgba(255,255,255,0.09)" }}>
                  <span style={{ fontSize: "0.85rem", color: "#f0f4f8", fontWeight: 600, display: "flex", alignItems: "center", gap: "8px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    <IconUser size={16} style={{ color: "#c9a84c", flexShrink: 0 }} /> {user.displayName || user.email}
                  </span>
                  <button
                    onClick={() => { setMenuOpen(false); signOut(auth); }}
                    className="btn-outline"
                    style={{ padding: "5px 12px", fontSize: "0.75rem", flexShrink: 0, borderRadius: "8px" }}
                  >
                    Sair
                  </button>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                  {isAdmin && (
                    <Link
                      href="/admin"
                      onClick={() => setMenuOpen(false)}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "6px",
                        padding: "11px",
                        borderRadius: "10px",
                        background: "rgba(245,158,11,0.15)",
                        border: "1px solid #F59E0B",
                        color: "#fbbf24",
                        fontWeight: 700,
                        fontSize: "0.85rem",
                        textDecoration: "none",
                      }}
                    >
                      <span>⚙️</span>
                      <span>Painel Admin</span>
                    </Link>
                  )}
                  {isVendedor ? (
                    <Link
                      href="/vendedor"
                      onClick={() => setMenuOpen(false)}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "6px",
                        padding: "11px",
                        borderRadius: "10px",
                        background: "rgba(201,168,76,0.15)",
                        border: "1px solid rgba(201,168,76,0.3)",
                        color: "#f0d080",
                        fontWeight: 700,
                        fontSize: "0.85rem",
                        textDecoration: "none",
                      }}
                    >
                      <span>🏪</span>
                      <span>Painel Vendedor</span>
                    </Link>
                  ) : !isAdmin ? (
                    <Link
                      href="/quero-vender"
                      onClick={() => setMenuOpen(false)}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "6px",
                        padding: "11px",
                        borderRadius: "10px",
                        background: "rgba(201,168,76,0.15)",
                        border: "1px solid rgba(201,168,76,0.3)",
                        color: "#f0d080",
                        fontWeight: 700,
                        fontSize: "0.85rem",
                        textDecoration: "none",
                      }}
                    >
                      <span>🚀</span>
                      <span>Quero Vender</span>
                    </Link>
                  ) : null}
                  <Link
                    href="/minha-conta"
                    onClick={() => setMenuOpen(false)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "6px",
                      padding: "11px",
                      borderRadius: "10px",
                      background: "#101726",
                      border: "1px solid rgba(255,255,255,0.12)",
                      color: "#f0f4f8",
                      fontWeight: 600,
                      fontSize: "0.85rem",
                      textDecoration: "none",
                    }}
                  >
                    <span>📚</span>
                    <span>Minha Conta</span>
                  </Link>
                </div>
              </div>
            ) : (
              <>
                <Link
                  href="/entrar"
                  onClick={() => setMenuOpen(false)}
                  className="btn-outline"
                  style={{ flex: 1, justifyContent: "center", padding: "11px", borderRadius: "11px" }}
                >
                  Entrar
                </Link>
                <Link
                  href="/criar-conta"
                  onClick={() => setMenuOpen(false)}
                  className="btn-primary"
                  style={{ flex: 1, justifyContent: "center", padding: "11px", borderRadius: "11px" }}
                >
                  Criar Conta
                </Link>
              </>
            )}
          </div>
        </div>
      )}

      <style>{`
        @media (max-width: 768px) {
          .hidden-mobile { display: none !important; }
          .show-mobile { display: flex !important; }
          #main-header { padding: 12px 16px !important; }
        }
        @media (min-width: 769px) {
          .show-mobile { display: none !important; }
        }
      `}</style>
    </header>
  );
}
