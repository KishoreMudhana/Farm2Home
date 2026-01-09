/* ===============================
   GLOBALS
================================ */
let editingAddressId = null;

/* ===============================
   LOAD PROFILE (LETTER AVATAR)
================================ */
function loadProfile() {
  const storedUser = JSON.parse(localStorage.getItem("user"));

  if (!storedUser || !storedUser.id) {
    window.location.href = "login.html";
    return;
  }

  fetch(`http://127.0.0.1:5000/profile/${storedUser.id}`)
    .then(res => res.json())
    .then(profile => {
      // Fill inputs
      document.getElementById("name").value = profile.name || "";
      document.getElementById("emailPhone").value = profile.emailPhone || "";

      // LETTER AVATAR (GMAIL STYLE)
      const avatar = document.getElementById("letterAvatar");
      const letter = profile.name
        ? profile.name.trim().charAt(0).toUpperCase()
        : "U";

      avatar.innerText = letter;

      // Safe localStorage sync
      localStorage.setItem("user", JSON.stringify({
        ...storedUser,
        name: profile.name
      }));
    })
    .catch(err => console.error("PROFILE LOAD ERROR:", err));
}

/* ===============================
   PAGE LOAD
================================ */
document.addEventListener("DOMContentLoaded", () => {
  loadProfile();
  loadAddresses();
});

/* ===============================
   SAVE PROFILE (NAME ONLY)
================================ */
function saveProfile() {
  const user = JSON.parse(localStorage.getItem("user"));
  const name = document.getElementById("name").value.trim();

  if (!name) {
    alert("Name cannot be empty");
    return;
  }

  const formData = new FormData();
  formData.append("userId", user.id);
  formData.append("name", name);

  fetch("http://127.0.0.1:5000/update-profile", {
    method: "POST",
    body: formData
  })
    .then(res => res.json())
    .then(() => {
      showToast("Profile updated successfully");
      loadProfile();

      // 🔁 Return to checkout if needed
      const returnTo = localStorage.getItem("returnTo");
      if (returnTo === "checkout") {
        localStorage.removeItem("returnTo");
        setTimeout(() => {
          window.location.href = "checkout.html";
        }, 800);
      }
    })
    .catch(() => alert("Server error"));
}

/* ===============================
   ADDRESS SECTION
================================ */
function addAddress() {
  const user = JSON.parse(localStorage.getItem("user"));

  const data = {
    userId: user.id,
    fullName: addrFullName.value.trim(),
    phone: addrPhone.value.trim(),
    address: addrAddress.value.trim(),
    city: addrCity.value.trim(),
    state: addrState.value.trim(),
    pincode: addrPincode.value.trim()
  };

  if (Object.values(data).some(v => !v)) {
    alert("Fill all address fields");
    return;
  }

  // ✏️ UPDATE ADDRESS
  if (editingAddressId) {
    fetch(`http://127.0.0.1:5000/update-address/${editingAddressId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    })
      .then(res => res.json())
      .then(msg => {
        showToast(msg.message);
        editingAddressId = null;
        clearAddressForm();
        loadAddresses();
        document.querySelector(".address-form .primary-btn").innerText = "Add Address";
      });
    return;
  }

  // ➕ ADD ADDRESS
  fetch("http://127.0.0.1:5000/add-address", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data)
  })
    .then(res => res.json())
    .then(msg => {
      showToast(msg.message);
      clearAddressForm();
      loadAddresses();
    });
}

function loadAddresses() {
  const user = JSON.parse(localStorage.getItem("user"));
  const addressList = document.getElementById("addressList");

  fetch(`http://127.0.0.1:5000/addresses/${user.id}`)
    .then(res => res.json())
    .then(addresses => {
      if (!addresses.length) {
        addressList.innerHTML = "<p>No addresses saved.</p>";
        return;
      }

      addressList.innerHTML = addresses.map(a => `
        <div class="address-card">
          <b>${a.full_name}</b><br>
          ${a.address}, ${a.city}<br>
          ${a.state} - ${a.pincode}<br>
          📞 ${a.phone}
          <div style="margin-top:6px;">
            <button class="link-btn" onclick="editAddress(${a.id})">✏️ Edit</button>
            <button class="link-btn" onclick="deleteAddress(${a.id})">🗑 Delete</button>
          </div>
        </div>
      `).join("");
    });
}

function editAddress(id) {
  const user = JSON.parse(localStorage.getItem("user"));
  editingAddressId = id;

  fetch(`http://127.0.0.1:5000/addresses/${user.id}`)
    .then(res => res.json())
    .then(addresses => {
      const addr = addresses.find(a => a.id === id);
      if (!addr) return;

      addrFullName.value = addr.full_name;
      addrPhone.value = addr.phone;
      addrAddress.value = addr.address;
      addrCity.value = addr.city;
      addrState.value = addr.state;
      addrPincode.value = addr.pincode;

      document.querySelector(".address-form .primary-btn").innerText = "Update Address";
      scrollToSection("addressSection");
    });
}

function deleteAddress(id) {
  if (!confirm("Delete this address?")) return;

  fetch(`http://127.0.0.1:5000/delete-address/${id}`, {
    method: "DELETE"
  })
    .then(res => res.json())
    .then(msg => {
      showToast(msg.message);
      loadAddresses();
    });
}

function clearAddressForm() {
  ["addrFullName","addrPhone","addrAddress","addrCity","addrState","addrPincode"]
    .forEach(id => document.getElementById(id).value = "");
}

/* ===============================
   SIDEBAR SCROLL
================================ */
function scrollToSection(sectionId) {
  document.getElementById(sectionId)
    ?.scrollIntoView({ behavior: "smooth" });
}

/* ===============================
   LOGOUT
================================ */
function logout() {
  localStorage.removeItem("user");
  window.location.href = "login.html";
}

/* ===============================
   TOAST
================================ */
function showToast(msg) {
  const t = document.createElement("div");
  t.innerText = msg;
  t.style.cssText =
    "position:fixed;bottom:20px;right:20px;background:#2874f0;color:#fff;padding:12px 18px;border-radius:4px;z-index:9999";
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2000);
}
