document.addEventListener("DOMContentLoaded", function () {
  const cartDiv = document.getElementById("cartItems");
  const totalEl = document.getElementById("total");

  let cart = JSON.parse(localStorage.getItem("cart")) || [];
  let total = 0;

  if (!cartDiv) return;

  if (cart.length === 0) {
    cartDiv.innerHTML = `
      <div class="empty-cart">
        <p>Your cart is empty 🛒</p>
        <button class="shop-btn" onclick="goToShop()">Shop Now</button>
      </div>
    `;
    if (totalEl) totalEl.innerText = "";
    return;
  }

  cartDiv.innerHTML = "";
  cart.forEach((item, index) => {

    // ⭐ Ensure price is always a number
    item.price = parseInt(String(item.price).match(/\d+/)?.[0] || item.price);

    total += item.price * item.qty;

    cartDiv.innerHTML += `
  <div class="cart-item">
    <img src="${item.image}">
    <div class="cart-details">
      <h4>${item.name}</h4>

      <!-- ⭐ FIXED PRICE -->
      <p class="price">₹ ${parseInt(item.price)} × ${item.qty}</p>

      <!-- QUANTITY -->
      <div class="qty-container">
        <button class="qty-btn" onclick="changeQty(${index}, -1)">−</button>
        <span class="qty-number">${item.qty}</span>
        <button class="qty-btn" onclick="changeQty(${index}, 1)">+</button>
      </div>
      
      <!-- ACTIONS -->
      <div class="cart-actions">
        <button class="buy-now-btn" onclick="buyNow(${index})">Buy Now</button>
        <button class="remove-btn" onclick="removeItem(${index})">Remove</button>
      </div>
      </div>
    </div>
  </div>
`;
  });

  if (totalEl) {
    totalEl.innerText = "Total: ₹ " + total;
  }
});

function removeItem(index) {
  let cart = JSON.parse(localStorage.getItem("cart")) || [];
  cart.splice(index, 1);
  localStorage.setItem("cart", JSON.stringify(cart));

  if (typeof updateHeaderCounts === "function") {
    updateHeaderCounts();
  }

  location.reload();
}

function changeQty(index, value) {
  let cart = JSON.parse(localStorage.getItem("cart")) || [];

  cart[index].qty += value;

  if (cart[index].qty < 1) {
    cart[index].qty = 1;
  }

  localStorage.setItem("cart", JSON.stringify(cart));
  location.reload();
}

function buyNow(index) {
  const cart = JSON.parse(localStorage.getItem("cart")) || [];
  const item = cart[index];

  if (!item) return;

  // ⭐ FIX: extract ONLY numeric price
  const parsedPrice = parseInt(String(item.price).match(/\d+/)?.[0] || 0);
  item.price = parsedPrice;

  localStorage.setItem("singleCheckout", JSON.stringify(item));

  window.location.href = "checkout.html";
}

function goToShop() {
  window.location.href = "userhome.html";
}

// ⭐ FIX: Proceed to checkout must use full cart
const checkoutbtn = document.getElementById('checkout-btn');
checkoutbtn.addEventListener('click', function () {
  localStorage.removeItem("singleCheckout");  // IMPORTANT FIX
  window.location.href = "checkout.html";
});
