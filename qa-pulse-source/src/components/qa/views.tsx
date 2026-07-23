import { useState } from "react";
import { AlertTriangle, Plus, Trash2, Info } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from "@/components/ui/tooltip";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  useQA, pct, fmtPct, fmtNum, totalDefectos, isPendiente,
  type Project, type ProjectId,
} from "@/lib/qa-store";

function Ring({ value, label, colorVar, size = 120 }: { value: number; label: string; colorVar: string; size?: number }) {
  const r = size / 2 - 10;
  const c = 2 * Math.PI * r;
  const off = c - (Math.min(100, Math.max(0, value)) / 100) * c;
  return (
    <div className="relative inline-flex flex-col items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} strokeWidth={10} className="fill-none stroke-muted" />
        <circle
          cx={size / 2} cy={size / 2} r={r} strokeWidth={10}
          strokeDasharray={c} strokeDashoffset={off} strokeLinecap="round"
          style={{ stroke: `var(${colorVar})` }}
          className="fill-none transition-all duration-500"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <div className="text-2xl font-bold tabular-nums">{fmtPct(value)}</div>
        <div className="text-xs text-muted-foreground">{label}</div>
      </div>
    </div>
  );
}


function NumInput({ value, onChange, max }: { value: number; onChange: (n: number) => void; max?: number }) {
  return (
    <Input
      type="number" min={0} max={max} value={Number.isFinite(value) ? value : 0}
      onChange={(e) => {
        const v = Math.max(0, Math.floor(Number(e.target.value) || 0));
        onChange(max != null ? Math.min(max, v) : v);
      }}
      className="h-9 tabular-nums"
    />
  );
}

function StackedBar({ p }: { p: Project }) {
  const total = p.pasados + p.fallados + p.bloqueados;
  const w = (n: number) => (total > 0 ? (n / total) * 100 : 0);
  return (
    <div>
      <div className="flex h-6 w-full overflow-hidden rounded-md border">
        <div style={{ width: `${w(p.pasados)}%`, background: "var(--color-pass)" }} title={`Pasados: ${fmtNum(p.pasados)}`} />
        <div style={{ width: `${w(p.fallados)}%`, background: "var(--color-fail)" }} title={`Fallados: ${fmtNum(p.fallados)}`} />
        <div style={{ width: `${w(p.bloqueados)}%`, background: "var(--color-blocked)" }} title={`Bloqueados: ${fmtNum(p.bloqueados)}`} />
      </div>
      <div className="mt-2 flex flex-wrap gap-3 text-xs text-muted-foreground">
        <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full" style={{ background: "var(--color-pass)" }} /> Pasados {fmtPct(w(p.pasados))}</span>
        <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full" style={{ background: "var(--color-fail)" }} /> Fallados {fmtPct(w(p.fallados))}</span>
        <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full" style={{ background: "var(--color-blocked)" }} /> Bloqueados {fmtPct(w(p.bloqueados))}</span>
      </div>
    </div>
  );
}

export function ProjectView({ id }: { id: ProjectId }) {
  const { state, updateProject, addDependencia, removeDependencia, updateDependencia } = useQA();
  const p = state.proyectos.find((x) => x.id === id)!;
  const [nuevaDep, setNuevaDep] = useState("");

  const ejec = pct(p.ejecutados, p.total);
  const estab = pct(p.pasados, p.ejecutados);
  const def = totalDefectos(p);
  const sumaResultados = p.pasados + p.fallados + p.bloqueados;
  const diferencia = p.ejecutados - sumaResultados;
  const ejecMayorTotal = p.ejecutados > p.total;

  const set = (k: keyof Project) => (n: number) => updateProject(id, { [k]: n } as Partial<Project>);

  return (
    <TooltipProvider>
      <div className="space-y-6">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4 sm:flex sm:flex-wrap sm:justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="truncate text-2xl font-bold sm:text-3xl">{p.nombre}</h2>
              {isPendiente(p) && <Badge variant="outline" className="border-blocked text-blocked">Pendiente de definir</Badge>}
            </div>
            <p className="mt-1 text-sm text-muted-foreground">Encabezado editable · haz clic en los campos para modificar los datos.</p>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:w-auto">
            <div>
              <Label className="text-xs">Ciclo</Label>
              <Input value={p.ciclo} placeholder="Por definir" onChange={(e) => updateProject(id, { ciclo: e.target.value })} className="h-9" />
            </div>
            <div>
              <Label className="text-xs">Versión</Label>
              <Input value={p.version} placeholder="Por definir" onChange={(e) => updateProject(id, { version: e.target.value })} className="h-9" />
            </div>
          </div>
        </div>

        {(ejecMayorTotal || diferencia !== 0) && (
          <Alert variant="default" className="border-blocked/40 bg-blocked/5">
            <AlertTriangle className="h-4 w-4" style={{ color: "var(--color-blocked)" }} />
            <AlertTitle>Revisa los valores</AlertTitle>
            <AlertDescription className="space-y-1">
              {ejecMayorTotal && <div>Los ejecutados ({fmtNum(p.ejecutados)}) superan el total de casos ({fmtNum(p.total)}).</div>}
              {diferencia !== 0 && (
                <div>
                  Pasados + Fallados + Bloqueados = {fmtNum(sumaResultados)}, difiere de Ejecutados ({fmtNum(p.ejecutados)}) por {fmtNum(Math.abs(diferencia))}. Ajusta los valores para que coincidan.
                </div>
              )}
            </AlertDescription>
          </Alert>
        )}

        <div className="grid gap-4 sm:grid-cols-3">
          <Card><CardContent className="flex items-center justify-around p-4"><Ring value={ejec} label="Ejecución" colorVar="--color-progress" /></CardContent></Card>
          <Card><CardContent className="flex items-center justify-around p-4"><Ring value={estab} label="Estabilidad" colorVar="--color-pass" /></CardContent></Card>
          <Card>
            <CardContent className="flex flex-col items-center justify-center p-6">
              <div className="text-5xl font-bold tabular-nums" style={{ color: def > 0 ? "var(--color-fail)" : "var(--color-pass)" }}>{fmtNum(def)}</div>
              <div className="mt-2 text-sm text-muted-foreground">Defectos totales</div>
              <div className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                <Tooltip><TooltipTrigger asChild><span className="inline-flex cursor-help items-center"><Info className="h-3 w-3" /></span></TooltipTrigger><TooltipContent>Suma de crítico + alto + medio + bajo</TooltipContent></Tooltip>
                Calculado automáticamente
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader><CardTitle className="text-base">Casos de prueba</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-2 gap-3">
              <div><Label className="text-xs">Total de casos</Label><NumInput value={p.total} onChange={set("total")} /></div>
              <div><Label className="text-xs">Ejecutados</Label><NumInput value={p.ejecutados} onChange={set("ejecutados")} /></div>
              <div><Label className="text-xs">Pasados</Label><NumInput value={p.pasados} onChange={set("pasados")} /></div>
              <div><Label className="text-xs">Fallados</Label><NumInput value={p.fallados} onChange={set("fallados")} /></div>
              <div className="col-span-2"><Label className="text-xs">Bloqueados</Label><NumInput value={p.bloqueados} onChange={set("bloqueados")} /></div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="text-base">Distribución de resultados</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <StackedBar p={p} />
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-md border p-3"><div className="text-xs text-muted-foreground">Pasados</div><div className="text-lg font-semibold tabular-nums" style={{ color: "var(--color-pass)" }}>{fmtNum(p.pasados)}</div></div>
                <div className="rounded-md border p-3"><div className="text-xs text-muted-foreground">Fallados</div><div className="text-lg font-semibold tabular-nums" style={{ color: "var(--color-fail)" }}>{fmtNum(p.fallados)}</div></div>
                <div className="rounded-md border p-3"><div className="text-xs text-muted-foreground">Bloqueados</div><div className="text-lg font-semibold tabular-nums" style={{ color: "var(--color-blocked)" }}>{fmtNum(p.bloqueados)}</div></div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader><CardTitle className="text-base">Matriz de severidad de defectos</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {([
                ["Crítico", "critico", "--color-critical"],
                ["Alto", "alto", "--color-high"],
                ["Medio", "medio", "--color-medium"],
                ["Bajo", "bajo", "--color-low"],
              ] as const).map(([label, key, color]) => (
                <div key={key} className="rounded-lg border p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-sm font-medium">{label}</span>
                    <span className="h-3 w-3 rounded-full" style={{ background: `var(${color})` }} />
                  </div>
                  <NumInput value={p[key]} onChange={set(key)} />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Dependencias</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {p.dependencias.length === 0 && <p className="text-sm text-muted-foreground">No hay dependencias registradas.</p>}
            {p.dependencias.map((d, i) => (
              <div key={i} className="flex gap-2">
                <Input value={d} onChange={(e) => updateDependencia(id, i, e.target.value)} />
                <Button variant="ghost" size="icon" onClick={() => removeDependencia(id, i)} aria-label="Eliminar dependencia">
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
            <div className="flex gap-2 pt-1">
              <Input
                value={nuevaDep} placeholder="Agregar nueva dependencia…"
                onChange={(e) => setNuevaDep(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && nuevaDep.trim()) { addDependencia(id, nuevaDep.trim()); setNuevaDep(""); } }}
              />
              <Button onClick={() => { if (nuevaDep.trim()) { addDependencia(id, nuevaDep.trim()); setNuevaDep(""); } }}>
                <Plus className="h-4 w-4" /> Agregar
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </TooltipProvider>
  );
}

// -------------------- SUMMARY --------------------

export function SummaryView({ onOpen }: { onOpen: (id: ProjectId) => void }) {
  const { state } = useQA();
  const proyectos = state.proyectos;
  const totales = proyectos.reduce(
    (a, p) => ({
      total: a.total + p.total,
      ejecutados: a.ejecutados + p.ejecutados,
      pasados: a.pasados + p.pasados,
      fallados: a.fallados + p.fallados,
      bloqueados: a.bloqueados + p.bloqueados,
      defectos: a.defectos + totalDefectos(p),
    }),
    { total: 0, ejecutados: 0, pasados: 0, fallados: 0, bloqueados: 0, defectos: 0 }
  );
  const gEjec = pct(totales.ejecutados, totales.total);
  const gEstab = pct(totales.pasados, totales.ejecutados);

  return (
    <div className="space-y-6">
      <Alert className="border-brand/30 bg-brand/5">
        <Info className="h-4 w-4" style={{ color: "var(--color-brand)" }} />
        <AlertTitle>Tablero editable</AlertTitle>
        <AlertDescription>
          Todos los datos son editables desde cada vista. Los cambios se guardan automáticamente en este navegador (localStorage).
        </AlertDescription>
      </Alert>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
        {[
          ["Casos totales", fmtNum(totales.total), "--color-brand"],
          ["Ejecutados", fmtNum(totales.ejecutados), "--color-progress"],
          ["Pasados", fmtNum(totales.pasados), "--color-pass"],
          ["Fallados", fmtNum(totales.fallados), "--color-fail"],
          ["Bloqueados", fmtNum(totales.bloqueados), "--color-blocked"],
          ["Defectos", fmtNum(totales.defectos), "--color-critical"],
        ].map(([label, value, color]) => (
          <Card key={label as string}>
            <CardContent className="p-4">
              <div className="text-xs text-muted-foreground">{label}</div>
              <div className="mt-1 text-2xl font-bold tabular-nums" style={{ color: `var(${color as string})` }}>{value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-base">Ejecución global</CardTitle></CardHeader>
          <CardContent className="flex justify-center py-4"><Ring value={gEjec} label="Global" colorVar="--color-progress" size={160} /></CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base">Estabilidad global</CardTitle></CardHeader>
          <CardContent className="flex justify-center py-4"><Ring value={gEstab} label="Global" colorVar="--color-pass" size={160} /></CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Comparativo por proyecto</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          {proyectos.map((p) => {
            const e = pct(p.ejecutados, p.total);
            const s = pct(p.pasados, p.ejecutados);
            return (
              <div key={p.id} className="space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium">{p.nombre}</span>
                  <span className="tabular-nums text-muted-foreground">Ejec. {fmtPct(e)} · Estab. {fmtPct(s)}</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="h-2 overflow-hidden rounded-full bg-muted">
                    <div className="h-full transition-all" style={{ width: `${e}%`, background: "var(--color-progress)" }} />
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-muted">
                    <div className="h-full transition-all" style={{ width: `${s}%`, background: "var(--color-pass)" }} />
                  </div>
                </div>
              </div>
            );
          })}
          <div className="flex gap-4 pt-2 text-xs text-muted-foreground">
            <span className="flex items-center gap-1"><span className="h-2 w-4 rounded-full" style={{ background: "var(--color-progress)" }} /> Ejecución</span>
            <span className="flex items-center gap-1"><span className="h-2 w-4 rounded-full" style={{ background: "var(--color-pass)" }} /> Estabilidad</span>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {proyectos.map((p) => {
          const e = pct(p.ejecutados, p.total);
          const s = pct(p.pasados, p.ejecutados);
          const pend = isPendiente(p);
          return (
            <Card key={p.id} className="cursor-pointer transition hover:shadow-md" onClick={() => onOpen(p.id)}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">{p.nombre}</CardTitle>
                  {pend
                    ? <Badge variant="outline" className="border-blocked" style={{ color: "var(--color-blocked)" }}>Pendiente de definir</Badge>
                    : <Badge variant="secondary">Ciclo {p.ciclo || "—"}</Badge>}
                </div>
                <p className="text-xs text-muted-foreground">Versión {p.version || "—"}</p>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <div className="mb-1 flex justify-between text-xs"><span>Ejecución</span><span className="tabular-nums">{fmtPct(e)}</span></div>
                  <Progress value={e} />
                </div>
                <div>
                  <div className="mb-1 flex justify-between text-xs"><span>Estabilidad</span><span className="tabular-nums">{fmtPct(s)}</span></div>
                  <Progress value={s} />
                </div>
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>{fmtNum(p.ejecutados)} / {fmtNum(p.total)} casos</span>
                  <span>{fmtNum(totalDefectos(p))} defectos</span>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

// -------------------- EXTRA ACTIVIDADES --------------------

export function ExtraView() {
  const { state, addMiembro, updateMiembro, updateMiembroAvance, removeMiembro, addActividad, removeActividad } = useQA();
  const [nombre, setNombre] = useState("");
  const [nuevaAct, setNuevaAct] = useState("");

  const avance = (m: { avances: Record<string, number> }, aid: string) => m.avances[aid] ?? 0;
  const promedioActividad = (aid: string) =>
    state.miembros.length ? state.miembros.reduce((a, m) => a + avance(m, aid), 0) / state.miembros.length : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold">Actividades Extra Master</h2>
          <p className="text-sm text-muted-foreground">Registra el avance de cada integrante en las actividades activas.</p>
        </div>
        <div className="flex gap-2">
          <Input
            placeholder="Nombre de la nueva actividad"
            value={nuevaAct}
            onChange={(e) => setNuevaAct(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && nuevaAct.trim()) { addActividad(nuevaAct.trim()); setNuevaAct(""); } }}
            className="w-64"
          />
          <Button onClick={() => { if (nuevaAct.trim()) { addActividad(nuevaAct.trim()); setNuevaAct(""); } }}>
            <Plus className="h-4 w-4" /> Agregar actividad
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {state.actividades.map((a) => (
          <Card key={a.id}>
            <CardHeader className="pb-2">
              <div className="flex items-start justify-between gap-2">
                <CardTitle className="text-base">{a.nombre}</CardTitle>
                {!a.base && (
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="ghost" size="icon" aria-label="Eliminar actividad">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>¿Eliminar la actividad "{a.nombre}"?</AlertDialogTitle>
                        <AlertDialogDescription>
                          Se eliminarán los avances registrados de esta actividad para todos los integrantes. Esta acción no se puede deshacer.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={() => removeActividad(a.id)}>Sí, eliminar</AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                )}
              </div>
            </CardHeader>
            <CardContent>
              <div className="mb-1 flex justify-between text-sm"><span>Promedio del equipo</span><span className="tabular-nums font-semibold">{fmtPct(promedioActividad(a.id))}</span></div>
              <Progress value={promedioActividad(a.id)} />
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Integrantes</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          {state.miembros.map((m) => (
            <div key={m.id} className="space-y-3 rounded-lg border p-3">
              <div className="flex items-center gap-2">
                <Input value={m.nombre} onChange={(e) => updateMiembro(m.id, { nombre: e.target.value })} className="flex-1" />
                <Button variant="ghost" size="icon" onClick={() => removeMiembro(m.id)} aria-label="Eliminar integrante">
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {state.actividades.map((a) => {
                  const val = avance(m, a.id);
                  return (
                    <div key={a.id}>
                      <div className="mb-1 flex justify-between text-xs"><span className="truncate pr-2">{a.nombre}</span><span className="tabular-nums">{fmtPct(val)}</span></div>
                      <div className="flex items-center gap-2">
                        <Progress value={val} className="flex-1" />
                        <Input type="number" min={0} max={100} value={val}
                          onChange={(e) => updateMiembroAvance(m.id, a.id, Math.max(0, Math.min(100, Math.floor(Number(e.target.value) || 0))))}
                          className="h-8 w-20 tabular-nums" />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
          <div className="flex gap-2 pt-2">
            <Input placeholder="Nombre del nuevo integrante" value={nombre} onChange={(e) => setNombre(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && nombre.trim()) { addMiembro(nombre.trim()); setNombre(""); } }} />
            <Button onClick={() => { if (nombre.trim()) { addMiembro(nombre.trim()); setNombre(""); } }}>
              <Plus className="h-4 w-4" /> Agregar integrante
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// -------------------- BAFAR DOCS --------------------

export function BafarDocsView() {
  const { state, addRequerimiento, updateRequerimiento, removeRequerimiento, setObjetivoBafar } = useQA();
  const [nombre, setNombre] = useState("");
  const [pctVal, setPctVal] = useState(0);

  const registrados = state.requerimientos.length;
  const objetivo = state.objetivoBafar;
  const cobertura = pct(registrados, objetivo);
  const promedio = registrados ? state.requerimientos.reduce((a, r) => a + r.porcentaje, 0) / registrados : 0;
  const completados = state.requerimientos.filter((r) => r.porcentaje >= 100).length;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Documentación requerimientos BAFAR</h2>
        <p className="text-sm text-muted-foreground">Seguimiento de cobertura y avance de documentación por requerimiento.</p>
      </div>

      <Card>
        <CardContent className="space-y-4 p-6">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4 sm:flex sm:items-end sm:justify-between">
            <div className="min-w-0">
              <div className="text-sm text-muted-foreground">Cobertura</div>
              <div className="text-2xl font-bold tabular-nums">
                {fmtNum(registrados)} de {fmtNum(objetivo)} requerimientos registrados
              </div>
            </div>
            <div>
              <Label className="text-xs">Objetivo total</Label>
              <Input type="number" min={1} value={objetivo}
                onChange={(e) => setObjetivoBafar(Math.max(1, Math.floor(Number(e.target.value) || 1)))}
                className="h-9 w-28 tabular-nums" />
            </div>
          </div>
          <Progress value={Math.min(100, cobertura)} />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-md border p-3">
              <div className="text-xs text-muted-foreground">Cobertura</div>
              <div className="text-lg font-semibold tabular-nums">{fmtPct(cobertura)}</div>
            </div>
            <div className="rounded-md border p-3">
              <div className="text-xs text-muted-foreground">Promedio doc.</div>
              <div className="text-lg font-semibold tabular-nums">{fmtPct(promedio)}</div>
            </div>
            <div className="rounded-md border p-3">
              <div className="text-xs text-muted-foreground">Completados 100%</div>
              <div className="text-lg font-semibold tabular-nums">{fmtNum(completados)}</div>
            </div>
            <div className="rounded-md border p-3">
              <div className="text-xs text-muted-foreground">Pendientes por registrar</div>
              <div className="text-lg font-semibold tabular-nums">{fmtNum(Math.max(0, objetivo - registrados))}</div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Requerimientos registrados</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {state.requerimientos.map((r) => (
            <div key={r.id} className="grid gap-3 rounded-lg border p-3 md:grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)_auto] md:items-center">
              <Input value={r.nombre} onChange={(e) => updateRequerimiento(r.id, { nombre: e.target.value })} />
              <div>
                <div className="mb-1 flex justify-between text-xs"><span>Documentación</span><span className="tabular-nums">{fmtPct(r.porcentaje)}</span></div>
                <div className="flex items-center gap-2">
                  <Progress value={r.porcentaje} className="flex-1" />
                  <Input type="number" min={0} max={100} value={r.porcentaje}
                    onChange={(e) => updateRequerimiento(r.id, { porcentaje: Math.max(0, Math.min(100, Math.floor(Number(e.target.value) || 0))) })}
                    className="h-8 w-20 tabular-nums" />
                </div>
              </div>
              <Button variant="ghost" size="icon" onClick={() => removeRequerimiento(r.id)} aria-label="Eliminar requerimiento">
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
          <div className="grid gap-2 border-t pt-3 md:grid-cols-[minmax(0,2fr)_auto_auto]">
            <Input placeholder="Nombre del nuevo requerimiento" value={nombre} onChange={(e) => setNombre(e.target.value)} />
            <Input type="number" min={0} max={100} value={pctVal}
              onChange={(e) => setPctVal(Math.max(0, Math.min(100, Math.floor(Number(e.target.value) || 0))))}
              className="w-24 tabular-nums" placeholder="%" />
            <Button onClick={() => { if (nombre.trim()) { addRequerimiento(nombre.trim(), pctVal); setNombre(""); setPctVal(0); } }}>
              <Plus className="h-4 w-4" /> Agregar
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

