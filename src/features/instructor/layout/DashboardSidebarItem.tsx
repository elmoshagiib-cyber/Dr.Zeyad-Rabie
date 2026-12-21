import { cn } from "@/lib/cn";

type Props = {
  label: string;
  icon: React.ReactNode;
  active: boolean;
  collapsed: boolean;
  badge?: number;
  onClick: () => void;
};

export function DashboardSidebarItem({ label, icon, active, collapsed, badge, onClick }: Props) {
  return (
    <button
      onClick={onClick}
      title={collapsed ? label : undefined}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group relative flex w-full items-center rounded-2xl px-2.5 py-2 transition-colors duration-200",
        collapsed ? "justify-center" : "justify-between",
        active
          ? "bg-[#5800A9] text-[#FFFFFF]"
          : "text-[#334155] hover:bg-[#F3F5FA] hover:text-[#5800a9] dark:text-[#D4D4D8] dark:hover:bg-[#1A1A21] dark:hover:text-[#FFFFFF]"
      )}
    >
      <span className={cn("relative flex min-w-0 items-center", collapsed ? "justify-center" : "gap-3")}>
        <span
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors duration-200 [&_svg]:h-[18px] [&_svg]:w-[18px]",
            active
              ? "bg-[#FFFFFF]/15 text-[#FFFFFF]"
              : "bg-[#F3EBFC] text-[#5800a9] dark:bg-[#5800A9]/15 dark:text-[#C79BFF]"
          )}
        >
          {icon}
        </span>

        {!collapsed && <span className="truncate text-[14.5px] font-bold">{label}</span>}
      </span>

      {typeof badge === "number" && badge > 0 && (
        <span
          className={cn(
            "flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[10.5px] font-black",
            collapsed && "absolute -top-1 left-1",
            active ? "bg-[#FFFFFF] text-[#5800a9]" : "bg-[#5800A9] text-[#FFFFFF]"
          )}
        >
          {badge > 99 ? "99+" : badge}
        </span>
      )}
    </button>
  );
}
