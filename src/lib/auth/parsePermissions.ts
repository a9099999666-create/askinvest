import {
  EMPTY_PERMISSIONS,
  type Permissions,
} from "@/lib/auth/permissions";

export function parsePermissions(input: unknown): Permissions {
  const raw =
    input && typeof input === "object" ? (input as Record<string, unknown>) : {};
  return {
    editContent: Boolean(raw.editContent),
    publish: Boolean(raw.publish),
    leads: Boolean(raw.leads),
    contacts: Boolean(raw.contacts),
    campaigns: Boolean(raw.campaigns),
  };
}

export { EMPTY_PERMISSIONS };
