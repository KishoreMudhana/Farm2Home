const ordersContainer = document.getElementById("ordersContainer");

function getStatusBadge(status) {
  if (status === "Cancelled")
    return `<span class="status cancelled">Cancelled</span>`;

  if (status === "Pending")
    return `<span class="status pending">Pending</span>`;

  return `<span class="status delivered">Delivered</span>`;
}

// 🔐 Logged-in user
const user = JSON.parse(localStorage.getItem("user"));

if (!user) {
  alert("Please login to view your orders");
  window.location.href = "login.html";
}

/* ===============================
   LOAD ORDERS FROM MYSQL ✅
================================ */
fetch(`http://127.0.0.1:5000/my-orders/${user.id}`)
  .then(res => res.json())
  .then(orders => {

    if (!orders.length) {
      ordersContainer.innerHTML = `
        <div class="empty-orders">
          <h3>No orders yet 😕</h3>
          <p>Start shopping fresh products from Farm2Home!</p>
        </div>
      `;
      return;
    }

    ordersContainer.innerHTML = "";

    orders.forEach(order => {

      let itemsHTML = "";

      order.items.forEach(item => {
        const image =
          item.image && item.image.trim() !== ""
            ? item.image
            : "/frontend/assests/default-product.png"; // 👈 fallback

        itemsHTML += `
          <div class="order-item">
            <img src="${image}" onerror="this.src='/frontend/assests/default-product.png'">
            <div>
              <h4>${item.name}</h4>
              <p>₹ ${item.price} × ${item.qty}</p>
            </div>
          </div>
        `;
      });

      ordersContainer.innerHTML += `
        <div class="order-card">

          <div class="order-top">
            <a href="orderDetails.html?id=${order.order_id}" class="order-id">
              Order ID: ${order.order_id}
            </a>
            
            ${getStatusBadge(order.status)}
          </div>

          <div class="order-date">
            Ordered on: ${new Date(order.created_at).toLocaleString()}
          </div>

          ${itemsHTML}

          <div class="order-total">
            Total Paid: ₹ ${order.total}
          </div>

          <div class="order-actions">
            ${
              order.status === "Pending"
                ? `<button class="cancel-btn" onclick="cancelOrder('${order.order_id}')">
                     Cancel Order
                   </button>`
                : ""
            }
          </div>
        </div>
      `;
    });
  })
  .catch(err => {
    console.error(err);
    ordersContainer.innerHTML = "<p>Failed to load orders</p>";
  });

/* ===============================
   REORDER
================================ */
function cancelOrder(orderId) {
  if (!confirm("Cancel this order?")) return;

  fetch(`http://127.0.0.1:5000/cancel-order/${orderId}`, {
    method: "PUT"
  })
    .then(res => res.json())
    .then(data => {
      if (!data.success) {
        alert("Cannot cancel order");
        return;
      }
      alert("Order cancelled successfully");
      location.reload();
    })
    .catch(() => alert("Server error"));
}
