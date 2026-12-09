// Kesan interaktif: condong 3D, huruf tajuk, bar kemajuan skrol
const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// 1) Tajuk hero muncul huruf demi huruf
const title = document.querySelector(".hero__title");
if (title && !reduceMotion) {
  let i = 0;
  const split = (node) => {
    [...node.childNodes].forEach((n) => {
      if (n.nodeType === Node.TEXT_NODE) {
        const frag = document.createDocumentFragment();
        [...n.textContent].forEach((ch) => {
          if (ch.trim() === "") { frag.append(ch); return; }
          const s = document.createElement("span");
          s.className = "char";
          s.textContent = ch;
          s.style.animationDelay = `${0.25 + i++ * 0.045}s`;
          frag.append(s);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === Node.ELEMENT_NODE && n.tagName !== "BR") {
        split(n);
      }
    });
  };
  title.setAttribute("aria-label", title.textContent.replace(/\s+/g, " ").trim());
  split(title);
  title.classList.add("is-split");
}

// 2) Kad condong 3D mengikut kursor, dengan kilauan cahaya
if (canHover && !reduceMotion) {
  const MAX = 9; // darjah maksimum
  document.querySelectorAll(".tilt").forEach((el) => {
    const strength = parseFloat(el.dataset.tilt || "1");
    let raf = 0;
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        el.style.setProperty("--ry", `${(px - 0.5) * MAX * 2 * strength}deg`);
        el.style.setProperty("--rx", `${(0.5 - py) * MAX * 2 * strength}deg`);
        el.style.setProperty("--gx", `${px * 100}%`);
        el.style.setProperty("--gy", `${py * 100}%`);
      });
      el.classList.add("is-tilting");
    });
    el.addEventListener("pointerleave", () => {
      cancelAnimationFrame(raf);
      el.classList.remove("is-tilting");
      el.style.setProperty("--rx", "0deg");
      el.style.setProperty("--ry", "0deg");
    });
  });
}

// 3) Bar kemajuan skrol di bahagian atas
const bar = document.getElementById("progress");
if (bar) {
  const update = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`;
  };
  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  update();
}
