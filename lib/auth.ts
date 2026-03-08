import { NextAuthOptions } from "next-auth";
import { PrismaAdapter } from "@auth/prisma-adapter";
import GoogleProvider from "next-auth/providers/google";
import EmailProvider from "next-auth/providers/email";
import { prisma } from "@/lib/prisma";

export const authOptions: NextAuthOptions = {
  // @ts-expect-error — @auth/prisma-adapter v2 is compatible at runtime with next-auth v4
  adapter: PrismaAdapter(prisma),

  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
    EmailProvider({
      server: process.env.EMAIL_SERVER ?? "",
      from: "Emerald Suites <noreply@emeraldsuites.in>",
      // Stubbed until Resend is configured — logs the link in dev
      sendVerificationRequest: async ({ identifier, url, provider }) => {
        if (process.env.NODE_ENV === "development") {
          console.log(
            `[Auth] Magic link for ${identifier}:\n${url}\n(Configure RESEND_API_KEY to send real emails)`
          );
          return;
        }
        // Production: wire up Resend in lib/email.ts (Prompt 6)
        console.warn("[Auth] Email provider not yet configured for production.");
      },
    }),
  ],

  session: {
    strategy: "jwt",
  },

  pages: {
    signIn: "/auth/signin",
    error: "/auth/error",
  },

  callbacks: {
    async jwt({ token, user }) {
      // First sign-in: user object is present — attach fields from DB record
      if (user) {
        token.role = user.role;
        token.phone = user.phone;
        return token;
      }

      // Subsequent calls: re-fetch role from DB to keep it fresh
      if (token.sub) {
        const dbUser = await prisma.user.findUnique({
          where: { id: token.sub },
          select: { role: true, phone: true },
        });
        if (dbUser) {
          token.role = dbUser.role;
          token.phone = dbUser.phone;
        }
      }

      return token;
    },

    async session({ session, token }) {
      if (token.sub) session.user.id = token.sub;
      if (token.role) session.user.role = token.role;
      session.user.phone = token.phone ?? null;
      return session;
    },
  },

  secret: process.env.NEXTAUTH_SECRET,
};
