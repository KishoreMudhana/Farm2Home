console.log("login.js loaded");

document.addEventListener("DOMContentLoaded", function () {

  const form = document.getElementById("loginForm");

  form.addEventListener("submit", async function (e) {
    e.preventDefault();

    const emailPhone = document.getElementById("emailPhone").value.trim();
    const password = document.getElementById("password").value;
    const selectedRole = document.getElementById("loginRole").value;

    if (!selectedRole) {
      alert("Please select a role");
      return;
    }

    try {
      const res = await fetch("http://127.0.0.1:5000/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          emailPhone,
          password,
          role: selectedRole
        })
      });

      const data = await res.json();

      if (!res.ok) {
        alert(data.message);
        return;
      }

      localStorage.setItem("user", JSON.stringify(data.user));

      if (data.user.role === "admin") {
        window.location.href = "http://127.0.0.1:5500/frontend/pages/admin/admin.html";
      }
      else if (data.user.role === "seller") {
        window.location.href = "http://127.0.0.1:5500/frontend/pages/seller-dashboard.html";
      }
      else if (data.user.role === "officer") {
        window.location.href = "officer-dashboard.html";
      }
      else {
        window.location.href = "http://127.0.0.1:5500/frontend/pages/userhome.html";
      }

    } catch (err) {
      alert("Server error, try again later");
    }
  });

});
