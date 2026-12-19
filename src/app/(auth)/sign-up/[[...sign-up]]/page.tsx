import { SignUp } from "@clerk/nextjs";

import { AccountFormLoading } from "@/components/auth/form-loading";
import { AccountPage } from "@/components/auth/account-page";
import { accountPageAppearance } from "@/lib/auth/clerk-appearance";
import {
  type AccountQuery,
  accountRedirect,
} from "@/lib/auth/account-redirect";

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: AccountQuery;
}) {
  const { destination, query } = await accountRedirect(searchParams);

  return (
    <AccountPage signup>
      <SignUp
        fallback={<AccountFormLoading signup />}
        fallbackRedirectUrl="/dashboard/student/onboarding"
        forceRedirectUrl={destination || "/dashboard/student/onboarding"}
        path="/sign-up"
        routing="path"
        signInUrl={`/sign-in${query}`}
        appearance={accountPageAppearance}
      />
    </AccountPage>
  );
}

export const metadata = { title: "Create an account" };
