document.addEventListener("DOMContentLoaded", function () {

  const hamburger = document.getElementById("hamburger");
  const mobileMenu = document.getElementById("mobileMenu");
  const overlay = document.getElementById("overlay");
  const closeMenu = document.getElementById("closeMenu");

  // If page does not have mobile menu, do nothing
  if (!hamburger || !mobileMenu || !overlay) return;
  /* OPEN MENU */
  hamburger.addEventListener("click", function () {
    mobileMenu.classList.add("active");
    overlay.classList.add("active");
  });

  /* CLOSE MENU */
  function closeAll() {
    mobileMenu.classList.remove("active");
    overlay.classList.remove("active");
  }

  /* CLOSE ON OUTSIDE CLICK */
  overlay.addEventListener("click", closeAll);

  /* CLOSE ICON */
  if (closeMenu) {
    closeMenu.addEventListener("click", closeAll);
  }

  /* PREVENT CLOSE WHEN CLICKING INSIDE MENU */
  mobileMenu.addEventListener("click", function (e) {
    e.stopPropagation();
  });

});
document.addEventListener("DOMContentLoaded", function () {

  const userIcon = document.getElementById("userIcon");

  if (!userIcon) return;

  // Toggle profile dropdown
  userIcon.addEventListener("click", function (e) {
    e.stopPropagation();
    userIcon.classList.toggle("active");
  });

  // Close dropdown when clicking outside
  document.addEventListener("click", function () {
    userIcon.classList.remove("active");
  });

});

/* ================= USERNAME DISPLAY ================= */

const usernameText = document.getElementById("usernameText");

// Example: username saved after login
// localStorage.setItem("username", "Kishore");

const username = localStorage.getItem("username");

if (username && usernameText) {
  usernameText.innerText = username;
}
