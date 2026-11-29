// Load test: k6 run -e BASE_URL=https://with-soo.netlify.app scripts/load/k6-demo.js
// 50 virtual visitors for 2 minutes: each starts a demo once, then browses Today, the
// photo wall and sample photos. Demo starts are rate-limited per IP (5/hour), so run it
// from one machine only with DEMO_STARTS small, or expect 429s after the first five.
import http from "k6/http";
import { check, sleep } from "k6";

const BASE = __ENV.BASE_URL;
const PHOTOS = ["walk-2231521", "comfort-10359939", "note-10997642", "walk-17086076", "comfort-2284604"];

export const options = {
  scenarios: {
    browse: { executor: "constant-vus", vus: 50, duration: "2m" },
  },
  thresholds: {
    http_req_failed: ["rate<0.01"],
    http_req_duration: ["p(95)<1500"],
  },
};

export function setup() {
  // One shared demo session for all virtual users (demo starts are rate-limited per IP).
  const res = http.post(`${BASE}/api/demo`, null, { redirects: 0 });
  check(res, { "demo started": (r) => r.status === 303 });
  const cookie = res.cookies.withsoo_demo?.[0]?.value;
  return { cookie: cookie ? `withsoo_demo=${cookie}` : "" };
}

export default function browse(data) {
  const headers = { cookie: data.cookie };
  check(http.get(`${BASE}/`, { headers }), { "today 200": (r) => r.status === 200 });
  check(http.get(`${BASE}/together`, { headers }), { "wall 200": (r) => r.status === 200 });
  const photo = PHOTOS[Math.floor(Math.random() * PHOTOS.length)];
  check(http.get(`${BASE}/assets/fans/${photo}.jpg`), { "photo 200": (r) => r.status === 200 });
  check(http.get(`${BASE}/api/health`), { "health 200": (r) => r.status === 200 });
  sleep(1);
}
