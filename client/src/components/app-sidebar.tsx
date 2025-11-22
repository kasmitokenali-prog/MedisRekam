import { Home, Users, UserPlus, Stethoscope, Pill, UserCog, Settings, LogOut, Activity } from "lucide-react";
import { Link, useLocation } from "wouter";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
} from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

interface MenuItem {
  title: string;
  url: string;
  icon: any;
  slug: string;
}

const menuItems: MenuItem[] = [
  { title: "Beranda", url: "/", icon: Home, slug: "beranda" },
  { title: "Pasien", url: "/pasien", icon: Users, slug: "pasien" },
  { title: "Pendaftaran", url: "/pendaftaran", icon: UserPlus, slug: "pendaftaran" },
  { title: "Pelayanan", url: "/pelayanan", icon: Stethoscope, slug: "pelayanan" },
  { title: "Farmasi", url: "/farmasi", icon: Pill, slug: "farmasi" },
  { title: "Pegawai", url: "/pegawai", icon: UserCog, slug: "pegawai" },
];

const adminMenuItems: MenuItem[] = [
  { title: "Manajemen User", url: "/users", icon: Settings, slug: "users" },
];

export function AppSidebar() {
  const [location, setLocation] = useLocation();

  const { data: currentUser } = useQuery({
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

  const handleLogout = async () => {
    try {
      await apiRequest("POST", "/api/auth/logout", {});
      localStorage.removeItem("user");
      setLocation("/login");
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  const hasAccess = (slug: string) => {
    if (!currentUser) return false;
    if (currentUser.role === "superadmin") return true;
    if (!currentUser.menuPermissions) return false;
    return currentUser.menuPermissions.includes(slug);
  };

  const filteredMenuItems = menuItems.filter((item) => hasAccess(item.slug));
  const filteredAdminItems = adminMenuItems.filter((item) => 
    currentUser?.role === "superadmin" || hasAccess(item.slug)
  );

  return (
    <Sidebar>
      <SidebarHeader className="p-4">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-10 h-10 rounded-md bg-primary text-primary-foreground">
            <Activity className="w-6 h-6" />
          </div>
          <div className="flex flex-col">
            <span className="text-base font-semibold">EMR System</span>
            <span className="text-xs text-muted-foreground">Rekam Medis</span>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent className="px-2">
        <SidebarGroup>
          <SidebarGroupLabel>Menu Utama</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {filteredMenuItems.map((item) => (
                <SidebarMenuItem key={item.url}>
                  <SidebarMenuButton
                    asChild
                    isActive={location === item.url}
                    data-testid={`link-${item.slug}`}
                  >
                    <Link href={item.url}>
                      <item.icon className="w-4 h-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {filteredAdminItems.length > 0 && (
          <>
            <Separator className="my-2" />
            <SidebarGroup>
              <SidebarGroupLabel>Administrasi</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {filteredAdminItems.map((item) => (
                    <SidebarMenuItem key={item.url}>
                      <SidebarMenuButton
                        asChild
                        isActive={location === item.url}
                        data-testid={`link-${item.slug}`}
                      >
                        <Link href={item.url}>
                          <item.icon className="w-4 h-4" />
                          <span>{item.title}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </>
        )}
      </SidebarContent>

      <SidebarFooter className="p-4">
        {currentUser && (
          <>
            <div className="px-2 py-3 rounded-md bg-sidebar-accent">
              <p className="text-sm font-medium">{currentUser.username}</p>
              <p className="text-xs text-muted-foreground capitalize">{currentUser.role}</p>
            </div>
            <Button
              variant="ghost"
              className="w-full justify-start gap-2 mt-2"
              onClick={handleLogout}
              data-testid="button-logout"
            >
              <LogOut className="w-4 h-4" />
              <span>Logout</span>
            </Button>
          </>
        )}
      </SidebarFooter>
    </Sidebar>
  );
}
