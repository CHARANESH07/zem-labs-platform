import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/rbac";
import { hasPermission, type UserContext } from "@/lib/rbac";
import { NAV, type NavItem } from "@/components/shell/nav";
import { Sidebar } from "@/components/shell/sidebar";

function filterNav(nav: NavItem[], ctx: UserContext): NavItem[] {
  return nav.filter((n) => {
    if (!n.permission) return true;
    return hasPermission(ctx, n.permission as never);
  });
}

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const roleLabel = user.role.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  const initials = user.name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex">
      <Sidebar
        nav={filterNav(NAV, user)}
        user={{ initials, name: user.name, email: user.email, role: roleLabel }}
      />
      <div className="flex-1 min-w-0 min-h-screen flex flex-col">
        <div className="sticky top-0 z-40 h-16 bg-white/80 backdrop-blur border-b border-gray-200 flex items-center justify-between px-6">
          <div className="text-sm text-gray-500">
            <span className="text-[#1A1F3A] font-semibold">ZEM Labs</span> Internal Platform
          </div>
          <div className="flex items-center gap-4">
            <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
              <span className="w-2 h-2 rounded-full bg-[#10B981] animate-pulse" />
              Secure
            </span>
            <form action="/api/auth/logout" method="POST">
              <button
                type="submit"
                className="text-xs font-semibold text-[#0066FF] hover:text-[#00A8FF] transition-colors"
              >
                Sign out
              </button>
            </form>
          </div>
        </div>
        <main className="flex-1 p-6 lg:p-10">{children}</main>
      </div>
    </div>
  );
}
