import { http } from "@/shared/api/http";
import {
    ChangePasswordDto,
  ChangePasswordResponse,

} from "./user.types";
import { ProfileResponse, UpdateStaffDto } from "../auth/auth.types";

export const userApi = {
  changePassword: async (payload: ChangePasswordDto): Promise<ChangePasswordResponse> => {
    const res = await http.post<ChangePasswordResponse>("admin/auth/password/change", payload);

    console.log(res.data,"USER PRoFILE")
    return res.data;
  },


  updateProfile: async (payload: UpdateStaffDto): Promise<ProfileResponse> => {
    const res = await http.patch<ProfileResponse>("admin/auth/me",payload);

    console.log(res.data,"[updateProfile]")
    return res.data;
  },
}