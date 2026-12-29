"use client";

import { useState, useEffect, useCallback } from "react";
import { onAuthStateChanged, User } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "@/services/firebase";
import { isAdminEmail, resolveUserRole, UserRole } from "@/utils/authRoles";
import { VendedorPublico } from "@/utils/marketplace";

export interface UsuarioProfile {
  uid: string;
  nome?: string;
  email?: string;
  whatsapp?: string;
  role?: string;
  criadoEm?: string;
}

export interface AuthProfileState {
  user: User | null;
  loading: boolean;
  role: UserRole;
  isAdmin: boolean;
  isVendedor: boolean;
  userProfile: UsuarioProfile | null;
  vendedorProfile: VendedorPublico | null;
  refreshProfile: () => Promise<void>;
  getToken: (forceRefresh?: boolean) => Promise<string | null>;
}

export function useAuthProfile(): AuthProfileState {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [userProfile, setUserProfile] = useState<UsuarioProfile | null>(null);
  const [vendedorProfile, setVendedorProfile] = useState<VendedorPublico | null>(null);

  const loadProfiles = useCallback(async (firebaseUser: User | null) => {
    if (!firebaseUser) {
      setUserProfile(null);
      setVendedorProfile(null);
      setLoading(false);
      return;
    }

    try {
      const [userSnap, sellerSnap] = await Promise.all([
        getDoc(doc(db, "usuarios", firebaseUser.uid)).catch(() => null),
        getDoc(doc(db, "vendedores", firebaseUser.uid)).catch(() => null),
      ]);

      if (userSnap?.exists()) {
        setUserProfile({
          uid: firebaseUser.uid,
          ...(userSnap.data() as Omit<UsuarioProfile, "uid">),
        });
      } else {
        setUserProfile({
          uid: firebaseUser.uid,
          nome: firebaseUser.displayName || undefined,
          email: firebaseUser.email || undefined,
        });
      }

      if (sellerSnap?.exists()) {
        setVendedorProfile({
          id: sellerSnap.id,
          ...(sellerSnap.data() as Omit<VendedorPublico, "id">),
        });
      } else {
        setVendedorProfile(null);
      }
    } catch {
      setUserProfile({
        uid: firebaseUser.uid,
        nome: firebaseUser.displayName || undefined,
        email: firebaseUser.email || undefined,
      });
      setVendedorProfile(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setLoading(true);
      void loadProfiles(firebaseUser);
    });
    return () => unsub();
  }, [loadProfiles]);

  const refreshProfile = useCallback(async () => {
    if (!user) return;
    await loadProfiles(user);
  }, [user, loadProfiles]);

  const getToken = useCallback(
    async (forceRefresh = false) => {
      if (!user) return null;
      try {
        return await user.getIdToken(forceRefresh);
      } catch {
        return null;
      }
    },
    [user]
  );

  const isAdmin =
    isAdminEmail(user?.email) || userProfile?.role === "admin";
  const isVendedor = Boolean(vendedorProfile) || userProfile?.role === "vendedor";
  const role = resolveUserRole({
    email: user?.email,
    storedRole: userProfile?.role,
    hasVendedorProfile: Boolean(vendedorProfile),
  });

  return {
    user,
    loading,
    role,
    isAdmin,
    isVendedor,
    userProfile,
    vendedorProfile,
    refreshProfile,
    getToken,
  };
}
