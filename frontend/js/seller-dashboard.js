document.addEventListener("DOMContentLoaded", () => {
  const btn = document.getElementById("submitProductBtn");
  if (btn) {
    btn.addEventListener("click", () => {
      console.log("✅ SUBMIT BUTTON CLICKED");
    });
  }
});

/*********************************
 AUTH CHECK
*********************************/
const seller = JSON.parse(localStorage.getItem("user"));

if (!seller || seller.role !== "seller") {
  alert("Seller login required");
  window.location.href = "login.html";
}

/*********************************
 SIDEBAR NAVIGATION
*********************************/
const sections = document.querySelectorAll("main section");
const menuItems = document.querySelectorAll(".sidebar li");

menuItems.forEach(item => {
  item.addEventListener("click", () => {

    // remove active class
    menuItems.forEach(i => i.classList.remove("active"));
    item.classList.add("active");

    // hide all sections
    sections.forEach(sec => sec.style.display = "none");

    // show selected section
    document.getElementById(item.dataset.target).style.display = "block";

    // ✅ ADD THIS PART (ONLY THIS)
    if (item.dataset.target === "revenue") {
      loadRevenue();
      loadYearOptions();
    }

  });
});


/*********************************
 ELEMENT REFERENCES
*********************************/
const categorySelect = document.getElementById("categorySelect");
const productSelect  = document.getElementById("productSelect");
const priceInput     = document.getElementById("price");
const stockInput     = document.getElementById("productStock");
const unitSelect     = document.getElementById("productUnit");
const mobileInput    = document.getElementById("sellerPhone");
const addressInput   = document.getElementById("pickupAddress");

/*********************************
 LOAD MASTER PRODUCTS (ADMIN DATA)
*********************************/
let masterProducts = [];

fetch("http://127.0.0.1:5000/seller/master-products")
  .then(res => res.json())
  .then(data => {
    masterProducts = data;

    const categories = [...new Set(data.map(p => p.category))];
    categorySelect.innerHTML = `<option value="">Select Category</option>`;

    categories.forEach(cat => {
      categorySelect.innerHTML += `<option value="${cat}">${cat}</option>`;
    });
  })
  .catch(err => {
    console.error(err);
    alert("Failed to load admin products");
  });

/*********************************
 LOAD PRODUCTS BY CATEGORY
*********************************/
categorySelect.addEventListener("change", () => {
  const category = categorySelect.value;

  productSelect.innerHTML = `<option value="">Select Product</option>`;
  priceInput.value = "";

  if (!category) return;

  const products = masterProducts.filter(p => p.category === category);

  if (!products.length) {
    alert("No products found");
    return;
  }

  products.forEach(p => {
    productSelect.innerHTML += `
      <option value="${p.id}" data-price="${p.market_price}">
        ${p.name}
      </option>
    `;
  });
});

/*********************************
 AUTO-FILL MARKET PRICE
*********************************/
productSelect.addEventListener("change", () => {
  const selected = productSelect.options[productSelect.selectedIndex];
  priceInput.value = selected?.dataset?.price || "";
});

/*********************************
 SUBMIT PRODUCT TO ADMIN
*********************************/
document.getElementById("submitProductBtn").addEventListener("click", () => {

  const selectedProduct =
  productSelect.options[productSelect.selectedIndex];

  const payload = {
    seller_id: seller.id,
    name: selectedProduct.text,
    category: categorySelect.value,
    price: Number(priceInput.value),
    stock: Number(stockInput.value),
    unit: unitSelect.value,
    mobile: mobileInput.value,
    pickup_address: addressInput.value
  };

  if (!payload.market_product_id || !payload.stock || !payload.mobile || !payload.pickup_address) {
    alert("Please fill all required fields");
    return;
  }

  fetch("http://127.0.0.1:5000/seller/submit-product", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  })
  .then(res => res.json())
  .then(data => {
    alert(data.message || "Submitted for approval");

    // reset form
    categorySelect.value = "";
    productSelect.innerHTML = `<option value="">Select Product</option>`;
    priceInput.value = "";
    stockInput.value = "";
    mobileInput.value = "";
    addressInput.value = "";

    loadMyProducts();
  })
  .catch(err => {
    console.error(err);
    alert("Submission failed");
  });
});

/*********************************
 LOAD SELLER SUBMISSIONS
*********************************/
function loadMyProducts() {
  fetch(`http://127.0.0.1:5000/seller/products/${seller.id}`)
    .then(res => res.json())
    .then(products => {

      const table = document.getElementById("productsTableBody");
      table.innerHTML = "";

      let pending = 0;
      let approved = 0;

      document.getElementById("totalProducts").innerText = products.length;

      if (!products.length) {
        table.innerHTML = `
          <tr>
            <td colspan="6">No products submitted</td>
          </tr>
        `;
        document.getElementById("pendingProducts").innerText = 0;
        document.getElementById("approvedProducts").innerText = 0;
        return;
      }

      products.forEach(p => {
        if (p.status === "Pending") pending++;
        if (p.status === "Approved") approved++;

        let reportText = "-";

        if (p.inspection_report) {
          reportText = `
            <small>
              ${p.inspection_report}<br>
              <i>${new Date(p.inspected_at).toLocaleDateString()}</i>
            </small>
          `;
        }

        table.innerHTML += `
          <tr>
            <td>${p.name}</td>
            <td>${p.category}</td>
            <td>${p.stock}</td>
            <td>${p.status}</td>
            <td>${reportText}</td>
          </tr>
        `;
      });

      document.getElementById("pendingProducts").innerText = pending;
      document.getElementById("approvedProducts").innerText = approved;
    })
    .catch(err => {
      console.error("LOAD PRODUCTS ERROR:", err);
    });
}

function loadRevenue() {
  const month = document.getElementById("monthFilter")?.value || "";

  let url = `http://127.0.0.1:5000/seller/revenue/${seller.id}`;
  if (month) {
    url += `?month=${month}`;
  }

  fetch(url)
    .then(res => res.json())
    .then(data => {

      document.getElementById("revTotal").innerText =
        data.summary?.total_products || 0;

      document.getElementById("revPaid").innerText =
        data.summary?.paid_products || 0;

      document.getElementById("revAmount").innerText =
        data.summary?.total_earned || 0;

      const table = document.getElementById("revenueTable");
      table.innerHTML = "";

      if (!data.history || !data.history.length) {
        table.innerHTML = `
          <tr><td colspan="4">No payments for this month</td></tr>
        `;
        drawChart([]);
        return;
      }

      data.history.forEach(p => {
        table.innerHTML += `
          <tr>
            <td>${p.name}</td>
            <td>${p.category}</td>
            <td>₹ ${p.paid_amount}</td>
            <td>${new Date(p.paid_at).toLocaleDateString()}</td>
          </tr>
        `;
      });

      drawChart(data.history);
    });
}



/*********************************
 PROFILE
*********************************/
document.getElementById("profileName").value = seller.name;
document.getElementById("profileEmail").value = seller.emailPhone;
document.getElementById("profileRole").value = seller.role;

/*********************************
 LOGOUT
*********************************/
document.querySelector(".logout-btn").addEventListener("click", () => {
  localStorage.removeItem("user");
  window.location.href = "login.html";
});

/*********************************
 INIT
*********************************/
sections.forEach(sec => sec.style.display = "none");
document.getElementById("dashboard").style.display = "block";
loadMyProducts();

document.addEventListener("DOMContentLoaded", () => {
  const btn = document.getElementById("submitProductBtn");

  btn.onclick = () => {
    console.log("🚀 SUBMIT STARTED");

    const get = (id) => {
      const el = document.getElementById(id);
      if (!el) {
        console.error(`❌ Missing element: ${id}`);
        throw new Error(`Missing element: ${id}`);
      }
      return el.value;
    };

    let payload;

    try {
      const category = get("categorySelect");
      const productSelect = document.getElementById("productSelect");
      const productName =
        productSelect.options[productSelect.selectedIndex]?.text;

      payload = {
        seller_id: seller.id,
        name: productName,
        category: category,
        price: Number(get("price")),
        stock: Number(get("productStock")),
        unit: get("productUnit"),
        mobile: get("sellerPhone"),
        pickup_address: get("pickupAddress")
      };

    } catch (e) {
      alert("Form elements missing. Check console.");
      return;
    }

    console.log("📦 PAYLOAD:", payload);

    fetch("http://127.0.0.1:5000/seller/submit-product", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    })
    .then(res => res.json())
    .then(data => {
      console.log("✅ SERVER RESPONSE:", data);

      if (!data.success) {
        alert("Submit failed");
        return;
      }

      alert("✅ Product submitted for approval");
      loadMyProducts();
    })
    .catch(err => {
      console.error("❌ FETCH ERROR:", err);
    });
  };
});

let revenueChart = null;

function drawChart(history) {
  const ctx = document.getElementById("revenueChart");

  if (!ctx) return;

  const labels = history.map(p =>
    new Date(p.paid_at).toLocaleDateString()
  );

  const amounts = history.map(p => p.paid_amount);

  if (revenueChart) {
    revenueChart.destroy();
  }

  revenueChart = new Chart(ctx, {
    type: "bar",
    data: {
      labels: labels,
      datasets: [{
        label: "Revenue (₹)",
        data: amounts
      }]
    }
  });
}

let yearlyChart = null;

function drawYearlyLineChart(data) {
  const ctx = document.getElementById("revenueChart");
  if (!ctx) return;

  const monthNames = [
    "Jan","Feb","Mar","Apr","May","Jun",
    "Jul","Aug","Sep","Oct","Nov","Dec"
  ];

  const labels = data.map(d => monthNames[d.month - 1]);
  const totals = data.map(d => d.total);

  if (yearlyChart) {
    yearlyChart.destroy();
  }

  yearlyChart = new Chart(ctx, {
    type: "line",
    data: {
      labels: labels,
      datasets: [{
        label: "Yearly Revenue (₹)",
        data: totals,
        fill: false,
        tension: 0.3
      }]
    }
  });
}


function loadYearOptions() {
  const yearSelect = document.getElementById("yearFilter");
  if (!yearSelect) return;

  const currentYear = new Date().getFullYear();

  for (let y = currentYear; y >= currentYear - 5; y--) {
    yearSelect.innerHTML += `<option value="${y}">${y}</option>`;
  }
}

function loadYearlyRevenue() {
  const year = document.getElementById("yearFilter").value;

  let url = `http://127.0.0.1:5000/seller/revenue-yearly/${seller.id}`;
  if (year) {
    url += `?year=${year}`;
  }

  fetch(url)
    .then(res => res.json())
    .then(data => {
      drawYearlyLineChart(data);
    });
}
