import type { LucideIcon } from "lucide-react";
import {
  BadgeDollarSign,
  BarChart3,
  BellRing,
  Bookmark,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  ChartColumnIncreasing,
  ClipboardCheck,
  Compass,
  DatabaseZap,
  FileClock,
  FileUp,
  GraduationCap,
  Handshake,
  HeartHandshake,
  LayoutDashboard,
  LifeBuoy,
  ListChecks,
  LockKeyhole,
  MailCheck,
  Medal,
  MessageSquareText,
  Rocket,
  Settings,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
  Workflow,
} from "lucide-react";
import type { AppRole } from "@/lib/auth/roles";

export type DashboardRole = "student" | "partner" | "staff" | "admin";

export type DashboardNavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  group?: string;
};

export type DashboardStat = {
  label: string;
  value: string;
  helper?: string;
  href?: string;
};

export const roleMeta = {
  student: { label: "Student", icon: GraduationCap },
  partner: { label: "Partner", icon: Building2 },
  staff: { label: "Staff", icon: Users },
  admin: { label: "Admin", icon: ShieldCheck },
};

const notifications = {
  label: "Notifications",
  href: "/dashboard/notifications",
  icon: BellRing,
};
const support = {
  label: "Support",
  href: "/dashboard/support",
  icon: LifeBuoy,
};

export const roleNavigation: Record<DashboardRole, DashboardNavItem[]> = {
  student: [
    { label: "Home", href: "/dashboard/student", icon: LayoutDashboard },
    { label: "Discover", href: "/dashboard/student/discover", icon: Compass },
    {
      label: "Opportunities",
      href: "/dashboard/student/opportunities",
      icon: BriefcaseBusiness,
    },
    { label: "Saved", href: "/dashboard/student/saved", icon: Bookmark },
    { label: "Events", href: "/dashboard/student/events", icon: CalendarDays },
    {
      label: "Applications",
      href: "/dashboard/student/applications",
      icon: ClipboardCheck,
      group: "My plan",
    },
    {
      label: "Tasks",
      href: "/dashboard/student/tasks",
      icon: ListChecks,
      group: "My plan",
    },
    {
      label: "Placement requests",
      href: "/dashboard/student/placement-requests",
      icon: FileClock,
      group: "My plan",
    },
    {
      label: "Profile and resume",
      href: "/dashboard/student/profile",
      icon: GraduationCap,
      group: "Account",
    },
    { ...notifications, group: "Account" },
    {
      label: "Settings",
      href: "/dashboard/student/settings",
      icon: Settings,
      group: "Account",
    },
    {
      label: "Beta guide",
      href: "/dashboard/student/beta",
      icon: Rocket,
      group: "Help",
    },
    { ...support, group: "Help" },
  ],
  partner: [
    { label: "Overview", href: "/dashboard/partner", icon: LayoutDashboard },
    {
      label: "Opportunities",
      href: "/dashboard/partner/opportunities",
      icon: BriefcaseBusiness,
    },
    { label: "Applicants", href: "/dashboard/partner/applicants", icon: Users },
    {
      label: "Organization",
      href: "/dashboard/partner/organization",
      icon: Building2,
      group: "Organization",
    },
    {
      label: "Analytics",
      href: "/dashboard/partner/analytics",
      icon: BarChart3,
      group: "Organization",
    },
    {
      label: "Success",
      href: "/dashboard/partner/success",
      icon: Medal,
      group: "Organization",
    },
    { ...notifications, group: "Account" },
    {
      label: "Settings",
      href: "/dashboard/partner/settings",
      icon: Settings,
      group: "Account",
    },
    {
      label: "Beta guide",
      href: "/dashboard/partner/beta",
      icon: Rocket,
      group: "Help",
    },
    { ...support, group: "Help" },
  ],
  staff: [
    { label: "Overview", href: "/dashboard/staff", icon: LayoutDashboard },
    { label: "Tasks", href: "/dashboard/staff/tasks", icon: ListChecks },
    {
      label: "Placement requests",
      href: "/dashboard/staff/placement-requests",
      icon: FileClock,
    },
    {
      label: "Opportunities",
      href: "/dashboard/staff/opportunities",
      icon: BriefcaseBusiness,
    },
    { label: "Events", href: "/dashboard/staff/events", icon: CalendarDays },
    {
      label: "Partners",
      href: "/dashboard/staff/partners",
      icon: Building2,
      group: "Outreach",
    },
    {
      label: "Contacts",
      href: "/dashboard/staff/contacts",
      icon: Users,
      group: "Outreach",
    },
    {
      label: "Outreach tasks",
      href: "/dashboard/staff/outreach",
      icon: MailCheck,
      group: "Outreach",
    },
    {
      label: "Assistant",
      href: "/dashboard/staff/outreach/assistant",
      icon: Sparkles,
      group: "Outreach",
    },
    {
      label: "Sponsors",
      href: "/dashboard/staff/sponsors",
      icon: HeartHandshake,
      group: "Outreach",
    },
    {
      label: "Sponsorships",
      href: "/dashboard/staff/sponsorships",
      icon: BadgeDollarSign,
      group: "Outreach",
    },
    {
      label: "Analytics",
      href: "/dashboard/staff/analytics",
      icon: BarChart3,
      group: "Operations",
    },
    {
      label: "Automations",
      href: "/dashboard/staff/automations",
      icon: Workflow,
      group: "Operations",
    },
    {
      label: "Embeddings",
      href: "/dashboard/staff/embeddings",
      icon: DatabaseZap,
      group: "Operations",
    },
    {
      label: "Launch",
      href: "/dashboard/staff/launch",
      icon: Rocket,
      group: "Operations",
    },
    { ...notifications, group: "Account" },
    {
      label: "Settings",
      href: "/dashboard/staff/settings",
      icon: Settings,
      group: "Account",
    },
    { ...support, group: "Account" },
  ],
  admin: [
    { label: "Overview", href: "/dashboard/admin", icon: LayoutDashboard },
    { label: "Analytics", href: "/dashboard/admin/analytics", icon: BarChart3 },
    {
      label: "Moderation",
      href: "/dashboard/admin/moderation",
      icon: ShieldCheck,
    },
    {
      label: "Users",
      href: "/dashboard/admin/users",
      icon: Users,
      group: "People",
    },
    {
      label: "Students",
      href: "/dashboard/admin/students",
      icon: GraduationCap,
      group: "People",
    },
    {
      label: "Partners",
      href: "/dashboard/admin/partners",
      icon: Building2,
      group: "People",
    },
    {
      label: "Opportunities",
      href: "/dashboard/admin/opportunities",
      icon: BriefcaseBusiness,
      group: "Directory",
    },
    {
      label: "Verification",
      href: "/dashboard/admin/opportunities/verification",
      icon: ShieldCheck,
      group: "Directory",
    },
    {
      label: "Applications",
      href: "/dashboard/admin/applications",
      icon: ClipboardCheck,
      group: "Directory",
    },
    {
      label: "Placement requests",
      href: "/dashboard/admin/placement-requests",
      icon: Handshake,
      group: "Directory",
    },
    {
      label: "Service hours",
      href: "/dashboard/admin/service-hours",
      icon: Medal,
      group: "Operations",
    },
    {
      label: "Events",
      href: "/dashboard/admin/events",
      icon: CalendarDays,
      group: "Operations",
    },
    {
      label: "Sponsorships",
      href: "/dashboard/admin/sponsorships",
      icon: BadgeDollarSign,
      group: "Operations",
    },
    {
      label: "Advanced analytics",
      href: "/dashboard/admin/advanced-analytics",
      icon: ChartColumnIncreasing,
      group: "Reports",
    },
    {
      label: "Impact",
      href: "/dashboard/admin/impact",
      icon: Target,
      group: "Reports",
    },
    {
      label: "Recommendation quality",
      href: "/dashboard/admin/recommendation-evaluation",
      icon: Sparkles,
      group: "Reports",
    },
    {
      label: "Feedback",
      href: "/dashboard/admin/feedback",
      icon: MessageSquareText,
      group: "Reports",
    },
    {
      label: "Data quality",
      href: "/dashboard/admin/data-quality",
      icon: DatabaseZap,
      group: "System",
    },
    {
      label: "Audit logs",
      href: "/dashboard/admin/audit-logs",
      icon: LockKeyhole,
      group: "System",
    },
    {
      label: "Data imports",
      href: "/dashboard/admin/data-imports",
      icon: FileUp,
      group: "System",
    },
    {
      label: "Launch",
      href: "/dashboard/admin/launch",
      icon: Rocket,
      group: "System",
    },
    { ...notifications, group: "Account" },
    {
      label: "Settings",
      href: "/dashboard/admin/settings",
      icon: Settings,
      group: "Account",
    },
    { ...support, group: "Account" },
  ],
};

// Navigation is presentational. Each page and server action still checks its own access.
export function dashboardRoleForPath(
  sessionRole: AppRole,
  pathname: string,
): DashboardRole {
  switch (sessionRole) {
    case "ADMIN":
    case "SUPER_ADMIN":
      return pathname === "/dashboard/staff" ||
        pathname.startsWith("/dashboard/staff/")
        ? "staff"
        : "admin";
    case "STAFF":
      return "staff";
    case "PARTNER":
      return "partner";
    default:
      return "student";
  }
}

export function activeDashboardItem(role: DashboardRole, pathname: string) {
  const path =
    pathname === "/dashboard/student/onboarding"
      ? "/dashboard/student/profile"
      : pathname;

  // A specific destination (e.g. Verification) wins over its parent.
  return roleNavigation[role].reduce<DashboardNavItem | undefined>(
    (current, item) => {
      if (path !== item.href && !path.startsWith(item.href + "/"))
        return current;
      return !current || item.href.length > current.href.length
        ? item
        : current;
    },
    undefined,
  );
}
