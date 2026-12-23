import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, Check, LoaderCircle, LockKeyhole, Mail } from "lucide-react";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { AppShell } from "@/components/app-shell";
import { useAuth } from "@/components/auth-provider";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/entrar")({
  head: () => ({
    meta: [
      { title: "Entrar — Verdict English" },
      {
        name: "description",
        content:
          "Entre no Verdict English para salvar sessões, revisões e progresso de aprendizagem.",
      },
      { property: "og:title", content: "Entrar — Verdict English" },
      {
        property: "og:description",
        content: "Seu próximo passo começa onde sua última sessão terminou.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SignInPage,
});

function GoogleLogo() {
  return (
    <svg
      aria-hidden="true"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

function SignInPage() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function socialSignIn(provider: "google" | "lovable") {
    setPending(provider);
    setError(null);
    const result = await lovable.auth.signInWithOAuth(provider, {
      redirect_uri: window.location.origin,
    });
    if (result.error) {
      setError("Não foi possível iniciar a entrada. Tente novamente.");
      setPending(null);
      return;
    }
    if (result.redirected) return;
    await navigate({ to: "/painel" });
  }

  async function emailAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending("email");
    setError(null);
    setMessage(null);
    if (mode === "signin") {
      const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
      if (signInError) {
        setError("E-mail ou senha não conferem. Confira os dados e tente novamente.");
        setPending(null);
        return;
      }
      await navigate({ to: "/painel" });
      return;
    }
    const { data, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: window.location.origin },
    });
    setPending(null);
    if (signUpError) {
      setError("Não foi possível criar a conta. Tente outro e-mail ou aguarde um instante.");
      return;
    }
    if (data.session) {
      await navigate({ to: "/painel" });
    } else {
      setMessage(
        "Conta criada. Abra o link de confirmação que enviamos ao seu e-mail e depois entre.",
      );
    }
  }

  return (
    <AppShell>
      <section className="container-shell grid min-h-[720px] gap-12 py-14 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:py-20">
        <div className="hidden h-full min-h-[590px] flex-col justify-between rounded-[24px] bg-primary p-10 text-primary-foreground lg:flex">
          <Logo inverse />
          <div>
            <span className="eyebrow text-accent">Seu arquivo pessoal</span>
            <h1 className="mt-6 font-display text-6xl leading-[0.92]">
              Continue de onde
              <br />
              <span className="italic text-accent">você parou.</span>
            </h1>
            <p className="mt-6 max-w-md leading-7 text-primary-foreground/65">
              Salve cada resposta, receba primeiro o que precisa de revisão e acompanhe seu domínio
              por categoria.
            </p>
          </div>
          <div className="space-y-3 text-sm text-primary-foreground/75">
            {[
              "Revisões sincronizadas na sua conta",
              "Histórico individual e protegido",
              "Sem dados fictícios no seu painel",
            ].map((text) => (
              <p key={text} className="flex items-center gap-3">
                <Check className="size-4 text-accent" />
                {text}
              </p>
            ))}
          </div>
        </div>

        <div className="mx-auto w-full max-w-md">
          <Link
            to="/"
            className="mb-8 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
            Voltar ao início
          </Link>
          {user ? (
            <div className="rounded-2xl border bg-card p-8 text-center">
              <span className="mx-auto grid size-12 place-items-center rounded-full bg-accent">
                <Check className="text-accent-foreground" />
              </span>
              <h1 className="mt-5 font-display text-4xl">Você já está dentro.</h1>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                Sua conta está conectada{user.email ? ` como ${user.email}` : ""}.
              </p>
              <Button asChild className="mt-6 w-full rounded-full">
                <Link to="/painel">
                  Abrir meu painel <ArrowRight />
                </Link>
              </Button>
            </div>
          ) : (
            <>
              <span className="eyebrow text-muted-foreground">Acesso ao progresso</span>
              <h1 className="mt-3 font-display text-5xl">
                {mode === "signin" ? "Entre na sua conta." : "Crie sua conta."}
              </h1>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                A biblioteca é aberta. A conta guarda seu ritmo, suas revisões e seus resultados.
              </p>

              <div className="mt-8 grid gap-3">
                <Button
                  type="button"
                  variant="outline"
                  disabled={pending !== null || authLoading}
                  onClick={() => void socialSignIn("google")}
                  className="h-12 w-full rounded-md border-[#747775] bg-white px-3 text-sm font-medium text-[#1F1F1F] hover:bg-[#F2F2F2]"
                >
                  {pending === "google" ? (
                    <LoaderCircle className="animate-spin" />
                  ) : (
                    <GoogleLogo />
                  )}
                  <span className="ml-0.5">Continuar com Google</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={pending !== null || authLoading}
                  onClick={() => void socialSignIn("lovable")}
                  className="h-12 w-full rounded-md bg-white text-sm font-medium text-[#1F1F1F] hover:bg-[#F2F2F2]"
                >
                  {pending === "lovable" ? (
                    <LoaderCircle className="animate-spin" />
                  ) : (
                    <LovableMark className="size-[18px]" />
                  )}
                  <span>Continuar com Lovable</span>
                </Button>
              </div>

              <div className="my-6 flex items-center gap-3 text-xs uppercase tracking-wider text-muted-foreground">
                <span className="h-px flex-1 bg-border" />
                ou use seu e-mail
                <span className="h-px flex-1 bg-border" />
              </div>

              <form onSubmit={(event) => void emailAuth(event)} className="space-y-4">
                <div>
                  <label htmlFor="email" className="mb-2 block text-sm font-medium">
                    E-mail
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      placeholder="voce@exemplo.com"
                      className="h-12 bg-card pl-10"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="password" className="mb-2 block text-sm font-medium">
                    Senha
                  </label>
                  <div className="relative">
                    <LockKeyhole className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="password"
                      type="password"
                      autoComplete={mode === "signin" ? "current-password" : "new-password"}
                      minLength={6}
                      required
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      placeholder="Mínimo de 6 caracteres"
                      className="h-12 bg-card pl-10"
                    />
                  </div>
                </div>
                {error ? (
                  <p
                    role="alert"
                    className="rounded-lg bg-destructive/10 p-3 text-sm leading-5 text-destructive"
                  >
                    {error}
                  </p>
                ) : null}
                {message ? (
                  <p
                    role="status"
                    className="rounded-lg bg-success/10 p-3 text-sm leading-5 text-success"
                  >
                    {message}
                  </p>
                ) : null}
                <Button
                  type="submit"
                  disabled={pending !== null}
                  className="h-12 w-full rounded-full"
                >
                  {pending === "email" ? <LoaderCircle className="animate-spin" /> : null}
                  {mode === "signin" ? "Entrar" : "Criar conta"}
                  <ArrowRight />
                </Button>
              </form>
              <p className="mt-6 text-center text-sm text-muted-foreground">
                {mode === "signin" ? "Ainda não tem conta?" : "Já tem uma conta?"}{" "}
                <button
                  type="button"
                  onClick={() => {
                    setMode(mode === "signin" ? "signup" : "signin");
                    setError(null);
                    setMessage(null);
                  }}
                  className="font-semibold text-foreground underline underline-offset-4"
                >
                  {mode === "signin" ? "Criar agora" : "Entrar"}
                </button>
              </p>
            </>
          )}
        </div>
      </section>
    </AppShell>
  );
}
