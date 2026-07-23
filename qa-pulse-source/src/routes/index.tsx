import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  LayoutDashboard, Blocks, Pill, Beef, Users, ShoppingCart, GraduationCap, FileText,
  Moon, Sun, RotateCcw, Activity,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { QAProvider, useQA, useTheme, type ProjectId } from "@/lib/qa-store";
import { ProjectView, SummaryView, ExtraView, BafarDocsView } from "@/components/qa/views";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "QA MASTER · Avance de Proyectos" },
      { name: "description", content: "Tablero interno de QA en español: KPIs, defectos y cobertura de requerimientos." },
      { property: "og:title", content: "QA MASTER · Avance de Proyectos" },
      { property: "og:description", content: "Tablero interno de QA en español: KPIs, defectos y cobertura de requerimientos." },
    ],
  }),
  component: () => (
    <QAProvider>
      <QAApp />
    </QAProvider>
  ),
});

type TabId = "resumen" | "BLOCK" | "BOTICA" | "BAFAR" | "RRHH" | "POS" | "extra" | "bafar-docs";

const TABS: { id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "resumen", label: "Resumen", icon: LayoutDashboard },
  { id: "BLOCK", label: "BLOCK", icon: Blocks },
  { id: "BOTICA", label: "BOTICA", icon: Pill },
  { id: "BAFAR", label: "BAFAR", icon: Beef },
  { id: "RRHH", label: "RRHH", icon: Users },
  { id: "POS", label: "POS/BOTICA", icon: ShoppingCart },
  { id: "extra", label: "Actividades Extra Master", icon: GraduationCap },
  { id: "bafar-docs", label: "Documentación BAFAR", icon: FileText },
];

function QAApp() {
  const [tab, setTab] = useState<TabId>("resumen");
  const { theme, toggle } = useTheme();
  const { reset } = useQA();

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur">
        <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 sm:flex sm:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl" style={{ background: "var(--color-brand)", color: "var(--color-brand-foreground)" }}>
              <Activity className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-lg font-bold sm:text-xl">QA MASTER</h1>
              <p className="truncate text-xs text-muted-foreground">Estabilizacion ERP</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" size="sm" className="gap-1"><RotateCcw className="h-4 w-4" /><span className="hidden sm:inline">Restaurar datos iniciales</span></Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>¿Restaurar datos iniciales?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Se reemplazarán todos los datos editados por los valores originales. Esta acción no se puede deshacer.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction onClick={reset}>Sí, restaurar</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
            <Button variant="outline" size="icon" onClick={toggle} aria-label="Cambiar tema día/oscuro">
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6">
        <Tabs value={tab} onValueChange={(v) => setTab(v as TabId)}>
          <div className="mb-6 -mx-2 overflow-x-auto px-2">
            <TabsList className="inline-flex h-auto flex-nowrap gap-1 p-1">
              {TABS.map((t) => {
                const Icon = t.icon;
                return (
                  <TabsTrigger key={t.id} value={t.id} className="gap-1.5 whitespace-nowrap px-3 py-2">
                    <Icon className="h-4 w-4" />
                    <span className="text-sm">{t.label}</span>
                  </TabsTrigger>
                );
              })}
            </TabsList>
          </div>

          <TabsContent value="resumen"><SummaryView onOpen={(id) => setTab(id)} /></TabsContent>
          {(["BLOCK", "BOTICA", "BAFAR", "RRHH", "POS"] as ProjectId[]).map((id) => (
            <TabsContent key={id} value={id}><ProjectView id={id} /></TabsContent>
          ))}
          <TabsContent value="extra"><ExtraView /></TabsContent>
          <TabsContent value="bafar-docs"><BafarDocsView /></TabsContent>
        </Tabs>
      </main>

      <footer className="border-t py-6 text-center text-xs text-muted-foreground">
        Los datos se guardan localmente en tu navegador. Haz clic en cualquier campo para editarlo.
      </footer>
    </div>
  );
}

