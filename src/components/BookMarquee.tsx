"use client";

import Image from "next/image";
import Link from "next/link";

export interface MarqueeBookItem {
  id: string;
  href: string;
  titulo: string;
  preco: number;
  capaUrl?: string;
}

export default function BookMarquee({
  items,
  marginTop = "34px",
}: {
  items: MarqueeBookItem[];
  marginTop?: string;
}) {
  if (items.length === 0) return null;
  const duplicados = [...items, ...items];

  return (
    <div
      className="kharina-marquee-wrap"
      style={{
        position: "relative",
        zIndex: 1,
        maxWidth: "1200px",
        margin: `${marginTop} auto 0`,
        paddingTop: "18px",
        borderTop: "1px solid rgba(255,255,255,0.07)",
        overflow: "hidden",
        WebkitMaskImage:
          "linear-gradient(90deg, transparent 0%, #000 7%, #000 93%, transparent 100%)",
        maskImage:
          "linear-gradient(90deg, transparent 0%, #000 7%, #000 93%, transparent 100%)",
      }}
    >
      <div className="kharina-marquee-track">
        {duplicados.map((item, idx) => (
          <Link
            key={`${item.id}-${idx}`}
            href={item.href}
            className="kharina-marquee-card"
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              minWidth: "245px",
              maxWidth: "245px",
              padding: "9px 12px",
              borderRadius: "12px",
              background: "rgba(13, 19, 32, 0.85)",
              border: "1px solid rgba(255,255,255,0.08)",
              textDecoration: "none",
              flexShrink: 0,
              transition: "border-color 0.2s, transform 0.2s",
            }}
          >
            <div
              style={{
                position: "relative",
                width: "44px",
                height: "62px",
                borderRadius: "6px",
                overflow: "hidden",
                flexShrink: 0,
                background: "#080c14",
                border: "1px solid rgba(255,255,255,0.1)",
              }}
            >
              <Image
                src={item.capaUrl || "/capas/capa_empreendedorismo.jpg"}
                alt={item.titulo}
                fill
                unoptimized
                sizes="50px"
                style={{ objectFit: "cover" }}
              />
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div
                style={{
                  color: "#f0f4f8",
                  fontSize: "0.78rem",
                  fontWeight: 700,
                  lineHeight: 1.25,
                  display: "-webkit-box",
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: "vertical",
                  overflow: "hidden",
                  marginBottom: "4px",
                }}
              >
                {item.titulo}
              </div>
              <div
                style={{
                  color: "#c9a84c",
                  fontSize: "0.76rem",
                  fontWeight: 800,
                }}
              >
                {Number(item.preco || 0).toLocaleString()} MT
              </div>
            </div>
          </Link>
        ))}
      </div>

      <style>{`
        .kharina-marquee-track {
          display: flex;
          gap: 14px;
          width: max-content;
          animation: kharina-marquee 34s linear infinite;
        }
        .kharina-marquee-wrap:hover .kharina-marquee-track {
          animation-play-state: paused;
        }
        .kharina-marquee-card:hover {
          border-color: rgba(201, 168, 76, 0.45) !important;
          transform: translateY(-2px);
        }
        @keyframes kharina-marquee {
          0% {
            transform: translateX(0);
          }
          100% {
            transform: translateX(-50%);
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .kharina-marquee-track {
            animation: none;
            overflow-x: auto;
            width: 100%;
          }
        }
      `}</style>
    </div>
  );
}
