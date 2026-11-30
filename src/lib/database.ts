import { databaseSchema } from "@/schemas/database.schema";
import { siteConfig } from "./site-config";

export const database = databaseSchema.parse(siteConfig);
