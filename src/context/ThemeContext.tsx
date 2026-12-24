import React, { createContext, useContext, useState, useEffect } from "react";
import { flushSync } from "react-dom";
import { syncSystemBars } from "@/lib/systemBars";

type Theme = "light" | "dark";

interface ThemeContextType {
  theme: Theme;
  /** origin: الزرار اللي اتداس عليه — الوضع الجديد بيفتح كدايرة من مكانه */
  toggleTheme: (origin?: Element | null) => void;
  isDark: boolean;
  isWiping: boolean;
  finishWipe: () => void; // بتتنده لما الستارة تخلص عشان تبدل الثيم فعليًا
}

const ThemeContext = createContext<ThemeContextType>({
  theme: "light",
  toggleTheme: () => {},
  isDark: false,
  isWiping: false,
  finishWipe: () => {},
});

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [theme, setTheme] = useState<Theme>(() => {
    const saved = localStorage.getItem("theme") as Theme;
    return saved || "light";
  });

  const [isWiping, setIsWiping] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    syncSystemBars(theme === "dark");

    const isInstructorDashboard =
      window.location.pathname.startsWith("/instructor");

    // لوحة المدرس ليها ثيم منفصل (instructorTheme.ts) فمنلمسش الكلاس هنا
    if (isInstructorDashboard) {
      return;
    }

    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }

    localStorage.setItem("theme", theme);
  }, [theme]);

  const toggleTheme = (origin?: Element | null) => {
    if (isWiping) return;
    const next: Theme = theme === "light" ? "dark" : "light";
    const root = document.documentElement;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const doc = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void>; finished: Promise<void> } };

    // المتصفحات القديمة: الستارة القديمة
    if (!doc.startViewTransition) {
      setIsWiping(true);
      return;
    }
    if (reduce) {
      setTheme(next);
      return;
    }

    // الوضع الجديد بيفتح دايرة من مكان الزرار لحد ما يغطي الصفحة (زي صيدلية العطار)
    const b = origin?.getBoundingClientRect();
    const x = b ? b.left + b.width / 2 : window.innerWidth / 2;
    const y = b ? b.top + b.height / 2 : 0;
    const r = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

    root.dataset.theming = "1";
    const vt = doc.startViewTransition(() => {
      flushSync(() => setTheme(next));
      if (!window.location.pathname.startsWith("/instructor")) root.classList.toggle("dark", next === "dark");
    });
    vt.ready
      .then(() => {
        root.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
          { duration: 620, easing: "cubic-bezier(.45,0,.2,1)", pseudoElement: "::view-transition-new(root)" } as KeyframeAnimationOptions
        );
      })
      .catch(() => {});
    vt.finished.finally(() => {
      delete root.dataset.theming;
    });
  };

  const finishWipe = () => {
    setTheme((prev) => (prev === "light" ? "dark" : "light"));
    setIsWiping(false);
  };

  return (
    <ThemeContext.Provider
      value={{ theme, toggleTheme, isDark: theme === "dark", isWiping, finishWipe }}
    >
      <ThemeWipeOverlay isWiping={isWiping} isDark={theme === "dark"} onDone={finishWipe} />
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);

// ============ الستارة نفسها ============
import { motion } from "framer-motion";

const WIPE_DURATION = 0.5;

function ThemeWipeOverlay({
  isWiping,
  isDark,
  onDone,
}: {
  isWiping: boolean;
  isDark: boolean;
  onDone: () => void;
}) {
  if (!isWiping) return null;

  return (
    <motion.div
      initial={{ clipPath: "inset(0 0 0 100%)" }}
      animate={{ clipPath: "inset(0 0 0 0%)" }}
      transition={{ duration: WIPE_DURATION, ease: [0.65, 0, 0.35, 1] }}
      onAnimationComplete={onDone}
      className={`fixed inset-0 -z-10 pointer-events-none ${
        isDark ? "bg-white" : "bg-[#0b0715]"
      }`}
    />
  );
}