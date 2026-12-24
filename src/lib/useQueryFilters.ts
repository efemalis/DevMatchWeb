import { useSearchParams } from "react-router-dom";

/** Liste filtreleri adreste durur: yenilemede kaybolmaz, bağlantıyla paylaşılır. */
export function useQueryFilters() {
  const [params, setParams] = useSearchParams();
  return {
    q: params.get("q") ?? "",
    tag: params.get("tag") ?? "",
    high: params.has("high"),
    saved: params.has("saved"),
    remote: params.has("remote"),
    rejected: params.has("rejected"),
    set: (key: "q" | "tag" | "high" | "saved" | "remote" | "rejected", value: string) =>
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (value) next.set(key, value);
          else next.delete(key);
          return next;
        },
        { replace: true }
      ),
  };
}
