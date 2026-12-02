(() => {
  const config = window.SUPABASE_CONFIG || {};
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

  function isAdmin(user) {
    return user?.app_metadata?.role === "admin";
  }

  async function requireAdmin(session) {
    if (!session?.user) { showSignedIn(false); return false; }
    if (!isAdmin(session.user)) {
      await client.auth.signOut();
      showSignedIn(false);
      status("login-status", "This account is not authorized as an administrator.", "error");
      return false;
    }
    showSignedIn(true);
    await loadProjects();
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
      .select("id,title,location,contract_value,description,project_url,created_at")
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
      const details = document.createElement("div");
      const heading = document.createElement("h3");
      heading.textContent = project.title;
      const location = document.createElement("p");
      location.textContent = project.location || "Location not specified";
      const description = document.createElement("p");
      description.textContent = project.description || "";
      details.append(heading, location, description);
      const actions = document.createElement("div");
      actions.className = "item-actions";
      const edit = document.createElement("button");
      edit.className = "secondary";
      edit.textContent = "Edit";
      edit.addEventListener("click", () => editProject(project.id));
      const remove = document.createElement("button");
      remove.className = "danger";
      remove.textContent = "Delete";
      remove.addEventListener("click", () => deleteProject(project.id));
      actions.append(edit, remove);
      item.append(details, actions);
      list.append(item);
    });
  }

  function resetEditor() {
    projectForm.reset();
    document.getElementById("project-id").value = "";
    document.getElementById("editor-title").textContent = "Add a project";
    document.getElementById("cancel-edit").classList.add("hidden");
  }

  function editProject(id) {
    const project = projects.find((item) => item.id === id);
    if (!project) return;
    document.getElementById("project-id").value = project.id;
    document.getElementById("title").value = project.title || "";
    document.getElementById("location").value = project.location || "";
    document.getElementById("contract-value").value = project.contract_value || "";
    document.getElementById("description").value = project.description || "";
    document.getElementById("project-url").value = project.project_url || "";
    document.getElementById("editor-title").textContent = "Edit project";
    document.getElementById("cancel-edit").classList.remove("hidden");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  projectForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    status("project-status", "Saving…");
    const id = document.getElementById("project-id").value;
    const payload = {
      title: document.getElementById("title").value.trim(),
      location: document.getElementById("location").value.trim() || null,
      contract_value: document.getElementById("contract-value").value.trim() || null,
      description: document.getElementById("description").value.trim() || null,
      project_url: document.getElementById("project-url").value.trim() || null
    };
    const result = id
      ? await client.from("projects").update(payload).eq("id", id)
      : await client.from("projects").insert(payload);
    if (result.error) { status("project-status", result.error.message, "error"); return; }
    status("project-status", "Project saved.", "success");
    resetEditor();
    await loadProjects();
  });

  async function deleteProject(id) {
    if (!window.confirm("Delete this project record? This cannot be undone.")) return;
    const { error } = await client.from("projects").delete().eq("id", id);
    if (error) { status("project-status", error.message, "error"); return; }
    status("project-status", "Project deleted.", "success");
    await loadProjects();
  }

  document.getElementById("cancel-edit").addEventListener("click", resetEditor);
  document.getElementById("refresh").addEventListener("click", loadProjects);

  client.auth.onAuthStateChange((_event, session) => {
    if (!session) showSignedIn(false);
  });
  client.auth.getSession().then(({ data }) => requireAdmin(data.session));
})();
