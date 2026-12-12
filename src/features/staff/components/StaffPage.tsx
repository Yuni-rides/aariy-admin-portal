"use client";

import { useEffect, useMemo, useState } from "react";
import { MoreHorizontal, Search } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/DropdownMenu";
import { FilterSelect } from "@/components/ui/FilterSelect";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { Pagination } from "@/components/ui/Pagination";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/Table";
import { toast } from "@/hooks/useToast";
import { useAccess } from "@/features/auth/useAccess";
import { useRolesStore } from "@/features/roles/roles.store";
import { isCurrentUser, useStaffStore } from "../staff.store";
import { InviteStaffDto, IssuedLink, StaffMember, StaffStatus } from "../staff.types";
import { formatLastLogin, isValidEmail, staffStatusLabelMap, staffStatusToneMap } from "../staff.helpers";
import { IssuedLinkDialog } from "./IssuedLinkDialog";

type Result = { success: boolean; message: string };

const ALL = "ALL";
const PAGE_SIZE = 20;
const labelClass = "mb-1.5 block text-[13px] font-normal text-muted-foreground";
const EMPTY_INVITE = { name: "", email: "", role: "" };

/** The value used for a member's role in API calls: custom role id, else the built-in key. */
const roleValue = (m: StaffMember) => m.customRoleId ?? m.role;

export default function StaffPage() {
  const {
    staff,
    meta,
    loading,
    error,
    saving,
    fetchStaff,
    inviteStaff,
    issueLink,
    changeRole,
    deactivate,
    reactivate,
  } = useStaffStore();
  const { roles, fetchRoles } = useRolesStore();
  const can = useAccess();
  const canManage = can("staff.manage");

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState(ALL);
  const [statusFilter, setStatusFilter] = useState(ALL);
  const [page, setPage] = useState(1);

  const [invite, setInvite] = useState(EMPTY_INVITE);
  const [inviteErrors, setInviteErrors] = useState<Record<string, string>>({});
  const [issued, setIssued] = useState<IssuedLink | null>(null);
  const [toDeactivate, setToDeactivate] = useState<StaffMember | null>(null);

  useEffect(() => {
    fetchRoles();
  }, [fetchRoles]);

  useEffect(() => setPage(1), [search, roleFilter, statusFilter]);

  useEffect(() => {
    const t = setTimeout(
      () =>
        fetchStaff({
          page,
          limit: PAGE_SIZE,
          search: search.trim(),
          role: roleFilter === ALL ? undefined : roleFilter,
          status: statusFilter === ALL ? undefined : (statusFilter as StaffStatus),
        }),
      250,
    );
    return () => clearTimeout(t);
  }, [fetchStaff, page, search, roleFilter, statusFilter]);

  // Dropdowns are filled from GET /admin/roles: built-in key or custom role id, shown by name.
  const roleOptions = useMemo(() => roles.map((r) => ({ value: r.id, label: r.name })), [roles]);
  const chosenRole = roles.find((r) => r.id === invite.role);

  const notify = <T extends Result>(res: T): T => {
    toast(
      res.success
        ? { title: res.message }
        : { variant: "destructive", title: "Action failed", description: res.message },
    );
    return res;
  };

  const submitInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: Record<string, string> = {};
    if (!invite.name.trim()) errors.name = "Name is required";
    if (!isValidEmail(invite.email)) errors.email = "Enter a valid email";
    if (!invite.role) errors.role = "Choose a role";
    setInviteErrors(errors);
    if (Object.keys(errors).length) return;

    const res = notify(await inviteStaff(invite as InviteStaffDto));
    if (res.success) {
      setInvite(EMPTY_INVITE);
      if (res.link) setIssued(res.link);
    }
  };

  const handleLink = async (m: StaffMember) => {
    const res = notify(await issueLink(m.id));
    if (res.success && res.link) setIssued(res.link);
  };

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-semibold">Staff</h1>
        <p className="text-[13px] text-muted-foreground">
          Super admin has full access. Staff only get the permissions of their role.
        </p>
      </div>

      {/* Invite */}
      {canManage && (
        <Card className="rounded-2xl p-[18px] shadow-none">
          <form onSubmit={submitInvite} noValidate className="flex flex-wrap items-start gap-3">
            <div className="min-w-[180px] flex-1">
              <Label htmlFor="invite-name" className={labelClass}>
                Name
              </Label>
              <Input
                id="invite-name"
                className="h-11 rounded-[10px] bg-white"
                value={invite.name}
                aria-invalid={!!inviteErrors.name}
                onChange={(e) => {
                  setInvite((v) => ({ ...v, name: e.target.value }));
                  setInviteErrors(({ name, ...rest }) => rest);
                }}
              />
              {inviteErrors.name && <p className="mt-1 text-xs text-destructive">{inviteErrors.name}</p>}
            </div>
            <div className="min-w-[200px] flex-1">
              <Label htmlFor="invite-email" className={labelClass}>
                Email
              </Label>
              <Input
                id="invite-email"
                type="email"
                className="h-11 rounded-[10px] bg-white"
                value={invite.email}
                aria-invalid={!!inviteErrors.email}
                onChange={(e) => {
                  setInvite((v) => ({ ...v, email: e.target.value }));
                  setInviteErrors(({ email, ...rest }) => rest);
                }}
              />
              {inviteErrors.email && <p className="mt-1 text-xs text-destructive">{inviteErrors.email}</p>}
            </div>
            <div className="min-w-[180px] flex-1">
              <FilterSelect
                label="Staff role"
                value={invite.role}
                options={roleOptions}
                placeholder="Choose role…"
                onChange={(v) => {
                  setInvite((s) => ({ ...s, role: v }));
                  setInviteErrors(({ role, ...rest }) => rest);
                }}
              />
              {inviteErrors.role ? (
                <p className="mt-1 text-xs text-destructive">{inviteErrors.role}</p>
              ) : (
                chosenRole?.summary && (
                  <p className="mt-1 text-xs text-muted-foreground">Can use: {chosenRole.summary}</p>
                )
              )}
            </div>
            <Button type="submit" disabled={saving} className="mt-[22px] min-h-11 cursor-pointer rounded-[10px]">
              Invite &amp; create setup link
            </Button>
          </form>
        </Card>
      )}


      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="min-w-[200px] flex-1">
          <Label htmlFor="staff-search" className={labelClass}>
            Search
          </Label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="staff-search"
              className="h-11 rounded-[10px] bg-white pl-9"
              placeholder="Name or email"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
        <FilterSelect
          label="Role"
          value={roleFilter}
          options={[{ value: ALL, label: "All" }, ...roleOptions]}
          onChange={setRoleFilter}
        />
        <FilterSelect
          label="Status"
          value={statusFilter}
          options={[
            { value: ALL, label: "All" },
            { value: "ACTIVE", label: "Active" },
            { value: "PENDING", label: "Pending" },
            { value: "DEACTIVATED", label: "Deactivated" },
          ]}
          onChange={setStatusFilter}
        />
      </div>

      <Card className="rounded-2xl p-[18px] shadow-none">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>User</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Permissions</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Last login</TableHead>
              {canManage && <TableHead className="w-0" />}
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading && staff.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-6 text-center">
                  Loading...
                </TableCell>
              </TableRow>
            ) : error && staff.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-6 text-center text-destructive">
                  {error}
                </TableCell>
              </TableRow>
            ) : staff.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-6 text-center text-muted-foreground">
                  No staff found
                </TableCell>
              </TableRow>
            ) : (
              staff.map((m) => {
                const me = isCurrentUser(m);
                const expired = m.status === "PENDING" && !!m.setupLinkExpired;
                return (
                  <TableRow key={m.id} className={m.status === "DEACTIVATED" ? "text-muted-foreground" : undefined}>
                    <TableCell>
                      <p className="font-medium">
                        {m.name}
                        {me && <span className="font-normal text-muted-foreground"> (you)</span>}
                      </p>
                      <p className="text-xs text-muted-foreground">{m.email}</p>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{m.roleName ?? m.role}</TableCell>
                    <TableCell className="max-w-[240px] text-[13px]">{m.permissionsSummary ?? "—"}</TableCell>
                    <TableCell>
                      <div className="flex flex-wrap items-center gap-1">
                        <StatusBadge tone={staffStatusToneMap[m.status]}>{staffStatusLabelMap[m.status]}</StatusBadge>
                        {expired && <StatusBadge tone="danger">Link expired</StatusBadge>}
                        {m.lockedUntil && Date.parse(m.lockedUntil) > Date.now() && (
                          <StatusBadge tone="warning">Locked</StatusBadge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{formatLastLogin(m.lastLoginAt)}</TableCell>
                    {canManage && (
                      <TableCell>
                        <div className="flex items-center justify-end gap-1">
                          {m.status !== "DEACTIVATED" && (
                            <Button
                              size="sm"
                              variant={expired ? "default" : "secondary"}
                              disabled={saving}
                              className="cursor-pointer whitespace-nowrap rounded-[10px]"
                              onClick={() => handleLink(m)}
                            >
                              {m.status === "PENDING" ? "New setup link" : "Reset link"}
                            </Button>
                          )}
                          {!me && (
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  aria-label={`More actions for ${m.name}`}
                                  className="cursor-pointer"
                                >
                                  <MoreHorizontal />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-52">
                                <DropdownMenuLabel className="text-xs text-muted-foreground">{m.name}</DropdownMenuLabel>
                                {m.status !== "DEACTIVATED" && (
                                  <DropdownMenuSub>
                                    <DropdownMenuSubTrigger className="cursor-pointer">Change role</DropdownMenuSubTrigger>
                                    <DropdownMenuSubContent>
                                      <DropdownMenuRadioGroup
                                        value={roleValue(m)}
                                        onValueChange={async (v) => notify(await changeRole(m.id, v))}
                                      >
                                        {roles.map((r) => (
                                          <DropdownMenuRadioItem key={r.id} value={r.id} className="cursor-pointer">
                                            {r.name}
                                          </DropdownMenuRadioItem>
                                        ))}
                                      </DropdownMenuRadioGroup>
                                    </DropdownMenuSubContent>
                                  </DropdownMenuSub>
                                )}
                                <DropdownMenuSeparator />
                                {m.status === "DEACTIVATED" ? (
                                  <DropdownMenuItem
                                    className="cursor-pointer"
                                    onSelect={async () => notify(await reactivate(m.id))}
                                  >
                                    Reactivate
                                  </DropdownMenuItem>
                                ) : (
                                  <DropdownMenuItem
                                    className="cursor-pointer text-destructive focus:text-destructive"
                                    onSelect={() => setToDeactivate(m)}
                                  >
                                    Deactivate
                                  </DropdownMenuItem>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          )}
                        </div>
                      </TableCell>
                    )}
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
        <Pagination page={page} total={meta?.total ?? 0} limit={meta?.limit || PAGE_SIZE} onPageChange={setPage} />
      </Card>

      <p className="text-[13px] text-muted-foreground">
        Role permissions are set in Roles &amp; Permissions. Invites, role changes and links are written to the audit log.
      </p>

      <IssuedLinkDialog link={issued} onClose={() => setIssued(null)} />

      <ConfirmDialog
        open={toDeactivate !== null}
        loading={saving}
        destructive
        title={`Deactivate ${toDeactivate?.name ?? ""}?`}
        description="They are signed out everywhere and can't sign in until reactivated. Their past actions stay in the audit log."
        confirmLabel="Deactivate"
        onClose={() => setToDeactivate(null)}
        onConfirm={async () => {
          if (!toDeactivate) return;
          const res = notify(await deactivate(toDeactivate.id));
          if (res.success) setToDeactivate(null);
        }}
      />
    </div>
  );
}
