// js/menu-inicio.js
document.addEventListener("DOMContentLoaded", async () => {
    // Consultar las pizzas activas en Supabase para mostrarlas en la landing page
    const { data: productos, error } = await supabaseClient
        .from('productos')
        .select('*')
        .eq('disponible', true);

    if (error) {
        console.error("Error cargando el preview en el inicio:", error);
        return;
    }

    const previewGrid = document.getElementById("preview-menu-inicio");
    if (previewGrid && productos) {
        previewGrid.innerHTML = ""; // Remover mensaje de carga

        // Mostramos únicamente las primeras 3 pizzas registradas en la BD a modo de catálogo rápido
        const limiteProductos = productos.slice(0, 3);

        limiteProductos.forEach(producto => {
            let rutaImagen = "img/pizza-default.jpg";
            const nombreNormalizado = producto.nombre.toLowerCase();
            
            if (nombreNormalizado.includes("pepperoni")) {
                rutaImagen = "img/pizza-pepperoni.jpg";
            } else if (nombreNormalizado.includes("mexicana")) {
                rutaImagen = "img/pizza-mexicana.jpg";
            } else if (nombreNormalizado.includes("hawaiana")) {
                rutaImagen = "img/pizza-hawaiana.jpg";
            }

            const card = document.createElement("article");
            card.className = "pizza-card";
            card.innerHTML = `
                <img src="${rutaImagen}" alt="${producto.nombre}" class="pizza-img">
                <h3>${producto.nombre}</h3>
                <p>${producto.descripcion || 'Especialidad elaborada al momento.'}</p>
                <span class="price">$${Number(producto.precio).toFixed(2)}</span>
                <button class="btn btn-agregar" data-pizza="${producto.nombre}">Agregar al Carrito</button>
            `;
            previewGrid.appendChild(card);
        });
    }

    // Evento de redirección segura hacia el formulario de pedidos
    document.addEventListener("click", (e) => {
        if (e.target.classList.contains("btn-agregar")) {
            const pizzaName = e.target.getAttribute("data-pizza");
            window.location.href = `contacto.html?pizza=${encodeURIComponent(pizzaName)}`;
        }
    });
});