import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { localAccount } from "@/lib/local-auth";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await localAccount.auth.getUser();
    if (!data.user) throw redirect({ to: "/entrar" });
  },
  component: () => <Outlet />,
});
