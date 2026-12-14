import http from "k6/http";
import { check, sleep } from "k6";
import { Rate } from "k6/metrics";

const baseUrl = (__ENV.BASE_URL || "http://localhost:3000").replace(/\/$/, "");
const stress = (__ENV.PROFILE || "baseline") === "stress";
const serviceErrors = new Rate("service_errors");
const rateLimited = new Rate("rate_limited");
const hostname = new URL(baseUrl).hostname;
if (["medicare-okoro2.vercel.app"].includes(hostname) && __ENV.ALLOW_PRODUCTION_LOAD_TEST !== "true") {
  throw new Error("Refusing load test against production. Use staging or explicitly approve ALLOW_PRODUCTION_LOAD_TEST=true during a maintenance window.");
}

export const options = {
  stages: stress
    ? [{ duration: "30s", target: 10 }, { duration: "60s", target: 25 }, { duration: "60s", target: 50 }, { duration: "30s", target: 0 }]
    : [{ duration: "10s", target: 5 }, { duration: "60s", target: 5 }, { duration: "10s", target: 0 }],
  thresholds: {
    service_errors: ["rate<0.01"],
    checks: ["rate>0.99"],
    http_req_duration: [stress ? "p(95)<2500" : "p(95)<1000"],
  },
};

export default function () {
  const responses = http.batch([
    ["GET", baseUrl + "/api/departments"],
    ["GET", baseUrl + "/api/doctors"],
  ]);
  for (const response of responses) {
    serviceErrors.add(response.status >= 500);
    rateLimited.add(response.status === 429);
    check(response, {
      "directory responds or applies rate limit": value => value.status === 200 || value.status === 429,
      "rate limit includes retry guidance": value => value.status !== 429 || Boolean(value.headers["Retry-After"]),
    });
  }
  sleep(1);
}

export function handleSummary(data) {
  return { stdout: JSON.stringify({
    requests: data.metrics.http_reqs?.values?.count ?? 0,
    serviceErrorRate: data.metrics.service_errors?.values?.rate ?? 0,
    rateLimitedRate: data.metrics.rate_limited?.values?.rate ?? 0,
    p95Ms: data.metrics.http_req_duration?.values?.["p(95)"] ?? null,
  }, null, 2) + "\n" };
}