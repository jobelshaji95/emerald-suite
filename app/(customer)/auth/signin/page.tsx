"use client";

import { useState, Suspense } from "react";
import { signIn } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { Loader2 } from "lucide-react";

function SignInCard() {
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") ?? "/";
  const [email, setEmail] = useState("");
  const [emailSent, setEmailSent] = useState(false);
  const [emailLoading, setEmailLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  async function handleGoogle() {
    setGoogleLoading(true);
    await signIn("google", { callbackUrl });
  }

  async function handleEmailSignIn(e: React.FormEvent) {
    e.preventDefault();
    if (!email) return;
    setEmailLoading(true);
    await signIn("email", { email, callbackUrl, redirect: false });
    setEmailLoading(false);
    setEmailSent(true);
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="w-full max-w-md"
    >
      <div className="backdrop-blur-xl bg-white/5 border border-white/10 rounded-2xl px-10 py-12 shadow-2xl">
        {/* Wordmark */}
        <div className="text-center mb-10">
          <Link href="/">
            <span className="font-display text-sm tracking-[0.35em] text-gold uppercase">
              Emerald Suites
            </span>
          </Link>
        </div>

        {/* Headline */}
        <h1 className="font-display italic text-[2.75rem] leading-tight text-off-white mb-2">
          Welcome back.
        </h1>
        <p className="font-sans text-sm text-off-white/50 mb-8">
          Sign in to manage your stays.
        </p>

        {/* Google OAuth */}
        <button
          onClick={handleGoogle}
          disabled={googleLoading}
          className="w-full flex items-center justify-center gap-3 bg-white/10 hover:bg-white/15 border border-white/10 hover:border-emerald/50 text-off-white rounded-lg px-4 py-3 text-sm font-sans transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {googleLoading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <GoogleIcon />
          )}
          Continue with Google
        </button>

        {/* Divider */}
        <div className="flex items-center gap-4 my-7">
          <div className="flex-1 h-px bg-white/10" />
          <span className="font-sans text-xs text-off-white/30 tracking-widest">
            or
          </span>
          <div className="flex-1 h-px bg-white/10" />
        </div>

        {/* Email magic link */}
        {emailSent ? (
          <div className="text-center py-4">
            <p className="font-sans text-sm text-emerald-light mb-1">
              Magic link sent!
            </p>
            <p className="font-sans text-xs text-off-white/40">
              Check your inbox at {email}
            </p>
          </div>
        ) : (
          <form onSubmit={handleEmailSignIn} className="space-y-3">
            <input
              type="email"
              placeholder="your@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full bg-white/5 border border-white/10 focus:border-emerald/60 focus:outline-none rounded-lg px-4 py-3 text-sm font-sans text-off-white placeholder:text-off-white/30 transition-colors"
            />
            <button
              type="submit"
              disabled={emailLoading || !email}
              className="w-full bg-emerald hover:bg-emerald-light text-white rounded-lg px-4 py-3 text-sm font-sans font-medium transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {emailLoading && <Loader2 className="w-4 h-4 animate-spin" />}
              Send magic link
            </button>
          </form>
        )}

        {/* Back link */}
        <div className="mt-8 text-center">
          <Link
            href="/"
            className="font-sans text-xs text-off-white/30 hover:text-off-white/60 transition-colors"
          >
            ← Back to Emerald Suites
          </Link>
        </div>
      </div>
    </motion.div>
  );
}

function GoogleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

export default function SignInPage() {
  return (
    <main className="min-h-screen bg-near-black flex items-center justify-center px-4 relative overflow-hidden">
      {/* Subtle radial emerald glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse 80% 60% at 50% 0%, rgba(64,145,108,0.12) 0%, transparent 70%)",
        }}
      />
      <Suspense>
        <SignInCard />
      </Suspense>
    </main>
  );
}
