
const API_URL = "https://backend-davivienda-121871210658.us-central1.run.app";
const formTransaccion = document.getElementById("formTransaccion");

let todasLasTransacciones = [];
let miGrafico = null;
let datosVisibles = []; 

document.addEventListener("DOMContentLoaded", () => {
  if (localStorage.getItem("token")) {
    const nombreReal = localStorage.getItem("userName");
    if (nombreReal) {
      const saludoElement = document.querySelector(
        ".text-secondary.me-3.fw-bold",
      );
      if (saludoElement) {
        saludoElement.innerText = `Bienvenido, ${nombreReal}`;
      }
    }
    cargarDashboardReal();
  } else {
    window.location.href = "index.html";
  }
});

async function cargarDashboardReal() {
  const token = localStorage.getItem("token");
  try {
    const response = await fetch(`${API_URL}/Transactions`, {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
    });

    if (response.ok) {
      todasLasTransacciones = await response.json();
      actualizarVista(todasLasTransacciones);
    }
  } catch (error) {
    console.error("Error cargando el dashboard:", error);
  }
}


function actualizarVista(datos) {
  datosVisibles = datos;
  let totalIngresos = 0;
  let totalGastos = 0;
  const tbody = document.getElementById("tablaTransacciones");
  tbody.innerHTML = "";

  datos.forEach((t) => {
    if (t.type === "INGRESO") {
      totalIngresos += parseFloat(t.amount);
    } else {
      totalGastos += parseFloat(t.amount);
    }

    const badgeClass = t.type === "INGRESO" ? "bg-success" : "bg-danger";
    const nombreUsuario = t.user && t.user.name ? t.user.name : "Usuario";
    tbody.innerHTML += `
            <tr>
                <td>${t.date}</td>
                <td class="fw-bold text-secondary"><i class="bi bi-person-circle"></i> ${nombreUsuario}</td>
                <td class="fw-bold">${t.description}</td>
                <td><span class="badge ${badgeClass}">${t.type}</span></td>
                <td class="fw-bold">$ ${parseFloat(t.amount).toLocaleString("es-CO")}</td>
                <td class="text-center">
                    <button class="btn btn-sm btn-outline-primary me-1" onclick="abrirModalEditar(${t.id_transaction})" title="Editar">
                        <i class="bi bi-pencil"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-danger" onclick="eliminarTransaccion(${t.id_transaction})" title="Eliminar">
                        <i class="bi bi-trash"></i>
                    </button>
                </td>
            </tr>
        `;
  });

  const saldoNeto = totalIngresos - totalGastos;
  document.getElementById("totalIngresos").innerText =
    `$ ${totalIngresos.toLocaleString("es-CO")}`;
  document.getElementById("totalGastos").innerText =
    `$ -${totalGastos.toLocaleString("es-CO")}`;
  document.getElementById("saldoNeto").innerText =
    `$ ${saldoNeto.toLocaleString("es-CO")}`;

  dibujarGrafico(totalIngresos, totalGastos);
}


function dibujarGrafico(ingresos, gastos) {
  const ctx = document.getElementById("graficoResumen").getContext("2d");
  if (miGrafico) miGrafico.destroy();
  if (ingresos === 0 && gastos === 0) return;

  miGrafico = new Chart(ctx, {
    type: "doughnut",
    data: {
      labels: ["Ingresos", "Gastos"],
      datasets: [
        {
          data: [ingresos, gastos],
          backgroundColor: ["#198754", "#ED1C24"],
          borderWidth: 0,
        },
      ],
    },
    options: {
      responsive: true,
      plugins: { legend: { position: "bottom" } },
    },
  });
}


document.getElementById("btnFiltrar").addEventListener("click", () => {
  const fechaInicio = document.getElementById("filtroFechaInicio").value;
  const fechaFin = document.getElementById("filtroFechaFin").value;
  const tipo = document.getElementById("filtroTipo").value;

  let datosFiltrados = todasLasTransacciones;

  if (fechaInicio)
    datosFiltrados = datosFiltrados.filter((t) => t.date >= fechaInicio);
  if (fechaFin)
    datosFiltrados = datosFiltrados.filter((t) => t.date <= fechaFin);
  if (tipo !== "TODOS")
    datosFiltrados = datosFiltrados.filter((t) => t.type === tipo);

  actualizarVista(datosFiltrados);
});

document.getElementById("btnLimpiar").addEventListener("click", () => {
  document.getElementById("filtroFechaInicio").value = "";
  document.getElementById("filtroFechaFin").value = "";
  document.getElementById("filtroTipo").value = "TODOS";
  actualizarVista(todasLasTransacciones);
});

formTransaccion.onsubmit = async (e) => {
  e.preventDefault();

  const usuarioIdReal = localStorage.getItem("userId");
  const transaccion = {
    type: document.getElementById("tipoTx").value,
    amount: parseFloat(document.getElementById("montoTx").value),
    description: document.getElementById("descTx").value,
    date: new Date().toISOString().split("T")[0],
    user: { id_user: parseInt(usuarioIdReal) },
  };

  const token = localStorage.getItem("token");
  try {
    const response = await fetch(`${API_URL}/Transactions/saveTransaction`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(transaccion),
    });

    if (response.ok) {
      Swal.fire(
        "¡Guardado!",
        "La transacción se registró con éxito",
        "success",
      );
      document
        .getElementById("modalTransaccion")
        .querySelector(".btn-close")
        .click();
      formTransaccion.reset();
      cargarDashboardReal();
    } else {
      Swal.fire("Error", "No se pudo guardar la transacción.", "error");
    }
  } catch (error) {
    Swal.fire("Error de red", "Falla al conectar con el servidor", "error");
  }
};

async function eliminarTransaccion(id) {
  const confirmacion = await Swal.fire({
    title: "¿Estás seguro?",
    text: "¡No podrás revertir esto!",
    icon: "warning",
    showCancelButton: true,
    confirmButtonColor: "#ED1C24",
    cancelButtonColor: "#6c757d",
    confirmButtonText: "Sí, eliminar",
    cancelButtonText: "Cancelar",
  });

  if (confirmacion.isConfirmed) {
    const token = localStorage.getItem("token");
    try {
      const response = await fetch(
        `${API_URL}/Transactions/deleteTransaction/${id}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        },
      );

      if (response.ok) {
        Swal.fire("¡Eliminado!", "El movimiento ha sido borrado.", "success");
        cargarDashboardReal(); // Recargar la tabla
      } else {
        Swal.fire("Error", "No se pudo eliminar", "error");
      }
    } catch (error) {
      Swal.fire("Error de red", "Falla al conectar con el servidor", "error");
    }
  }
}


const formEditarTransaccion = document.getElementById("formEditarTransaccion");

window.abrirModalEditar = function (id) {
  const tx = todasLasTransacciones.find((t) => t.id_transaction === id);
  if (tx) {
    document.getElementById("editIdTx").value = tx.id_transaction;
    document.getElementById("editTipoTx").value = tx.type;
    document.getElementById("editMontoTx").value = tx.amount;
    document.getElementById("editDescTx").value = tx.description;

    // Abrimos el modal de Bootstrap
    const modal = new bootstrap.Modal(
      document.getElementById("modalEditarTransaccion"),
    );
    modal.show();
  }
};

// 7.2 Enviar los datos editados al backend
formEditarTransaccion.onsubmit = async (e) => {
  e.preventDefault();

  const id = document.getElementById("editIdTx").value;
  const usuarioIdReal = localStorage.getItem("userId");

  // Objeto con los datos actualizados
  const transaccionActualizada = {
    type: document.getElementById("editTipoTx").value,
    amount: parseFloat(document.getElementById("editMontoTx").value),
    description: document.getElementById("editDescTx").value,
    date: new Date().toISOString().split("T")[0],
    user: { id_user: parseInt(usuarioIdReal) },
  };

  const token = localStorage.getItem("token");
  try {
    const response = await fetch(
      `${API_URL}/Transactions/updateTransaction/${id}`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(transaccionActualizada),
      },
    );

    if (response.ok) {
      Swal.fire(
        "¡Actualizado!",
        "La transacción se modificó con éxito",
        "success",
      );

      // Cerrar el modal correctamente
      const modalElement = document.getElementById("modalEditarTransaccion");
      const modalInstance = bootstrap.Modal.getInstance(modalElement);
      modalInstance.hide();

      cargarDashboardReal(); // Recargar la tabla
    } else {
      Swal.fire("Error", "No se pudo actualizar.", "error");
    }
  } catch (error) {
    Swal.fire("Error de red", "Falla al conectar con el servidor", "error");
  }
};



document.getElementById("btnExportarCSV").addEventListener("click", () => {
    // 1. Verificamos si hay datos para exportar
    if (datosVisibles.length === 0) {
        Swal.fire('Vacío', 'No hay transacciones para exportar.', 'info');
        return;
    }

    let csvContent = "\uFEFFFecha,Usuario,Descripción,Tipo,Monto\n";
    datosVisibles.forEach(t => {
        const fecha = t.date;
        const usuario = t.user && t.user.name ? t.user.name : "Usuario";
        const descripcion = `"${t.description}"`; 
        const tipo = t.type;
        const monto = t.amount;
        csvContent += `${fecha},${usuario},${descripcion},${tipo},${monto}\n`;
    });

    // 4. Creamos el archivo virtual (Blob)
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Reporte_Financiero_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
});