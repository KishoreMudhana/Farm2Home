const params = new URLSearchParams(window.location.search);
const orderId = params.get("id");

fetch(`http://127.0.0.1:5000/order/${orderId}`)
  .then(res => res.json())
  .then(order => {
    let itemsHTML = "";

    order.items.forEach(i => {
      itemsHTML += `
        <div>
          <img src="${i.image || '/frontend/assests/default-product.png'}">
          <b>${i.name}</b> — ₹${i.price} × ${i.qty}
        </div>
      `;
    });

    document.getElementById("orderDetails").innerHTML = `
      <p><b>Order ID:</b> ${order.order_id}</p>
      <p><b>Status:</b> ${order.status}</p>
      <p><b>Payment:</b> ${order.payment_mode}</p>
      <p><b>Total:</b> ₹${order.total}</p>
      <p><b>Ordered on:</b> ${new Date(order.created_at).toLocaleString()}</p>

      <h3>Items</h3>
      ${itemsHTML}
    `;
  });
