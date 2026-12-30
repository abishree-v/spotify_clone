import http from 'k6/http';
import { check } from 'k6';

export const options = {
  scenarios: {
    spotify_load_test: {
      executor: 'constant-arrival-rate',

      rate: 100,
      timeUnit: '1s',

      duration: '1m',

      preAllocatedVUs: 50,
      maxVUs: 200,
    },
  },
};

export default function () {
  const response = http.get(
    'http://spotify-backend-alb-1535627422.ap-south-1.elb.amazonaws.com'
  );

  check(response, {
    'status is 200': (r) => r.status === 200,
  });
}
