(() => {
  const cfg = window.SUPABASE_CONFIG || {};
  if (!window.supabase || !cfg.url || !cfg.anonKey) return;

  const client = window.supabase.createClient(cfg.url, cfg.anonKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  });

  const track = (event_name, details = {}) => {
    // Keep payload small and avoid collecting names, emails, or full URLs.
    client.from("portfolio_analytics_events").insert({ event_name, details }).then(({ error }) => {
      if (error) console.debug("Analytics not enabled yet:", error.message);
    });
  };

  track("page_view", { path: location.pathname });
  document.addEventListener("click", event => {
    const project = event.target.closest(".project-detail-button,.btn-drive");
    if (project) {
      track("project_interaction", {
        action: project.classList.contains("btn-drive") ? "files_click" : "details_open"
      });
    }
  });
})();
