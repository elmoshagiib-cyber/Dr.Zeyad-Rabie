/** صورة المستر الصغيرة، جنب أي رسالة أو رد منه */
export const TEACHER_FACE = "/images/teacher-face.webp?v=2";
export const TeacherFace = ({ size = 44, className = "" }: { size?: number; className?: string }) => <img src={TEACHER_FACE} alt="" width={size} height={size} draggable={false} className={`shrink-0 rounded-full bg-[#6323E6] object-cover ${className}`} style={{ width: size, height: size }} />;
