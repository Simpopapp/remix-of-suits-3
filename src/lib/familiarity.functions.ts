import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { FamiliarityRecord } from "./familiarity";
import { familiarityInputSchema } from "./familiarity.schema";

export const getFamiliarity = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<FamiliarityRecord[]> => {
    const { data, error } = await context.supabase
      .from("vocabulary_familiarity")
      .select("item_id,familiarity,classified_at")
      .eq("user_id", context.userId)
      .order("item_id")
      .limit(1000);
    if (error) throw new Error("Não foi possível abrir seu mapa. Tente novamente.");
    return (data ?? []) as FamiliarityRecord[];
  });

export const saveFamiliarity = createServerFn({ method: "POST" })
  .inputValidator((input) => familiarityInputSchema.parse(input))
  .middleware([requireSupabaseAuth])
  .handler(async ({ data, context }): Promise<FamiliarityRecord | null> => {
    if (data.familiarity === null) {
      const { error } = await context.supabase
        .from("vocabulary_familiarity")
        .delete()
        .eq("user_id", context.userId)
        .eq("item_id", data.itemId);
      if (error) throw new Error("Não foi possível desfazer. Tente novamente.");
      return null;
    }
    const { data: row, error } = await context.supabase
      .from("vocabulary_familiarity")
      .upsert(
        {
          user_id: context.userId,
          item_id: data.itemId,
          familiarity: data.familiarity,
          classified_at: data.classifiedAt ?? new Date().toISOString(),
        },
        { onConflict: "user_id,item_id" },
      )
      .select("item_id,familiarity,classified_at")
      .single();
    if (error || !row) throw new Error("A escolha não foi salva. Tente novamente.");
    return row as FamiliarityRecord;
  });
