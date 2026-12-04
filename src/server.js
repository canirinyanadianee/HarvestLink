'use strict';

const http = require('node:http');

const serviceName = process.env.SERVICE_NAME || 'HarvestLink';
const cooperativeName = process.env.COOPERATIVE_NAME || 'Northbank Urban Growers';
const dailyCapacityKg = Number(process.env.DAILY_CAPACITY_KG || 800);

if (!Number.isSafeInteger(dailyCapacityKg) || dailyCapacityKg < 0) {
  throw new Error('DAILY_CAPACITY_KG must be a non-negative integer');
}

function sendJson(response, statusCode, payload) {
  response.writeHead(statusCode, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  });
  response.end(JSON.stringify(payload));
}

function createServer() {
  return http.createServer((request, response) => {
    const { pathname } = new URL(request.url, 'http://localhost');

    if (request.method !== 'GET') {
      response.setHeader('allow', 'GET');
      return sendJson(response, 405, { error: 'method_not_allowed' });
    }

    if (pathname === '/healthz') {
      return sendJson(response, 200, { status: 'healthy', service: serviceName });
    }

    if (pathname === '/readyz') {
      return sendJson(response, 200, { status: 'ready' });
    }

    if (pathname === '/api/v1/summary') {
      return sendJson(response, 200, {
        cooperative: cooperativeName,
        availableCapacityKg: dailyCapacityKg,
        unit: 'kg',
        dataClass: 'synthetic-demo',
      });
    }

    return sendJson(response, 404, { error: 'not_found' });
  });
}

if (require.main === module) {
  const port = Number(process.env.PORT || 8080);
  const host = process.env.HOST || '0.0.0.0';
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535');
  }

  createServer().listen(port, host, () => {
    console.log(`${serviceName} listening on ${host}:${port}`);
  });
}

module.exports = { createServer };
