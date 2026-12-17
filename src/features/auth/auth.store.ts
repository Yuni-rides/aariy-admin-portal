import { create } from "zustand";
import { persist } from "zustand/middleware";
import Cookies from "js-cookie";
import { authApi } from "./auth.api";
import { AuthUser, LoginDto, SetPasswordDto } from "./auth.types";

type Result = { success: boolean; message: string };

type AuthStore = {
  user: AuthUser | null;
  accessToken: string | null;
  refreshToken: string | null;
  loading: boolean;
  error: string | null;

  login: (dto: LoginDto) => Promise<Result>;
  getProfile: () => Promise<Result>;
  logout: (fcmToken: string) => Promise<void>;
  setPassword: (dto: SetPasswordDto) => Promise<Result & { email?: string }>;
  /** Saves new tokens after login or a refresh, and keeps the "token" cookie in step. */
  setTokens: (accessToken: string, refreshToken?: string | null) => void;
};

const COOKIE_OPTIONS = { expires: 1, sameSite: "lax" as const }; // 1 day

/** Removes every trace of the session from this browser. */
const clearSession = () => {
  Cookies.remove("token");
  localStorage.removeItem("auth-storage");
};

export const useAuthStore = create<AuthStore>()(
  persist(
    (set) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      loading: false,
      error: null,

      // ── Tokens ────────────────────────────────────────
      setTokens: (accessToken, refreshToken) => {
        Cookies.set("token", accessToken, COOKIE_OPTIONS);
        set({ accessToken, ...(refreshToken ? { refreshToken } : {}) });
      },

      // ── Login ─────────────────────────────────────────
      login: async (dto) => {
        set({ loading: true, error: null });
        try {
          const res = await authApi.login(dto);

          if (!res.status || !res.data) {
            const message = res.message ?? "Invalid email or password";
            set({ loading: false, error: message });
            return { success: false, message };
          }

          const apiUser = res.data.staff;
          const user: AuthUser = {
            id: apiUser.id,
            email: apiUser.email,
            fullName: apiUser.fullName,
            firstName:apiUser.firstName ??'',
                        lastName:apiUser.lastName ??'',

            role: apiUser.role,
            permissions: apiUser.permissions ?? [],
            access: apiUser.access,
            customRoleId: apiUser.customRoleId ?? null,
            mfaEnabled: apiUser.mfaEnabled,
            lastSignInAt: apiUser.lastSignInAt,
          };

          const accessToken = res.data.accessToken;
          const refreshToken = res.data.refreshToken ?? null;

          Cookies.set("token", accessToken, COOKIE_OPTIONS);
          set({ user, accessToken, refreshToken, loading: false });

          return { success: true, message: res.message };
        } catch (e: any) {
          const message = e?.response?.data?.message ?? "Login failed";
          set({ loading: false, error: message });
          return { success: false, message };
        }
      },

      // ── Profile ───────────────────────────────────────
      getProfile: async () => {
        try {
          const res = await authApi.getProfile();
          if (res.status === true && res.data) {
            const apiUser = res.data;
            const user: AuthUser = {
              id: apiUser.id,
              email: apiUser.email,
              phone:apiUser.phone,
              fullName: apiUser.fullName,
              profileImageUrl:apiUser.profileImageUrl,
                          firstName:apiUser.firstName ??'',
                        lastName:apiUser.lastName ??'',
                        
              role: apiUser.role,
              permissions: apiUser.permissions ?? [],
              access: apiUser.access,
              customRoleId: apiUser.customRoleId ?? null,
              mfaEnabled: apiUser.mfaEnabled,
              lastSignInAt: apiUser.lastSignInAt,
            };
            set({ user });
            return { success: true, message: res.message };
          }
          return { success: false, message: res.message ?? "Failed to fetch profile" };
        } catch (e: any) {
          const message = e?.response?.data?.message ?? "Failed to fetch profile";
          return { success: false, message };
        }
      },

      // ── Logout ────────────────────────────────────────
      logout: async (fcmToken) => {
        try {
          await authApi.logout({ fcmToken });
        } catch (error) {
          console.error("Logout API failed", error);
        } finally {
          // Sign out on this device even if the API call failed.
          clearSession();
          set({ user: null, accessToken: null, refreshToken: null });
          window.location.href = "/login";
        }
      },

      // ── Set password ──────────────────────────────────
      setPassword: async (dto) => {
        set({ loading: true, error: null });
        try {
          const res = await authApi.setPassword(dto);
          set({ loading: false });
          return { success: res.status !== false, message: res.message, email: res.data?.email };
        } catch (e: any) {
          const raw = e?.response?.data?.message ?? "Failed to set password";
          const message = Array.isArray(raw) ? raw.join(", ") : raw;
          set({ loading: false, error: message });
          return { success: false, message };
        }
      },
    }),
    {
      name: "auth-storage",
      // Only these are saved in localStorage; loading/error start fresh on every page load.
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
      }),
    },
  ),
);

// Another tab refreshed the tokens: load them here too, so this tab doesn't
// send an old refresh token that the server has already replaced.
if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === "auth-storage") useAuthStore.persist.rehydrate();
  });
}