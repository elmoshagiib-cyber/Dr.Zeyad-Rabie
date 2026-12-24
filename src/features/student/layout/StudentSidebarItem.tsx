import { ChevronLeft } from "lucide-react";
import { cn } from "@/lib/cn";

type Props = {
  label: string;
  icon: React.ReactNode;
  active: boolean;
  collapsed: boolean;
  badge?: number;
  onClick: () => void;
};

export function StudentSidebarItem({
  label,
  icon,
  active,
  collapsed,
  badge,
  onClick,
}: Props) {
  return (
    <button
      onClick={onClick}
      className={cn(
        `
        group
        relative
        flex
        w-full
        items-center
        overflow-hidden
        rounded-2xl
        px-3
        py-2.5
        sm:py-3
        transition-all
        duration-300
        ease-out
        `,
        collapsed ? "justify-center" : "justify-between",

        active
          ? `
    bg-[#6323e6]
    dark:bg-[#6323e6]
    text-white
    scale-[1.02]
  `
          : `
text-gray-700
dark:text-gray-300
hover:bg-[#F3EEFF]
dark:hover:bg-[#1A1A1A]
hover:text-[#6323e6]
dark:hover:text-[#9b78ff]
active:scale-[0.98]
          `
      )}
    >
      {/* Active Indicator */}
      {active && (
        <div className="absolute right-0 top-1/2 -translate-y-1/2 w-1 h-8 rounded-l-full bg-white/70" />
      )}

      <div
        className={cn(
          "relative flex items-center",
          collapsed ? "justify-center" : "gap-3"
        )}
      >
        {/* Icon */}
        <div
          className={cn(
            `
            flex
            h-9 w-9
            sm:h-10 sm:w-10
            items-center
            justify-center
            rounded-lg
            transition-all
            duration-300
            ease-out
            `,
            active
              ? `
    bg-white/20
  `
              : `
    bg-[#F3EEFF]
    text-[#6323e6]
    dark:bg-[#1E103D]
    dark:text-[#9b78ff]
    group-hover:opacity-90
    group-hover:scale-110
  `
          )}
        >
          {icon}
        </div>

        {!collapsed && (
          <span className="font-semibold text-sm sm:text-[15px] truncate">
            {label}
          </span>
        )}
      </div>

      {!collapsed && (
        <div className="flex items-center gap-2">
          {typeof badge === "number" && badge > 0 && (
            <div
              className={cn(
                `
                flex
                h-5 sm:h-6
                min-w-[20px] sm:min-w-[24px]
                items-center
                justify-center
                rounded-full
                px-1.5 sm:px-2
                text-[10px] sm:text-[11px]
                font-bold
                `,
                active
                  ? "bg-white text-[#6323e6] dark:text-[#9b78ff]"
                  : "bg-[#6323e6] dark:bg-[#6323e6] text-white"
              )}
            >
              {badge > 99 ? "99+" : badge}
            </div>
          )}

          {active && (
            <ChevronLeft
              size={16}
              className="
    text-white
    transition-all
    duration-300
    group-hover:-translate-x-1
  "
            />
          )}
        </div>
      )}
    </button>
  );
}