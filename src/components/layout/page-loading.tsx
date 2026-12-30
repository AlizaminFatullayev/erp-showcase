import { getContent } from "@/content";

export function PageLoading() {
  return (
    <div role="status" className="wrap min-h-[80svh] pt-40">
      <span className="sr-only">{getContent().ui.loading}</span>
      <div aria-hidden className="animate-pulse space-y-5">
        <div className="h-14 max-w-2xl bg-raised" />
        <div className="h-14 max-w-lg bg-raised" />
        <div className="h-5 max-w-md bg-ground" />
      </div>
    </div>
  );
}
