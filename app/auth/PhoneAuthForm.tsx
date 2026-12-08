"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import {
  ConfirmationResult,
  RecaptchaVerifier,
  getAdditionalUserInfo,
  signInWithPhoneNumber,
  updateProfile,
} from "firebase/auth";
import { auth } from "@/lib/firebase";

const RESEND_SECONDS = 60;

// Firebase phone-auth error codes -> Turkish messages for customers.
function phoneErrorMessage(err: any) {
  switch (err?.code) {
    case "auth/invalid-phone-number":
    case "auth/missing-phone-number":
      return "Geçerli bir cep telefonu numarası giriniz (5XX XXX XX XX).";
    case "auth/invalid-verification-code":
    case "auth/missing-verification-code":
      return "Doğrulama kodu hatalı. Lütfen tekrar deneyin.";
    case "auth/code-expired":
      return "Kodun süresi doldu. Lütfen yeni kod isteyin.";
    case "auth/too-many-requests":
    case "auth/quota-exceeded":
      return "Çok fazla deneme yapıldı. Lütfen biraz sonra tekrar deneyin.";
    case "auth/captcha-check-failed":
      return "Güvenlik doğrulaması başarısız oldu. Sayfayı yenileyip tekrar deneyin.";
    case "auth/network-request-failed":
      return "Bağlantı hatası. İnternet bağlantınızı kontrol edin.";
    case "auth/invalid-app-credential":
      return "Güvenlik doğrulaması tamamlanamadı. Sayfayı yenileyip tekrar deneyin.";
    case "auth/error-code:-39":
      return "Bu numaraya şu anda SMS gönderilemiyor. Lütfen biraz sonra tekrar deneyin veya e-posta ile devam edin.";
    case "auth/operation-not-allowed":
    case "auth/billing-not-enabled":
    case "auth/admin-restricted-operation":
    case "auth/unauthorized-domain":
      return "Telefon ile giriş şu anda kullanılamıyor. Lütfen e-posta veya Google ile devam edin.";
    default:
      return "Bir hata oluştu. Lütfen tekrar deneyin.";
  }
}

// Turkish message plus Firebase's code, so a failure can be diagnosed from a
// screenshot (e.g. "kod: auth/invalid-app-credential").
function phoneErrorWithCode(err: any) {
  const code = String(err?.code || "").replace(/^auth\//, "");
  const message = phoneErrorMessage(err);
  return code ? `${message} (kod: ${code})` : message;
}

// Accepts "5XX XXX XX XX", "05XX...", "+90 5XX..." and returns +905XXXXXXXXX.
function toE164Turkey(input: string) {
  let digits = input.replace(/\D/g, "");
  if (digits.startsWith("90") && digits.length === 12) digits = digits.slice(2);
  if (digits.startsWith("0") && digits.length === 11) digits = digits.slice(1);
  return /^5\d{9}$/.test(digits) ? `+90${digits}` : null;
}

type Props = {
  isLogin: boolean;
  onSuccess: () => void;
  inputClass: string;
};

export default function PhoneAuthForm({ isLogin, onSuccess, inputClass }: Props) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(0);

  const confirmationRef = useRef<ConfirmationResult | null>(null);
  const verifierRef = useRef<RecaptchaVerifier | null>(null);
  const sentToRef = useRef("");

  // Remove the invisible reCAPTCHA when leaving the page.
  useEffect(() => {
    return () => {
      verifierRef.current?.clear();
      verifierRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const t = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [secondsLeft]);

  const getVerifier = () => {
    if (!verifierRef.current) {
      verifierRef.current = new RecaptchaVerifier(auth, "phone-recaptcha", {
        size: "invisible",
      });
    }
    return verifierRef.current;
  };

  const sendCode = async (e?: FormEvent) => {
    e?.preventDefault();

    const e164 = toE164Turkey(phone);
    if (!e164) {
      setError("Geçerli bir cep telefonu numarası giriniz (5XX XXX XX XX).");
      return;
    }

    try {
      setLoading(true);
      setError("");
      auth.languageCode = "tr"; // SMS text in Turkish

      confirmationRef.current = await signInWithPhoneNumber(auth, e164, getVerifier());
      sentToRef.current = e164;
      setCode("");
      setStep("code");
      setSecondsLeft(RESEND_SECONDS);
    } catch (err: any) {
      console.error("Phone sign-in (send code) failed:", err?.code, err?.message);
      // A used/failed reCAPTCHA cannot be reused: start fresh next time.
      try {
        verifierRef.current?.clear();
      } catch {}
      verifierRef.current = null;
      setError(phoneErrorWithCode(err));
    } finally {
      setLoading(false);
    }
  };

  const verifyCode = async (e?: FormEvent) => {
    e?.preventDefault();

    if (!/^\d{6}$/.test(code)) {
      setError("Lütfen SMS ile gelen 6 haneli kodu giriniz.");
      return;
    }

    if (!confirmationRef.current) {
      setStep("phone");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const cred = await confirmationRef.current.confirm(code);

      // The same flow signs in existing customers and creates new accounts.
      const isNewUser = getAdditionalUserInfo(cred)?.isNewUser;
      if ((isNewUser || !cred.user.displayName) && name.trim()) {
        await updateProfile(cred.user, { displayName: name.trim() });
      }

      onSuccess();
    } catch (err: any) {
      console.error("Phone sign-in (verify code) failed:", err?.code, err?.message);
      setError(phoneErrorWithCode(err));
    } finally {
      setLoading(false);
    }
  };

  const buttonClass =
    "h-12 w-full rounded-full bg-custom-accent text-sm font-semibold uppercase tracking-[0.16em] text-white transition hover:bg-custom-accent-light disabled:opacity-70";

  return (
    <div>
      {step === "phone" ? (
        <form onSubmit={sendCode} className="space-y-4" noValidate>
          {!isLogin ? (
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-ink/80">Ad Soyad</span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
                className={inputClass}
              />
            </label>
          ) : null}

          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold text-ink/80">
              Cep Telefonu
            </span>
            <span className="flex gap-2">
              <span className="flex h-12 items-center rounded-sm border border-line bg-custom-bg px-4 text-sm font-semibold text-ink">
                +90
              </span>
              <input
                type="tel"
                inputMode="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="5XX XXX XX XX"
                autoComplete="tel-national"
                className={inputClass}
              />
            </span>
            <span className="mt-1.5 block text-xs text-muted">
              Numaranıza 6 haneli bir doğrulama kodu gönderilecek.
            </span>
          </label>

          {error ? (
            <p role="alert" className="rounded-sm bg-custom-accent/10 px-4 py-3 text-sm text-custom-accent">
              {error}
            </p>
          ) : null}

          <button type="submit" disabled={loading} className={buttonClass}>
            {loading ? "Gönderiliyor…" : "Kod Gönder"}
          </button>
        </form>
      ) : (
        <form onSubmit={verifyCode} className="space-y-4" noValidate>
          <p className="text-sm text-muted">
            <b className="text-ink">{sentToRef.current.replace(/^\+90/, "+90 ")}</b>{" "}
            numarasına gönderilen 6 haneli kodu giriniz.
          </p>

          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold text-ink/80">
              Doğrulama Kodu
            </span>
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="••••••"
              autoFocus
              className={`${inputClass} text-center text-lg tracking-[0.5em]`}
            />
          </label>

          {error ? (
            <p role="alert" className="rounded-sm bg-custom-accent/10 px-4 py-3 text-sm text-custom-accent">
              {error}
            </p>
          ) : null}

          <button type="submit" disabled={loading} className={buttonClass}>
            {loading ? "Doğrulanıyor…" : "Doğrula ve Devam Et"}
          </button>

          <div className="flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={() => {
                setStep("phone");
                setError("");
              }}
              className="font-semibold text-muted hover:text-custom-accent"
            >
              ← Numarayı değiştir
            </button>

            <button
              type="button"
              onClick={() => sendCode()}
              disabled={loading || secondsLeft > 0}
              className="font-semibold text-custom-accent hover:text-custom-accent-light disabled:text-muted"
            >
              {secondsLeft > 0 ? `Tekrar gönder (${secondsLeft} sn)` : "Kodu tekrar gönder"}
            </button>
          </div>
        </form>
      )}

      {/* Invisible reCAPTCHA required by Firebase phone sign-in. */}
      <div id="phone-recaptcha" />
    </div>
  );
}
