const fs = require('fs');
const path = require('path');

const INPUT_DIR = path.join(__dirname, 'results');
const OUTPUT_DIR = path.join(__dirname, 'experement');

if (!fs.existsSync(INPUT_DIR)) {
    console.error(`Папка с JSON не найдена: ${INPUT_DIR}`);
    process.exit(1);
}
if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

const jsonFiles = fs.readdirSync(INPUT_DIR)
    .filter(f => f.startsWith('run-') && f.endsWith('.json'))
    .sort();

if (jsonFiles.length === 0) {
    console.error('Нет файлов run-*.json в папке concordia-metrics.');
    process.exit(1);
}

const testOrder = [];
const runs = [];

jsonFiles.forEach((file, idx) => {
    const filePath = path.join(INPUT_DIR, file);
    const content = fs.readFileSync(filePath, 'utf-8');
    const data = JSON.parse(content);
    if (!data.testResults || !Array.isArray(data.testResults)) {
        console.warn(`Файл ${file} не содержит testResults, пропускаем.`);
        return;
    }
    const runData = { runIndex: idx + 1, durations: {} };
    data.testResults.forEach(result => {
        const name = result.testName;
        const dur = result.durationMs;
        runData.durations[name] = dur;
        if (idx === 0 && !testOrder.includes(name)) {
            testOrder.push(name);
        }
    });
    runs.push(runData);
});

if (runs.length === 0) {
    console.error('Не удалось извлечь данные ни из одного файла.');
    process.exit(1);
}

const headers = ['Прогон', ...testOrder, 'Общее'];
const csvRows = [headers.join(',')];

runs.forEach(run => {
    const row = [run.runIndex];
    let total = 0;
    testOrder.forEach(test => {
        const val = run.durations[test] || 0;
        row.push(val);
        total += val;
    });
    row.push(total);
    csvRows.push(row.join(','));
});

const now = new Date();
const timestamp = now.toISOString()
    .replace(/:/g, '-')
    .replace(/\.(\d{3})Z/, '-$1Z');
const csvFileName = `test-durations-${timestamp}.csv`;
const csvPath = path.join(OUTPUT_DIR, csvFileName);
fs.writeFileSync(csvPath, csvRows.join('\n'));

console.log(`CSV-файл сохранён: ${csvPath}`);