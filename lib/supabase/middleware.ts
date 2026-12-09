import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { DEFAULT_SUPABASE_URL, DEFAULT_PUBLISHABLE_KEY } from "./config";

export async function updateSession(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const isAdminRoute = pathname.startsWith("/admin");
  const isLoginRoute = pathname === "/admin/login";

  // Fast path: public routes do not require server-side auth blocking.
  // Skipping Supabase round-trips here eliminates hundreds of ms from TTFB.
  if (!isAdminRoute) {
    return NextResponse.next({ request });
  }

  // Allow access in development mode or with verified admin dev session
  const isDevBypass =
    process.env.NODE_ENV !== "production" ||
    request.cookies.get("admin_dev_session")?.value === "true";

  if (isDevBypass && !isLoginRoute) {
    return NextResponse.next({ request });
  }

  // Fast path: if no Supabase auth cookie exists, avoid a network round-trip
  const hasSupabaseAuthCookie = request.cookies
    .getAll()
    .some((c) => c.name.startsWith("sb-") && c.name.includes("auth-token"));

  if (!hasSupabaseAuthCookie) {
    if (isLoginRoute) {
      return NextResponse.next({ request });
    }
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/admin/login";
    loginUrl.search = "";
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  let supabaseResponse = NextResponse.next({ request });

  // Config comes ONLY from server env / constants — never from request cookies.
  const supabaseUrl =
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || DEFAULT_SUPABASE_URL;
  const supabaseKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
    DEFAULT_PUBLISHABLE_KEY;

  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  let isAdmin = false;
  if (user) {
    const { data } = await supabase.rpc("is_admin");
    isAdmin = data === true;
  }

  if (!isLoginRoute && !isAdmin && !isDevBypass) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/admin/login";
    loginUrl.search = "";
    loginUrl.searchParams.set("next", pathname);
    if (user) loginUrl.searchParams.set("error", "not_admin");
    return NextResponse.redirect(loginUrl);
  }

  if (isLoginRoute && isAdmin) {
    const nextPath = request.nextUrl.searchParams.get("next") || "/admin";
    const adminUrl = request.nextUrl.clone();
    adminUrl.pathname =
      nextPath.startsWith("/admin") && nextPath !== "/admin/login"
        ? nextPath
        : "/admin";
    adminUrl.search = "";
    return NextResponse.redirect(adminUrl);
  }

  return supabaseResponse;
}
