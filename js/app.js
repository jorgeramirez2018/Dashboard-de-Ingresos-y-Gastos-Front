// URL de tu Backend en Google Cloud
const API_URL = "https://backend-davivienda-121871210658.us-central1.run.app";

let isLogin = true;

const authForm = document.getElementById("authForm");
const toggleLink = document.getElementById("toggleLink");
const formTitle = document.getElementById("formTitle");
const registerFields = document.getElementById("registerFields");

// Cambiar entre Login y Registro
toggleLink.onclick = (e) => {
  e.preventDefault();
  isLogin = !isLogin;
  formTitle.innerText = isLogin ? "Iniciar Sesión" : "Crear Cuenta";
  toggleLink.innerText = isLogin
    ? "¿No tienes cuenta? Regístrate aquí"
    : "¿Ya tienes cuenta? Ingresa aquí";
  registerFields.classList.toggle("d-none");
};

// Enviar datos al Backend
authForm.onsubmit = async (e) => {
  e.preventDefault();

  const endpoint = isLogin ? "/auth/login" : "/auth/register";
  const payload = {
    email: document.getElementById("email").value,
    password: document.getElementById("password").value,
  };

  if (!isLogin) {
    payload.name = document.getElementById("name").value;
    payload.lastName = "No tiene nombre"; // Apellido por defecto
  }

  Swal.fire({
    title: "Procesando...",
    allowOutsideClick: false,
    didOpen: () => Swal.showLoading(),
  });

  try {
    const res = await fetch(`${API_URL}${endpoint}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (res.ok) {
      if (isLogin) {
        // Extraemos el JSON
        const data = await res.json();

        Swal.fire({
          icon: "success",
          title: `¡Bienvenido, ${data.userName}!`,
          timer: 1500,
          showConfirmButton: false,
        }).then(() => {
          // Guardamos en LocalStorage
          localStorage.setItem("token", data.token);
          localStorage.setItem("userId", data.userId);
          localStorage.setItem("userName", data.userName);

          // Redirigimos al dashboard
          window.location.href = "dashboard.html";
        });
      } else {
        Swal.fire("¡Éxito!", "Usuario creado correctamente.", "success");
        toggleLink.click();
      }
    } else {
      Swal.fire(
        "Error",
        "Credenciales incorrectas o error en el servidor",
        "error",
      );
    }
  } catch (err) {
    Swal.fire("Error de red", "No se pudo conectar con el servidor", "error");
  }
};
