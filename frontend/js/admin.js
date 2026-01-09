document.addEventListener("DOMContentLoaded", () => {
  loadDashboardStats();
  loadOrders();
  loadUsers();
  loadAdminCustomerProducts();
});

/* =========================
   DASHBOARD STATS
========================= */
function loadDashboardStats() {
  fetch("http://127.0.0.1:5000/admin/stats")
    .then(res => res.json())
    .then(data => {
     const el1 = document.getElementById("totalOrders");
     if (el1) {
      el1.innerText = data.totalOrders;
    }
    const el2 = document.getElementById("pendingOrders");
     if (el2) {
      el2.innerText = data.pendingOrders;
    }
    const el3 = document.getElementById("totalRevenue");
     if (el3) {
      el3.innerText = data.totalRevenue;
    }
    const el4 = document.getElementById("totalUsers");
     if (el4) {
      el4.innerText = data.totalUsers;
    }
    });
}

/* =========================
   ORDERS PAGE
========================= */
function loadOrders() {
  const ordersBody = document.getElementById("ordersBody");
  if (!ordersBody) return;

  fetch("http://127.0.0.1:5000/admin/orders")
    .then(res => res.json())
    .then(orders => {

      if (!orders.length) {
        document.getElementById("noOrders").style.display = "block";
        return;
      }

      ordersBody.innerHTML = "";

      orders.forEach(order => {
        ordersBody.innerHTML += `
          <tr>
            <td>${order.order_id}</td>
            <td>${order.name}</td>
            <td>₹ ${order.total}</td>
            <td>${order.payment_mode}</td>
            <td>
              <a href="../orderDetails.html?id=${order.order_id}">View</a>
            </td>
            <td>${order.created_at}</td>
            <td>
              <select onchange="updateOrderStatus('${order.order_id}', this.value)">
                <option ${order.status === "Pending" ? "selected" : ""}>Pending</option>
                <option ${order.status === "Delivered" ? "selected" : ""}>Delivered</option>
                <option ${order.status === "Cancelled" ? "selected" : ""}>Cancelled</option>
              </select>
            </td>
          </tr>
        `;
      });
    });
}

function updateOrderStatus(orderId, status) {
  fetch(`http://127.0.0.1:5000/admin/update-order-status/${orderId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status })
  })
  .then(res => res.json())
  .then(() => alert("Order status updated"));
}

/* =========================
   USERS PAGE
========================= */
function loadUsers() {
  const usersBody = document.getElementById("usersBody");
  if (!usersBody) return;

  fetch("http://127.0.0.1:5000/admin/users")
    .then(res => res.json())
    .then(users => {

      if (!users.length) {
        document.getElementById("noUsers").style.display = "block";
        return;
      }

      usersBody.innerHTML = "";

      users.forEach(user => {
        usersBody.innerHTML += `
          <tr>
            <td>${user.id}</td>
            <td>${user.name}</td>
            <td>${user.email_phone}</td>
            <td>${user.role}</td>
            <td>${new Date(user.created_at).toLocaleDateString()}</td>
            <td>—</td>
          </tr>
        `;
      });
    });
}


/* =========================
   ENABLE / DISABLE PRODUCT
========================= */
function toggleProduct(id, currentStatus) {
  const newStatus = currentStatus === "Active" ? "Inactive" : "Active";

  fetch(`http://127.0.0.1:5000/admin/update-product-status/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status: newStatus })
  })
    .then(res => res.json())
    .then(() => loadProducts());
}

/* =========================
   INIT
========================= */
//loadProducts();
function openMarketProductModal() {
  document.getElementById("marketProductModal").style.display = "block";
}
function closeMarketProductModal() {
  document.getElementById("marketProductModal").style.display = "none";
}

function openCustomerProductModal() {
  document.getElementById("customerProductModal").style.display = "block";
}
function closeCustomerProductModal() {
  document.getElementById("customerProductModal").style.display = "none";
}

function saveMarketProduct() {
  const category = document.getElementById("mpCategory").value;
  const name = document.getElementById("mpName").value;
  const market_price = document.getElementById("mpPrice").value;

  if (!category || !name || !market_price) {
    alert("Fill all fields");
    return;
  }

  fetch("http://127.0.0.1:5000/admin/master-products", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ category, name, market_price })
  })
  .then(res => res.json())
  .then(() => {
    alert("Seller product added");
    closeMarketProductModal();
  });
}

function saveCustomerProduct() {
  console.log("✅ Save Customer Product clicked");

  const category = document.getElementById("cpCategory").value;
  const name = document.getElementById("cpName").value;
  const price = document.getElementById("cpPrice").value;
  const image = document.getElementById("cpImage").files[0];

  if (!category || !name || !price || !image) {
    alert("Fill all fields and select an image");
    return;
  }

  const formData = new FormData();
  formData.append("category", category);
  formData.append("name", name);
  formData.append("price", price);
  formData.append("image", image);

  fetch("http://127.0.0.1:5000/admin/customer-products", {
    method: "POST",
    body: formData
  })
  .then(res => res.json())
  .then(data => {
    if (data.success) {
      alert("✅ Product added successfully");
      closeCustomerProductModal();
    } else {
      alert("❌ Failed to add product");
    }
  })
  .catch(err => {
    console.error(err);
    alert("❌ Failed to add product");
  });
}


//Load seller products
function loadSellerProducts() {
  const table = document.getElementById("sellerProductsTable");
  if (!table) return;

  fetch("http://127.0.0.1:5000/admin/seller-products")
    .then(res => res.json())
    .then(products => {
      table.innerHTML = "";

      if (!products.length) {
        table.innerHTML = `<tr><td colspan="7">No submissions</td></tr>`;
        return;
      }

      products.forEach(p => {
        let paymentUI = "-";
        // ✅ Show payment input ONLY if Quality Approved
        if (p.status === "Quality Approved") {
          paymentUI = `
            <input class="amount" type="number" 
                   id="pay-${p.id}" 
                   placeholder="Amount"
                   style="width:80px">
            <button class="danger-btn" onclick="markPaid(${p.id})">
              Mark Paid
            </button>
          `;
        }

        table.innerHTML += `
          <tr>
            <td>${p.seller_name}<br>${p.seller_contact}</td>
            <td>${p.name}</td>
            <td>${p.category}</td>
            <td>₹ ${p.price}</td>
            <td>${p.stock} ${p.unit}</td>
            <td style="color:red">${p.status}</td>
            <td>${paymentUI}</td>
            <td>
              <button onclick="updateProductStatus(${p.id}, 'Inspection')">Inspection</button>
            </td>
          </tr>
        `;
      });

    });
}
//Update product status
function updateProductStatus(id, status) {
  fetch(`http://127.0.0.1:5000/admin/update-product-status/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status })
  })
  .then(res => res.json())
  .then(data => {
    if (data.success) {
      alert("Status updated");
      loadSellerProducts();
    } else {
      alert("Failed to update");
    }
  });
}

loadSellerProducts();

/* =========================
   LOGOUT
========================= */
const logoutBtn =
  document.querySelector(".logout-btn") ||
  document.getElementById("adminLogout");

if (logoutBtn) {
  logoutBtn.addEventListener("click", () => {
    localStorage.removeItem("user");
    window.location.href = "../login.html";

  });
}


function markPaid(id) {
  const amount = document.getElementById(`pay-${id}`).value;

  if (!amount) {
    alert("Enter amount");
    return;
  }

  fetch(`http://127.0.0.1:5000/admin/mark-paid/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ amount })
  })
  .then(res => res.json())
  .then(data => {
    if (data.success) {
      alert("Payment marked successfully");
      loadSellerProducts();
    }
  });
}

function loadInspectionReports() {
  const table = document.getElementById("inspectionTable");
  const empty = document.getElementById("noInspections");

  if (!table || !empty) return;   // ✅ SAFE EXIT

  fetch("http://127.0.0.1:5000/admin/inspection-reports")
    .then(res => res.json())
    .then(rows => {
      table.innerHTML = "";

      if (!rows.length) {
        empty.style.display = "block";
        return;
      }

      empty.style.display = "none";

      rows.forEach(p => {
        table.innerHTML += `
          <tr>
            <td>${p.name} (${p.category})</td>
            <td>${p.seller_name}</td>
            <td>
              <b>Officer:</b> ${p.officer_name || "-"}<br>
              <b>Report:</b> ${p.inspection_report}<br>
              <small>${new Date(p.inspected_at).toLocaleDateString()}</small>
            </td>
            <td>
              <button onclick="updateProductStatus(${p.id}, 'Quality Approved')">Approve</button>
              <button class="danger-btn" onclick="updateProductStatus(${p.id}, 'Rejected')">Reject</button>
            </td>
          </tr>
        `;
      });
    });
}

function loadAdminCustomerProducts() {
  fetch("http://127.0.0.1:5000/customer/products")
    .then(res => res.json())
    .then(products => {
      const table = document.getElementById("adminCustomerProductsTable");
      const empty = document.getElementById("noCustomerProducts");

      table.innerHTML = "";

      if (products.length === 0) {
        empty.style.display = "block";
        return;
      }
      
      empty.style.display = "none";

      products.forEach(p => {
        const imgSrc = p.image
          ? `http://127.0.0.1:5000/uploads/${p.image}`
          : "/frontend/assets/no-image.png";

        const row = `
          <tr>
            <td><img src="${imgSrc}" width="60" height="60" style="border-radius:5px;"></td>
            <td>${p.name}</td>
            <td>${p.category}</td>
            <td>₹ ${p.price}</td>
            <td>
              <button class="danger-btn" onclick="deleteCustomerProduct(${p.id})">Delete</button>
            </td>
            <td>
              <button class="edit-btn" onclick="openEditProductModal(${p.id}, '${p.name}', '${p.category}', ${p.price}, '${p.image}')">
                ✏ Edit
              </button>
            </td>
          </tr>
        `;
        table.innerHTML += row;
      });
    })
    .catch(err => console.error("Error loading customer products:", err));
}

function deleteCustomerProduct(id) {
  if (!confirm("Delete this product?")) return;

  fetch(`http://127.0.0.1:5000/admin/delete-customer-product/${id}`, {
    method: "DELETE"
  })
    .then(res => res.json())
    .then(data => {
      if (data.success) {
        alert("Product deleted successfully");
        loadCustomerProducts(); 
      } else {
        alert("Failed to delete product");
      }
    })
    .catch(err => console.error("Delete error:", err));
}
function openEditProductModal(id, name, category, price, image) {
  window.editProductId = id;

  document.getElementById("editCpName").value = name;
  document.getElementById("editCpCategory").value = category;
  document.getElementById("editCpPrice").value = price;

  document.getElementById("editProductModal").style.display = "block";
}

function closeEditProductModal() {
  document.getElementById("editProductModal").style.display = "none";
}

function saveEditedCustomerProduct() {
  const name = document.getElementById("editCpName").value;
  const category = document.getElementById("editCpCategory").value;
  const price = document.getElementById("editCpPrice").value;
  const image = document.getElementById("editCpImage").files[0];

  const formData = new FormData();
  formData.append("name", name);
  formData.append("category", category);
  formData.append("price", price);

  if (image) {
    formData.append("image", image);
  }

  fetch(`http://127.0.0.1:5000/admin/update-customer-product/${window.editProductId}`, {
    method: "PUT",
    body: formData
  })
    .then(res => res.json())
    .then(data => {
      if (data.success) {
        alert("Product updated successfully!");
        closeEditProductModal();
        loadCustomerProducts(); // reload the list
      } else {
        alert("Failed to update");
      }
    });
}


loadSellerProducts();
const inspectionTable = document.getElementById("inspectionTable");
if (inspectionTable) {
  loadInspectionReports();
}

// Load admin pricing (delivery & discount)
fetch("http://127.0.0.1:5000/admin/settings")
  .then(res => res.json())
  .then(data => {
    document.getElementById("deliveryInput").value = data.delivery_charge;
    document.getElementById("discountInput").value = data.discount;
  });

// Save admin pricing
function saveAdminPricing() {
  const delivery = Number(document.getElementById("deliveryInput").value);
  const discount = Number(document.getElementById("discountInput").value);

  fetch("http://127.0.0.1:5000/admin/settings", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      delivery_charge: delivery,
      discount: discount
    })
  })
    .then(res => res.json())
    .then(data => {
      alert("Pricing updated successfully!");
    });
}

function searchAdminProducts() {
    let input = document.getElementById("productSearchBar").value.toLowerCase();

    let sellerRows = document.querySelectorAll("#sellerProductsTable tr");
    let adminRows = document.querySelectorAll("#adminCustomerProductsTable tr");

    // Helper function: filters rows
    function filterRows(rows) {
        rows.forEach(row => {
            let text = row.innerText.toLowerCase();
            row.style.display = text.includes(input) ? "" : "none";
        });
    }

    filterRows(sellerRows);
    filterRows(adminRows);
}
