import React, { useState } from "react";
import {
  Twitter, Facebook, Instagram, Linkedin, Youtube,
  MapPin, Mail, Phone, Clock, Send, ArrowUp, ArrowUpRight,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useSubscriberStore } from "@/store/subscriberStore";

const SITE_URL = "https://nssec.gov.ng";

const SOCIAL = [
  { icon: Twitter, href: "https://twitter.com/nssec_ng", label: "Twitter" },
  { icon: Facebook, href: "https://facebook.com/nssecng", label: "Facebook" },
  { icon: Instagram, href: "https://instagram.com/nssec_ng", label: "Instagram" },
  { icon: Linkedin, href: "https://linkedin.com/company/nssec-ng", label: "LinkedIn" },
  { icon: Youtube, href: "https://youtube.com/@nssec", label: "YouTube" },
];

const QUICK_LINKS = [
  { href: "/about/nssec-in-brief", label: "About NSSEC" },
  { href: "/about/mission-vision", label: "Mission & Vision" },
  { href: "/about/governing-board", label: "Governing Board" },
  { href: "/about/executive-secretary", label: "Executive Secretary" },
  { href: "/about/organogram", label: "Organogram" },
  { href: "/about/zonal-offices", label: "Zonal Offices" },
];

const PROGRAMME_LINKS = [
  { href: "/programs/safe-school", label: "Safe School Initiative" },
  { href: "/programs/tvet", label: "TVET Programme" },
  { href: "/programs/robotics-ai", label: "Robotics & AI" },
  { href: "/programs/reskilling-teachers", label: "Reskilling Teachers" },
  { href: "/programs/monitoring-learning", label: "Monitoring Learning" },
  { href: "/programs/advocacy-sensitization", label: "Advocacy & Sensitization" },
];

const RESOURCE_LINKS = [
  { href: "/publications", label: "Publications" },
  { href: "/education-data", label: "Education Data" },
  { href: "/publications/establishment-act", label: "Establishment Act" },
  { href: "/departments", label: "Departments" },
  { href: "/projects/constituency-projects", label: "Constituency Projects" },
  { href: "/media", label: "Media & News" },
];

const NAV_GROUPS = [
  { id: "footer-about", title: "About NSSEC", links: QUICK_LINKS },
  { id: "footer-programmes", title: "Programmes", links: PROGRAMME_LINKS },
  { id: "footer-resources", title: "Resources", links: RESOURCE_LINKS },
];

const CONTACT_INFO = [
  {
    icon: MapPin,
    label: "Head Office",
    value: "Plot 14 Yobe Close, Maitama, Abuja, FCT",
    href: "https://www.google.com/maps/search/?api=1&query=Plot+14+Yobe+Close+Maitama+Abuja",
    external: true,
  },
  { icon: Mail, label: "Email", value: "admin@nssec.gov.ng", href: "mailto:admin@nssec.gov.ng" },
  { icon: Phone, label: "Phone", value: "+234 905 555 7119", href: "tel:+2349055557119" },
  { icon: Clock, label: "Office Hours", value: "Mon – Fri: 8:00am – 5:00pm" },
];

const JSON_LD = {
  "@context": "https://schema.org",
  "@type": "GovernmentOrganization",
  name: "National Senior Secondary Education Commission",
  alternateName: "NSSEC",
  url: SITE_URL,
  logo: `${SITE_URL}/nssec.jpeg`,
  description:
    "Nigeria's federal regulatory body established to standardize, fund, and advise on senior secondary education across all 36 states and the FCT.",
  email: "admin@nssec.gov.ng",
  telephone: "+234 905 555 7119",
  address: {
    "@type": "PostalAddress",
    streetAddress: "Plot 14 Yobe Close, Maitama",
    addressLocality: "Abuja",
    addressRegion: "FCT",
    addressCountry: "NG",
  },
  openingHours: "Mo-Fr 08:00-17:00",
  sameAs: SOCIAL.map((s) => s.href),
};

function FooterLink({ href, label }) {
  return (
    <li>
      <Link
        href={href}
        className="group inline-flex items-center text-sm text-gray-400 hover:text-white focus-visible:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#24c2c2] rounded transition-colors duration-300"
      >
        <span
          aria-hidden="true"
          className="h-px w-0 mr-0 bg-[#24c2c2] group-hover:w-3 group-hover:mr-2 group-focus-visible:w-3 group-focus-visible:mr-2 transition-all duration-300"
        />
        {label}
      </Link>
    </li>
  );
}

function ContactCard({ icon: Icon, label, value, href, external }) {
  const inner = (
    <>
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#24c2c2]/25 to-[#24c2c2]/5 ring-1 ring-[#24c2c2]/25 text-[#24c2c2] group-hover:from-[#24c2c2] group-hover:to-[#1da8a8] group-hover:text-[#031010] transition-all duration-300">
        <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#24c2c2]/80">
          {label}
        </span>
        <span className="mt-1 block text-sm leading-snug text-gray-200 break-words">{value}</span>
      </span>
      {href && (
        <ArrowUpRight
          className="h-4 w-4 shrink-0 text-white/20 group-hover:text-[#24c2c2] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all duration-300"
          aria-hidden="true"
        />
      )}
    </>
  );

  const base =
    "group flex items-start gap-4 h-full rounded-2xl border border-white/[0.08] bg-white/[0.025] p-5 backdrop-blur-sm transition-all duration-300";

  return (
    <li>
      {href ? (
        <a
          href={href}
          {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          className={`${base} hover:border-[#24c2c2]/40 hover:bg-white/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#24c2c2]`}
        >
          {inner}
        </a>
      ) : (
        <div className={base}>{inner}</div>
      )}
    </li>
  );
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Footer() {
  const { publicSubscribe } = useSubscriberStore();
  const [subscriberName, setSubscriberName] = useState("");
  const [email, setEmail] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [isSuccess, setIsSuccess] = useState(true);

  const canSubscribe =
    subscriberName.trim().length >= 2 &&
    EMAIL_RE.test(email.trim()) &&
    agreed &&
    !loading;

  const handleSubscribe = async (e) => {
    e.preventDefault();
    setMessage("");

    if (!subscriberName.trim() || subscriberName.trim().length < 2) {
      setMessage("Please enter your full name (at least 2 characters).");
      setIsSuccess(false);
      return;
    }
    if (!email.trim() || !EMAIL_RE.test(email.trim())) {
      setMessage("Please enter a valid email address.");
      setIsSuccess(false);
      return;
    }
    if (!agreed) {
      setMessage("Please tick the box to agree to receive updates.");
      setIsSuccess(false);
      return;
    }

    setLoading(true);
    const result = await publicSubscribe({ name: subscriberName, email });
    setLoading(false);
    setIsSuccess(result.success);
    setMessage(result.message);
    if (result.success) {
      setSubscriberName("");
      setEmail("");
      setAgreed(false);
    }
    setTimeout(() => setMessage(""), 6000);
  };

  const scrollToTop = () => {
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <footer className="bg-[#030808]" aria-labelledby="site-footer-heading">
      <h2 id="site-footer-heading" className="sr-only">
        NSSEC site footer
      </h2>

      {/* ── Newsletter Banner (unchanged) ── */}
      <div className="bg-[#082c2c] border-b border-white/8">
        <div className="max-w-[100rem] mx-auto px-4 sm:px-6 lg:px-10 2xl:px-16 py-12 sm:py-14">
          <div className="grid lg:grid-cols-2 gap-10 items-center">
            {/* Text */}
            <div>
              <div className="h-0.5 w-10 bg-[#24c2c2] rounded mb-4" />
              <h3 className="text-2xl sm:text-3xl font-extrabold text-white mb-3">
                Stay Informed with NSSEC
              </h3>
              <p className="text-white/55 text-base leading-relaxed max-w-md">
                Get the latest education news, policy updates, programme launches and
                official reports delivered directly to your inbox.
              </p>
            </div>

            {/* Form */}
            <form onSubmit={handleSubscribe} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={subscriberName || ""}
                  onChange={(e) => setSubscriberName?.(e.target.value)}
                  placeholder="Your full name"
                  required
                  className="w-full px-4 py-3 bg-white/10 border border-white/15 rounded-xl text-white text-sm placeholder:text-white/70 focus:outline-none focus:ring-2 focus:ring-[#24c2c2] focus:border-transparent transition"
                />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Your email address"
                  required
                  className="w-full px-4 py-3 bg-white/10 border border-white/15 rounded-xl text-white text-sm placeholder:text-white/70 focus:outline-none focus:ring-2 focus:ring-[#24c2c2] focus:border-transparent transition"
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <label className="flex items-center gap-2.5 cursor-pointer flex-1">
                  <input
                    type="checkbox"
                    id="footer-agree"
                    checked={agreed}
                    onChange={(e) => setAgreed(e.target.checked)}
                    className="w-4 h-4 rounded border-white/30 text-[#24c2c2] focus:ring-[#24c2c2] bg-white accent-[#24c2c2] focus:ring-2 focus:ring-offset-0"
                  />
                  <span className="text-xs text-white/45">
                    I agree to receive updates and newsletters from NSSEC
                  </span>
                </label>
                <button
                  type="submit"
                  disabled={!canSubscribe}
                  className={`inline-flex items-center justify-center text-center gap-2 px-6 py-3 rounded-xl font-semibold text-sm whitespace-nowrap transition-all duration-300 ${
                    !canSubscribe
                      ? "bg-white/10 text-white/30 cursor-not-allowed"
                      : "bg-[#24c2c2] text-white hover:bg-[#1da8a8] shadow-lg shadow-[#24c2c2]/20"
                  }`}
                >
                  {loading ? "Subscribing…" : <><Send className="w-3.5 h-3.5" /> Subscribe</>}
                </button>
              </div>

              {message && (
                <p
                  role="status"
                  className={`text-[11px] font-medium ${isSuccess ? "text-green-400" : "text-red-400"}`}
                >
                  {message}
                </p>
              )}
            </form>
          </div>
        </div>
      </div>

      {/* ── Redesigned Main Footer ── */}
      <div className="relative isolate overflow-hidden">
        {/* Atmosphere: glow, dot grid, top hairline */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(55%_50%_at_50%_0%,rgba(36,194,194,0.13),transparent_70%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 opacity-60 [background-image:radial-gradient(rgba(255,255,255,0.07)_1px,transparent_1px)] [background-size:26px_26px] [mask-image:linear-gradient(to_bottom,black,transparent_75%)]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#24c2c2]/60 to-transparent"
        />

        <div className="max-w-[100rem] mx-auto px-4 sm:px-6 lg:px-10 2xl:px-16 pt-14 sm:pt-20">
          {/* Contact cards */}
          <address className="not-italic">
            <h3 className="sr-only">Contact NSSEC</h3>
            <ul className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
              {CONTACT_INFO.map((c) => (
                <ContactCard key={c.label} {...c} />
              ))}
            </ul>
          </address>

          {/* Brand + navigation */}
          <div className="mt-14 sm:mt-20 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 xl:gap-16">
            {/* Brand */}
            <div className="lg:col-span-4 space-y-7">
              <Link
                href="/"
                aria-label="NSSEC – National Senior Secondary Education Commission, home"
                className="inline-flex items-center gap-4 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#24c2c2] rounded-xl"
              >
                <span className="relative block h-16 w-16 shrink-0 overflow-hidden rounded-2xl ring-1 ring-white/15 group-hover:ring-[#24c2c2]/60 shadow-[0_0_40px_-8px_rgba(36,194,194,0.45)] transition-all duration-300">
                  <Image src="/nssec.jpeg" alt="NSSEC logo" fill className="object-cover" sizes="64px" />
                </span>
                <span>
                  <span className="block text-white font-extrabold text-2xl leading-none tracking-tight">
                    NSSEC
                  </span>
                  <span className="mt-1.5 block text-[#24c2c2] text-xs font-medium tracking-wide">
                    nssec.gov.ng
                  </span>
                </span>
              </Link>

              <p className="text-gray-400 text-sm leading-relaxed max-w-sm">
                The National Senior Secondary Education Commission — Nigeria&apos;s federal
                regulatory body established to standardize, fund, and advise on senior
                secondary education across all 36 states and the FCT.
              </p>

              <blockquote className="border-l-2 border-[#24c2c2]/60 pl-4 max-w-sm">
                <p className="text-gray-300 text-sm leading-relaxed italic">
                  Our mission: to produce graduates equipped with life skills and academic
                  qualifications that meet international standards.
                </p>
              </blockquote>

              <ul className="flex flex-wrap gap-2" aria-label="NSSEC at a glance">
                {["36 States & FCT", "Federal Regulatory Body"].map((chip) => (
                  <li
                    key={chip}
                    className="rounded-full border border-[#24c2c2]/25 bg-[#24c2c2]/[0.07] px-3 py-1 text-[11px] font-medium text-[#7fe0e0]"
                  >
                    {chip}
                  </li>
                ))}
              </ul>

              {/* Social */}
              <div>
                <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-gray-500">
                  Follow us
                </p>
                <ul className="flex flex-wrap items-center gap-2.5">
                  {SOCIAL.map(({ icon: Icon, href, label }) => (
                    <li key={label}>
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`NSSEC on ${label}`}
                        className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-gray-400 hover:-translate-y-0.5 hover:border-[#24c2c2] hover:bg-[#24c2c2] hover:text-[#031010] hover:shadow-lg hover:shadow-[#24c2c2]/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#24c2c2] transition-all duration-300"
                      >
                        <Icon size={16} aria-hidden="true" />
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Link columns */}
            <div className="lg:col-span-8 grid grid-cols-1 min-[480px]:grid-cols-2 md:grid-cols-3 gap-x-8 gap-y-12">
              {NAV_GROUPS.map((group, idx) => (
                <nav
                  key={group.id}
                  aria-labelledby={group.id}
                  className={idx === 2 ? "min-[480px]:col-span-2 md:col-span-1" : ""}
                >
                  <h3
                    id={group.id}
                    className="flex items-center gap-3 text-white font-bold text-xs uppercase tracking-[0.22em] mb-6"
                  >
                    <span aria-hidden="true" className="h-px w-6 bg-[#24c2c2]" />
                    {group.title}
                  </h3>
                  <ul className="space-y-3.5">
                    {group.links.map((l) => (
                      <FooterLink key={l.href} {...l} />
                    ))}
                  </ul>
                </nav>
              ))}
            </div>
          </div>
        </div>

        {/* Oversized watermark wordmark */}
        <div
          aria-hidden="true"
          className="relative mt-14 sm:mt-20 h-[15vw] max-h-[13rem] overflow-hidden select-none pointer-events-none"
        >
          <p className="text-center font-black leading-[0.8] tracking-tighter text-[24vw] sm:text-[20vw] 2xl:text-[19rem] bg-gradient-to-b from-[#24c2c2]/25 via-white/[0.05] to-transparent bg-clip-text text-transparent">
            NSSEC
          </p>
        </div>

        {/* Bottom bar */}
        <div className="relative border-t border-white/[0.08] bg-[#020606]/80 backdrop-blur-sm">
          <div className="max-w-[100rem] mx-auto px-4 sm:px-6 lg:px-10 2xl:px-16 py-6">
            <div className="flex flex-col lg:flex-row items-center justify-between gap-5 text-xs text-gray-500">
              <small className="text-xs text-center lg:text-left leading-relaxed">
                © {new Date().getFullYear()} National Senior Secondary Education Commission
                (NSSEC). All rights reserved.
              </small>

              <p className="text-center">
                Website designed by{" "}
                <a
                  href="https://coderina.org"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#24c2c2] hover:underline font-medium"
                >
                  Coderina EdTech Foundation
                </a>
              </p>

              <div className="flex items-center gap-6">
                <nav aria-label="Footer quick links">
                  <ul className="flex items-center gap-5">
                    {[
                      { href: "/contact", label: "Contact" },
                      { href: "/publications", label: "Publications" },
                      { href: "/media", label: "Media" },
                    ].map((l) => (
                      <li key={l.href}>
                        <Link href={l.href} className="hover:text-[#24c2c2] transition-colors">
                          {l.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </nav>
                <button
                  type="button"
                  onClick={scrollToTop}
                  aria-label="Back to top"
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-gray-400 hover:border-[#24c2c2] hover:bg-[#24c2c2] hover:text-[#031010] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#24c2c2] transition-all duration-300"
                >
                  <ArrowUp className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Structured data for search engines */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }}
      />
    </footer>
  );
}