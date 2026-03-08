import Link from "next/link";
import { Instagram, Twitter, Linkedin, Mail, Phone, MapPin } from "lucide-react";

const QUICK_LINKS = [
  { label: "Properties", href: "/properties" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
  { label: "FAQs", href: "/faqs" },
];

export function Footer() {
  return (
    <footer className="bg-[#080808] border-t border-emerald/20">
      <div className="max-w-7xl mx-auto px-6 py-14">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
          {/* Left — Brand */}
          <div className="space-y-4">
            <Link href="/">
              <span className="font-display text-sm tracking-[0.3em] text-off-white uppercase">
                Emerald Suites
              </span>
            </Link>
            <p className="font-sans text-sm text-off-white/40 leading-relaxed max-w-[240px]">
              Where Bangalore stays different.
            </p>
            <div className="flex gap-3 pt-1">
              {[
                { Icon: Instagram, href: "#", label: "Instagram" },
                { Icon: Twitter, href: "#", label: "Twitter" },
                { Icon: Linkedin, href: "#", label: "LinkedIn" },
              ].map(({ Icon, href, label }) => (
                <a
                  key={label}
                  href={href}
                  aria-label={label}
                  className="w-8 h-8 flex items-center justify-center border border-white/[0.08] rounded-[2px] text-off-white/40 hover:text-off-white hover:border-white/20 transition-all"
                >
                  <Icon className="w-3.5 h-3.5" />
                </a>
              ))}
            </div>
          </div>

          {/* Center — Quick links */}
          <div className="space-y-4">
            <h3 className="font-sans text-[10px] uppercase tracking-[0.2em] text-off-white/30">
              Explore
            </h3>
            <ul className="space-y-2">
              {QUICK_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="font-sans text-sm text-off-white/50 hover:text-off-white transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Right — Contact */}
          <div className="space-y-4">
            <h3 className="font-sans text-[10px] uppercase tracking-[0.2em] text-off-white/30">
              Contact
            </h3>
            <ul className="space-y-3">
              <li>
                <a
                  href="mailto:febin38@gmail.com"
                  className="flex items-center gap-2.5 font-sans text-sm text-off-white/50 hover:text-off-white transition-colors"
                >
                  <Mail className="w-3.5 h-3.5 shrink-0" />
                  febin38@gmail.com
                </a>
              </li>
              <li>
                <a
                  href="tel:+919036349014"
                  className="flex items-center gap-2.5 font-sans text-sm text-off-white/50 hover:text-off-white transition-colors"
                >
                  <Phone className="w-3.5 h-3.5 shrink-0" />
                  +91 90363 49014
                </a>
              </li>
              <li className="flex items-center gap-2.5 font-sans text-sm text-off-white/40">
                <MapPin className="w-3.5 h-3.5 shrink-0" />
                Bangalore, India
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-12 pt-6 border-t border-white/[0.06] text-center">
          <p className="font-sans text-xs text-off-white/25 tracking-wide">
            © {new Date().getFullYear()} Emerald Suites. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
