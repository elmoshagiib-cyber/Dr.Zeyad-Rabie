/**
 * ملفات الفولدرات (كتب ومذكرات).
 * POST   { id, save }  → رابط مؤقت لفتح الملف أو تنزيله، بعد التأكد من الصف والاشتراك
 * DELETE { id } أو { folder } → المستر بس: بيمسح من التخزين وبعدها من قاعدة البيانات
 */
import { S3Client, GetObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
const client = new S3Client({
  region: "auto",
  endpoint: process.env.R2_ENDPOINT!,
  credentials: { accessKeyId: process.env.R2_ACCESS_KEY_ID!, secretAccessKey: process.env.R2_SECRET_ACCESS_KEY! },
});
const Bucket = process.env.R2_BUCKET_NAME!;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const isId = (x: unknown): x is string => typeof x === "string" && UUID.test(x);

export default async function handler(req: any, res: any) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST" && req.method !== "DELETE") return res.status(405).json({ error: "method" });
  try {
    const head = req.headers.authorization;
    const token = typeof head === "string" && head.startsWith("Bearer ") ? head.slice(7).trim() : "";
    if (!token) return res.status(401).json({ error: "login" });
    const { data: { user }, error: bad } = await supabase.auth.getUser(token);
    if (bad || !user) return res.status(401).json({ error: "login" });

    const { data: teacher } = await supabase.from("instructors").select("id").eq("auth_id", user.id).maybeSingle();
    const { id, folder, save } = req.body || {};

    if (req.method === "DELETE") {
      if (!teacher) return res.status(403).json({ error: "forbidden" });
      if (!isId(id) && !isId(folder)) return res.status(400).json({ error: "bad" });
      const { data: files, error } = await supabase.from("folder_files").select("id, path").eq(isId(id) ? "id" : "folder_id", isId(id) ? id : folder);
      if (error) throw error;
      // لو ملف واحد ماتمسحش بنقف، فميفضلش ملف في التخزين من غير صاحب
      for (let i = 0; i < (files || []).length; i += 20) {
        await Promise.all(files!.slice(i, i + 20).map((f) => client.send(new DeleteObjectCommand({ Bucket, Key: f.path }))));
      }
      const { error: gone } = isId(id) ? await supabase.from("folder_files").delete().eq("id", id) : await supabase.from("file_folders").delete().eq("id", folder);
      if (gone) throw gone;
      return res.status(200).json({ ok: true });
    }

    if (!isId(id)) return res.status(400).json({ error: "bad" });
    const { data: file } = await supabase.from("folder_files").select("name, path, mime, file_folders(grade, only_subs)").eq("id", id).maybeSingle();
    const box = file && ((Array.isArray(file.file_folders) ? file.file_folders[0] : file.file_folders) as { grade: string | null; only_subs: boolean } | undefined);
    if (!file || !box) return res.status(404).json({ error: "missing" });

    if (!teacher) {
      const { data: s } = await supabase.from("students").select("id, grade, is_blocked").eq("auth_id", user.id).maybeSingle();
      if (!s || s.is_blocked || (box.grade && box.grade !== s.grade)) return res.status(403).json({ error: "forbidden" });
      if (box.only_subs) {
        const { data: subs } = await supabase.from("student_courses").select("expires_at").eq("student_id", s.id).eq("active", true);
        if (!(subs || []).some((x) => !x.expires_at || new Date(x.expires_at) > new Date())) return res.status(403).json({ error: "subs" });
      }
    }

    const ext = file.path.includes(".") ? file.path.slice(file.path.lastIndexOf(".")).toLowerCase() : "";
    const name = file.name.toLowerCase().endsWith(ext) ? file.name : file.name + ext;
    const safe = encodeURIComponent(name).replace(/['()*]/g, (c: string) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
    const url = await getSignedUrl(client, new GetObjectCommand({ Bucket, Key: file.path, ResponseContentType: file.mime, ResponseContentDisposition: `${save ? "attachment" : "inline"}; filename="file${ext}"; filename*=UTF-8''${safe}` }), { expiresIn: 600 });
    return res.status(200).json({ url });
  } catch (error) {
    console.error("FILES API ERROR:", error);
    return res.status(500).json({ error: "server" });
  }
}
