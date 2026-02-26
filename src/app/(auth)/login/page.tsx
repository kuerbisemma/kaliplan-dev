"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { isEmailAllowed } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ShoppingCart, MessageCircle, ArrowLeft } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState<"email" | "code">("email");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  async function handleSendCode(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    const trimmedEmail = email.toLowerCase().trim();

    if (!isEmailAllowed(trimmedEmail)) {
      setMessage({
        type: "error",
        text: "Diese E-Mail-Adresse ist nicht freigegeben.",
      });
      setLoading(false);
      return;
    }

    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOtp({
      email: trimmedEmail,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (error) {
      setMessage({
        type: "error",
        text: "Fehler beim Senden. Bitte versuche es erneut.",
      });
    } else {
      setStep("code");
      setMessage({
        type: "success",
        text: "Code wurde gesendet! Prüfe dein E-Mail-Postfach.",
      });
    }

    setLoading(false);
  }

  async function handleVerifyCode(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    const supabase = createClient();
    const { error } = await supabase.auth.verifyOtp({
      email: email.toLowerCase().trim(),
      token: otp.trim(),
      type: "email",
    });

    if (error) {
      setMessage({
        type: "error",
        text: "Ungültiger oder abgelaufener Code. Bitte versuche es erneut.",
      });
      setLoading(false);
    } else {
      router.push("/lists");
    }
  }

  return (
    <div className="min-h-dvh flex items-center justify-center px-4 bg-gradient-to-b from-background to-secondary/50">
      <Card className="w-full max-w-sm shadow-lg">
        <CardHeader className="text-center space-y-4">
          <div className="flex justify-center gap-3 text-primary">
            <ShoppingCart className="h-8 w-8" />
            <MessageCircle className="h-8 w-8" />
          </div>
          <CardTitle className="text-2xl font-bold">Kaliplan</CardTitle>
          <CardDescription>
            Euer gemeinsamer Alltagsplaner
          </CardDescription>
        </CardHeader>
        <CardContent>
          {step === "email" ? (
            <form onSubmit={handleSendCode} className="space-y-4">
              <Input
                type="email"
                placeholder="E-Mail-Adresse"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                autoFocus
                className="h-12 text-base"
              />
              <Button
                type="submit"
                className="w-full h-12 text-base font-medium"
                disabled={loading}
              >
                {loading ? "Wird gesendet..." : "Anmeldecode senden"}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleVerifyCode} className="space-y-4">
              <p className="text-sm text-muted-foreground text-center">
                Code wurde an <span className="font-medium text-foreground">{email}</span> gesendet.
              </p>
              <Input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                placeholder="6-stelliger Code"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                required
                autoFocus
                autoComplete="one-time-code"
                className="h-12 text-base text-center tracking-widest"
                maxLength={6}
              />
              <Button
                type="submit"
                className="w-full h-12 text-base font-medium"
                disabled={loading || otp.length < 6}
              >
                {loading ? "Wird geprüft..." : "Anmelden"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="w-full gap-1.5 text-muted-foreground"
                onClick={() => {
                  setStep("email");
                  setOtp("");
                  setMessage(null);
                }}
              >
                <ArrowLeft className="h-4 w-4" />
                Andere E-Mail verwenden
              </Button>
            </form>
          )}

          {message && (
            <p
              className={`text-sm text-center mt-4 ${
                message.type === "success"
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-destructive"
              }`}
            >
              {message.text}
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
