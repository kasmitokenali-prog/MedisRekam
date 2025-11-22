import { Switch, Route, useLocation } from "wouter";
import { useEffect } from "react";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider, useQuery } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import Login from "@/pages/login";
import Dashboard from "@/pages/dashboard";
import PasienPage from "@/pages/pasien";
import PendaftaranPage from "@/pages/pendaftaran";
import PelayananPage from "@/pages/pelayanan";
import FarmasiPage from "@/pages/farmasi";
import PegawaiPage from "@/pages/pegawai";
import UsersPage from "@/pages/users";
import NotFound from "@/pages/not-found";

function ProtectedRoute({ component: Component }: { component: React.ComponentType }) {
  const [, setLocation] = useLocation();

  const { data: currentUser, isLoading } = useQuery({
    queryKey: ["currentUser"],
    queryFn: async () => {
      const stored = localStorage.getItem("user");
      if (stored) {
        return JSON.parse(stored);
      }
      const response = await fetch("/api/auth/me");
      if (response.ok) {
        return response.json();
      }
      return null;
    },
  });

  useEffect(() => {
    if (!isLoading && !currentUser) {
      setLocation("/login");
    }
  }, [currentUser, isLoading, setLocation]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-muted-foreground">Loading...</div>
      </div>
    );
  }

  if (!currentUser) {
    return null;
  }

  return <Component />;
}

function AppLayout({ children }: { children: React.ReactNode }) {
  const style = {
    "--sidebar-width": "16rem",
    "--sidebar-width-icon": "3rem",
  };

  return (
    <SidebarProvider style={style as React.CSSProperties}>
      <div className="flex h-screen w-full">
        <AppSidebar />
        <div className="flex flex-col flex-1 overflow-hidden">
          <header className="flex items-center justify-between gap-2 p-4 border-b bg-background">
            <SidebarTrigger data-testid="button-sidebar-toggle" />
          </header>
          <main className="flex-1 overflow-y-auto bg-background">
            {children}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/login" component={Login} />
      <Route path="/">
        <ProtectedRoute
          component={() => (
            <AppLayout>
              <Dashboard />
            </AppLayout>
          )}
        />
      </Route>
      <Route path="/pasien">
        <ProtectedRoute
          component={() => (
            <AppLayout>
              <PasienPage />
            </AppLayout>
          )}
        />
      </Route>
      <Route path="/pendaftaran">
        <ProtectedRoute
          component={() => (
            <AppLayout>
              <PendaftaranPage />
            </AppLayout>
          )}
        />
      </Route>
      <Route path="/pelayanan">
        <ProtectedRoute
          component={() => (
            <AppLayout>
              <PelayananPage />
            </AppLayout>
          )}
        />
      </Route>
      <Route path="/farmasi">
        <ProtectedRoute
          component={() => (
            <AppLayout>
              <FarmasiPage />
            </AppLayout>
          )}
        />
      </Route>
      <Route path="/pegawai">
        <ProtectedRoute
          component={() => (
            <AppLayout>
              <PegawaiPage />
            </AppLayout>
          )}
        />
      </Route>
      <Route path="/users">
        <ProtectedRoute
          component={() => (
            <AppLayout>
              <UsersPage />
            </AppLayout>
          )}
        />
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}
