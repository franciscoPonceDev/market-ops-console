import data from "@/data/data.json";
import { DatasetSchema, type Dataset } from "@/lib/schemas/dataset";

/** The only way app code reads data.json: validated once, then cached. */
export async function getDataset(): Promise<Dataset> {
  "use cache";
  return DatasetSchema.parse(data);
}
