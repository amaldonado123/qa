import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type ProjectId = "BLOCK" | "BOTICA" | "BAFAR" | "RRHH" | "POS";

export interface Project {
  id: ProjectId;
  nombre: string;
  ciclo: string;
  version: string;
  total: number;
  ejecutados: number;
  pasados: number;
  fallados: number;
  bloqueados: number;
  critico: number;
  alto: number;
  medio: number;
  bajo: number;
  dependencias: string[];
}

export interface Actividad {
  id: string;
  nombre: string;
  base?: boolean;
}

export interface Miembro {
  id: string;
  nombre: string;
  avances: Record<string, number>;
}

export interface Requerimiento {
  id: string;
  nombre: string;
  porcentaje: number;
}

export interface QAState {
  proyectos: Project[];
  actividades: Actividad[];
  miembros: Miembro[];
  requerimientos: Requerimiento[];
  objetivoBafar: number;
}

const uid = () => Math.random().toString(36).slice(2, 10);

export const ACT_ISTQB = "istqb";
export const ACT_SQL = "sql";

export const INITIAL_STATE: QAState = {
  proyectos: [
    {
      id: "BLOCK", nombre: "BLOCK", ciclo: "21", version: "5.0.1.212",
      total: 126, ejecutados: 126, pasados: 82, fallados: 10, bloqueados: 34,
      critico: 2, alto: 5, medio: 5, bajo: 2,
      dependencias: ["Corrección total de los casos de prueba por parte del equipo de desarrollo"],
    },
    {
      id: "BOTICA", nombre: "BOTICA", ciclo: "12", version: "5.0.1.102",
      total: 179, ejecutados: 179, pasados: 147, fallados: 14, bloqueados: 18,
      critico: 2, alto: 14, medio: 20, bajo: 3,
      dependencias: [
        "Corrección total de los casos de prueba por parte del equipo de desarrollo",
        "Agregar documentación de casos de prueba faltantes",
      ],
    },
    {
      id: "BAFAR", nombre: "BAFAR", ciclo: "", version: "Por definir",
      total: 86, ejecutados: 0, pasados: 0, fallados: 0, bloqueados: 0,
      critico: 0, alto: 0, medio: 0, bajo: 0,
      dependencias: ["Documentación de nuevos casos de prueba de los requerimientos pendientes (Se cuentan con 7 requerimientos de 37 definidos)"],
    },
    {
      id: "RRHH", nombre: "RRHH", ciclo: "", version: "Por definir",
      total: 480, ejecutados: 0, pasados: 0, fallados: 0, bloqueados: 0,
      critico: 0, alto: 0, medio: 0, bajo: 0,
      dependencias: ["En espera de ambiente para comenzar ciclo de pruebas"],
    },
    {
      id: "POS", nombre: "POS/BOTICA", ciclo: "", version: "5.0.1.102",
      total: 302, ejecutados: 302, pasados: 251, fallados: 7, bloqueados: 44,
      critico: 1, alto: 9, medio: 5, bajo: 2,
      dependencias: ["Corrección total de los defectos para un próximo ciclo"],
    },
  ],
  actividades: [
    { id: ACT_ISTQB, nombre: "Curso de ISTQB Fundamentos", base: true },
    { id: ACT_SQL, nombre: "Curso BD SQL", base: true },
  ],
  miembros: [
    { id: uid(), nombre: "Alfredo", avances: { [ACT_ISTQB]: 30, [ACT_SQL]: 0 } },
    { id: uid(), nombre: "Víctor", avances: { [ACT_ISTQB]: 10, [ACT_SQL]: 0 } },
    { id: uid(), nombre: "Angel", avances: { [ACT_ISTQB]: 25, [ACT_SQL]: 0 } },
    { id: uid(), nombre: "Armando", avances: { [ACT_ISTQB]: 20, [ACT_SQL]: 30 } },
    { id: uid(), nombre: "Eduardo", avances: { [ACT_ISTQB]: 30, [ACT_SQL]: 0 } },
    { id: uid(), nombre: "Salvador", avances: { [ACT_ISTQB]: 0, [ACT_SQL]: 20 } },
  ],
  requerimientos: [
    { id: uid(), nombre: "Módulo de impresión de etiquetas", porcentaje: 90 },
    { id: uid(), nombre: "Escalas de precios", porcentaje: 100 },
    { id: uid(), nombre: "Retiros con denominaciones", porcentaje: 100 },
    { id: uid(), nombre: "Mínimo de compra en convenios comerciales", porcentaje: 100 },
    { id: uid(), nombre: "Nombres regionales", porcentaje: 85 },
    { id: uid(), nombre: "Promociones y convenios con tolerancia kilos", porcentaje: 95 },
    { id: uid(), nombre: "Día de ventas", porcentaje: 95 },
  ],
  objetivoBafar: 37,
};

const STORAGE_KEY = "qa-pulse-state-v1";
const THEME_KEY = "qa-pulse-theme";

interface Ctx {
  state: QAState;
  updateProject: (id: ProjectId, patch: Partial<Project>) => void;
  addDependencia: (id: ProjectId, dep: string) => void;
  removeDependencia: (id: ProjectId, idx: number) => void;
  updateDependencia: (id: ProjectId, idx: number, val: string) => void;
  addActividad: (nombre: string) => void;
  removeActividad: (id: string) => void;
  addMiembro: (nombre: string) => void;
  updateMiembro: (id: string, patch: Partial<Omit<Miembro, "avances">>) => void;
  updateMiembroAvance: (id: string, actividadId: string, valor: number) => void;
  removeMiembro: (id: string) => void;
  addRequerimiento: (nombre: string, porcentaje: number) => void;
  updateRequerimiento: (id: string, patch: Partial<Requerimiento>) => void;
  removeRequerimiento: (id: string) => void;
  setObjetivoBafar: (n: number) => void;
  reset: () => void;
}

const QAContext = createContext<Ctx | null>(null);

// Normaliza estados guardados con el modelo antiguo (istqb/sql como campos planos, sin `actividades`).
function migrate(raw: unknown): QAState {
  const merged = { ...INITIAL_STATE, ...(raw as Partial<QAState>) };
  if (!Array.isArray(merged.actividades) || merged.actividades.length === 0) {
    merged.actividades = INITIAL_STATE.actividades;
  }
  const baseIds = merged.actividades.map((a) => a.id);
  merged.miembros = (merged.miembros ?? []).map((m: any) => {
    const avances: Record<string, number> = { ...(m.avances ?? {}) };
    if (typeof m.istqb === "number" && avances[ACT_ISTQB] == null) avances[ACT_ISTQB] = m.istqb;
    if (typeof m.sql === "number" && avances[ACT_SQL] == null) avances[ACT_SQL] = m.sql;
    for (const aid of baseIds) if (avances[aid] == null) avances[aid] = 0;
    return { id: m.id, nombre: m.nombre, avances };
  });
  return merged;
}

export function QAProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<QAState>(INITIAL_STATE);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setState(migrate(JSON.parse(raw)));
    } catch {}
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
  }, [state, hydrated]);

  const updateProject = useCallback((id: ProjectId, patch: Partial<Project>) => {
    setState((s) => ({ ...s, proyectos: s.proyectos.map((p) => p.id === id ? { ...p, ...patch } : p) }));
  }, []);
  const addDependencia = useCallback((id: ProjectId, dep: string) => {
    setState((s) => ({ ...s, proyectos: s.proyectos.map((p) => p.id === id ? { ...p, dependencias: [...p.dependencias, dep] } : p) }));
  }, []);
  const removeDependencia = useCallback((id: ProjectId, idx: number) => {
    setState((s) => ({ ...s, proyectos: s.proyectos.map((p) => p.id === id ? { ...p, dependencias: p.dependencias.filter((_, i) => i !== idx) } : p) }));
  }, []);
  const updateDependencia = useCallback((id: ProjectId, idx: number, val: string) => {
    setState((s) => ({ ...s, proyectos: s.proyectos.map((p) => p.id === id ? { ...p, dependencias: p.dependencias.map((d, i) => i === idx ? val : d) } : p) }));
  }, []);

  const addActividad = useCallback((nombre: string) => {
    setState((s) => {
      const nueva: Actividad = { id: uid(), nombre };
      return {
        ...s,
        actividades: [...s.actividades, nueva],
        miembros: s.miembros.map((m) => ({ ...m, avances: { ...m.avances, [nueva.id]: 0 } })),
      };
    });
  }, []);
  const removeActividad = useCallback((id: string) => {
    setState((s) => {
      const act = s.actividades.find((a) => a.id === id);
      if (!act || act.base) return s;
      return {
        ...s,
        actividades: s.actividades.filter((a) => a.id !== id),
        miembros: s.miembros.map((m) => {
          const { [id]: _drop, ...rest } = m.avances;
          return { ...m, avances: rest };
        }),
      };
    });
  }, []);

  const addMiembro = useCallback((nombre: string) => {
    setState((s) => {
      const avances: Record<string, number> = {};
      for (const a of s.actividades) avances[a.id] = 0;
      return { ...s, miembros: [...s.miembros, { id: uid(), nombre, avances }] };
    });
  }, []);
  const updateMiembro = useCallback((id: string, patch: Partial<Omit<Miembro, "avances">>) => {
    setState((s) => ({ ...s, miembros: s.miembros.map((m) => m.id === id ? { ...m, ...patch } : m) }));
  }, []);
  const updateMiembroAvance = useCallback((id: string, actividadId: string, valor: number) => {
    setState((s) => ({
      ...s,
      miembros: s.miembros.map((m) => m.id === id ? { ...m, avances: { ...m.avances, [actividadId]: valor } } : m),
    }));
  }, []);
  const removeMiembro = useCallback((id: string) => {
    setState((s) => ({ ...s, miembros: s.miembros.filter((m) => m.id !== id) }));
  }, []);

  const addRequerimiento = useCallback((nombre: string, porcentaje: number) => {
    setState((s) => ({ ...s, requerimientos: [...s.requerimientos, { id: uid(), nombre, porcentaje }] }));
  }, []);
  const updateRequerimiento = useCallback((id: string, patch: Partial<Requerimiento>) => {
    setState((s) => ({ ...s, requerimientos: s.requerimientos.map((r) => r.id === id ? { ...r, ...patch } : r) }));
  }, []);
  const removeRequerimiento = useCallback((id: string) => {
    setState((s) => ({ ...s, requerimientos: s.requerimientos.filter((r) => r.id !== id) }));
  }, []);
  const setObjetivoBafar = useCallback((n: number) => setState((s) => ({ ...s, objetivoBafar: n })), []);

  const reset = useCallback(() => setState(INITIAL_STATE), []);

  const value = useMemo<Ctx>(() => ({
    state, updateProject, addDependencia, removeDependencia, updateDependencia,
    addActividad, removeActividad,
    addMiembro, updateMiembro, updateMiembroAvance, removeMiembro,
    addRequerimiento, updateRequerimiento, removeRequerimiento, setObjetivoBafar, reset,
  }), [state, updateProject, addDependencia, removeDependencia, updateDependencia, addActividad, removeActividad, addMiembro, updateMiembro, updateMiembroAvance, removeMiembro, addRequerimiento, updateRequerimiento, removeRequerimiento, setObjetivoBafar, reset]);

  return <QAContext.Provider value={value}>{children}</QAContext.Provider>;
}

export function useQA() {
  const ctx = useContext(QAContext);
  if (!ctx) throw new Error("useQA fuera de QAProvider");
  return ctx;
}

// Helpers
export const pct = (n: number, d: number) => (d > 0 ? (n / d) * 100 : 0);
export const fmtPct = (n: number) => `${n.toLocaleString("es-MX", { maximumFractionDigits: 1 })}%`;
export const fmtNum = (n: number) => n.toLocaleString("es-MX");
export const totalDefectos = (p: Project) => p.critico + p.alto + p.medio + p.bajo;
export const isPendiente = (p: Project) => {
  const c = (p.ciclo ?? "").trim();
  return c === "" || c.toLowerCase() === "por definir";
};

// Theme
export function useTheme() {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  useEffect(() => {
    const saved = (typeof localStorage !== "undefined" && localStorage.getItem(THEME_KEY)) as "light" | "dark" | null;
    const initial = saved ?? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    setTheme(initial);
    document.documentElement.classList.toggle("dark", initial === "dark");
  }, []);
  const toggle = useCallback(() => {
    setTheme((t) => {
      const next = t === "light" ? "dark" : "light";
      document.documentElement.classList.toggle("dark", next === "dark");
      try { localStorage.setItem(THEME_KEY, next); } catch {}
      return next;
    });
  }, []);
  return { theme, toggle };
}

