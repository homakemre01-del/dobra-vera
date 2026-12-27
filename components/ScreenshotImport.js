"use client";

import { useRef, useState } from "react";

function ScreenshotImport({
  lang = "tr",
  onExtractText,
  onTextExtracted,
  onImport,
}) {
  const fileInputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function handleFileChange(e) {
    const selected = e.target.files?.[0] || null;
    setError("");
    setFile(selected);

    if (preview) {
      URL.revokeObjectURL(preview);
    }
    setPreview(selected ? URL.createObjectURL(selected) : "");
  }

  async function handleExtract() {
    if (!file || loading) return;

    setLoading(true);
    setError("");

    try {
      const formData = new FormData();
      formData.append("image", file);
      formData.append("lang", String(lang).toLowerCase().startsWith("en") ? "en" : "tr");

      const res = await fetch("/api/Api/whatsapp", {
        method: "POST",
        body: formData,
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data?.text) {
        throw new Error(data?.error || "Ekran görüntüsü okunamadı.");
      }

      const cleanText = String(data.text).trim();
      const callback = onExtractText || onTextExtracted || onImport;
      if (typeof callback === "function") {
        callback(cleanText);
      }
    } catch (err) {
      setError(err?.message || "OCR sırasında hata oluştu.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-3 rounded-xl border border-white/10 bg-black/30 p-4">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="rounded-lg bg-zinc-800 px-3.5 py-2 text-sm font-medium text-zinc-100 transition hover:bg-zinc-700"
        >
          Dosya Seç
        </button>
        <span className="truncate text-sm text-zinc-400">
          {file?.name || "Dosya seçilmedi"}
        </span>
      </div>

      {preview && (
        <img
          src={preview}
          alt="WhatsApp ekran görüntüsü önizleme"
          className="max-h-60 w-auto rounded-lg border border-white/10 object-contain"
        />
      )}

      <button
        type="button"
        onClick={handleExtract}
        disabled={!file || loading}
        className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading ? "Okunuyor..." : "Konuşmayı Çıkar"}
      </button>

      {error && <p className="text-sm text-red-400">{error}</p>}
    </div>
  );
}

export { ScreenshotImport };
export default ScreenshotImport;