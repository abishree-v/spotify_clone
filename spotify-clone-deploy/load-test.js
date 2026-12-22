
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  vus: 5,
  duration: '30s',

  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<1000'],
  },
};

export default function () {
  const response = http.get(
    'http://13.203.197.152:3000/health'
  );

  check(response, {
    'status is 200': (r) => r.status === 200,
    'response is successful': (r) =>
      r.json('success') === true,
  });

  sleep(1);
}
