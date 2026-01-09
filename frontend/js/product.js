/*******************************
  SAFE PRICE EXTRACT
*******************************/
function extractPrice(text) {
  const match = text.match(/₹\s?(\d+)/);
  return match ? Number(match[1]) : 0;
}

/*******************************
  CART LOGIC
*******************************/
let cart = JSON.parse(localStorage.getItem("cart")) || [];

function updateCartCount() {
  const cartEl = document.getElementById("cartCount");
  if (cartEl) cartEl.innerText = cart.length;
}
updateCartCount();

/*******************************
  ADD TO CART (STATIC + ADMIN)
*******************************/
document.addEventListener("click", e => {
  if (!e.target.classList.contains("add-cart")) return;

  const card = e.target.closest(".product-card");
  if (!card) return;

  const name = card.querySelector("h3")?.innerText;
  const priceText = card.querySelector(".price")?.innerText || "0";
 const price = parseFloat(priceText.replace(/[^\d.]/g, ""));  // extract correct price

  const image = card.querySelector("img")?.getAttribute("src");

  if (!name || !price) return;

  cart.push({ name, price, image, qty: 1 });
  localStorage.setItem("cart", JSON.stringify(cart));
  updateCartCount();
  alert("Added to cart 🛒");
});

/*******************************
  BUY NOW (NO PRICE BUG)
*******************************/
document.addEventListener("click", e => {
  if (!e.target.classList.contains("buy-now")) return;

  const card = e.target.closest(".product-card");

  const name = card.querySelector("h3")?.innerText;
  const priceText = card.querySelector(".price")?.innerText || "";
  const price = extractPrice(priceText);
  const image = card.querySelector("img")?.src;

  localStorage.setItem("singleCheckout", JSON.stringify({ name, price, image, qty: 1 }));
  window.location.href = "checkout.html";
});

/*******************************
  WISHLIST
*******************************/
let wishlist = JSON.parse(localStorage.getItem("wishlist")) || [];

function updateWishlistCount() {
  const el = document.getElementById("wishlistCount");
  if (el) el.innerText = wishlist.length;
}
updateWishlistCount();

window.toggleWishlist = function (el) {
  const card = el.closest(".product-card");

  const name = card.querySelector("h3")?.innerText;
  const price = extractPrice(card.querySelector(".price")?.innerText || "");
  const image = card.querySelector("img")?.src;

  const index = wishlist.findIndex(item => item.name === name);

  if (index >= 0) {
    wishlist.splice(index, 1);
    el.classList.remove("active");
  } else {
    wishlist.push({ name, price, image });
    el.classList.add("active");
  }

  localStorage.setItem("wishlist", JSON.stringify(wishlist));
  updateWishlistCount();
};

/*******************************
  LOAD ADMIN PRODUCTS (NO DUPLICATE)
*******************************/
document.addEventListener("DOMContentLoaded", () => {
  const container = document.querySelector(".products-container");
  if (!container) return;

  // Detect category from page name
  const page = window.location.pathname.split("/").pop();

  const categoryMap = {
    "vegetable.html": "Vegetables",
    "fruits.html": "Fruits",
    "milk.html": "Milk & Dairy",
    "meat.html": "Meat",
    "masala.html": "Masalas",
    "village-special-snacks.html":"Village Special Snacks"
  };

  const category = categoryMap[page];
  if (!category) return;

  // Get existing items
  const existingNames = [...container.querySelectorAll("h3")].map(h => h.innerText.trim());

  // Fetch admin products
  fetch(`http://127.0.0.1:5000/customer/products/${category}`)
    .then(res => res.json())
    .then(products => {
      products.forEach(p => {
        if (existingNames.includes(p.name)) return; // prevent duplicates

        const imgSrc = p.image
          ? `http://127.0.0.1:5000/uploads/${p.image}`
          : "/frontend/assets/no-image.png";

        const card = document.createElement("div");
        card.className = "product-card admin-product";

        card.innerHTML = `
          <span class="wishlist" onclick="toggleWishlist(this)">❤</span>

          <div class="img-wrap">
            <img src="${imgSrc}" alt="${p.name}">
          </div>

          <h3>${p.name}</h3>
          <p class="price">₹ ${p.price}</p>

          <p class="delivery">⏱ Delivered Today</p>

          <div class="btn-row">
            <button class="add-cart">Add to Cart</button>
            <button class="buy-now">Buy Now</button>
          </div>
        `;

        container.appendChild(card);
      });
    })
    .catch(err => console.error("ADMIN PRODUCT LOAD ERROR:", err));
});
