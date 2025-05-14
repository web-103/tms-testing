
// server.js (at top)
const tracer = require('dd-trace').init({
  service: process.env.DD_SERVICE,
  env: process.env.DD_ENV,
  version: process.env.DD_VERSION,
});

const express = require('express');
const app = express();

// A simple request handler that logs a message and returns a response.
app.get('/', (req, res) => {
  console.log('Received request on /');
  res.send('Hello from Node.js!');
});

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`Server listening on port ${port}`);
});
