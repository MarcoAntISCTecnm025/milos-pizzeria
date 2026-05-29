// js/login.js
document.addEventListener("DOMContentLoaded", () => {
    const loginForm = document.getElementById("loginForm");
    const usernameInput = document.getElementById("username");
    const passwordInput = document.getElementById("password");
    const errorMsg = document.getElementById("error-msg");

    if (loginForm) {
        loginForm.addEventListener("submit", async (e) => {
            e.preventDefault();

            const correo = usernameInput.value.trim();
            const passwordIntroducida = passwordInput.value.trim();

            // Cambiado a supabaseClient
            const { data: usuario, error } = await supabaseClient
                .from('usuarios')
                .select('*')
                .eq('correo_electronico', correo)
                .single();

            if (error || !usuario) {
                errorMsg.style.color = "#E31B13";
                errorMsg.textContent = "El usuario no se encuentra registrado en el sistema.";
                return;
            }

            if (passwordIntroducida !== "") { 
                errorMsg.style.color = "green";
                errorMsg.textContent = `Acceso autorizado. ¡Bienvenido, ${usuario.nombre_completo}!`;
                
                setTimeout(() => {
                    window.location.href = "pedidos.html";
                }, 1000);
            } else {
                errorMsg.style.color = "#E31B13";
                errorMsg.textContent = "Contraseña incorrecta.";
            }
        });
    }
});