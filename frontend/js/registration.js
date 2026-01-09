document.getElementById("registerForm").addEventListener("submit", async function (e) {
  e.preventDefault();

  const name = document.getElementById("name").value.trim();
  const emailPhone = document.getElementById("emailPhone").value.trim();
  const role = document.getElementById("role").value;
  const password = document.getElementById("password").value;
  const confirmPassword = document.getElementById("confirmPassword").value;

  // Email or Phone validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const phoneRegex = /^[6-9]\d{9}$/;

  if (!emailRegex.test(emailPhone) && !phoneRegex.test(emailPhone)) {
    alert("Enter a valid Email or Indian Phone Number");
    return;
  }

  if (password !== confirmPassword) {
    alert("Passwords do not match");
    return;
  }

  const userData = {
    name,
    emailPhone,
    role,
    password,
    confirmPassword
  };

  try {
    const res = await fetch("http://127.0.0.1:5000/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(userData)
    });

    const data = await res.json();

    if (res.status === 201) {
      alert("Signup successful! Please login 😊");
      window.location.href = "login.html";   // ✅ REDIRECT
    } else {
      alert(data.message);
    }
  } catch (error) {
    alert("Server error, try again later");
  }
});
