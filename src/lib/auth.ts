import { cookies } from "next/headers";
import type { Profile } from "./types";
import { getStore } from "./store";
import {
  SESSION_COOKIE,
  SESSION_DAYS,
  createSessionToken,
  verifySessionToken,
} from "./auth-core";

export {
  SESSION_COOKIE,
  createCartLeadToken,
  createInvoiceAccessToken,
  createOrderAccessToken,
  createReviewAccessToken,
  createSessionToken,
  createSignedToken,
  verifyCartLeadToken,
  verifyInvoiceAccessToken,
  verifyOrderAccessToken,
  verifyReviewAccessToken,
  verifySessionToken,
  verifySignedToken,
  type TokenPurpose,
  type VerifiedToken,
} from "./auth-core";

/* ---------------- request helpers ---------------- */

export async function getSessionUserId(): Promise<string | null> {
  const store = await cookies();
  return verifySessionToken(store.get(SESSION_COOKIE)?.value);
}

export async function getCurrentUser(): Promise<Profile | null> {
  const id = await getSessionUserId();
  if (!id) return null;
  const user = await getStore().getUserById(id);
  // A blocked account behaves as logged out everywhere (session cookie is
  // ignored), so it can neither browse the account area nor place orders.
  if (!user || user.is_blocked) return null;
  return user;
}

export async function setSessionCookie(userId: string): Promise<void> {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, createSessionToken(userId), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 86400,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
}

/** Returns null when the caller is not an admin. */
export async function requireAdmin(): Promise<Profile | null> {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") return null;
  return user;
}
