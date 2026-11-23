// 시안의 해시 주소(#today 등)를 실제 주소로 바꾼 표.
export type RouteKey = "today" | "together" | "moments" | "circle" | "studio";

export const ROUTES: Record<RouteKey, { href: string; title: string; breadcrumb: string }> = {
  today: { href: "/", title: "Today with Soo", breadcrumb: "Your everyday, a little closer." },
  together: { href: "/together", title: "Our little moments", breadcrumb: "A shared thing. A thousand different ways." },
  moments: { href: "/me", title: "My story", breadcrumb: "Small things, worth keeping." },
  circle: { href: "/circle", title: "Soo’s Circle", breadcrumb: "A seat a little closer to the table." },
  studio: { href: "/studio", title: "Creator preview", breadcrumb: "Creator preview · fictional stories, local actions only." },
};

export function routeKeyFromPath(pathname: string): RouteKey {
  if (pathname.startsWith("/together")) return "together";
  if (pathname.startsWith("/me")) return "moments";
  if (pathname.startsWith("/circle")) return "circle";
  if (pathname.startsWith("/studio")) return "studio";
  return "today";
}
