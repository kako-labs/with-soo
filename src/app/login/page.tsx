import type { Metadata } from "next";
import { SocialLogin } from "@/components/auth/SocialLogin";

export const metadata: Metadata = { title: "Sign in" };

// UI handoff only. The infrastructure owner wires the provider handler in a client wrapper.
export default function LoginPage() {
  return <SocialLogin />;
}
