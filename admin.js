(() => {
  const config = window.SUPABASE_CONFIG || {};
  const BUCKET = "portfolio-project-images";
  const status = (id, message, type = "") => {
    const el = document.getElementById(id);
    if (el) { el.textContent = message; el.className = "status " + type; }
  };
  const loginPanel = document.getElementById("login-panel");
  const dashboard = document.getElementById("dashboard");
  const loginForm = document.getElementById("login-form");
  const projectForm = document.getElementById("project-form");
  if (!window.supabase || !config.url || !config.anonKey ||
      config.url.includes("YOUR_PROJECT") || config.anonKey.includes("YOUR_SUPABASE")) {
    status("login-status", "Admin setup required: configure supabase-config.js and apply supabase/schema.sql.", "error");
    return;
  }

  const client = window.supabase.createClient(config.url, config.anonKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });
  let projects = [];

  function showSignedIn(signedIn) {
    loginPanel.classList.toggle("hidden", signedIn);
    dashboard.classList.toggle("hidden", !signedIn);
  }
  function isAdmin(user) { return user?.app_metadata?.role === "admin"; }

  async function requireAdmin(session) {
    if (!session?.user) { showSignedIn(false); return false; }
    if (!isAdmin(session.user)) {
      await client.auth.signOut();
      showSignedIn(false);
      status("login-status", "This account is not authorized as an administrator.", "error");
      return false;
    }
    showSignedIn(true);
    await Promise.all([loadProjects(), loadAnalytics()]);
    return true;
  }

  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = loginForm.querySelector('button[type="submit"]');
    button.disabled = true;
    status("login-status", "Signing in…");
    const { data, error } = await client.auth.signInWithPassword({
      email: document.getElementById("email").value.trim(),
      password: document.getElementById("password").value
    });
    button.disabled = false;
    if (error) { status("login-status", error.message, "error"); return; }
    await requireAdmin(data.session);
  });

  document.getElementById("signout").addEventListener("click", async () => {
    await client.auth.signOut();
    showSignedIn(false);
  });

  async function loadProjects() {
    const list = document.getElementById("project-list");
    list.textContent = "Loading projects…";
    const { data, error } = await client.from("projects")
      .select("id,title,category,project_status,location,contract_value,description,project_url,image_url,gallery_images,is_published,is_featured,created_at")
      .order("created_at", { ascending: false });
    if (error) { list.textContent = "Could not load projects: " + error.message; return; }
    projects = data || [];
    list.replaceChildren();
    if (!projects.length) {
      const empty = document.createElement("p");
      empty.className = "muted";
      empty.textContent = "No projects yet. Add your first project above.";
      list.append(empty);
      return;
    }
    projects.forEach((project) => {
      const item = document.createElement("article");
      item.className = "project-item";
      if (project.image_url) {
        const image = document.createElement("img");
        image.className = "admin-thumb";
        image.src = project.image_url;
        image.alt = "";
        image.loading = "lazy";
        item.append(image);
      }
      const details = document.createElement("div");
      details.className = "project-item-details";
      const heading = document.createElement("h3");
      heading.textContent = project.title;
      const meta = document.createElement("p");
      meta.textContent = [project.category, project.project_status, project.location].filter(Boolean).join(" · ");
      const visibility = document.createElement("span");
      visibility.className = project.is_published ? "visibility published" : "visibility draft";
      visibility.textContent = (project.is_published ? "Published" : "Draft") + (project.is_featured ? " · Featured" : "");
      const description = document.createElement("p");
      description.textContent = project.description || "";
      details.append(heading, meta, visibility, description);
      const actions = document.createElement("div");
      actions.className = "item-actions";
      const edit = document.createElement("button");
      edit.className = "secondary";
      edit.textContent = "Edit";
      edit.addEventListener("click", () => editProject(project.id));
      const toggle = document.createElement("button");
      toggle.className = "secondary";
      toggle.textContent = project.is_published ? "Unpublish" : "Publish";
      toggle.addEventListener("click", () => setPublished(project.id, !project.is_published));
      const remove = document.createElement("button");
      remove.className = "danger";
      remove.textContent = "Delete";
      remove.addEventListener("click", () => deleteProject(project.id));
      actions.append(edit, toggle, remove);
      item.append(details, actions);
      list.append(item);
    });
  }


  async function loadAnalytics() {
    const totalEl=document.getElementById("analytics-total"),todayEl=document.getElementById("analytics-today"),monthEl=document.getElementById("analytics-month"),clicksEl=document.getElementById("analytics-clicks"),recent=document.getElementById("analytics-recent"),refresh=document.getElementById("analytics-refresh");
    if(!recent)return;
    if(refresh)refresh.disabled=true;
    recent.textContent="Loading analytics…";
    const {data,error}=await client.from("portfolio_analytics_events").select("event_name,details,created_at").order("created_at",{ascending:false}).limit(1000);
    if(refresh)refresh.disabled=false;
    if(error){recent.textContent="Analytics unavailable: "+error.message+" — ensure the analytics SQL and admin read policy are applied.";return;}
    const rows=data||[],now=new Date(),todayKey=now.toLocaleDateString();
    const keyDate=d=>{const x=new Date(d);return x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0")};
    const today=keyDate(now);
    const dayRows=rows.filter(r=>keyDate(r.created_at)===today);
    const monthCutoff=new Date(now);monthCutoff.setDate(now.getDate()-30);
    const monthRows=rows.filter(r=>new Date(r.created_at)>=monthCutoff);
    const visits=rows.filter(r=>r.event_name==="page_view"),todayVisits=dayRows.filter(r=>r.event_name==="page_view"),monthVisits=monthRows.filter(r=>r.event_name==="page_view"),interactions=rows.filter(r=>r.event_name==="project_interaction");
    if(totalEl)totalEl.textContent=visits.length+(rows.length===1000?"+":"");
    if(todayEl)todayEl.textContent=todayVisits.length;
    if(monthEl)monthEl.textContent=monthVisits.length;
    if(clicksEl)clicksEl.textContent=interactions.length;
    const uniqueEl=document.getElementById("analytics-unique");
    if(uniqueEl)uniqueEl.textContent="Estimated unique visitors (30 days): "+new Set(monthVisits.map(r=>r.details?.visitor_id).filter(Boolean)).size+" tracked IDs. Existing events without visitor IDs aren't included.";
    const chart=document.getElementById("analytics-chart");
    if(chart){
      chart.replaceChildren();
      const dayKeys=[];for(let i=13;i>=0;i--){const d=new Date(now);d.setDate(now.getDate()-i);dayKeys.push(keyDate(d));}
      const counts=dayKeys.map(k=>monthVisits.filter(r=>keyDate(r.created_at)===k&&r.event_name==="page_view").length);
      const max=Math.max(1,...counts);
      dayKeys.forEach((k,i)=>{const col=document.createElement("div");col.className="analytics-bar-col";const bar=document.createElement("div");bar.className="analytics-bar";bar.style.height=Math.max(4,counts[i]/max*100)+"%";bar.title=counts[i]+" page views";bar.setAttribute("role","img");bar.setAttribute("aria-label",k+": "+counts[i]+" page views");const val=document.createElement("span");val.textContent=counts[i];const lab=document.createElement("small");lab.textContent=k.slice(5);col.append(val,bar,lab);chart.append(col);});
    }
    recent.replaceChildren();
    if(!rows.length){recent.textContent="No recorded events yet. Visit the public portfolio after deploying analytics to create a test event.";return;}
    rows.slice(0,12).forEach(row=>{
      const item=document.createElement("div");item.className="analytics-event";
      const label=document.createElement("strong");label.textContent=row.event_name==="page_view"?"Page visit":"Project interaction";
      const detail=document.createElement("span");detail.textContent=String(row.details?.action||row.details?.path||"Portfolio event");
      const time=document.createElement("time");time.dateTime=row.created_at;time.textContent=new Date(row.created_at).toLocaleString();
      item.append(label,detail,time);recent.append(item);
    });
  }
  document.getElementById("analytics-refresh")?.addEventListener("click",loadAnalytics);

  async function uploadImage(file) {
    if (!file) return document.getElementById("existing-image-url").value || null;
    const allowed = ["image/jpeg", "image/png", "image/webp"];
    if (!allowed.includes(file.type)) throw new Error("Choose a JPG, PNG, or WebP image.");
    if (file.size > 5 * 1024 * 1024) throw new Error("Image must be 5 MB or smaller.");
    const extension = file.type === "image/jpeg" ? "jpg" : file.type.split("/")[1];
    const path = "projects/" + crypto.randomUUID() + "." + extension;
    const { error } = await client.storage.from(BUCKET).upload(path, file, {
      cacheControl: "31536000", contentType: file.type, upsert: false
    });
    if (error) throw error;
    return client.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
  }

  function resetEditor() {
    projectForm.reset();
    document.getElementById("project-id").value = "";
    document.getElementById("existing-image-url").value = "";\n    document.getElementById("existing-gallery-urls").value = "";\n    document.getElementById("project-gallery").value = "";
    document.getElementById("editor-title").textContent = "Add a project";
    document.getElementById("cancel-edit").classList.add("hidden");
    document.getElementById("image-help").textContent = "Choose a clear project photo. Images are uploaded to the public portfolio image bucket.";
  }

  function editProject(id) {
    const project = projects.find((item) => item.id === id);
    if (!project) return;
    document.getElementById("project-id").value = project.id;
    document.getElementById("existing-image-url").value = project.image_url || "";\n    document.getElementById("existing-gallery-urls").value = JSON.stringify(project.gallery_images || []);\n    document.getElementById("project-gallery").value = "";
    document.getElementById("title").value = project.title || "";
    document.getElementById("category").value = project.category || "Other";
    document.getElementById("project-status-select").value = project.project_status || "Completed";
    document.getElementById("location").value = project.location || "";
    document.getElementById("contract-value").value = project.contract_value || "";
    document.getElementById("description").value = project.description || "";
    document.getElementById("project-url").value = project.project_url || "";
    document.getElementById("is-published").checked = !!project.is_published;
    document.getElementById("is-featured").checked = !!project.is_featured;
    document.getElementById("image-help").textContent = project.image_url ? "Current image retained unless you choose a replacement." : "No cover image uploaded yet.";
    document.getElementById("editor-title").textContent = "Edit project";
    document.getElementById("cancel-edit").classList.remove("hidden");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  projectForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = document.getElementById("save-project");
    button.disabled = true;
    status("project-status", "Saving project…");
    try {
      const id = document.getElementById("project-id").value;
      const imageFile = document.getElementById("project-image").files[0];
      const imageUrl = await uploadImage(imageFile);\n      const galleryFiles = Array.from(document.getElementById("project-gallery").files || []);\n      const retainedGallery = JSON.parse(document.getElementById("existing-gallery-urls").value || "[]");\n      const uploadedGallery = await Promise.all(galleryFiles.map(uploadImage));\n      const galleryImages = [...retainedGallery, ...uploadedGallery].filter(Boolean).filter((url,index,arr)=>arr.indexOf(url)===index);
      const payload = {
        title: document.getElementById("title").value.trim(),
        category: document.getElementById("category").value,
        project_status: document.getElementById("project-status-select").value,
        location: document.getElementById("location").value.trim() || null,
        contract_value: document.getElementById("contract-value").value.trim() || null,
        description: document.getElementById("description").value.trim() || null,
        project_url: document.getElementById("project-url").value.trim() || null,
        image_url: imageUrl,
        is_published: document.getElementById("is-published").checked,
        is_featured: document.getElementById("is-featured").checked,
        gallery_images: galleryImages
      };
      const result = id
        ? await client.from("projects").update(payload).eq("id", id)
        : await client.from("projects").insert(payload);
      if (result.error) throw result.error;
      status("project-status", payload.is_published ? "Project saved and published." : "Project saved as a draft.", "success");
      resetEditor();
      await loadProjects();
    } catch (error) {
      status("project-status", error.message || "Could not save the project.", "error");
    } finally {
      button.disabled = false;
    }
  });

  async function setPublished(id, published) {
    const { error } = await client.from("projects").update({ is_published: published }).eq("id", id);
    if (error) { status("project-status", error.message, "error"); return; }
    status("project-status", published ? "Project published." : "Project unpublished.", "success");
    await loadProjects();
  }

  async function deleteProject(id) {
    if (!window.confirm("Delete this project record? This cannot be undone.")) return;
    const { error } = await client.from("projects").delete().eq("id", id);
    if (error) { status("project-status", error.message, "error"); return; }
    status("project-status", "Project deleted.", "success");
    await loadProjects();
  }

  document.getElementById("cancel-edit").addEventListener("click", resetEditor);
  document.getElementById("refresh").addEventListener("click", loadProjects);
  client.auth.onAuthStateChange((event, session) => {
    if (!session) { showSignedIn(false); return; }
    if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED") {
      // Run outside the auth callback to avoid blocking Supabase's auth lock.
      setTimeout(() => { requireAdmin(session); }, 0);
    }
  });
  client.auth.getSession().then(({ data }) => requireAdmin(data.session));
})();