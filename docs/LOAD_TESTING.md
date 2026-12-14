# MediCare load and concurrency checks

The public read smoke profile uses five virtual users for one minute and pauses between iterations so it stays below the public directory rate limits from a single source IP.

Run only against a test or staging deployment:
```sh
k6 run -e BASE_URL=https://your-medicare-staging-host tests/load/public-read.js
```

The profile checks public directory availability, HTTP error rate and p95 response time. It does not submit appointments or create patient records. Appointment race protection is covered by the database uniqueness constraint and the booking integration test.

Do not run stress profiles against production without an agreed maintenance window, a known traffic ceiling and a rollback/contact plan.
