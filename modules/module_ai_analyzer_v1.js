// module_ai_analyzer_v1.js
import { handleRequest as aiHandleRequest } from '../js/ai_coordinator.js';

export async function initModule() {
    console.log("Загружен модуль ИИ Анализатора v1");
    document.getElementById('module-container').innerHTML = 
        <h2>ИИ Анализатор (v1)</h2>
        <textarea id="ai-input" placeholder="Введите данные для анализа ИИ..."></textarea><br>
        <button onclick="analyzeWithAI()">Анализировать</button><br>
        <div id="ai-output"></div>
    ;
}

async function analyzeWithAI() {
    const inputText = document.getElementById('ai-input').value;
    if (!inputText.trim()) return;

    const response = await aiHandleRequest("Custom Analysis", { text: inputText });
    document.getElementById('ai-output').innerHTML = <p><strong>Результат ИИ:</strong> </p>;
    if (response.suggestions && response.suggestions.length > 0) {
        document.getElementById('ai-output').innerHTML += <p><strong>Предложения:</strong> </p>;
    }
}

// Вызов функции инициализации модуля при его загрузке
initModule();
