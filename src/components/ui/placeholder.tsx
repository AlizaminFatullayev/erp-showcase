import { isPlaceholder } from "@/content/site";

/** Prints a company fact, or marks it visibly when it still has to be supplied. */
export function Fact({ value }: { value: string }) {
  return isPlaceholder(value) ? <span className="placeholder">{value}</span> : <>{value}</>;
}
