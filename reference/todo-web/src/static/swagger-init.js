window.addEventListener("load", () => {
  window.ui = SwaggerUIBundle({
    dom_id: "#swagger-ui",
    url: "/api/openapi.json",
    deepLinking: true,
    persistAuthorization: true,
  });
});
