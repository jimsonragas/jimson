(() => {
  const config = window.SUPABASE_CONFIG || {};
  const container = document.querySelector("#projects .project-cards");
  const status = document.getElementById("database-project-status");
  const search = document.getElementById("project-search");
  const categoryFilter = document.getElementById("project-category-filter");
  const count = document.getElementById("project-filter-count");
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
    try { const url = new URL(value); return ["https:", "http:"].includes(url.protocol) ? url.href : ""; }
    catch { return ""; }
  };
  const normalize = value => (value || "").toLocaleLowerCase().trim();
  let cards = [];

  function applyFilters() {
    const term = normalize(search?.value);
    const category = categoryFilter?.value || "all";
    let visible = 0;
    cards.forEach(({card,project}) => {
      const matchesCategory = category === "all" || project.category === category;
      const haystack = normalize([project.title,project.category,project.project_status,project.location,project.description].join(" "));
      const matchesTerm = !term || haystack.includes(term);
      card.hidden = !(matchesCategory && matchesTerm);
      if (!card.hidden) visible++;
    });
    if (count) count.textContent = visible + " of " + cards.length + " projects shown";
    let empty = container.querySelector(".project-filter-empty");
    if (!visible && cards.length) {
      if (!empty) { empty=make("p","project-filter-empty","No projects match your search or category."); container.append(empty); }
    } else if (empty) empty.remove();
  }

  async function renderProjects() {
    const { data, error } = await client.from("projects")
      .select("id,title,category,project_status,location,contract_value,description,project_url,image_url,is_featured,created_at")
      .eq("is_published", true)
      .order("is_featured", { ascending: false })
      .order("created_at", { ascending: false });
    if (error) {
      console.warn("Could not load published portfolio projects:", error.message);
      if (status) status.textContent = "";
      return;
    }
    container.querySelectorAll(".database-project").forEach(el=>el.remove());
    cards=[];
    const categories=[...new Set((data||[]).map(p=>p.category).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
    if(categoryFilter){
      categoryFilter.querySelectorAll("option:not(:first-child)").forEach(o=>o.remove());
      categories.forEach(category=>categoryFilter.append(new Option(category,category)));
    }
    (data || []).forEach(project => {
      const title=(project.title||"").trim();
      if(!title)return;
      const card=make("article","project-card reveal database-project"+(project.is_featured?" is-featured":""));
      const imageWrap=make("div","project-img");
      const imageUrl=safeHttpUrl(project.image_url);
      const isImage=imageUrl&&/\.(png|jpe?g|webp|gif)(\?.*)?$/i.test(imageUrl);
      if(isImage){
        const picture=make("picture"),image=make("img","project-image");
        image.src=imageUrl;image.alt=title;image.loading="lazy";picture.append(image);imageWrap.append(picture);
      } else imageWrap.append(make("div","project-database-placeholder","PROJECT"));
      imageWrap.append(make("div","project-overlay"));
      const body=make("div","project-body");
      if(project.is_featured)body.append(make("span","project-featured-badge","FEATURED PROJECT"));
      const header=make("div","project-header");
      header.append(make("h3","project-title",title));
      if(project.contract_value)header.append(make("span","project-contract",project.contract_value));
      body.append(header);
      if(project.category||project.project_status)body.append(make("p","project-meta",[project.category,project.project_status].filter(Boolean).join(" · ")));
      if(project.location)body.append(make("p","project-loc","📍 "+project.location));
      if(project.description)body.append(make("p","project-desc",project.description));
      const fileUrl=safeHttpUrl(project.project_url);
      if(fileUrl&&!/\.(png|jpe?g|webp|gif)(\?.*)?$/i.test(fileUrl)){
        const link=make("a","btn-drive","View Project Files");link.href=fileUrl;link.target="_blank";link.rel="noopener noreferrer";body.append(link);
      }
      card.append(imageWrap,body);container.append(card);cards.push({card,project});
    });
    if(status)status.textContent="";
    search?.addEventListener("input",applyFilters);
    categoryFilter?.addEventListener("change",applyFilters);
    applyFilters();
    if("IntersectionObserver"in window){
      const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add("in-view");observer.unobserve(entry.target);}}),{threshold:.12});
      container.querySelectorAll(".database-project.reveal:not(.in-view)").forEach(el=>observer.observe(el));
    }else container.querySelectorAll(".database-project").forEach(el=>el.classList.add("in-view"));
  }
  renderProjects();
})();