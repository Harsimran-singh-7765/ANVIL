import { useCallback, useState } from "react";
import type { AppRoute } from "../types/tool";

interface UseNavigationResult {
  route: AppRoute;
  isSidebarOpen: boolean;
  navigate: (nextRoute: AppRoute) => void;
  toggleSidebar: () => void;
  closeSidebar: () => void;
}

export function useNavigation(initialRoute: AppRoute = "home"): UseNavigationResult {
  const [route, setRoute] = useState<AppRoute>(initialRoute);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const navigate = useCallback((nextRoute: AppRoute) => {
    setRoute(nextRoute);
    setIsSidebarOpen(false);
  }, []);

  const toggleSidebar = useCallback(() => {
    setIsSidebarOpen((prev) => !prev);
  }, []);

  const closeSidebar = useCallback(() => {
    setIsSidebarOpen(false);
  }, []);

  return {
    route,
    isSidebarOpen,
    navigate,
    toggleSidebar,
    closeSidebar,
  };
}
