(() => {
  const config = window.SUPABASE_CONFIG || {};
  const container = document.querySelector("#projects .project-cards");
  const status = document.getElementById("database-project-status");
  if (!container || !window.supabase || !config.url || !config.anonKey ||
      config.url.includes("YOUR_PROJECT") || config.anonKey.includes("YOUR_SUPABASE")) {
    if (status) status.textContent = "";
    return;
  }

  const client = window.supabase.createClient(config.url, config.anonKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
  });
  const make = (tag, className, text) => {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined && text !== null) el.textContent = text;
    return el;
  };
  const safeHttpUrl = (value) => {
    try {
      const url = new URL(value);
      return ["https:", "http:"].includes(url.protocol) ? url.href : "";
    } catch { return ""; }
  };

  async function renderProjects() {
    const { data, error } = await client.from("projects")
      .select("id,title,category,project_status,location,contract_value,description,project_url,image_url,created_at")
      .eq("is_published", true)
      .order("created_at", { ascending: false });
    if (error) {
      console.warn("Could not load published portfolio projects:", error.message);
      if (status) status.textContent = "";
      return;
    }

    const existingTitles = new Set(
      Array.from(container.querySelectorAll(".project-title"))
        .map((node) => node.textContent.trim().toLocaleLowerCase())
    );
    (data || []).forEach((project) => {
      const title = (project.title || "").trim();
      if (!title || existingTitles.has(title.toLocaleLowerCase())) return;
      const card = make("article", "project-card reveal database-project");
      const imageWrap = make("div", "project-img");
      const imageUrl = safeHttpUrl(project.image_url) || safeHttpUrl(project.project_url);
      const isImage = imageUrl && /\.(png|jpe?g|webp|gif)(\?.*)?$/i.test(imageUrl);
      if (isImage) {
        const picture = make("picture");
        const image = make("img", "project-image");
        image.src = imageUrl;
        image.alt = title;
        image.loading = "lazy";
        picture.append(image);
        imageWrap.append(picture);
      } else {
        imageWrap.append(make("div", "project-database-placeholder", "PROJECT"));
      }
      imageWrap.append(make("div", "project-overlay"));
      const body = make("div", "project-body");
      const header = make("div", "project-header");
      header.append(make("h3", "project-title", title));
      if (project.contract_value) header.append(make("span", "project-contract", project.contract_value));
      body.append(header);
      if (project.category || project.project_status) {
        body.append(make("p", "project-meta", [project.category, project.project_status].filter(Boolean).join(" · ")));
      }
      if (project.location) body.append(make("p", "project-loc", "📍 " + project.location));
      if (project.description) body.append(make("p", "project-desc", project.description));
      const fileUrl = safeHttpUrl(project.project_url);
      if (fileUrl && !/\.(png|jpe?g|webp|gif)(\?.*)?$/i.test(fileUrl)) {
        const link = make("a", "btn-drive", "View Project Files");
        link.href = fileUrl;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        body.append(link);
      }
      card.append(imageWrap, body);
      container.append(card);
      existingTitles.add(title.toLocaleLowerCase());
    });

    if (status) status.textContent = "";
    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in-view");
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12 });
      container.querySelectorAll(".database-project.reveal:not(.in-view)").forEach((el) => observer.observe(el));
    } else {
      container.querySelectorAll(".database-project").forEach((el) => el.classList.add("in-view"));
    }
  }
  renderProjects();
})();