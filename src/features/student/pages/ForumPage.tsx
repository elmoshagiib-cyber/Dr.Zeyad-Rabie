/** البطولة. لو قاعدة البيانات لسه مش جاهزة بتظهر «قريب» */
import { DeskHead } from "@/features/student/desk/kit";
import { DeskForum } from "@/features/student/desk/Pages";
import { Duels } from "@/features/champions/DuelHome";

export default function ForumPage() {
  return <><DeskHead title="البطولة" /><Duels soon={<DeskForum />} /></>;
}
