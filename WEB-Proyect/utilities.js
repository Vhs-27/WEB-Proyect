// IMPORTANTE: Importamos las librerías de Firebase directamente desde Google (CDN)
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getFirestore, collection, addDoc, getDocs, query, where, getDoc } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

// ==========================================
// 1. CONFIGURACIÓN SEGURA (Paso a Producción)
// ==========================================

// Función interna para "ocultar" la configuración básica
// En un entorno de compilación real (Webpack/Vite), esto iría en variables de entorno (.env)
const _getConfig = () => {
    return {
        // REEMPLAZA ESTO CON TUS DATOS DE FIREBASE CONSOLE
        apiKey: "AIzaSyC3iz_8uTZEn37DQVwrPuAa2TmCdw49_60",
        authDomain: "telesalespro-e46d5.firebaseapp.com",
        projectId: "telesalespro-e46d5",
        storageBucket: "telesalespro-e46d5.firebasestorage.app",
        messagingSenderId: "835919798340",
        appId: "1:835919798340:web:eb566258dea263ecd85c11",
        measurementId: "G-K7QQGJ1NLZ"
    };
};

// Inicialización de Firebase
const app = initializeApp(_getConfig());
const db = getFirestore(app);
const auth = getAuth(app);

// Constantes de Negocio
export const PLANS = {
    Pro8: {name: 'Plan Pro8', cost: '$169 MXN', benefits: ['8GB de Navegacion', 'WhatSapp, Instagram y Facebook Ilimitadas', 'Youtube x3 Meses y TikTok x6 Meses Ilimitados', 'Llamadas/SMS Ilimitados'] },
    Pro10: {name: 'Plan Pro10', cost: '$199 MXN', benefits: ['10GB de Navegacion + 10GB x3 Meses', 'WhatSapp, Instagram y Facebook Ilimitadas', 'Youtube x3 Meses y TikTok x6 Meses Ilimitados', 'Llamadas/SMS Ilimitados'] },
    Pro12: {name: 'Plan Pro12', cost: '$229 MXN', benefits: ['12GB de Navegacion + 10GB x3 Meses', 'WhatSapp, Instagram y Facebook Ilimitadas', 'Youtube x3 Meses y TikTok x6 Meses Ilimitados', 'Llamadas/SMS Ilimitados'] },
    Pro14: {name: 'Plan Pro14', cost: '$259 MXN', benefits: ['14GB de Navegacion + 10GB x3 Meses', 'WhatSapp, Instagram y Facebook Ilimitadas', 'Youtube x3 Meses y TikTok x6 Meses Ilimitados', 'Llamadas/SMS Ilimitados'] },
    Pro18: {name: 'Plan Pro18', cost: '$299 MXN', benefits: ['18GB de Navegacion/36GB x1 Mes', 'WhatSapp, Instagram, Facebook y Spotify Ilimitadas', 'Aplica descuento del 15% x3 Meses', 'Llamadas/SMS Ilimitados'] },
    Pro25: {name: 'Plan Pro25', cost: '$349 MXN', benefits: ['25GB de Navegacion/50GB x3 Mes', 'WhatSapp, Instagram, Facebook, Spotify, Youtube y TikTok Ilimitadas', 'Licencia de PERPLEXITY PRO x12 meses, Youtube Premium x3 meses, Aplica descuento del 15% x3 Meses', 'Llamadas/SMS Ilimitados'] },
    Pro35: {name: 'Plan Pro35', cost: '$449 MXN', benefits: ['35GB de Navegacion/70GB x3 Mes', 'WhatSapp, Instagram, Facebook, Spotify, Youtube y TikTok Ilimitadas', 'Licencia de PERPLEXITY PRO x12 meses, Youtube Premium x3 meses, Aplica descuento del 15% x3 Meses', 'Llamadas/SMS Ilimitados'] },
};

export const STATES = ["Aguascalientes", "Baja California", "CDMX", "Jalisco", "Nuevo León", "Veracruz", "Yucatán", "Zacatecas"]; // (Lista resumida para el ejemplo)
export const SELLERS = ["Derek Mora", "Maria Fernanda"];

// ==========================================
// 2. FUNCIONES DE BASE DE DATOS (Firestore)
// ==========================================

// Guardar Cliente (Nueva Venta)
export async function db_registerClient(clientData) {
    try {
        // Verificamos si ya existe (Doble check de seguridad)
        const exists = await db_getClientByCurp(clientData.curp);
        if (exists) throw new Error("La CURP ya está registrada en el sistema.");

        const docRef = await addDoc(collection(db, "ventas"), clientData);
        return docRef.id;
    } catch (e) {
        console.error("Error añadiendo documento: ", e);
        throw e;
    }
}

// Consultar Cliente
export async function db_getClientByCurp(curp) {
    const q = query(collection(db, "ventas"), where("curp", "==", curp));
    const querySnapshot = await getDocs(q);
    
    if (!querySnapshot.empty) {
        // Retornamos el primer resultado encontrado
        return querySnapshot.docs[0].data();
    }
    return null;
}

// Obtener todos para reporte
export async function db_getAllClients() {
    const querySnapshot = await getDocs(collection(db, "ventas"));
    const clients = [];
    querySnapshot.forEach((doc) => {
        clients.push(doc.data());
    });
    return clients;
}

// ==========================================
// 3. GESTIÓN DE SESIÓN (Firebase Auth)
// ==========================================

export async function auth_login(email, password) {
    try {
        await signInWithEmailAndPassword(auth, email, password);
        return true;
    } catch (error) {
        console.error("Error Login:", error.code);
        throw error;
    }
}

export async function auth_logout() {
    try {
        await signOut(auth);
        sessionStorage.removeItem('tsp_user'); // Limpieza local
        window.location.href = 'index.html';
    } catch (error) {
        console.error("Error Logout:", error);
    }
}

// Observador de estado (Seguridad)
export function auth_monitor(currentPage) {
    onAuthStateChanged(auth, (user) => {
        if (user) {
            // Usuario logueado
            sessionStorage.setItem('tsp_user', user.email);
            const navUser = document.getElementById('nav-username');
            if(navUser) navUser.textContent = user.email.split('@')[0];
            
            if(currentPage === 'login') window.location.href = 'consulta.html';
        } else {
            // Usuario no logueado
            if(currentPage !== 'login') window.location.href = 'index.html';
        }
    });
}

// ==========================================
// 4. UTILIDADES UI
// ==========================================

export function ui_showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    const colorClass = type === 'success' ? 'bg-green-500' : 'bg-red-500';
    const icon = type === 'success' ? 'fa-check' : 'fa-exclamation-circle';

    toast.className = `${colorClass} text-white px-6 py-3 rounded-lg shadow-lg flex items-center gap-3 transform transition-all duration-500 translate-x-full opacity-0`;
    toast.innerHTML = `<i class="fa-solid ${icon}"></i> <span>${message}</span>`;
    
    container.appendChild(toast);
    setTimeout(() => toast.classList.remove('translate-x-full', 'opacity-0'), 10);
    setTimeout(() => {
        toast.classList.add('translate-x-full', 'opacity-0');
        setTimeout(() => toast.remove(), 500);
    }, 3000);
}

export function ui_formatPhone(str) {
    if (!str) return '';
    const cleaned = ('' + str).replace(/\D/g, '');
    const match = cleaned.match(/^(\d{3})(\d{3})(\d{4})$/);
    if (match) return '(' + match[1] + ') ' + match[2] + '-' + match[3];
    return str;
}

export function ui_toggleDarkMode() {
    document.documentElement.classList.toggle('dark');
}

// Generador de PDF (Ahora importa datos de Firebase)
export async function ui_generateReport() {
    const { jsPDF } = window.jspdf; // jspdf sigue siendo global por la librería CDN
    
    ui_showToast("Descargando datos del servidor...", "success");
    const clients = await db_getAllClients(); // Llama a Firebase
    
    if (clients.length === 0) {
        ui_showToast('No hay ventas registradas.', 'error');
        return;
    }

    clients.sort((a, b) => new Date(b.registrationDate) - new Date(a.registrationDate));

    const tableData = clients.map(client => {
        const plan = PLANS[client.planKey];
        let phones = client.phone;
        if(client.phone2) phones += ", " + client.phone2;

        return [
            new Date(client.registrationDate).toLocaleDateString(),
            client.folio,
            client.name,
            client.curp,
            plan ? plan.name : 'Desc.',
            phones,
            plan ? plan.cost : '-',
            "Día 25"
        ];
    });

    const doc = new jsPDF();
    doc.text("Reporte Mensual de Ventas - LIVE DATA", 14, 22);
    
    doc.autoTable({
        head: [['Fecha', 'Folio', 'Cliente', 'CURP', 'Plan', 'Teléfonos', 'Costo', 'Pago']],
        body: tableData,
        startY: 30,
        theme: 'grid',
        styles: { fontSize: 8 }
    });

    doc.save(`Reporte_Ventas_Cloud_${new Date().toISOString().slice(0,10)}.pdf`);
    ui_showToast('Reporte generado', 'success');
}