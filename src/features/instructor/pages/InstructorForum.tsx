import { HeaderDoodles } from "@/components/ui/ChemDoodles";
import { useState } from "react";
import { DashboardLayout } from "@/features/instructor/layout/DashboardLayout";
import { Swords } from "lucide-react";
import { motion } from "framer-motion";

export function InstructorForum() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <DashboardLayout type="instructor" sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen}>
      <div dir="rtl" className="min-h-screen bg-white">

        {/* Hero Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="relative overflow-hidden rounded-[24px] sm:rounded-[28px] bg-gradient-to-r from-[#4E18BF] to-[#7A45F0] px-4 sm:px-6 lg:px-8 py-5 sm:py-6 text-white shadow-lg mx-4 sm:mx-6 mt-4 sm:mt-6"
        >
            <HeaderDoodles />
          <div className="absolute -left-20 -top-20 w-64 h-64 rounded-full bg-white/10 blur-[100px] pointer-events-none" />
          <div className="absolute -right-20 bottom-0 w-56 h-56 rounded-full bg-white/10 blur-[100px] pointer-events-none" />

          <div className="relative z-10 flex items-center gap-3">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-white/10 backdrop-blur border border-white/10 flex items-center justify-center flex-shrink-0">
              <Swords className="text-amber-400" size={20} />
            </div>
            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl lg:text-3xl font-black truncate">بطولة الأسئلة</h1>
            </div>
          </div>
        </motion.div>

        {/* Empty state - قريبًا */}
        <div className="flex flex-col items-center justify-center text-center py-20 sm:py-28 px-4">
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-purple-50 flex items-center justify-center mb-4 sm:mb-5">
            <Swords className="text-[#4E18BF]" size={32} />
          </div>
          <span className="inline-block mb-3 px-3.5 py-1.5 rounded-full text-xs font-black bg-purple-50 text-[#4E18BF]">
            قريبًا
          </span>
          <h2 className="text-lg sm:text-xl font-black text-gray-800">الميزة دي هتتاح قريبًا</h2>
        </div>

      </div>
    </DashboardLayout>
  );
}