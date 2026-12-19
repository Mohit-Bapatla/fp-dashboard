import { AccountPage } from "@/components/auth/account-page";
import { AccountFormLoading } from "@/components/auth/form-loading";

export default function Loading() {
  return (
    <AccountPage signup>
      <AccountFormLoading signup />
    </AccountPage>
  );
}
