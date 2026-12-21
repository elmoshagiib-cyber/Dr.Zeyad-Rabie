import { DashboardSidebarItem } from "@/features/instructor/layout/DashboardSidebarItem";

type NavItem = {
  label: string;
  path: string;
  icon: React.ReactNode;
  badge?: number;
};

type NavGroup = {
  label: string;
  items: NavItem[];
};

type Props = {
  navGroups: NavGroup[];
  collapsed: boolean;
  currentPath: string;
  onNavigate: (path: string) => void;
};

export function DashboardSidebarNavigation({ navGroups, collapsed, currentPath, onNavigate }: Props) {
  // أطول مسار مطابق هو اللي يتعلّم (عشان صفحات زي تعديل طالب تفضل منورة على "الطلاب")
  const activePath = navGroups
    .flatMap((g) => g.items.map((i) => i.path))
    .filter((p) => currentPath === p || (p !== "/instructor" && p !== "/" && currentPath.startsWith(p + "/")))
    .sort((a, b) => b.length - a.length)[0];

  return (
    <nav className="no-scrollbar relative z-10 flex-1 overflow-y-auto px-3 py-4">
      <div className="space-y-5">
        {navGroups.map((group, gi) => (
          <div key={group.label}>
            {collapsed ? (
              gi > 0 && <div className="mx-auto mb-3 h-px w-8 bg-[#EDEEF2] dark:bg-[#23232B]" />
            ) : (
              <p className="mb-1.5 px-3 text-[11.5px] font-bold text-[#94A3B8] dark:text-[#71717A]">
                {group.label}
              </p>
            )}

            <div className="space-y-1">
              {group.items.map((item) => (
                <DashboardSidebarItem
                  key={item.path}
                  label={item.label}
                  icon={item.icon}
                  badge={item.badge}
                  active={item.path === activePath}
                  collapsed={collapsed}
                  onClick={() => onNavigate(item.path)}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </nav>
  );
}
