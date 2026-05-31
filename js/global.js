// js/global.js
function buscarPedido() {
    const input = document.getElementById("id-busqueda");
    const id = input.value.trim();
    
    if (id) {
        window.location.href = `seguimiento.html?id=${id}`;
    } else {
        alert("Por favor, ingresa el número de pedido.");
    }
}

// Opcional: permite buscar con la tecla Enter
document.addEventListener("DOMContentLoaded", () => {
    const input = document.getElementById("id-busqueda");
    if (input) {
        input.addEventListener("keypress", function(event) {
            if (event.key === "Enter") {
                buscarPedido();
            }
        });
    }
});