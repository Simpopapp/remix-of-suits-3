import { useState, type ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { ArrowUpRight, LayoutDashboard, Menu } from "lucide-react";
import { Logo } from "./logo";
import { useAuth } from "./auth-provider";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

const navigation = [
  { to: "/mapa", label: "Meu mapa" },
  { to: "/biblioteca", label: "Biblioteca" },
  { to: "/estudo", label: "Estudar" },
  { to: "/metodo", label: "Método" },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const { user } = useAuth();
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur-md">
        <div className="container-shell flex h-[76px] items-center justify-between gap-5">
          <Logo />
          <nav className="hidden items-center gap-1 md:flex" aria-label="Navegação principal">
            {navigation.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "rounded-full px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring",
                  pathname === item.to && "bg-secondary text-foreground",
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="hidden items-center gap-3 md:flex">
            <Button asChild variant="ghost" size="sm">
              <Link to={user ? "/painel" : "/entrar"}>{user ? "Meu painel" : "Entrar"}</Link>
            </Button>
            <Button asChild className="rounded-full bg-primary px-5 hover:bg-primary/90">
              <Link to="/estudo">
                Começar sessão <ArrowUpRight aria-hidden="true" />
              </Link>
            </Button>
          </div>
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon" className="md:hidden" aria-label="Abrir menu">
                <Menu />
              </Button>
            </SheetTrigger>
            <SheetContent className="flex w-[88%] flex-col bg-background p-6">
              <SheetHeader>
                <SheetTitle>
                  <Logo />
                </SheetTitle>
                <SheetDescription className="sr-only">
                  Navegação do Verdict English
                </SheetDescription>
              </SheetHeader>
              <nav className="mt-8 flex flex-col" aria-label="Navegação móvel">
                {navigation.map((item) => (
                  <SheetClose asChild key={item.to}>
                    <Link
                      to={item.to}
                      className={cn(
                        "border-b py-5 font-display text-3xl",
                        pathname === item.to ? "text-foreground" : "text-muted-foreground",
                      )}
                    >
                      {item.label}
                    </Link>
                  </SheetClose>
                ))}
              </nav>
              <div className="mt-auto grid gap-3">
                <Button asChild variant="outline" className="h-12">
                  <Link to={user ? "/painel" : "/entrar"} onClick={() => setOpen(false)}>
                    {user ? <LayoutDashboard /> : null}
                    {user ? "Meu painel" : "Entrar para salvar"}
                  </Link>
                </Button>
                <Button asChild className="h-12 rounded-full">
                  <Link to="/estudo" onClick={() => setOpen(false)}>
                    Começar sessão <ArrowUpRight />
                  </Link>
                </Button>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </header>
      <main>{children}</main>
      <footer className="border-t bg-primary text-primary-foreground">
        <div className="container-shell grid gap-10 py-12 md:grid-cols-[1fr_auto] md:items-end">
          <div>
            <Logo inverse />
            <p className="mt-5 max-w-md text-sm leading-6 text-primary-foreground/65">
              Inglês jurídico e corporativo com contexto, prática ativa e revisões que respeitam sua
              memória.
            </p>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-3 text-sm text-primary-foreground/75">
            <Link to="/biblioteca" className="hover:text-accent">
              300 itens
            </Link>
            <Link to="/metodo" className="hover:text-accent">
              Como funciona
            </Link>
            <Link to={user ? "/painel" : "/entrar"} className="hover:text-accent">
              {user ? "Meu progresso" : "Salvar progresso"}
            </Link>
          </div>
        </div>
        <div className="border-t border-primary-foreground/10">
          <div className="container-shell flex flex-col gap-2 py-5 text-xs text-primary-foreground/50 sm:flex-row sm:justify-between">
            <span>
              Verdict English · Curadoria independente inspirada no universo jurídico de Suits.
            </span>
            <span>Conteúdo adulto e linguagem ofensiva com orientação de uso.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
