const { bootstrap } = require("global-agent");

bootstrap();

setTimeout(() => {
  fetch("https://github.com")
    .then((res) => console.log("fetch status:", res.status))
    .catch((e) => console.log("fetch error:", e.message))
    .then(() => process.exit(0));
}, 100);
