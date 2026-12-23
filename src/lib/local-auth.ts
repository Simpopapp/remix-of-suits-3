import { localRequest } from "./local-api";

export interface LocalUser {
  id: string;
  email: string;
}
type AuthEvent = "SIGNED_IN" | "SIGNED_OUT" | "USER_UPDATED";
type Listener = (event: AuthEvent, session: { user: LocalUser } | null) => void;
const listeners = new Set<Listener>();

async function enter(path: string, input: { email: string; password: string }) {
  try {
    const { user } = await localRequest<{ user: LocalUser }>(path, input);
    for (const listener of listeners) listener("SIGNED_IN", { user });
    return { data: { user, session: { user } }, error: null };
  } catch (error) {
    return {
      data: { user: null, session: null },
      error: error instanceof Error ? error : new Error("Não foi possível entrar."),
    };
  }
}

export const localAccount = {
  auth: {
    async getUser() {
      if (typeof window === "undefined") return { data: { user: null }, error: null };
      try {
        return { data: await localRequest<{ user: LocalUser | null }>("/auth/user"), error: null };
      } catch (error) {
        return { data: { user: null }, error };
      }
    },
    signInWithPassword: (input: { email: string; password: string }) =>
      enter("/auth/signin", input),
    signUp: (input: { email: string; password: string }) => enter("/auth/signup", input),
    async signOut() {
      await localRequest("/auth/signout", {});
      for (const listener of listeners) listener("SIGNED_OUT", null);
    },
    onAuthStateChange(listener: Listener) {
      listeners.add(listener);
      return { data: { subscription: { unsubscribe: () => listeners.delete(listener) } } };
    },
  },
};
