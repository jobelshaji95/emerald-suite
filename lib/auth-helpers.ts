import {
  getServerSession as nextAuthGetServerSession,
} from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";

/**
 * Get the current server-side session, or null if unauthenticated.
 * Use in Server Components and Route Handlers.
 */
export async function getServerSession() {
  return nextAuthGetServerSession(authOptions);
}

/**
 * Require an authenticated session. Redirects to /auth/signin if not logged in.
 * Returns the session on success.
 */
export async function requireAuth() {
  const session = await getServerSession();
  if (!session) {
    redirect("/auth/signin");
  }
  return session;
}

/**
 * Require an ADMIN session. Redirects to /auth/signin if not logged in,
 * or to / if logged in but not an admin.
 */
export async function requireAdmin() {
  const session = await getServerSession();
  if (!session) {
    redirect("/auth/signin");
  }
  if (session.user.role !== "ADMIN") {
    redirect("/");
  }
  return session;
}
