// Footer year
document.getElementById("year").textContent = new Date().getFullYear();

// Nav: background on scroll + light text over dark sections
const nav = document.getElementById("nav");
const darkSections = document.querySelectorAll(".track--game, .contact");
function updateNav() {
  nav.classList.toggle("scrolled", window.scrollY > 40);
  const y = nav.offsetHeight / 2;
  const overDark = [...darkSections].some((s) => {
    const r = s.getBoundingClientRect();
    return r.top <= y && r.bottom >= y;
  });
  nav.classList.toggle("on-dark", overDark);
}
window.addEventListener("scroll", updateNav, { passive: true });
updateNav();

// Mobile menu
const toggle = document.getElementById("navToggle");
const links = document.getElementById("navLinks");
toggle.addEventListener("click", () => {
  toggle.classList.toggle("open");
  links.classList.toggle("open");
});
links.querySelectorAll("a").forEach((a) =>
  a.addEventListener("click", () => {
    toggle.classList.remove("open");
    links.classList.remove("open");
  })
);

// Menu resume: buka/tutup bila klik, tutup bila klik di luar
const resumeBox = document.querySelector(".nav__resume");
if (resumeBox) {
  const btn = resumeBox.querySelector(".nav__resume-btn");
  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    const open = resumeBox.classList.toggle("open");
    btn.setAttribute("aria-expanded", open);
  });
  document.addEventListener("click", (e) => {
    if (!resumeBox.contains(e.target)) {
      resumeBox.classList.remove("open");
      btn.setAttribute("aria-expanded", "false");
    }
  });
}

// Active nav link
const navMap = {};
links.querySelectorAll("a[href^='#']").forEach((a) => (navMap[a.getAttribute("href").slice(1)] = a));
const sectionObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting && navMap[e.target.id]) {
        Object.values(navMap).forEach((a) => a.classList.remove("active"));
        navMap[e.target.id].classList.add("active");
      }
    });
  },
  { rootMargin: "-45% 0px -50% 0px" }
);
["about", "game", "software", "ux", "hobby", "contact"].forEach((id) => sectionObserver.observe(document.getElementById(id)));

// Scroll reveal
const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add("in");
        revealObserver.unobserve(e.target);
      }
    });
  },
  { threshold: 0.12 }
);
document.querySelectorAll(".reveal").forEach((el) => revealObserver.observe(el));

// Lightbox untuk tangkapan skrin projek dan lukisan hobi
const lightbox = document.getElementById("lightbox");
const lbImg = lightbox.querySelector("img");
document.querySelectorAll(".project__gallery img, .hobby__gallery img").forEach((img) =>
  img.addEventListener("click", () => {
    lbImg.src = img.src;
    lbImg.alt = img.alt;
    lightbox.classList.add("open");
  })
);
const closeLightbox = () => lightbox.classList.remove("open");
lightbox.addEventListener("click", (e) => { if (e.target !== lbImg) closeLightbox(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeLightbox(); });
