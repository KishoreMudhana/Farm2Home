/* ===========================================
   GLOBAL SEARCH BAR FUNCTIONALITY
   Works on ALL pages that contain:
   - .search-box input  (desktop search)
   - .mobile-search input (mobile search)
   - .product-card with <h3> product name
=========================================== */

document.addEventListener("DOMContentLoaded", () => {

  // Get all search inputs (desktop & mobile)
  const searchInputs = document.querySelectorAll(
    ".search-box input, .mobile-search input"
  );

  if (!searchInputs.length) return; // If page has no search bar, skip

  // Get product cards on the page
  const products = document.querySelectorAll(".product-card");

  // Attach search functionality
  searchInputs.forEach((input) => {
    input.addEventListener("input", () => {
      const searchText = input.value.trim().toLowerCase();

      products.forEach((product) => {
        const name = product.querySelector("h3")?.textContent.toLowerCase() || "";

        // Show matching products
        product.style.display = name.includes(searchText) ? "block" : "none";
      });
    });
  });
});
