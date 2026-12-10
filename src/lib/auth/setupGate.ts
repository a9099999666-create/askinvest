import { getIdentity } from "../../../cursor/identity";
import { secretEqual } from "@/lib/auth/secretEqual";
import { isProduction } from "@/lib/env";

export async function authorizeOwnerSetup(req: Request, setupToken?: string) {
  const headerToken = req.headers.get("x-setup-token") || "";
  if (secretEqual(process.env.SETUP_TOKEN, setupToken || headerToken)) {
    return true;
  }
  const identity = await getIdentity(req);
  if (!identity.verified) return false;
  if (identity.simulated) return !isProduction();
  return (
    identity.appVisibility === "private" || identity.appVisibility === "team"
  );
}

export function setupTokenConfigured() {
  return Boolean(process.env.SETUP_TOKEN?.trim());
}
