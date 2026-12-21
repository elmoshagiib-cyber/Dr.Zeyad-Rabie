import { PanelRightClose, PanelRightOpen, X } from "lucide-react";

type DashboardSidebarHeaderProps = {
  collapsed: boolean;
  setCollapsed: React.Dispatch<React.SetStateAction<boolean>>;
  /** على الموبايل: زرار قفل بدل زرار الطي */
  onClose?: () => void;
};

export function DashboardSidebarHeader({ collapsed, setCollapsed, onClose }: DashboardSidebarHeaderProps) {
  return (
    <div
      className={`relative z-10 flex items-center gap-3 border-b border-[#EDEEF2] px-4 py-4 dark:border-[#23232B] ${
        collapsed ? "flex-col justify-center" : "justify-between"
      }`}
    >
      <div className={`flex min-w-0 items-center gap-3 ${collapsed ? "justify-center" : ""}`}>
        <img
          src="/images/logo.png"
          alt="Zeyad Rabie"
          className="h-10 w-10 shrink-0 object-contain"
        />
        {!collapsed && (
          <div className="min-w-0">
            <p className="truncate text-[15px] font-black leading-6 text-[#0F172A] dark:text-[#F4F4F7]">
              منصة زياد ربيع
            </p>
            <p className="text-[11.5px] font-bold text-[#94A3B8] dark:text-[#71717A]">لوحة التحكم</p>
          </div>
        )}
      </div>

      {onClose ? (
        <button
          onClick={onClose}
          aria-label="قفل القائمة"
          className="ins-iconbtn flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
        >
          <X size={18} />
        </button>
      ) : (
        <button
          onClick={() => setCollapsed(!collapsed)}
          aria-label={collapsed ? "توسيع القائمة" : "طي القائمة"}
          title={collapsed ? "توسيع القائمة" : "طي القائمة"}
          className="ins-iconbtn flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
        >
          {collapsed ? <PanelRightOpen size={18} /> : <PanelRightClose size={18} />}
        </button>
      )}
    </div>
  );
}
