import { create } from "zustand";
import { useAuthStore } from "@/features/auth/auth.store";
import { ChangePasswordDto, UpdateProfileDto } from "./user.types";
import { userApi } from "./user.api";
import { UpdateStaffDto } from "../auth/auth.types";

type Result = { success: boolean; message: string };

type UserStore = {
  saving: boolean;
  changingPassword: boolean;

  updateProfile: (dto: UpdateStaffDto) => Promise<Result>;
  changePassword: (dto: ChangePasswordDto) => Promise<Result>;

};

export const useUserStore = create<UserStore>((set) => ({
  saving: false,
  changingPassword: false,
updateProfile: async (dto) => {
  set({ saving: true });
  try {
    const res = await userApi.updateProfile(dto);

    // Backend response mein updated user object nested ho sakta hai (res.data / res.user / res)
    const serverUser =
      (res as any)?.data?.user ??
      (res as any)?.data ??
      (res as any)?.user ??
      {};

    const currentUser = useAuthStore.getState().user;
    if (currentUser) {
      const updatedUser = {
        ...currentUser,
        ...dto,
        ...(typeof serverUser === "object" && serverUser !== null
          ? serverUser
          : {}),
      };

      useAuthStore.setState({ user: updatedUser });

      // Agar auth store mein setUser ya persist helper hai to usay bhi sync rakhein
      const setUserFn = (useAuthStore.getState() as any)?.setUser;
      if (typeof setUserFn === "function") {
        setUserFn(updatedUser);
      }
    }

    set({ saving: false });
    return {
      success: true,
      message: (res as any)?.message ?? "Profile updated",
    };
  } catch (e: any) {
    set({ saving: false });
    return {
      success: false,
      message:
        e?.response?.data?.message ?? e?.message ?? "Something went wrong",
    };
  }
},
  changePassword: async (dto) => {
    set({ changingPassword: true });
    try {
      const res = await userApi.changePassword(dto);
      set({ changingPassword: false });
      // Every other device is signed out.
      const ended = Number((res?.data as { otherSessionsEnded?: number } | undefined)?.otherSessionsEnded ?? 0);
      return {
        success: true,
        message: ended
          ? `Password changed. Signed out on ${ended} other ${ended === 1 ? "device" : "devices"}.`
          : "Password changed",
      };
    } catch (e: any) {
      set({ changingPassword: false });
      return {
        success: false,
        // "Current password is incorrect" / "Choose a password different from the current one"
        message: e?.response?.data?.message ?? "Something went wrong",
      };
    }
  },
}));
