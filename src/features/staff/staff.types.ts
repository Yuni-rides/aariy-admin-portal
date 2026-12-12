/**
 * A role id from Roles & Permissions (built-in ids like "CSR", or a custom role id).
 * "SUPER_ADMIN" has full access; every other role gets only its permissions.
 */
export type StaffRole = string;

/** PENDING = invited, setup link not used yet. */
export type StaffStatus = "ACTIVE" | "PENDING" | "DEACTIVATED";

export type SetupLinkKind = "SETUP" | "RESET";

export type StaffMember = {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
  customRoleId?: string | null;
  roleName?: string | null;
  permissionsSummary?: string | null;
  status: StaffStatus;
  setupLinkExpired?: boolean;
  twoStepEnabled?: boolean;
  lockedUntil?: string | null;
  lastLoginAt?: string | null;
  deactivatedAt?: string | null;
  createdAt?: string;
  suspended?: boolean;

  // Legacy / optional UI fields kept for backward compatibility
  invitedBy?: string | null;
  invitedAt?: string;
  /** Two-step sign-in (authenticator app) is set up. Required before launch for every active account. */
  mfaEnabled?: boolean;
  /** When the latest setup / reset link stops working. */
  linkExpiresAt?: string | null;
};
export type InviteStaffDto = {
  name: string;
  email: string;
  /** Any role except super admin. */
  role: StaffRole;
};

/** A one-time link returned after invite or reset; shown once so staff can send it on. */
export type IssuedLink = {
  kind: SetupLinkKind;
  staffName: string;
  link?:string,
  email: string;
  url: string;
  expiresAt: string;
};

export type StaffListMeta = {
  page: number;
  limit: number;
  total: number;
};

export type StaffWithoutTwoStep = {
  id: string;
  name: string;
};

export type GetStaffParams = {
  page?: number;
  limit?: number;
  status?: StaffStatus | "";
  /** Built-in role key or custom role id. */
  role?: string;
  search?: string;
};

export type GetStaffApiResponse = {
  status: boolean;
  code: string;
  message: string;
  data: {
    data: StaffMember[];
    meta: StaffListMeta;
    withoutTwoStep?: StaffWithoutTwoStep[];
  };
};





//
export type InviteStaffPayload = {
  fullName: string;
  email: string;
  role: string;
};

export type InviteStaffData = {
  id: string;
  role: string;
  customRoleId?: string | null;
  roleName?: string | null;
  status: StaffStatus;
  mfaEnrolled?: boolean;
  setupLink?: string;
  setupLinkExpiresAt?: string;
};

export type InviteStaffApiResponse = {
  status: boolean;
  code: string;
  message: string;
  data: InviteStaffData;
};



//
export type IssueStaffLinkPayload = {
  kind: SetupLinkKind;
};

export type IssueStaffLinkData = {
  id: string;
  kind: SetupLinkKind;
  link: string;
  expiresAt: string;
};

export type IssueStaffLinkApiResponse = {
  status: boolean;
  code: string;
  message: string;
  data: IssueStaffLinkData;
};

/** Role change, deactivate and reactivate all answer with the changed fields. */
export type StaffActionApiResponse = {
  status: boolean;
  code: string;
  message: string;
  data: Partial<Pick<StaffMember, "id" | "role" | "customRoleId" | "roleName" | "status">>;
};
