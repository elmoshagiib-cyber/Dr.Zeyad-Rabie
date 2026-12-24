type Cover = { name: string; bg: string; line: string; ink: string; label: string; on: string; back: string; img?: string; small?: string };
/** الأول هو الغلاف الأساسي */
export const COVERS: readonly Cover[] = [
  { name: "مستر زياد", bg: "#F1F3FE", line: "#F1F3FE", ink: "#17112B", label: "#6323E6", on: "#FFFFFF", back: "#4814B0", img: "/images/notebook-cover.webp", small: "/images/notebook-cover-s.webp" },
  { name: "بنفسجي", bg: "#6323E6", line: "#7A41EE", ink: "#FFFFFF", label: "#EACD2C", on: "#17112B", back: "#4814B0" },
  { name: "أصفر", bg: "#EACD2C", line: "#DDBF1F", ink: "#17112B", label: "#17112B", on: "#FFFFFF", back: "#CFB114" },
  { name: "كحلي", bg: "#17112B", line: "#2B2246", ink: "#FFFFFF", label: "#EACD2C", on: "#17112B", back: "#0D0819" },
];
