
let wishlist = JSON.parse(localStorage.getItem("wishlist")) || [];
const container = document.getElementById("wishlistItems");

if (wishlist.length === 0) {
  container.innerHTML = `
    <div class="empty-wishlist">
      <p>Your wishlist is empty ❤️</p>
      <button class="shop-btn" onclick="goToShop()">Shop Now</button>
    </div>
  `;
} else {
  wishlist.forEach((item, index) => {
    container.innerHTML += `
      <div class="cart-item">
        <img src="${item.image}">
        <div>
          <h4>${item.name}</h4>
          <p>₹ ${item.price}</p>

          <div class="wishlist-actions">
            <button class="move-btn" onclick="moveToCart(${index})">
              Move to Cart
            </button>
            <button class="remove-btn" onclick="removeItem(${index})">
              Remove
            </button>
          </div>
        </div>
      </div>
    `;
  });
}

function removeItem(index) {
  wishlist.splice(index, 1);
  localStorage.setItem("wishlist", JSON.stringify(wishlist));
  location.reload();
}

function moveToCart(index) {
  let cart = JSON.parse(localStorage.getItem("cart")) || [];
  const item = wishlist[index];

  const exists = cart.find(p => p.name === item.name);
  if (!exists) {
    cart.push({ ...item, qty: 1 });
    localStorage.setItem("cart", JSON.stringify(cart));
  }

  wishlist.splice(index, 1);
  localStorage.setItem("wishlist", JSON.stringify(wishlist));
  location.reload();
}

function goToShop() {
  window.location.href = "userhome.html"; 
  // 🔁 change path if needed
}
