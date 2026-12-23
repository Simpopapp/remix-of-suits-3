import { z } from "zod";
import { vocabularyById } from "@/data/vocabulary";
import { familiarityLevels } from "./familiarity";

export const familiarityInputSchema = z.object({
  itemId: z.string().refine((id) => vocabularyById.has(id), "Item inválido."),
  familiarity: z.enum(familiarityLevels).nullable(),
  classifiedAt: z
    .string()
    .datetime({ offset: true })
    .refine((value) => new Date(value).getTime() <= Date.now(), "Data inválida.")
    .optional(),
});
