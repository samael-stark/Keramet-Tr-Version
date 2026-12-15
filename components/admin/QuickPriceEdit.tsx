"use client";

import { useEffect, useRef, useState } from "react";
import { doc, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { refreshProductCache } from "@/lib/products-client";

// Click the price in the admin product list to change it in place.
export default function QuickPriceEdit({
  productId,
  price,
  label,
  onSaved,
}: {
  productId: string;
  price?: number;
  label: string;
  onSaved: (price: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [pos, setPos] = useState({ top: 0, left: 0 });
  const inputRef = useRef<HTMLInputElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const popRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.select();

    // Close when clicking outside the popup.
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!saving && !boxRef.current?.contains(t) && !popRef.current?.contains(t)) {
        setOpen(false);
      }
    };
    // The popup is fixed-positioned, so close it if the page scrolls.
    const onScroll = (e: Event) => {
      if (!saving && !popRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    window.addEventListener("scroll", onScroll, true);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("scroll", onScroll, true);
    };
  }, [open, saving]);

  const start = (e: React.MouseEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const width = 256;
    setPos({
      top: Math.min(r.bottom + 8, window.innerHeight - 220),
      left: Math.max(8, Math.min(r.left, window.innerWidth - width - 8)),
    });
    setValue(price ? String(price) : "");
    setError("");
    setOpen(true);
  };

  const save = async () => {
    // Accept "67.500,00", "67500,5", "67500" etc.
    const cleaned = value.trim().replace(/\s|₺/g, "");
    const normalized = cleaned.includes(",")
      ? cleaned.replace(/\./g, "").replace(",", ".")
      : /^\d{1,3}(\.\d{3})+$/.test(cleaned)
        ? cleaned.replace(/\./g, "")
        : cleaned;
    const next = Number(normalized);

    if (!Number.isFinite(next) || next <= 0) {
      setError("Geçerli bir fiyat girin.");
      return;
    }

    if (next === price) {
      setOpen(false);
      return;
    }

    setSaving(true);
    setError("");

    try {
      await updateDoc(doc(db, "products", productId), { price: next });
      onSaved(next);
      setOpen(false);
      refreshProductCache().catch((err) => console.error("Cache refresh failed:", err));
    } catch (err) {
      console.error("Price update failed:", err);
      setError("Kaydedilemedi, tekrar deneyin.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="relative" ref={boxRef}>
      <button
        type="button"
        onClick={start}
        title="Fiyatı değiştirmek için tıklayın"
        className="-mx-2 rounded-lg px-2 py-1 text-left font-semibold text-gray-900 underline decoration-dotted decoration-gray-400 underline-offset-4 transition hover:bg-custom-accent/10 hover:text-custom-accent"
      >
        {label}
      </button>

      {open ? (
        <div
          ref={popRef}
          style={{ top: pos.top, left: pos.left }}
          className="fixed z-50 w-64 rounded-2xl border border-gray-200 bg-white p-4 shadow-[0_18px_60px_rgba(0,0,0,0.18)]">
          <label className="block text-xs font-semibold text-gray-600">Fiyat</label>
          <div className="mt-2 flex items-center rounded-xl border border-gray-300 px-3 focus-within:border-custom-accent">
            <span className="text-gray-500">₺</span>
            <input
              ref={inputRef}
              inputMode="decimal"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") save();
                if (e.key === "Escape") setOpen(false);
              }}
              disabled={saving}
              className="h-10 w-full bg-transparent px-2 text-sm font-semibold text-gray-900 outline-none"
            />
          </div>

          {error ? <p className="mt-2 text-xs text-red-600">{error}</p> : null}

          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              disabled={saving}
              className="rounded-full px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-100"
            >
              Vazgeç
            </button>
            <button
              type="button"
              onClick={save}
              disabled={saving}
              className="rounded-full bg-custom-accent px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
            >
              {saving ? "Kaydediliyor…" : "Güncelle"}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
