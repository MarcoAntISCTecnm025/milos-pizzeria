// js/productos.js
export async function cargarProductosEnDashboard() {
    const { data, error } = await supabaseClient
        .from('productos')
        .select('*');

    if (error) return;

    const lista = document.getElementById("lista-productos-dashboard");
    lista.innerHTML = ""; // Limpiar antes de pintar

    data.forEach(prod => {
        const item = document.createElement("div");
        item.className = `producto-item ${prod.disponible ? '' : 'desactivado'}`;
        item.innerHTML = `
            <span>${prod.nombre}</span>
            <button class="btn-toggle" data-id="${prod.id}" data-estado="${prod.disponible}">
                ${prod.disponible ? 'Desactivar' : 'Activar'}
            </button>
        `;
        lista.appendChild(item);
    });
}

// Función para cambiar disponibilidad
export async function toggleDisponibilidad(id, estadoActual) {
    const { error } = await supabaseClient
        .from('productos')
        .update({ disponible: !estadoActual })
        .eq('id', id);

    if (!error) cargarProductosEnDashboard(); // Refrescar vista
}