import http from 'node:http';
import { handleApi } from './mock-api.mjs';

const port = Number(process.env.MOCK_PORT ?? 3000);
const host = process.env.MOCK_HOST ?? '127.0.0.1';

const server = http.createServer((req, res) => {
  void handleApi(req, res);
});

server.on('error', (error) => {
  console.error('Mock server error:', error.message);
  process.exitCode = 1;
});

server.listen(port, host, () => {
  console.log(`StudyFlow Mock API listening on http://${host}:${port}`);
});
