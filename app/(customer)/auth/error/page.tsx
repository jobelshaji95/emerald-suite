import Link from "next/link";

const ERROR_MESSAGES: Record<string, string> = {
  Configuration: "There is a problem with the server configuration.",
  AccessDenied: "You do not have permission to sign in.",
  Verification:
    "The magic link has expired or has already been used. Please request a new one.",
  OAuthSignin: "Could not start the sign-in flow. Please try again.",
  OAuthCallback: "Could not complete the sign-in. Please try again.",
  OAuthCreateAccount:
    "Could not create an account with this provider. Try a different sign-in method.",
  EmailCreateAccount:
    "Could not create an account with this email address.",
  Callback: "An error occurred during authentication. Please try again.",
  Default: "An unexpected error occurred. Please try again.",
};

interface Props {
  searchParams: Promise<{ error?: string }>;
}

export default async function AuthErrorPage({ searchParams }: Props) {
  const params = await searchParams;
  const errorKey = params.error ?? "Default";
  const message = ERROR_MESSAGES[errorKey] ?? ERROR_MESSAGES.Default;

  return (
    <main className="min-h-screen bg-near-black flex items-center justify-center px-4 relative overflow-hidden">
      {/* Subtle radial glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse 80% 60% at 50% 0%, rgba(201,168,76,0.08) 0%, transparent 70%)",
        }}
      />

      <div className="w-full max-w-md backdrop-blur-xl bg-white/5 border border-white/10 rounded-2xl px-10 py-12 shadow-2xl text-center">
        {/* Wordmark */}
        <Link href="/">
          <span className="font-display text-sm tracking-[0.35em] text-gold uppercase">
            Emerald Suites
          </span>
        </Link>

        {/* Icon */}
        <div className="mt-8 mb-4 flex justify-center">
          <div className="w-12 h-12 rounded-full bg-white/5 border border-white/10 flex items-center justify-center">
            <svg
              className="w-5 h-5 text-off-white/40"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.5}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z"
              />
            </svg>
          </div>
        </div>

        <h1 className="font-display italic text-3xl text-off-white mb-3">
          Sign-in failed.
        </h1>
        <p className="font-sans text-sm text-off-white/50 mb-8 leading-relaxed">
          {message}
        </p>

        <Link
          href="/auth/signin"
          className="inline-flex items-center justify-center w-full bg-emerald hover:bg-emerald-light text-white rounded-lg px-4 py-3 text-sm font-sans font-medium transition-colors duration-200"
        >
          Try again
        </Link>

        <div className="mt-6">
          <Link
            href="/"
            className="font-sans text-xs text-off-white/30 hover:text-off-white/60 transition-colors"
          >
            ← Back to Emerald Suites
          </Link>
        </div>
      </div>
    </main>
  );
}
