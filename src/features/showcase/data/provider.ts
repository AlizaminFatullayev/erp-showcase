import "server-only";
import type { Facility, Machine, Quality, Rack, StockCount } from "./schema";
import { DemoProvider } from "./demo-provider";

/** Where the showcase gets its facts. Pages ask this interface and never a concrete source. */
export interface DataProvider {
  facility(): Promise<Facility>;
  machines(): Promise<Machine[]>;
  racks(): Promise<Rack[]>;
  quality(): Promise<Quality>;
  counts(): Promise<StockCount[]>;
}

export const provider: DataProvider = new DemoProvider();
