/* ======= Utilities ======= */
const $  = (sel, root=document) => root.querySelector(sel);
const $$ = (sel, root=document) => [...root.querySelectorAll(sel)];

const storage = {
  get(key, fallback){
    try{ return JSON.parse(localStorage.getItem(key)) ?? fallback; }
    catch{ return fallback; }
  },
  set(key, value){ localStorage.setItem(key, JSON.stringify(value)); }
};

/* ======= Theme Toggle ======= */
const themeToggle = $("#themeToggle");
const savedTheme = localStorage.getItem("theme");
if(savedTheme) document.documentElement.setAttribute("data-theme", savedTheme);
themeToggle?.addEventListener("click", () => {
  const cur = document.documentElement.getAttribute("data-theme") || "light";
  const next = cur === "light" ? "dark" : "light";
  document.documentElement.setAttribute("data-theme", next);
  localStorage.setItem("theme", next);
});

/* ======= Navbar: Mobile Toggle + Close on link click + Shadow on scroll ======= */
const navToggle = $(".nav-toggle");
const navMenu   = $("#nav-menu");
navToggle?.addEventListener("click", () => {
  const expanded = navToggle.getAttribute("aria-expanded") === "true";
  navToggle.setAttribute("aria-expanded", String(!expanded));
  navMenu.classList.toggle("show");
});
$$(".nav-link").forEach(a => a.addEventListener("click", () => {
  navMenu.classList.remove("show");
  navToggle.setAttribute("aria-expanded", "false");
}));

// Add subtle shadow to header on scroll
const siteHeader = $(".site-header");
const headerObserver = new IntersectionObserver(
  ([entry]) => {
    if(!entry.isIntersecting){
      siteHeader.style.boxShadow = "0 10px 25px rgba(0,0,0,.18)";
      siteHeader.style.background = "linear-gradient(180deg, rgba(0,0,0,.24), rgba(0,0,0,0))";
    } else {
      siteHeader.style.boxShadow = "none";
      siteHeader.style.background = "linear-gradient(180deg, rgba(0,0,0,.20), rgba(0,0,0,0))";
    }
  },
  { rootMargin: "-60px 0px 0px 0px", threshold: 0 }
);
headerObserver.observe($(".header-spacer"));

/* ======= Footer year ======= */
$("#year").textContent = new Date().getFullYear();

/* ======= Contact Form Validation ======= */
const contactForm = $("#contactForm");
const nameInput = $("#name");
const emailInput = $("#email");
const messageInput = $("#message");
const nameError = $("#nameError");
const emailError = $("#emailError");
const messageError = $("#messageError");
const formStatus = $("#formStatus");

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;

function validateName(){
  if(nameInput.value.trim().length < 2){ nameError.textContent = "Please enter at least 2 characters."; return false; }
  nameError.textContent = ""; return true;
}
function validateEmail(){
  if(!emailRegex.test(emailInput.value.trim())){ emailError.textContent = "Please enter a valid email address."; return false; }
  emailError.textContent = ""; return true;
}
function validateMessage(){
  if(messageInput.value.trim().length < 10){ messageError.textContent = "Message should be at least 10 characters."; return false; }
  messageError.textContent = ""; return true;
}

[nameInput, emailInput, messageInput].forEach(el => {
  el.addEventListener("input", () => {
    formStatus.textContent = "";
    if(el === nameInput) validateName();
    if(el === emailInput) validateEmail();
    if(el === messageInput) validateMessage();
  });
});

contactForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const ok = [validateName(), validateEmail(), validateMessage()].every(Boolean);
  if(!ok){ formStatus.textContent = "Please fix the errors above."; return; }

  // Simulated success
  formStatus.textContent = "✅ Message sent! (demo)";
  contactForm.reset();
});

/* ======= To‑Do List (localStorage) ======= */
const TODOS_KEY = "apx_todos_v1";
let todos = storage.get(TODOS_KEY, []); // { id, title, done }

const todoInput = $("#todoInput");
const addTodoBtn = $("#addTodo");
const todoList = $("#todoList");
const clearCompletedBtn = $("#clearCompleted");
const filterChips = $$(".chip[data-filter]");

function saveTodos(){ storage.set(TODOS_KEY, todos); updateStats(); }
function updateStats(){
  $("#statTasks").textContent = todos.length;
}

function renderTodos(filter = currentFilter){
  todoList.innerHTML = "";
  const items = todos.filter(t => {
    if(filter === "active") return !t.done;
    if(filter === "completed") return t.done;
    return true;
  });

  items.forEach(t => {
    const li = document.createElement("li");
    li.className = "todo-item" + (t.done ? " completed" : "");
    li.dataset.id = t.id;

    const cb = document.createElement("input");
    cb.type = "checkbox"; cb.checked = t.done; cb.ariaLabel = "Mark complete";
    cb.addEventListener("change", () => {
      t.done = cb.checked; li.classList.toggle("completed", t.done);
      saveTodos(); renderTodos();
    });

    const title = document.createElement("div");
    title.className = "title";
    title.textContent = t.title;
    title.title = "Click to edit";
    title.setAttribute("tabindex","0");
    title.addEventListener("dblclick", () => {
      title.setAttribute("contenteditable", "true");
      title.focus();
      const sel = window.getSelection(); const r = document.createRange();
      r.selectNodeContents(title); sel.removeAllRanges(); sel.addRange(r);
    });
    title.addEventListener("blur", () => {
      title.removeAttribute("contenteditable");
      const newText = title.textContent.trim();
      if(newText){ t.title = newText; saveTodos(); }
      else { // if emptied, delete
        todos = todos.filter(x => x.id !== t.id); saveTodos(); renderTodos();
      }
    });
    title.addEventListener("keydown",(ev)=>{
      if(ev.key === "Enter"){ ev.preventDefault(); title.blur(); }
      if(ev.key === "Escape"){ ev.preventDefault(); title.textContent = t.title; title.blur(); }
    });

    const actions = document.createElement("div");
    const del = document.createElement("button");
    del.className = "icon-btn"; del.innerText = "🗑";
    del.title = "Delete";
    del.addEventListener("click", () => { todos = todos.filter(x => x.id !== t.id); saveTodos(); renderTodos(); });

    actions.appendChild(del);
    li.append(cb, title, actions);
    todoList.appendChild(li);
  });
}

addTodoBtn.addEventListener("click", () => {
  const text = todoInput.value.trim();
  if(!text) return;
  todos.unshift({ id: crypto.randomUUID(), title: text, done: false });
  todoInput.value = ""; saveTodos(); renderTodos();
});
todoInput.addEventListener("keydown",(e)=>{ if(e.key==="Enter"){ e.preventDefault(); addTodoBtn.click(); }});
clearCompletedBtn.addEventListener("click", () => {
  todos = todos.filter(t => !t.done); saveTodos(); renderTodos();
});

let currentFilter = "all";
filterChips.forEach(chip => {
  chip.addEventListener("click", () => {
    filterChips.forEach(c => c.classList.remove("active"));
    chip.classList.add("active");
    currentFilter = chip.dataset.filter;
    renderTodos();
  });
});

renderTodos();

/* ======= Image Gallery (localStorage) ======= */
const GALLERY_KEY = "apx_gallery_v1";
let images = storage.get(GALLERY_KEY, []); // array of dataURLs
const imgInput = $("#imgInput");
const galleryGrid = $("#galleryGrid");
const clearGalleryBtn = $("#clearGallery");

function updateImageStats(){
  $("#statImages").textContent = images.length;
}

function saveImages(){
  storage.set(GALLERY_KEY, images);
  updateImageStats();
}

function renderGallery(){
  galleryGrid.innerHTML = "";
  images.forEach((src, idx) => {
    const card = document.createElement("div"); card.className = "card";
    const img = document.createElement("img"); img.src = src; img.alt = `Gallery image ${idx+1}`;
    const actions = document.createElement("div"); actions.className = "card-actions";
    const del = document.createElement("button"); del.className = "icon-btn"; del.textContent = "🗑";
    del.title = "Delete image";
    del.addEventListener("click", () => {
      images.splice(idx,1); saveImages(); renderGallery();
    });
    actions.appendChild(del);
    card.append(img, actions);
    galleryGrid.appendChild(card);
  });
}

imgInput.addEventListener("change", async (e) => {
  const files = [...e.target.files].slice(0, 30); // safety cap
  for(const file of files){
    if(!file.type.startsWith("image/")) continue;
    const dataUrl = await fileToDataUrl(file);
    images.unshift(dataUrl);
  }
  saveImages(); renderGallery();
  imgInput.value = ""; // reset
});

clearGalleryBtn.addEventListener("click", () => {
  if(confirm("Clear all images?")){ images = []; saveImages(); renderGallery(); }
});

function fileToDataUrl(file){
  return new Promise((res, rej)=>{
    const fr = new FileReader();
    fr.onload = () => res(fr.result);
    fr.onerror = rej;
    fr.readAsDataURL(file);
  });
}

// Initial render for gallery & stats
renderGallery();
updateImageStats();
updateStats();
