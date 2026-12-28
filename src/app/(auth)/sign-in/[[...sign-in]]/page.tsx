import { SignIn } from "@clerk/nextjs";

import { AccountFormLoading } from "@/components/auth/form-loading";
import { AccountPage } from "@/components/auth/account-page";
import { accountPageAppearance } from "@/lib/auth/clerk-appearance";
import {
  type AccountQuery,
  accountRedirect,
} from "@/lib/auth/account-redirect";

export default async function SignInPage({
  searchParams,
}: {
  searchParams: AccountQuery;
}) {
  const { destination, query } = await accountRedirect(searchParams);

  return (
    <AccountPage>
      <SignIn
        fallback={<AccountFormLoading />}
        fallbackRedirectUrl="/dashboard"
        forceRedirectUrl={destination || "/dashboard"}
        path="/sign-in"
        routing="path"
        signUpUrl={`/sign-up${query}`}
        appearance={accountPageAppearance}
      />
    </AccountPage>
  );
}

export const metadata = { title: "Sign in" };
