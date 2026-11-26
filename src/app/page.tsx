import Link from "next/link";

import { AuthScreen } from "@/components/shell/chrome";
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <AuthScreen
      title="City of Hope"
      description="Sign in with the organization address you were given."
    >
      <Button asChild>
        <Link href="/login">Sign in</Link>
      </Button>
    </AuthScreen>
  );
}
