import { Suspense, useEffect } from "react";
import { CommandLauncher } from "./components/CommandLauncher";
import { HomeDashboard } from "./components/HomeDashboard";
import { Sidebar } from "./components/Sidebar";
import { ToolPlaceholder } from "./components/ToolPlaceholder";
import { TopBar } from "./components/TopBar";
import { useCommandPalette } from "./hooks/useCommandPalette";
import { useNavigation } from "./hooks/useNavigation";
import { getToolById } from "./lib/tool-registry";
import { TOOL_VIEWS } from "./lib/tool-views";

function ViewLoadingFallback() {
  return (
    <div className="flex h-64 items-center justify-center">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/15 border-t-white/70" />
    </div>
  );
}

function App() {
  const { route, isSidebarOpen, navigate, toggleSidebar, closeSidebar } =
    useNavigation("home");
  const launcher = useCommandPalette();

  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      if (event.key !== "Escape" || event.defaultPrevented || launcher.isOpen) {
        return;
      }
      if (isSidebarOpen) {
        closeSidebar();
        return;
      }
      if (route !== "home") {
        navigate("home");
      }
    }

    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [launcher.isOpen, isSidebarOpen, route, closeSidebar, navigate]);

  const activeTool = route === "home" ? undefined : getToolById(route);
  const ActiveToolView = activeTool ? TOOL_VIEWS[activeTool.id] : undefined;

  return (
    <div className="anvil-backdrop flex h-screen w-screen overflow-hidden text-zinc-100">
      <Sidebar
        activeRoute={route}
        isOpen={isSidebarOpen}
        onNavigate={navigate}
        onOpenLauncher={launcher.open}
        onClose={closeSidebar}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          activeRoute={route}
          onNavigate={navigate}
          onOpenSidebar={toggleSidebar}
          onOpenLauncher={launcher.open}
        />

        <main className="min-h-0 flex-1 overflow-y-auto">
          {route === "home" || !activeTool ? (
            <HomeDashboard
              onNavigate={navigate}
              onOpenLauncher={launcher.open}
            />
          ) : ActiveToolView ? (
            <Suspense fallback={<ViewLoadingFallback />}>
              <ActiveToolView />
            </Suspense>
          ) : (
            <ToolPlaceholder
              tool={activeTool}
              onBack={() => navigate("home")}
            />
          )}
        </main>
      </div>

      <CommandLauncher
        isOpen={launcher.isOpen}
        onClose={launcher.close}
        onSelect={navigate}
      />
    </div>
  );
}

export default App;
