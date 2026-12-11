"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import * as LucideIcons from "lucide-react";
import { clsx } from "clsx";
import { NAV, type NavItem } from "./nav";
import { SignOutButton } from "./sign-out-button";

export { NAV, type NavItem } from "./nav";

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  LayoutDashboard: LucideIcons.LayoutDashboard,
  Users: LucideIcons.Users,
  Briefcase: LucideIcons.Briefcase,
  Tag: LucideIcons.Tag,
  FileText: LucideIcons.FileText,
  CreditCard: LucideIcons.CreditCard,
  PieChart: LucideIcons.PieChart,
  CheckCircle2: LucideIcons.CheckCircle2,
  FilePlus2: LucideIcons.FilePlus2,
  ShieldCheck: LucideIcons.ShieldCheck,
  Banknote: LucideIcons.Banknote,
  LogOut: LucideIcons.LogOut,
};

export function Sidebar({
  nav,
  user,
}: {
  nav: NavItem[];
  user: { initials: string; name: string; email: string; role: string };
}) {
  const pathname = usePathname();

  return (
    <aside className="w-[280px] bg-[#1A1F3A] flex-shrink-0 flex flex-col z-50 hidden lg:flex lg:sticky lg:top-0 lg:h-screen">
      <Link href="/dashboard" className="p-8 flex items-center gap-3">
        <div className="w-10 h-10 bg-white rounded-lg p-1.5 shadow-lg">
          <span className="block w-full h-full bg-[#1A1F3A] rounded flex items-center justify-center text-[#00A8FF] text-[10px] font-extrabold">
            ZL
          </span>
        </div>
        <div>
          <h1 className="text-white font-bold text-lg tracking-tight">ZEM Labs</h1>
          <p className="text-blue-400 text-[10px] uppercase font-bold tracking-[0.2em]">Platform</p>
        </div>
      </Link>

      <nav className="flex-1 mt-4 px-4 space-y-1 overflow-y-auto">
        {nav.map((item) => {
          const Icon = iconMap[item.iconKey] || LucideIcons.LayoutDashboard;
          const active = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={clsx(
                "flex items-center px-4 py-3 text-sm font-medium rounded-xl transition-all",
                active
                  ? "sidebar-active"
                  : "text-blue-100/60 hover:text-white hover:bg-white/5"
              )}
            >
              <Icon className="mr-3 w-5 h-5" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="p-6 border-t border-white/5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-blue-600 to-cyan-400 flex items-center justify-center text-white font-bold text-sm shadow-inner">
            {user.initials}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-white text-sm font-semibold truncate">{user.name}</p>
            <p className="text-blue-300/70 text-[11px] truncate">{user.role}</p>
          </div>
          <SignOutButton />
        </div>
      </div>
    </aside>
  );
}
