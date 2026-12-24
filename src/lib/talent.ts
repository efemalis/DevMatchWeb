import { useCallback, useEffect, useState } from "react";
import type { Candidate } from "../types";
import { ApiError, request } from "./api";
import { getAccount } from "./session";
import { useDb } from "./store";

type Load<T> = { data: T | null; status: "loading" | "ready" | "gone" | "offline" };

/** Sunucudan bir kez okur; `retry` yeniden dener. Örnek gezintide ve sunumda sunucuya gidilmez. */
function useLoad<T>(path: string): Load<T> & { retry: () => void } {
  const { account } = useDb();
  const wanted = account?.role === "company";
  const [state, setState] = useState<Load<T> & { path: string }>({ data: null, status: "loading", path });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!wanted) return;
    let stale = false;
    request<T>("GET", path, undefined, getAccount()?.token).then(
      (data) => !stale && setState({ data, status: "ready", path }),
      (e: unknown) => !stale && setState({ data: null, status: e instanceof ApiError && e.status === 404 ? "gone" : "offline", path })
    );
    return () => {
      stale = true;
    };
  }, [wanted, path, attempt]);
  const retry = useCallback(() => {
    setState({ data: null, status: "loading", path });
    setAttempt((n) => n + 1);
  }, [path]);
  if (!wanted) return { data: null, status: "gone", retry };
  return state.path === path ? { data: state.data, status: state.status, retry } : { data: null, status: "loading", retry };
}

/** Aranmaya izin vermiş geliştiriciler; bu listede kod parçaları bulunmaz. */
export const useTalent = () => useLoad<Candidate[]>("web/talent");
export const useTalentReport = (id: string) => useLoad<Candidate>(`web/talent/${id}`);
