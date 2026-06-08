// module_label_editor_v1.js
import { saveLabel } from '../js/db_manager.js';

export async function initModule() {
    console.log("Загружен модуль Конструктора этикеток v1");
    document.getElementById('module-container').innerHTML = 
        <h2>Конструктор этикеток (v1)</h2>
        <form id="label-form">
            <label for="label-name">Наименование:</label>
            <input type="text" id="label-name" required><br><br>
            <label for="label-expiry">Годен до:</label>
            <input type="date" id="label-expiry"><br><br>
            <button type="submit">Сохранить этикетку</button>
        </form>
    ;

    document.getElementById('label-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('label-name').value;
        const expiry = document.getElementById('label-expiry').value;
        const labelData = { name, expiry, timestamp: new Date().toISOString() };
        await saveLabel(labelData);
        alert('Этикетка сохранена!');
    });
}

// Вызов функции инициализации модуля при его загрузке
initModule();
