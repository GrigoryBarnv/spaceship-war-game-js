const navLinks = document.querySelectorAll(".nav-link");
const panels = document.querySelectorAll(".tab-panel");

navLinks.forEach((btn) => {
  btn.addEventListener("click", () => {
    const target = btn.getAttribute("data-tab");

    navLinks.forEach((b) => b.classList.remove("active"));
    panels.forEach((panel) => panel.classList.remove("active"));

    btn.classList.add("active");
    const panel = document.getElementById(target);
    if (panel) panel.classList.add("active");
  });
});

const yearSpan = document.getElementById("year");
if (yearSpan) {
  yearSpan.textContent = new Date().getFullYear().toString();
}

