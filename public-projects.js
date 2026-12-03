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
  const detailDialog=document.createElement("dialog");
  detailDialog.className="project-detail-dialog";
  detailDialog.innerHTML='<form method="dialog" class="project-detail-shell"><button class="project-detail-close" aria-label="Close details">×</button><div class="project-detail-content"></div></form>';
  document.body.append(detailDialog);
  const detailContent=detailDialog.querySelector(".project-detail-content");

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

  function openDetails(project) {
    detailContent.replaceChildren();
    const title=make("h2","",project.title||"Project details");title.id="project-detail-title";detailDialog.setAttribute("aria-labelledby","project-detail-title");detailContent.append(title);
    const meta=[project.category,project.project_status,project.location].filter(Boolean).join(" · ");
    if(meta)detailContent.append(make("p","project-detail-meta",meta));
    const imgUrl=safeHttpUrl(project.image_url);
    if(imgUrl&&/\.(png|jpe?g|webp|gif)(\?.*)?$/i.test(imgUrl)){const img=make("img","project-detail-image");img.src=imgUrl;img.alt=project.title||"Project photo";detailContent.append(img);}
    if(project.contract_value)detailContent.append(make("p","project-detail-value","Contract value: "+project.contract_value));
    if(project.description)detailContent.append(make("p","project-detail-description",project.description));
    const file=safeHttpUrl(project.project_url);
    if(file&&!/\.(png|jpe?g|webp|gif)(\?.*)?$/i.test(file)){const a=make("a","project-detail-files","Open project files");a.href=file;a.target="_blank";a.rel="noopener noreferrer";detailContent.append(a);}
    if(detailDialog.showModal)detailDialog.showModal();else detailDialog.setAttribute("open","");
  }
  detailDialog.addEventListener("click",event=>{if(event.target===detailDialog)detailDialog.close();});

  async function renderProjects() {
    let result = await client.from("projects")
      .select("id,title,category,project_status,location,contract_value,description,project_url,image_url,is_featured,created_at")
      .eq("is_published", true)
      .order("is_featured", { ascending: false })
      .order("created_at", { ascending: false });
    // Gracefully support databases where the optional featured-column migration
    // has not yet been applied.
    if (result.error && /is_featured|column/i.test(result.error.message)) {
      result = await client.from("projects")
        .select("id,title,category,project_status,location,contract_value,description,project_url,image_url,created_at")
        .eq("is_published", true)
        .order("created_at", { ascending: false });
      if (result.data) result.data = result.data.map(project => ({...project,is_featured:false}));
    }
    const { data, error } = result;
    if (error) {
      console.warn("Could not load published portfolio projects:", error.message);
      if (status) status.textContent = "Projects are temporarily unavailable.";
      return;
    }
    container.querySelectorAll(".database-project").forEach(el=>el.remove());
    cards=[];
    const categories=[...new Set((data||[]).map(p=>p.category).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
    if(categoryFilter){
      categoryFilter.querySelectorAll("option:not(:first-child)").forEach(o=>o.remove());
      categories.forEach(category=>categoryFilter.append(new Option(category,category)));
    }
    const showcase=document.getElementById("featured-project-showcase");
    if(showcase){
      showcase.replaceChildren();
      const showcaseProject=(data||[]).find(p=>p.is_featured)||(data||[])[0];
      if(showcaseProject){
        showcase.classList.add("has-project");
        const copy=make("div","featured-project-copy");
        copy.append(make("p","featured-project-kicker","SELECTED PROJECT · "+(showcaseProject.category||"ENGINEERING")));
        copy.append(make("h3","featured-project-title",showcaseProject.title||"Featured project"));
        if(showcaseProject.location)copy.append(make("p","featured-project-location","↗ "+showcaseProject.location));
        if(showcaseProject.description)copy.append(make("p","featured-project-description",showcaseProject.description));
        const cta=make("button","featured-project-cta","Explore case study ↗");cta.type="button";cta.addEventListener("click",()=>openDetails(showcaseProject));copy.append(cta);
        const visual=make("div","featured-project-visual");
        const showcaseUrl=safeHttpUrl(showcaseProject.image_url);
        if(showcaseUrl&&/\\.(png|jpe?g|webp|gif)(\\?.*)?$/i.test(showcaseUrl)){const im=make("img","featured-project-image");im.src=showcaseUrl;im.alt=showcaseProject.title||"Featured construction project";im.loading="lazy";visual.append(im);}
        else visual.append(make("div","featured-project-image-placeholder","ENGINEERING / PROJECT"));
        visual.append(make("span","featured-project-index","01 / PORTFOLIO"));
        showcase.append(copy,visual);
      }else showcase.classList.remove("has-project");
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
      const detailButton=make("button","project-detail-button","View Project Details");detailButton.type="button";detailButton.addEventListener("click",()=>openDetails(project));body.append(detailButton);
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