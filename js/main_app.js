// js/main_app.js - Обновленный центральный контроллер для NLSP v7.1

let db; // Подключение к БД будет здесь
let config;
let currentTemplate = {}; // Текущий активный шаблон
let currentLabelData = {}; // Данные для текущей этикетки
let employees = []; // Список сотрудников
const blockSize = 100; // Размер блока в px для сетки (примерный)

async function initApp() {
    console.log("Инициализация NLSP v7.1...");
    try {
        config = await fetchConfig();
        console.log("Конфигурация загружена:", config);

        // Инициализация БД
        if (config.db_settings.type === 'indexeddb') {
            initIndexedDB(); // Вызов функции из db_manager.js
        }

        // Загрузка сотрудников
        loadEmployees();

        // Загрузка шаблонов
        loadTemplatesIntoSelector();

        // Показываем первую секцию (например, Конструктор)
        showSection('labelEditor');

        // Инициализация превью
        updatePreview();

    } catch (error) {
        console.error("Ошибка инициализации:", error);
        alert("Ошибка при запуске NLSP: " + error.message);
    }
}

async function fetchConfig() {
    const response = await fetch('config.json');
    if (!response.ok) throw new Error('Не удалось загрузить config.json');
    return response.json();
}

// --- Логика навигации ---
function showSection(sectionId) {
    // Скрываем все секции
    document.querySelectorAll('.app-section').forEach(sec => sec.classList.add('hidden'));
    // Показываем выбранную
    document.getElementById(sectionId).classList.remove('hidden');
    // Можете добавить логику обновления данных для секции при показе
    if (sectionId === 'preview') {
        updateFinalPreview(); // Обновляем превью этикетки при переходе на вкладку
    }
}

// --- Логика Конструктора ---
function addBlock(type) {
    let blockElement;
    switch (type) {
        case 'text':
            blockElement = document.createElement('div');
            blockElement.className = 'editable-block';
            blockElement.contentEditable = true;
            blockElement.textContent = 'Новый текст';
            break;
        case 'qrcode':
            blockElement = document.createElement('div');
            blockElement.id = `qrcode-${Date.now()}`; // Уникальный ID
            blockElement.className = 'qrcode-block';
            // QR-код будет сгенерирован позже
            break;
        case 'line':
            blockElement = document.createElement('hr');
            blockElement.className = 'line-block';
            break;
        // ... другие типы блоков (table, customHtml)
        default:
            console.warn("Тип блока не поддерживается:", type);
            return;
    }
    if (blockElement) {
        document.getElementById('label-content-preview').appendChild(blockElement);
        updatePreview(); // Обновляем привязку событий и генерацию QR
    }
}

function editElement(event) {
    // Проверяем, был ли клик по редактируемому элементу
    if (event.target.classList.contains('editable-block')) {
        event.target.focus(); // Устанавливаем фокус для редактирования
    }
}

function toggleLogo() {
    const logoStatus = document.getElementById('logo-status');
    const previewArea = document.getElementById('label-content-preview');
    if (previewArea.classList.toggle('logo-enabled')) {
        logoStatus.textContent = 'Есть';
        // Добавить изображение логотипа в превью (временно div)
        const logoDiv = document.createElement('div');
        logoDiv.id = 'company-logo';
        logoDiv.textContent = '[LOGO]';
        logoDiv.style.position = 'absolute'; // Или другое позиционирование
        logoDiv.style.top = '10px';
        logoDiv.style.left = '10px';
        previewArea.insertBefore(logoDiv, previewArea.firstChild);
    } else {
        logoStatus.textContent = 'Нет';
        const logoEl = document.getElementById('company-logo');
        if (logoEl) logoEl.remove();
    }
}

// --- Логика данных этикетки ---
function updateLabelDataFromInputs() {
    currentLabelData = {
        name: document.getElementById('label-name').value || 'Новый продукт',
        openDate: document.getElementById('label-open-date').value,
        expiryAuto: document.getElementById('label-expiry-auto').value, // Может вычисляться позже
        postOpenHours: parseInt(document.getElementById('label-post-open-hours').value) || 24,
        openedBy: document.getElementById('label-opened-by').value || document.getElementById('label-opened-by-custom').value || '',
        batchNumber: document.getElementById('label-batch-number').value || '',
        storageCond: document.getElementById('label-storage-cond').value || '-',
        allergens: document.getElementById('label-allergens').value || ''
    };
    console.log("Данные этикетки обновлены:", currentLabelData);
    updatePreview(); // Обновляем превью с новыми данными
}

// --- Логика Превью ---
function updatePreview() {
    // Обновляем привязку события редактирования
    document.querySelectorAll('.editable-block').forEach(el => {
        el.onclick = (e) => e.target.focus();
    });

    // Обновляем QR-коды
    document.querySelectorAll('.qrcode-block').forEach(qrContainer => {
        // Очищаем старый QR-код
        qrContainer.innerHTML = '';
        // Генерируем новый на основе данных этикетки или шаблона
        const qrData = JSON.stringify(currentLabelData); // Пример данных
        new QRCode(qrContainer, {
            text: qrData,
            width: 50, // Размер QR-кода
            height: 50,
            correctLevel : QRCode.CorrectLevel.H // Уровень коррекции ошибок
        });
    });
}

function updateFinalPreview() {
    const finalPreviewDiv = document.getElementById('final-label-preview');
    // Копируем содержимое превью конструктора в финальное превью
    // Важно: копировать стили и обработчики аккуратно
    finalPreviewDiv.innerHTML = document.getElementById('label-content-preview').innerHTML;
    // Повторно генерируем QR-коды в финальном превью
    finalPreviewDiv.querySelectorAll('.qrcode-block').forEach(qrContainer => {
        qrContainer.innerHTML = ''; // Очищаем
        const qrData = JSON.stringify(currentLabelData);
        new QRCode(qrContainer, {
            text: qrData,
            width: 50,
            height: 50,
            correctLevel : QRCode.CorrectLevel.H
        });
    });
    console.log("Финальное превью обновлено.");
}

// --- Логика Печати ---
function performPrint() {
    const format = document.getElementById('print-format').value;
    const orientation = document.getElementById('print-orientation').value;
    const widthMM = parseFloat(document.getElementById('template-width-mm').value);
    const heightMM = parseFloat(document.getElementById('template-height-mm').value);

    // Печать с использованием print-js или стандартного окна печати
    // printJS({
    //     printable: 'final-label-preview', // ID элемента для печати
    //     type: 'html',
    //     targetStyles: ['*'], // Применить все стили CSS
    //     style: `@page { size: ${widthMM}mm ${heightMM}mm; margin: 0; }` // Пример стиля страницы
    // });

    // Пока используем стандартную печать с предупреждением о настройках
    alert("Перед печатью убедитесь, что в настройках принтера выбран правильный размер бумаги/этикетки, масштабирование отключено и поля равны 0 мм.");
    window.print(); // Открывает стандартное окно печати
}

function checkQRContent() {
    // Просто выводим данные, которые будут в QR-коде
    console.log("Данные для QR-кода:", JSON.stringify(currentLabelData));
    alert("Данные QR-кода выведены в консоль разработчика (F12 -> Console).");
}

// --- Логика Управления Шаблонами (упрощенно) ---
function exportCurrentTemplate() {
    // Собираем данные текущего шаблона (блоки, стили и т.д.)
    // В реальности это будет сложнее
    const templateData = {
        name: "Текущий Шаблон Экспорт",
        blocks: Array.from(document.getElementById('label-content-preview').children).map(child => ({
            type: child.tagName.toLowerCase(),
            content: child.textContent || child.innerHTML, // Упрощение
            className: child.className
        })),
        settings: {
            widthMM: parseFloat(document.getElementById('template-width-mm').value),
            heightMM: parseFloat(document.getElementById('template-height-mm').value)
        }
    };

    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(templateData, null, 2));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", `nls_template_export_${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.json`);
    document.body.appendChild(downloadAnchorNode); // required for firefox
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
}

function importTemplateFromFile(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const importedTemplate = JSON.parse(e.target.result);
            console.log("Импортированный шаблон:", importedTemplate);
            // Здесь должна быть логика применения шаблона к интерфейсу
            // Пока просто выводим сообщение
            alert("Шаблон импортирован (логика применения не реализована в этом примере).");
            // loadTemplate(importedTemplate); // Вызовите функцию загрузки шаблона
        } catch (err) {
            console.error("Ошибка при импорте шаблона:", err);
            alert("Ошибка при чтении файла шаблона. Убедитесь, что это корректный JSON.");
        }
    };
    reader.readAsText(file);
}

// --- Логика Сотрудников ---
function loadEmployees() {
    // Загрузка из БД или из фиксированного списка для примера
    employees = JSON.parse(localStorage.getItem('nls_employees') || '[]'); // Используем localStorage как временную замену БД
    updateEmployeeSelects();
    renderEmployeeList();
}

function addEmployee() {
    const input = document.getElementById('new-employee-name');
    const name = input.value.trim();
    if (!name) return;

    if (!employees.includes(name)) {
        employees.push(name);
        localStorage.setItem('nls_employees', JSON.stringify(employees)); // Сохраняем в localStorage
        input.value = ''; // Очищаем поле ввода
        updateEmployeeSelects();
        renderEmployeeList();
        console.log("Сотрудник добавлен:", name);
    } else {
        alert("Сотрудник с таким именем уже существует.");
    }
}

function updateEmployeeSelects() {
    const selects = [document.getElementById('label-opened-by'), document.getElementById('quick-opened-by')];
    selects.forEach(select => {
        select.innerHTML = '<option value="">-- Выберите сотрудника --</option>';
        employees.forEach(emp => {
             const option = document.createElement('option');
             option.value = emp;
             option.textContent = emp;
             select.appendChild(option);
        });
    });
}

function renderEmployeeList() {
    const listElement = document.getElementById('employee-list');
    listElement.innerHTML = '';
    employees.forEach(emp => {
        const li = document.createElement('li');
        li.textContent = emp;
        // Добавьте кнопку удаления при желании
        listElement.appendChild(li);
    });
}

// --- Логика Управления Данными ---
function fullExport() {
    // Экспортирует все данные (шаблоны, сотрудники, продукты)
    const exportData = {
        templates: JSON.parse(localStorage.getItem('nls_templates') || '[]'),
        employees: employees,
        products: JSON.parse(localStorage.getItem('nls_products') || '[]') // Пример
    };

    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(exportData, null, 2));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", `nls_full_export_${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.json`);
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
}

function fullImportFromFile(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const importedData = JSON.parse(e.target.result);
            console.log("Импортированные данные:", importedData);
            // Сохраняем данные (в БД или localStorage)
            if (importedData.employees) {
                localStorage.setItem('nls_employees', JSON.stringify(importedData.employees));
                employees = importedData.employees;
                updateEmployeeSelects();
                renderEmployeeList();
            }
            // Сохраните шаблоны, продукты и т.д.
            if (importedData.templates) {
                localStorage.setItem('nls_templates', JSON.stringify(importedData.templates));
            }
            alert("Данные успешно импортированы.");
        } catch (err) {
            console.error("Ошибка при импорте данных:", err);
            alert("Ошибка при чтении файла данных. Убедитесь, что это корректный JSON экспорта NLS.");
        }
    };
    reader.readAsText(file);
}

function confirmFullReset() {
    if (confirm("Вы уверены, что хотите полностью сбросить все данные (шаблоны, сотрудники, продукты)? Это действие нельзя отменить.")) {
        localStorage.removeItem('nls_employees');
        localStorage.removeItem('nls_templates');
        localStorage.removeItem('nls_products');
        employees = [];
        updateEmployeeSelects();
        renderEmployeeList();
        // Очистите другие элементы localStorage при необходимости
        console.log("Данные сброшены.");
        alert("Все данные сброшены.");
    }
}

// --- Обработчики событий для данных ---
document.getElementById('label-name').addEventListener('input', updateLabelDataFromInputs);
document.getElementById('label-open-date').addEventListener('change', updateLabelDataFromInputs);
document.getElementById('label-post-open-hours').addEventListener('input', updateLabelDataFromInputs);
// ... добавьте обработчики для других полей данных этикетки

// Вызов инициализации при загрузке DOM
document.addEventListener('DOMContentLoaded', initApp);

// --- Стили для новых элементов (можно добавить в style.css) ---
const dynamicStyle = document.createElement('style');
dynamicStyle.textContent = `
    .hidden { display: none !important; }
    .app-section { padding: 20px; margin: 10px 0; border: 1px solid #ccc; background-color: #fff; }
    .editor-preview-area { border: 2px dashed #aaa; padding: 10px; min-height: 200px; background-color: #fafafa; position: relative; } /* Пример фона */
    .editor-preview-area.logo-enabled { background-image: url('assets/logo_placeholder.png'); background-repeat: no-repeat; background-position: 10px 10px; background-size: 40px; } /* Пример стиля с логотипом */
    .editable-block { display: inline-block; padding: 2px; border: 1px dotted #999; cursor: text; }
    .qrcode-block { display: inline-block; margin: 5px; }
    .line-block { margin: 10px 0; }
    .nav-btn { display: inline-block; margin: 5px; padding: 10px; background-color: #e0e0e0; border: none; cursor: pointer; border-radius: 3px; }
    .nav-btn:hover { background-color: #d0d0d0; }
    .label-preview-container { border: 1px solid black; padding: 10px; background-color: white; width: fit-content; } /* Пример стиля превью печати */
    .printing-tips { margin-top: 10px; font-size: 0.9em; color: #666; }
`;
document.head.appendChild(dynamicStyle);
