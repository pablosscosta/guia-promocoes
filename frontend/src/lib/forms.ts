import type { EstablishmentInput } from "../api/types";

export function readText(data: FormData, name: string): string {
  const value = data.get(name);
  return typeof value === "string" ? value.trim() : "";
}

/** Reads the fields rendered by <EstablishmentFields>. */
export function readEstablishmentFields(data: FormData): EstablishmentInput {
  const neighborhood = readText(data, "neighborhood");
  return {
    name: readText(data, "name"),
    description: readText(data, "description"),
    address: readText(data, "address"),
    neighborhood: neighborhood === "" ? null : Number(neighborhood),
    categories: data.getAll("categories").map(Number),
    phone: readText(data, "phone"),
    whatsapp: readText(data, "whatsapp"),
    instagram: readText(data, "instagram"),
  };
}
