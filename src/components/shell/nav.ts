export type NavItem = {
  href: string;
  label: string;
  permission?: string;
  iconKey: keyof typeof import("lucide-react");
};

export const NAV: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", iconKey: "LayoutDashboard" },
  { href: "/clients", label: "Clients", iconKey: "Users", permission: "clients.read" },
  { href: "/projects", label: "Projects", iconKey: "Briefcase", permission: "projects.read" },
  { href: "/pricing", label: "Services & Pricing", iconKey: "Tag", permission: "services.manage" },
  { href: "/wizard", label: "New Document", iconKey: "FilePlus2", permission: "documents.generate" },
  { href: "/quotations", label: "Quotations", iconKey: "FileText", permission: "quotations.read" },
  { href: "/approvals", label: "Approval Queue", iconKey: "CheckCircle2", permission: "approval.review" },
  { href: "/invoices", label: "Invoices", iconKey: "CreditCard", permission: "financial.read" },
  { href: "/payments", label: "Payments", iconKey: "Banknote", permission: "financial.read" },
  { href: "/documents", label: "Documents", iconKey: "FileText", permission: "documents.read" },
  { href: "/analytics", label: "Analytics", iconKey: "PieChart", permission: "analytics.read" },
  { href: "/admin/settings", label: "Company Settings", iconKey: "Settings", permission: "organization.manage" },
];