"use client";

import { useState, useEffect } from "react";

export default function AdminPage() {
  const [storeDomain, setStoreDomain] = useState(
    "pink-lake-design.myshopify.com",
  );
  const [primaryColor, setPrimaryColor] = useState("#059669");
  const [useStoreDefault, setUseStoreDefault] = useState(true); // NAYA
  const [font, setFont] = useState("Inter");
  const [theme, setTheme] = useState("light");
  const [languageOverride, setLanguageOverride] = useState("");
  const [businessContext, setBusinessContext] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [autoDetected, setAutoDetected] = useState("");

  async function analyzeStore() {
    setAnalyzing(true);
    try {
      const res = await fetch("/api/analyze-store", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ store_domain: storeDomain }),
      });
      const data = await res.json();
      if (data.success) setAutoDetected(data.auto_business_context);
    } finally {
      setAnalyzing(false);
    }
  }

  useEffect(() => {
    loadSettings();
  }, []);

  async function loadSettings() {
    setLoading(true);
    try {
      const res = await fetch(`/api/settings?store=${storeDomain}`);
      const data = await res.json();
      setPrimaryColor(data.primary_color || "#059669");
      // NAYA: agar admin_override flag false hai (ya field khud missing hai DB se), matlab ye store ka default hai
      setUseStoreDefault(!data.color_is_override);
      setFont(data.font || "Inter");
      setTheme(data.theme || "light");
      setLanguageOverride(data.language_override || "");
      setBusinessContext(data.business_context || "");
    } finally {
      setLoading(false);
    }
  }

  async function saveSettings() {
    setStatus("saving");
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          store_domain: storeDomain,
          // NAYA: agar "use store default" checked hai, to null bhejo (override nahi hai)
          primary_color: useStoreDefault ? null : primaryColor,
          font,
          theme,
          language_override: languageOverride || null,
          business_context: businessContext || null,
        }),
      });
      setStatus(res.ok ? "success" : "error");
      if (res.ok) loadSettings(); // NAYA: save ke baad fresh (resolved) value wapis load karo
    } catch {
      setStatus("error");
    }
    setTimeout(() => setStatus(""), 2500);
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top bar */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-6 py-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center text-white text-lg font-semibold"
              style={{ backgroundColor: primaryColor }}
            >
              🤖
            </div>
            <div>
              <h1 className="text-lg font-semibold text-gray-900">
                Bot Settings
              </h1>
              <p className="text-xs text-gray-500">
                Customize your store assistant
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-6 py-8 grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: form */}
        <div className="lg:col-span-2 space-y-6">
          {/* Store */}
          <section className="bg-white rounded-2xl border border-gray-200 p-6">
            <h2 className="text-sm font-semibold text-gray-900 mb-1">Store</h2>
            <p className="text-xs text-gray-500 mb-4">
              Which store these settings apply to
            </p>
            <input
              value={storeDomain}
              onChange={(e) => setStoreDomain(e.target.value)}
              onBlur={loadSettings}
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-900 outline-none focus:ring-2 focus:ring-offset-1"
              style={{ "--tw-ring-color": primaryColor }}
            />
          </section>

          {/* Appearance */}
          <section className="bg-white rounded-2xl border border-gray-200 p-6">
            <h2 className="text-sm font-semibold text-gray-900 mb-1">
              Appearance
            </h2>
            <p className="text-xs text-gray-500 mb-4">
              How the chat widget looks on your storefront
            </p>

            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="flex items-center gap-2 text-xs font-medium text-gray-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={useStoreDefault}
                    onChange={(e) => setUseStoreDefault(e.target.checked)}
                  />
                  Use my store's default brand color (from Shopify)
                </label>
              </div>

              <div
                className={
                  useStoreDefault ? "opacity-50 pointer-events-none" : ""
                }
              >
                <label className="block text-xs font-medium text-gray-600 mb-1.5">
                  Primary color
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    className="w-10 h-10 rounded-lg border border-gray-300 cursor-pointer"
                  />
                  <input
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 font-mono outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1.5">
                  Theme
                </label>
                <select
                  value={theme}
                  onChange={(e) => setTheme(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-900 outline-none h-[42px]"
                >
                  <option value="light">Light</option>
                  <option value="dark">Dark</option>
                </select>
              </div>

              <div className="col-span-2">
                <label className="block text-xs font-medium text-gray-600 mb-1.5">
                  Font
                </label>
                <input
                  value={font}
                  onChange={(e) => setFont(e.target.value)}
                  placeholder="Inter"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-900 outline-none"
                />
              </div>
            </div>
          </section>

          {/* Behavior */}
          <section className="bg-white rounded-2xl border border-gray-200 p-6">
            <h2 className="text-sm font-semibold text-gray-900 mb-1">
              Behavior
            </h2>
            <p className="text-xs text-gray-500 mb-4">
              How the bot talks and what it knows about your business
            </p>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1.5">
                  Language override{" "}
                  <span className="text-gray-400 font-normal">(optional)</span>
                </label>
                <input
                  value={languageOverride}
                  onChange={(e) => setLanguageOverride(e.target.value)}
                  placeholder="Leave blank to auto-detect from store — e.g. en, ar, ur"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-900 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1.5">
                  Business description
                </label>
                <textarea
                  value={businessContext}
                  onChange={(e) => setBusinessContext(e.target.value)}
                  rows={4}
                  placeholder="e.g. We sell garments, mostly shirts and jeans, based in Pakistan..."
                  className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-900 outline-none resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1.5">
                  Business description
                </label>
                <textarea
                  value={businessContext}
                  onChange={(e) => setBusinessContext(e.target.value)}
                  rows={4}
                  placeholder="Khaali chhodo to bot khud catalog dekh kar samajh lega, ya khud likho override karne ke liye..."
                  className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-900 outline-none resize-none"
                />
                <button
                  onClick={analyzeStore}
                  disabled={analyzing}
                  className="mt-2 text-xs px-3 py-1.5 rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-50"
                >
                  {analyzing
                    ? "Catalog scan ho raha hai..."
                    : "🔍 Auto-detect from my catalog"}
                </button>
                {autoDetected && (
                  <p className="text-xs text-gray-400 mt-1">
                    Detected: "{autoDetected}"
                  </p>
                )}
              </div>
            </div>
          </section>

          <button
            onClick={saveSettings}
            disabled={status === "saving"}
            className="w-full sm:w-auto px-6 py-2.5 rounded-lg text-white text-sm font-medium transition-opacity hover:opacity-90 disabled:opacity-60"
            style={{ backgroundColor: primaryColor }}
          >
            {status === "saving" ? "Saving..." : "Save Settings"}
          </button>
          {status === "success" && (
            <span className="ml-3 text-sm text-emerald-600">✓ Saved</span>
          )}
          {status === "error" && (
            <span className="ml-3 text-sm text-red-500">
              Error saving, try again
            </span>
          )}
        </div>

        {/* Right: live preview */}
        <div className="lg:col-span-1">
          <div className="sticky top-6">
            <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
              Preview
            </h2>
            <div className="bg-gray-100 rounded-2xl p-6 flex items-end justify-end h-72 relative overflow-hidden">
              <div className="w-full">
                <div className="bg-white rounded-xl shadow-lg overflow-hidden border border-gray-200 mb-3">
                  <div
                    className="p-3 text-white text-sm font-medium"
                    style={{ backgroundColor: primaryColor, fontFamily: font }}
                  >
                    Store Assistant
                  </div>
                  <div
                    className="p-3 text-xs text-gray-600"
                    style={{ fontFamily: font }}
                  >
                    Hi! How can I help you today?
                  </div>
                </div>
                <div className="flex justify-end">
                  <div
                    className="w-12 h-12 rounded-full flex items-center justify-center text-white shadow-lg"
                    style={{ backgroundColor: primaryColor }}
                  >
                    💬
                  </div>
                </div>
              </div>
            </div>
            <p className="text-xs text-gray-400 mt-2">
              Live preview of your chat widget
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
