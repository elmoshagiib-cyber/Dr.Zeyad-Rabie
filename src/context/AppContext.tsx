import {
  createContext,
  useContext,
  useState,
  ReactNode,
  useEffect,
} from "react";
import { supabase } from "@/lib/supabase";
import { FaWhatsapp } from "react-icons/fa";
import { LogOut } from "lucide-react";
import { dropPush } from "@/lib/push";

export type UserRole = "student" | "instructor" | "admin";

export interface AppUser {
  id: string;
  studentId?: number;

  name: string;
  role: UserRole;

avatar_url?: string;
  cover_url?: string;

  grade?: string;
  gradeLabel?: string;
  /** نوع الطالب: سنتر (بيسجّل حضور بالـ QR) ولا أونلاين */
  studyType?: "center" | "online";
  code?: string;
  governorate?: string;
  phone?: string;
  status?: "pending" | "approved";
}


interface AppContextType {
  user: AppUser | null;
  loading: boolean;
  login: (user: AppUser) => void;
  updateUser: (data: Partial<AppUser>) => void;
  logout: () => Promise<void>;
}

const AppContext = createContext<AppContextType>({
  user: null,
  loading: true,
  login: () => {},
  updateUser: () => {},
  logout: async () => {},
});



export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [isBlocked, setIsBlocked] = useState(false);
  const [sessionKicked, setSessionKicked] = useState(false);
const savedUser = localStorage.getItem("user");

  const updateUser = (data: Partial<AppUser>) => {
  setUser((prev) => {
    if (!prev) return prev;

    // لو مفيش تغيير فعلي في القيم، سيب الـ user reference زي ما هي
    // عشان مانعملش re-render لكل حاجة بتعتمد على user من غير داعي
    const hasRealChange = (Object.keys(data) as (keyof AppUser)[]).some(
      (key) => prev[key] !== data[key]
    );
    if (!hasRealChange) return prev;

    const updated = {
      ...prev,
      ...data,
    };

    localStorage.setItem("user", JSON.stringify(updated));

    return updated;
  });
};

useEffect(() => {
  let alive = true;
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
  const clear = () => {
    localStorage.removeItem("user");
    localStorage.removeItem("session_token");
    setUser(null);
  };
  // الخروج من الجهاز ده بس. الخروج العادي بتاع Supabase بيقفل الحساب على كل الأجهزة مرة واحدة
  const leave = async () => {
    await dropPush();
    await supabase.auth.signOut({ scope: "local" }).catch(() => {});
    clear();
  };

  /** مين صاحب الحساب؟ net = النت وقع، ومش معناها إنه مش موجود */
  const whoIs = async (uid: string) => {
    const s = await supabase.from("students").select("session_token, is_blocked, grade, type").eq("auth_id", uid).maybeSingle();
    if (s.error) return { net: true as const };
    if (s.data) return { student: s.data };
    const i = await supabase.from("instructors").select("*").eq("auth_id", uid).maybeSingle();
    if (i.error) return { net: true as const };
    return { teacher: i.data };
  };

  const checkUser = async () => {
    let session = null;
    for (let i = 0; alive; i++) {
      const r = await supabase.auth.getSession();
      session = r.data.session;
      // مفيش جلسة ومفيش خطأ: فعلًا مش مسجّل. فيه خطأ: النت وقع والجلسة لسه محفوظة، نجرب تاني
      if (session || !r.error || i >= 6) break;
      await wait(1000 + i * 1000);
    }
    if (!alive) return;
    if (!session) {
      localStorage.removeItem("user");
      setUser(null);
      setLoading(false);
      return;
    }

    let known: AppUser | null = null;
    try { known = JSON.parse(savedUser || "null"); } catch { /* هنجيبه من الداتابيز */ }
    // الطالب بيشوف صفحته فورًا، والتأكيد من الداتابيز بيكمل وراه (الطالب بس: صلاحية المدرس لازم تتأكد الأول)
    if (known?.role === "student" && known.studentId && known.id === session.user.id) {
      setUser(known);
      setLoading(false);
    }

    // النت لو وقع بنستنى ونجرب، ومابنخرّجش حد من حسابه عشان طلب فشل
    let me = await whoIs(session.user.id);
    for (let i = 0; alive && me.net; i++) {
      if (i === 2 && known) { setUser(known); setLoading(false); }
      await wait(Math.min(15000, 1500 * (i + 1)));
      me = await whoIs(session.user.id);
    }
    if (!alive || me.net) return;

    if (me.student) {
      const token = localStorage.getItem("session_token");
      if (known && token && me.student.session_token !== token) {
        await leave();
        setSessionKicked(true);
        setLoading(false);
        return;
      }
      if (known) {
        setIsBlocked(!!me.student.is_blocked);
        // الدور بيتأكد من الداتابيز، مش من localStorage، عشان محدش يغيّر role في المتصفح ويفتح داش بورد المدرس
        const fresh: AppUser = { ...known, role: "student", ...(me.student.grade ? { grade: me.student.grade } : {}), studyType: me.student.type === "center" ? "center" : "online" };
        localStorage.setItem("user", JSON.stringify(fresh));
        setUser((prev) => (prev && JSON.stringify(prev) === JSON.stringify(fresh) ? prev : fresh));
      }
    } else if (me.teacher) {
      // المستر جلسته شغالة حتى لو بياناته المحفوظة في المتصفح اتمسحت، فبنرجّعها بدل ما نطلب دخول تاني
      if (known || !/^\/(reset-password|login|staff-login)/.test(window.location.pathname)) {
        const fresh: AppUser = { ...(known || {}), id: me.teacher.id, name: known?.name || me.teacher.full_name || "", role: "instructor", phone: me.teacher.phone ?? known?.phone };
        localStorage.setItem("user", JSON.stringify(fresh));
        setUser(fresh);
      }
    } else if (known) {
      // الحساب اتأكدنا إنه مش موجود فعلًا
      await leave();
    }
    setLoading(false);
  };
  checkUser();

  /** حد دخل بنفس الحساب من جهاز تاني؟ أو المستر وقّف الحساب أو غيّر الصف؟ */
  let busy = false;
  const watch = async () => {
    const token = localStorage.getItem("session_token");
    if (busy || !token || document.hidden) return;
    busy = true;
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      const { data: student } = await supabase.from("students").select("session_token, is_blocked, grade, type").eq("auth_id", session.user.id).maybeSingle();
      // ممكن يكون دخل من جديد والطلب لسه في السكة، فبنقارن بالرمز الحالي
      if (!alive || !student || localStorage.getItem("session_token") !== token) return;
      if (student.session_token !== token) {
        await leave();
        setSessionKicked(true);
        return;
      }
      setIsBlocked(!!student.is_blocked);
      const st = student.type === "center" ? "center" : "online";
      updateUser({ ...(student.grade ? { grade: student.grade } : {}), studyType: st });
    } catch { /* المرة الجاية */ } finally { busy = false; }
  };
  const interval = setInterval(watch, 15000);
  document.addEventListener("visibilitychange", watch);

  const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
    if (event === "SIGNED_OUT" && !session) {
      localStorage.removeItem("user");
      setUser(null);
    }
  });

  return () => {
    alive = false;
    clearInterval(interval);
    document.removeEventListener("visibilitychange", watch);
    subscription.unsubscribe();
  };
}, []);


  const login = (u: AppUser) => {
  setUser(u);
  localStorage.setItem("user", JSON.stringify(u));
};

const logout = async () => {
  await dropPush();
  await supabase.auth.signOut({ scope: "local" });

  setUser(null);

  localStorage.removeItem("user");
  localStorage.removeItem("session_token");
};

  return (
<AppContext.Provider
  value={{
    user,
    loading,
    login,
    updateUser,
    logout,
  }}
>
      {sessionKicked && (
        <div
          dir="rtl"
          className="fixed inset-0 z-[999999] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-[28px] bg-white dark:bg-[#111111] border border-gray-200 dark:border-[#2A2A2A] shadow-2xl p-8 text-center">
            <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-amber-50 dark:bg-amber-950/30">
              <LogOut className="text-amber-500" size={32} />
            </div>

            <h2 className="text-xl font-black text-gray-900 dark:text-white">
              تم تسجيل خروجك
            </h2>

            <p className="mt-3 text-sm leading-7 text-gray-500 dark:text-gray-400">
              تم تسجيل خروجك لأنه تم تسجيل الدخول بحسابك من جهاز آخر.
            </p>

            <button
              onClick={() => {
                setSessionKicked(false);
                window.location.href = "/login";
              }}
              className="mt-6 w-full py-3.5 rounded-xl bg-[#6323E6] hover:bg-[#8453F5] text-white font-bold transition-colors"
            >
              حسنًا
            </button>
          </div>
        </div>
      )}

      {isBlocked && user?.role === "student" && (
        <div
          dir="rtl"
          className="fixed inset-0 z-[999999] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-[28px] bg-white dark:bg-[#111111] border border-gray-200 dark:border-[#2A2A2A] shadow-2xl p-8 text-center">
            <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-red-50 dark:bg-red-950/30">
              <span className="text-4xl">🚫</span>
            </div>

            <h2 className="text-xl font-black text-gray-900 dark:text-white">
              تم إيقاف حسابك مؤقتًا
            </h2>

            <p className="mt-3 text-sm leading-7 text-gray-500 dark:text-gray-400">
              تم إيقاف تفعيل حسابك من قِبل الإدارة. لمعرفة السبب أو طلب إعادة التفعيل،
              تواصل مع فريق مستر زياد ربيع عبر واتساب.
            </p>

            <a
              href="https://wa.me/201109414585?text=%D8%A7%D9%84%D8%B3%D9%84%D8%A7%D9%85%20%D8%B9%D9%84%D9%8A%D9%83%D9%85%D8%8C%20%D8%AA%D9%85%20%D8%A5%D9%8A%D9%82%D8%A7%D9%81%20%D8%AA%D9%81%D8%B9%D9%8A%D9%84%20%D8%AD%D8%B3%D8%A7%D8%A8%D9%8A%20%D9%88%D8%A7%D8%AD%D8%AA%D8%A7%D8%AC%20%D9%85%D8%B3%D8%A7%D8%B9%D8%AF%D8%A9"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 w-full py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold flex items-center justify-center gap-2 transition-colors"
            >
              <FaWhatsapp className="text-xl" />
              تواصل مع فريق الدعم
            </a>

            <button
              onClick={logout}
              className="mt-3 w-full py-2 text-sm font-semibold text-gray-400 hover:text-gray-700 dark:hover:text-white transition-colors"
            >
              تسجيل الخروج
            </button>
          </div>
        </div>
      )}

      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  return useContext(AppContext);
}
