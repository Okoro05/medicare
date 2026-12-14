import http from "k6/http";
import { check, sleep } from "k6";

const baseUrl = (__ENV.BASE_URL || "http://localhost:3000").replace(/\/$/, "");

export const options = {
  vus: 5,
  duration: "60s",
  thresholds: {
    http_req_failed: ["rate<0.01"],
    http_req_duration: ["p(95)<1000"],
    checks: ["rate>0.99"],
  },
};

export default function () {
  const responses = http.batch([
    ["GET", baseUrl + "/api/departments"],
    ["GET", baseUrl + "/api/doctors"],
  ]);
  check(responses[0], {
    "department directory responds successfully": response => response.status === 200,
    "department response is JSON": response => response.headers["Content-Type"]?.includes("application/json"),
  });
  check(responses[1], {
    "doctor directory responds successfully": response => response.status === 200,
    "doctor response is JSON": response => response.headers["Content-Type"]?.includes("application/json"),
  });
  sleep(5);
}
