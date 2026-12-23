import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, Check, LoaderCircle, LockKeyhole, Mail } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { useAuth } from "@/components/auth-provider";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { localAccount } from "@/lib/local-auth";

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

function SignInPage() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function emailAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending("email");
    setError(null);
    setMessage(null);
    if (mode === "signin") {
      const { error: signInError } = await localAccount.auth.signInWithPassword({
        email,
        password,
      });
      if (signInError) {
        setError("E-mail ou senha não conferem. Confira os dados e tente novamente.");
        setPending(null);
        return;
      }
      await navigate({ to: "/painel" });
      return;
    }
    const { data, error: signUpError } = await localAccount.auth.signUp({
      email,
      password,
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
        "Conta própria criada. Entre com seu e-mail e senha; este serviço não envia e-mails.",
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

              <p className="my-6 rounded-lg border bg-secondary/50 p-4 text-sm leading-6 text-muted-foreground">
                Conta própria desta instalação. Seus dados ficam no servidor do proprietário, sem
                conexão com a nuvem anterior. O e-mail identifica sua conta; não enviamos
                confirmação.
              </p>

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
                      minLength={10}
                      required
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      placeholder="Mínimo de 10 caracteres"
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
                  disabled={pending !== null || authLoading}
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
