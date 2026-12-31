import type { NextRequest } from "next/server.js";
import { NextResponse } from "next/server.js";
import { LOGIN_PATH } from "@repo/contract/paths";
import { getSessionCookie } from "better-auth/cookies";

/** Sends a signed-out request for one of the dashboard's pages to login, before any page renders. */
export const proxy = (request: NextRequest) => {
  const sessionCookie = getSessionCookie(request);

  if (sessionCookie !== null && sessionCookie !== "") {
    return NextResponse.next();
  }

  const { pathname, search } = request.nextUrl;
  const login = new URL(LOGIN_PATH, request.url);
  login.searchParams.set("nextPath", `${pathname}${search}`);

  return NextResponse.redirect(login);
};

export const config = {
  matcher: ["/dashboard", "/dashboard/:path*", "/share"],
};
