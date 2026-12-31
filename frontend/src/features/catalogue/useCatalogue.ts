import { useCallback, useEffect, useRef, useState } from "react";
import { api, type Product, type Status } from "../../api/api";

const initial: Status = {
  enabled: false,
  paused: false,
  embeddingModel: "",
  chatModel: "",
  dimensions: 0,
};

export function useCatalogue() {
  const [rows, setRows] = useState<Product[]>([]),
    [status, setStatus] = useState(initial),
    [loading, setLoading] = useState(true),
    [offline, setOffline] = useState(false);
  const version = useRef(0);
  const pending = rows.filter((p) => !p.indexed).length;
  const load = useCallback(async () => {
    const current = ++version.current;
    try {
      const [items, st] = await Promise.all([api.list(), api.status()]);
      if (current !== version.current) return;
      setRows(items);
      setStatus(st);
      setOffline(false);
    } catch {
      if (current === version.current) setOffline(true);
    } finally {
      if (current === version.current) setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
    return () => { version.current++; };
  }, [load]);
  useEffect(() => {
    if (!status.enabled || !pending || status.paused || offline) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      await load();
      if (!stopped) timer = setTimeout(poll, 4500);
    };
    timer = setTimeout(poll, 4500);
    return () => { stopped = true; clearTimeout(timer); };
  }, [status.enabled, pending, status.paused, offline, load]);
  return { rows, status, setStatus, loading, offline, setOffline, pending, load };
}
