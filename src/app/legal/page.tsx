"use client";

import { useEffect, useState } from "react";
import { Scale, CheckCircle2, FileText, ShieldAlert } from "lucide-react";

interface LegalAgreementItem {
  slug: string;
  titleEn: string;
  titleTe: string;
  version: string;
  summaryEn: string;
  summaryTe: string;
}

interface LegalData {
  agreements: LegalAgreementItem[];
  policies: string[];
}

export default function LegalCenterPage() {
  const [lang, setLang] = useState<"en" | "te">("en");
  const [data, setData] = useState<LegalData | null>(null);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [marketingOptIn, setMarketingOptIn] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    fetch("/api/legal")
      .then((r) => r.json())
      .then(setData);
  }, []);

  async function handleAccept(agreement: LegalAgreementItem) {
    setMsg("");
    if (!acceptedTerms) {
      setMsg("Please explicitly check the agreement acceptance box first.");
      return;
    }
    const res = await fetch("/api/legal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        agreementId: agreement.slug,
        agreementVersion: agreement.version,
        language: lang,
        marketingOptIn,
      }),
    });
    if (res.ok) {
      setMsg("Consent recorded with timestamp and SHA-256 content hash.");
    } else {
      setMsg("Please sign in to record your legal agreement consent.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-700 text-white">
            <Scale className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-stone-900">
              {lang === "en"
                ? "RythuNest Legal & Compliance Center"
                : "రైతునెస్ట్ చట్టపరమైన & సమ్మతి కేంద్రం"}
            </h1>
            <p className="text-sm text-stone-500">
              Equal protection for Farmers, Consumers, Delivery Partners, and RythuNest.
            </p>
          </div>
        </div>

        <div className="bg-stone-100 p-1 rounded-xl inline-flex">
          <button
            onClick={() => setLang("en")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
              lang === "en" ? "bg-white text-stone-900 shadow-xs" : "text-stone-600"
            }`}
          >
            English
          </button>
          <button
            onClick={() => setLang("te")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
              lang === "te" ? "bg-white text-stone-900 shadow-xs" : "text-stone-600"
            }`}
          >
            తెలుగు (Telugu)
          </button>
        </div>
      </div>

      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3 text-xs text-amber-900">
        <ShieldAlert className="w-5 h-5 shrink-0 text-amber-700" />
        <div>
          <strong>Draft Pending Legal Clearance:</strong> All agreements below are marked{" "}
          <code>DRAFT_PENDING_LEGAL_CLEARANCE</code> and are subject to formal legal review before binding commercial launch.
        </div>
      </div>

      {msg && (
        <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 text-sm font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {msg}
        </div>
      )}

      {data?.agreements?.map((ag) => (
        <div key={ag.slug} className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-stone-900">
              {lang === "en" ? ag.titleEn : ag.titleTe}
            </h2>
            <span className="px-2.5 py-1 rounded-full bg-stone-100 text-stone-700 text-xs font-semibold">
              v{ag.version}
            </span>
          </div>
          <p className="text-sm text-stone-600">
            {lang === "en" ? ag.summaryEn : ag.summaryTe}
          </p>

          <div className="space-y-2 pt-2 border-t border-stone-100 text-xs text-stone-700">
            <label className="flex items-start gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="mt-0.5"
              />
              <span>
                {lang === "en"
                  ? "I have read and explicitly accept the RythuNest Terms, Privacy & Anti-Fraud Agreement."
                  : "నేను రైతునెస్ట్ నిబంధనలు, గోప్యత & మోస నిరోధక ఒప్పందాన్ని చదివి అంగీకరిస్తున్నాను."}
              </span>
            </label>
            <label className="flex items-start gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={marketingOptIn}
                onChange={(e) => setMarketingOptIn(e.target.checked)}
                className="mt-0.5"
              />
              <span>
                {lang === "en"
                  ? "(Optional) I consent to receive harvest alerts and promotional updates."
                  : "(ఐచ్ఛికం) పంట హెచ్చరికలు మరియు అప్‌డేట్‌లను స్వీకరించడానికి నేను సమ్మతిస్తున్నాను."}
              </span>
            </label>
          </div>

          <button
            onClick={() => handleAccept(ag)}
            className="px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800"
          >
            {lang === "en" ? "Record Explicit Consent" : "సమ్మతిని నమోదు చేయండి"}
          </button>
        </div>
      ))}

      <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4">
        <h2 className="text-lg font-bold text-stone-900 flex items-center gap-2">
          <FileText className="w-5 h-5 text-emerald-700" />
          25 Mandatory Platform Policies
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
          {data?.policies?.map((p: string, idx: number) => (
            <div key={p} className="p-2.5 rounded-xl bg-stone-50 border border-stone-100 font-medium text-stone-700">
              {idx + 1}. {p}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
