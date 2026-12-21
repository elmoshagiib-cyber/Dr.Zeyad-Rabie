import { LoginPage } from "@/features/auth/pages/LoginPage";

export function StaffLoginPage() {
  return (
    <LoginPage
      staffMode={true}
    />
  );
}