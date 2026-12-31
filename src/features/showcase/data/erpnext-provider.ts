import type { DataProvider } from "./provider";

const later = (doctype: string) => async (): Promise<never> => {
  throw new Error(`ERPNext is not connected yet. This will read ${doctype}.`);
};

/**
 * Placeholder for the ERPNext connection. Nothing uses it yet; the field mapping is in
 * docs/SCHEMA.md. It must run on a server or at build time with a read-only user:
 * an API key in browser code would be readable by every visitor.
 */
export class ErpNextProvider implements DataProvider {
  facility = later("Company and Plant Floor");
  machines = later("Workstation and Asset");
  racks = later("Warehouse and Bin");
  quality = later("Quality Inspection");
  counts = later("Stock Reconciliation");
}
