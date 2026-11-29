// Runs before app pages render: a visitor without any session cookie goes straight to
// /login instead of seeing the app shell flash first. This is an optimistic check on cookie
// presence only (no database); every server function still verifies the session.
import { NextResponse, type NextRequest } from "next/server";

const SESSION_COOKIES = ["withsoo_demo", "nf_jwt", "nf_refresh"];

export function proxy(request: NextRequest) {
  if (SESSION_COOKIES.some((name) => request.cookies.has(name))) return NextResponse.next();
  // The URL fragment (#access_token=… after Google sign-in) survives the redirect;
  // the login page completes it.
  return NextResponse.redirect(new URL("/login", request.url));
}

export const config = {
  // App pages only: not /login, APIs, Netlify platform endpoints (Identity, Image CDN),
  // Next internals or files with an extension.
  matcher: ["/((?!login|api/|\\.netlify/|_next/|assets/|favicon\\.ico|.*\\.\\w+$).*)"],
};
