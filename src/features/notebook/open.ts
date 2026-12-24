/** ملف صغير لوحده عشان القوايم تفتح النوتة من غير ما تحمّل كودها */
export const openNotebook = (tab?: "pages" | "lessons" | "asks" | "tasks") => window.dispatchEvent(new CustomEvent("open-student-notes", { detail: tab }));
