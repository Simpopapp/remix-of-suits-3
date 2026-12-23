import { localRequest } from "./local-api";
import type { Familiarity, FamiliarityRecord } from "./familiarity";

export const getFamiliarity = () => localRequest<FamiliarityRecord[]>("/familiarity");
export const saveFamiliarity = ({
  data,
}: {
  data: {
    itemId: string;
    familiarity: Familiarity | null;
    classifiedAt?: string;
  };
}) => localRequest<FamiliarityRecord | null>("/familiarity", data);
