let editingAddressId = null;

/*************************
  USER CHECK
*************************/
const user = JSON.parse(localStorage.getItem("user"));
if (!user) {
  alert("Please login first");
  window.location.href = "login.html";
}

/*************************
  ADDRESS SELECTION
*************************/
let selectedAddress = null;
const addressListDiv = document.getElementById("addressList");

fetch(`http://127.0.0.1:5000/addresses/${user.id}`)
  .then(res => res.json())
  .then(addresses => {

    addressListDiv.innerHTML = "";

    if (!addresses.length) {
      addressListDiv.innerHTML = `
        <p style="color:red;">No delivery address found.</p>
        <button onclick="goToProfile()">Add Address in Profile</button>
      `;
      return;
    }

    addresses.forEach((addr, index) => {

      const div = document.createElement("div");
      div.className = "address-card";

      div.innerHTML = `
        <label class="address-label">
          <input type="radio" name="addressSelect" ${index === 0 ? "checked" : ""}>
          <div class="address-info">
            <strong>${addr.full_name}</strong><br>
            ${addr.address}, ${addr.city}<br>
            ${addr.state} - ${addr.pincode}<br>
            📞 ${addr.phone}
            <div style="margin-top:6px;">
              <button type="button" class="edit-btn" onclick="goToProfile()">✏️ Edit</button>
            </div>
          </div>
        </label>
      `;

      const radio = div.querySelector("input");

      if (index === 0) selectedAddress = addr;

      radio.addEventListener("change", () => {
        selectedAddress = addr;
      });

      div.addEventListener("click", () => {
        radio.checked = true;
        selectedAddress = addr;
      });

      addressListDiv.appendChild(div);
    });
});

/*************************
  ORDER SUMMARY
*************************/
const orderItemsDiv = document.getElementById("orderItems");
const totalDiv = document.getElementById("grandTotal");

let items = [];

const single = JSON.parse(localStorage.getItem("singleCheckout"));
const cart = JSON.parse(localStorage.getItem("cart")) || [];

// If Buy Now → show ONLY THAT ITEM
if (single) {
  items = [single];
}
// If NO Buy Now → show FULL CART
else if (cart.length > 0) {
  items = cart;
}
// If nothing → empty
else {
  items = [];
}

let productAmount = 0;
orderItemsDiv.innerHTML = "";

items.forEach(item => {
  productAmount += item.price * item.qty;
  orderItemsDiv.innerHTML += `
    <div class="order-item">
      <img src="${item.image}">
      <div>
        <h4>${item.name}</h4>
        <p>₹ ${item.price} × ${item.qty}</p>
      </div>
    </div>
  `;
});

/*************************
  PRICING
*************************/
/*************************
  ADMIN PRICING FROM BACKEND
*************************/

fetch("http://127.0.0.1:5000/admin/settings")
  .then(res => res.json())
  .then(settings => {

      const deliveryCharge = Number(settings.delivery_charge);
      const discount = Number(settings.discount);

      const total = (productAmount + deliveryCharge) - discount;

      document.getElementById("productAmount").innerText = "₹ " + productAmount;
      document.getElementById("deliveryCharge").innerText = "₹ " + deliveryCharge;
      document.getElementById("discount").innerText = "- ₹ " + discount;
      totalDiv.innerText = "₹ " + total;
  });



/*************************
  PAYMENT MODE LOGIC ✅
*************************/
const codRadio = document.getElementById("cod");
const upiRadio = document.getElementById("upi");
const cardRadio = document.getElementById("card");

const upiBox = document.querySelector(".upi-box");
const cardBox = document.querySelector(".card-box");

let upiVerified = false;

// DEFAULT
upiBox.style.display = "none";
cardBox.style.display = "none";

codRadio.addEventListener("change", () => {
  upiBox.style.display = "none";
  cardBox.style.display = "none";
});

upiRadio.addEventListener("change", () => {
  upiBox.style.display = "block";
  cardBox.style.display = "none";
});

cardRadio.addEventListener("change", () => {
  cardBox.style.display = "block";
  upiBox.style.display = "none";
});

/*************************
  VERIFY UPI
*************************/
function verifyUPI() {
  const upiId = document.getElementById("upiId").value.trim();
  const status = document.getElementById("upiStatus");

  if (!upiId || !upiId.includes("@")) {
    status.innerText = "Invalid UPI ID ❌";
    status.style.color = "red";
    upiVerified = false;
    return;
  }

  status.innerText = "UPI Verified ✔";
  status.style.color = "green";
  upiVerified = true;
}

/*************************
  PLACE ORDER
*************************/
function placeOrder() {

  if (!selectedAddress) {
    alert("Please select a delivery address");
    return;
  }

  let paymentMode = "";
  if (codRadio.checked) paymentMode = "Cash on Delivery";
  if (upiRadio.checked) paymentMode = "UPI";
  if (cardRadio.checked) paymentMode = "Card";

  if (!paymentMode) {
    alert("Please select a payment mode");
    return;
  }

  const orderData = {
    order_id: `ORD-${Date.now()}`,
    user_id: user.id,
    address: selectedAddress,
    items: items,
    total: total,
    payment_mode: paymentMode
  };

  // ✅ SEND TO BACKEND (MYSQL)
  fetch("http://127.0.0.1:5000/place-order", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(orderData)
  })
    .then(res => res.json())
    .then(data => {
      if (!data.success) {
        alert("Order failed");
        return;
      }

      alert("🎉 Order placed successfully!");

      localStorage.removeItem("cart");
      localStorage.removeItem("singleCheckout");

      window.location.href = "myorders.html";
    })
    .catch(err => {
      console.error(err);
      alert("Server error");
    });
}


function goToProfile() {
  localStorage.setItem("returnTo", "checkout");
  window.location.href = "userProfile.html";
}
