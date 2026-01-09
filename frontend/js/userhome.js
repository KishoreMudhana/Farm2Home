// 🛡️ PAGE PROTECTION (CUSTOMER ONLY)
document.addEventListener("DOMContentLoaded", function () {

  const userData = localStorage.getItem("user");

  if (!userData) {
    window.location.href = "login.html";
    return;
  }

  const user = JSON.parse(userData);

  if (user.role !== "customer") {
    window.location.href = "login.html";
    return;
  }

  // ===============================
  // VIEW ALL BUTTONS
  // ===============================

  const itembtn3 = document.getElementById("itembtn3");
  if (itembtn3) {
    itembtn3.addEventListener("click", function () {
      window.location.href = "meat.html";
    });
  }

  const itembtn1 = document.getElementById("itembtn1");
  if (itembtn1) {
    itembtn1.addEventListener("click", function () {
      window.location.href = "vegetable.html";
    });
  }

  // ===============================
  // SHOP NOW BUTTONS
  // ===============================
  const btn1 = document.getElementById("btn1");
  if (btn1) {
    btn1.addEventListener("click", function () {
      window.location.href = "fruits.html";
    });
  }
  const btn2 = document.getElementById("btn2");
  if (btn2) {
    btn2.addEventListener("click", function () {
      window.location.href = "village-special-snacks.html";
    });
  }
  const btn3 = document.getElementById("btn3");
  if (btn3) {
    btn3.addEventListener("click", function () {
      window.location.href = "vegetable.html";
    });
  }

});

// ===============================
// LOGOUT
// ===============================
function logout() {
  localStorage.removeItem("user");
  window.location.href = "login.html";
}
