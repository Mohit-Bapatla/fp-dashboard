#!/usr/bin/env bash
# Baseline and optimized public builds. Use only local CI placeholders.
source scripts/scale/lab.sh
lab_connect "${LAB_SIZE:-100000}"
lab_guard
if [[ -n "${LAB_BASELINE_DIR:-}" ]]; then
 cd "$LAB_BASELINE_DIR"
 test "$(git rev-parse HEAD)" = a704fac24a4a8e4252ba372fc5497eee06863fa4
fi
[[ -z "$(find . -maxdepth 1 -name '.env*' ! -name .env.example)" ]] || exit 1
publishable="$(awk '/^      NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: pk_test_/ {print $2}' .github/workflows/ci.yml)"
test -n "$publishable"
case "$1" in
 build) set -- npm run build ;;
 serve) set -- ./node_modules/.bin/next start --hostname 127.0.0.1 --port 34591 ;;
 generate) set -- npm run db:generate ;;
 *) exit 2 ;;
esac
exec env -i PATH="$PATH" HOME="$HOME" USER="$USER" TZ=UTC LC_ALL=C  CI=true GITHUB_ACTIONS=true E2E_PUBLIC_ONLY=true  NEXT_TELEMETRY_DISABLED=1 EMAIL_NOTIFICATIONS_ENABLED=false  DATABASE_URL="$DATABASE_URL" DIRECT_URL="$DATABASE_URL"  NEXT_PUBLIC_APP_URL=http://127.0.0.1:34591 NEXT_PUBLIC_APP_NAME="FP Dashboard"  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY="$publishable" CLERK_SECRET_KEY=sk_test_ci_placeholder  NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up "$@"
