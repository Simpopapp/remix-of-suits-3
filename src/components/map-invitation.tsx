import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Map } from "lucide-react";
import { Button } from "@/components/ui/button";

export function MapInvitation() {
  return (
    <div className="mb-7 grid gap-4 rounded-2xl border bg-accent/15 p-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
      <div className="min-w-0">
        <p className="flex items-center gap-2 text-sm font-semibold">
          <Map className="size-4 shrink-0" />
          Antes de estudar, descubra onde focar.
        </p>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          No mapa, separe o que já sabe do que precisa praticar. É opcional: pause e retome quando
          quiser.
        </p>
      </div>
      <Button asChild variant="outline" className="rounded-full">
        <Link to="/mapa">
          Abrir meu mapa <ArrowUpRight />
        </Link>
      </Button>
    </div>
  );
}
