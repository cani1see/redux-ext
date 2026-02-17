const createServer = require('remotedev-server');

const server = createServer({
  hostname: 'localhost',
  port: 18000,
  // Increase ping timeout to prevent disconnections
  pingTimeout: 60000, // 60 seconds
  pingInterval: 25000, // 25 seconds
});

console.log('RemoteDevTools server started on http://localhost:8000');
console.log('Ping timeout: 60s, Ping interval: 25s');
