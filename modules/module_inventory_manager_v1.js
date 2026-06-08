// module_inventory_manager_v1.js
import { getLabels } from '../js/db_manager.js';

export async function initModule() {
    console.log("Загружен модуль Управления продуктами v1");
    document.getElementById('module-container').innerHTML = 
        <h2>Список продуктов (v1)</h2>
        <div id="product-list"></div>
        <button onclick="loadProducts()">Загрузить список</button>
    ;
}

async function loadProducts() {
    const labels = await getLabels({}); // Получить все
    const listDiv = document.getElementById('product-list');
    listDiv.innerHTML = '<ul>' + labels.map(l => <li> - </li>).join('') + '</ul>';
}

// Вызов функции инициализации модуля при его загрузке
initModule();
