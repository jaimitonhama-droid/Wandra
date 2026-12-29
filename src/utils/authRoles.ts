export const ADMIN_EMAILS = ["jaimitonhama@gmail.com"] as const;

export type UserRole = "cliente" | "vendedor" | "admin";

export interface MarketplaceConfig {
  comissaoPadrao: number;
  garantiaDias: number;
  saqueMinimo: number;
  aprovacaoAutomaticaVendedor: boolean;
  atualizadoEm?: string;
}

export const DEFAULT_MARKETPLACE_CONFIG: MarketplaceConfig = {
  comissaoPadrao: 20,
  garantiaDias: 3,
  saqueMinimo: 250,
  aprovacaoAutomaticaVendedor: false,
};

export function isAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return ADMIN_EMAILS.includes(email.toLowerCase() as (typeof ADMIN_EMAILS)[number]);
}

export function resolveUserRole(params: {
  email?: string | null;
  storedRole?: string | null;
  hasVendedorProfile?: boolean;
}): UserRole {
  if (isAdminEmail(params.email) || params.storedRole === "admin") {
    return "admin";
  }
  if (params.hasVendedorProfile || params.storedRole === "vendedor") {
    return "vendedor";
  }
  return "cliente";
}
