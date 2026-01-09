document.addEventListener("DOMContentLoaded", () => {
  updateHeaderCounts();
});

function updateHeaderCounts() {
  const cartCountEl = document.getElementById("cartCount");
  const wishlistCountEl = document.getElementById("wishlistCount");

  const cart = JSON.parse(localStorage.getItem("cart")) || [];
  const wishlist = JSON.parse(localStorage.getItem("wishlist")) || [];

  if (cartCountEl) {
    cartCountEl.textContent = cart.length;
    cartCountEl.style.display = cart.length > 0 ? "block" : "none";
  }

  if (wishlistCountEl) {
    wishlistCountEl.textContent = wishlist.length;
    wishlistCountEl.style.display = wishlist.length > 0 ? "block" : "none";
  }
}
