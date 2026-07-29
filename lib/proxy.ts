if (typeof window === "undefined") {
  const proxy =
    process.env.HTTPS_PROXY ||
    process.env.https_proxy ||
    process.env.HTTP_PROXY ||
    process.env.http_proxy;

  if (proxy) {
    Promise.all([
      import("global-agent").then(({ bootstrap }) => bootstrap()),
      import("undici").then(({ setGlobalDispatcher, ProxyAgent }) =>
        setGlobalDispatcher(new ProxyAgent(proxy)),
      ),
    ]).catch((error) => {
      console.error("Failed to initialize proxy agent:", error);
    });
  }
}
