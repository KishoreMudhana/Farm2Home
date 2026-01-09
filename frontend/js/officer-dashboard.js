/*********************************
 AUTH CHECK – OFFICER ONLY
*********************************/
const officer = JSON.parse(localStorage.getItem("user"));

if (!officer || officer.role !== "officer") {
  alert("Officer login required");
  window.location.href = "login.html";
}

/*********************************
 LOAD INSPECTION PRODUCTS
*********************************/
function loadInspectionProducts() {
  fetch("http://127.0.0.1:5000/officer/inspection-products")
    .then(res => res.json())
    .then(products => {

      const table = document.getElementById("inspectionTable");
      table.innerHTML = "";

      if (!products.length) {
        table.innerHTML = `
          <tr>
            <td colspan="6" class="empty">
              No products assigned for inspection
            </td>
          </tr>
        `;
        return;
      }

      products.forEach(p => {
        table.innerHTML += `
          <tr>
            <td>
              <strong>${p.seller_name}</strong><br>
              ${p.seller_contact}
            </td>

            <td>
              ${p.name}<br>
              <small>${p.category}</small>
            </td>

            <td>
              ${p.stock} ${p.unit}
            </td>

            <td>
              ${p.pickup_address}
            </td>

            <td class="status">
              ${p.status}
            </td>

            <td>
              <textarea 
                id="report-${p.id}" 
                placeholder="Enter inspection remarks..."
              ></textarea>
              <br>
              <button onclick="submitReport(${p.id})">
                Submit Report
              </button>
            </td>
          </tr>
        `;
      });
    })
    .catch(err => {
      console.error("INSPECTION LOAD ERROR:", err);
      alert("Failed to load inspection products");
    });
}

/*********************************
 SUBMIT INSPECTION REPORT
*********************************/
function submitReport(productId) {
  const reportBox = document.getElementById(`report-${productId}`);

  if (!reportBox) {
    alert("Report box not found");
    return;
  }

  const report = reportBox.value.trim();

  if (!report) {
    alert("Please enter inspection report");
    return;
  }

  fetch(`http://127.0.0.1:5000/officer/submit-report/${productId}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      officer_id: officer.id,
      report: report
    })
  })
  .then(res => res.json())
  .then(data => {
    if (data.success) {
      alert("Inspection report submitted to admin");
      loadInspectionProducts(); // refresh list
    } else {
      alert("Failed to submit report");
    }
  })
  .catch(err => {
    console.error("REPORT SUBMIT ERROR:", err);
    alert("Server error while submitting report");
  });
}

/*********************************
 INIT
*********************************/
document.addEventListener("DOMContentLoaded", () => {
  loadInspectionProducts();
});
