import { defaultMasterList } from './data.js';

let masterList = JSON.parse(localStorage.getItem('plantMasterList')) || defaultMasterList;
let historyLog = JSON.parse(localStorage.getItem('plantHistoryLog')) || {};

window.onload = function() {
    if (!localStorage.getItem('plantMasterList')) {
        localStorage.setItem('plantMasterList', JSON.stringify(defaultMasterList));
    }
    
    // Set default HTML week input to current week
    document.getElementById('weekSelect').value = getCurrentWeekString();
    
    // Attach event listeners to buttons
    document.getElementById('weekSelect').addEventListener('change', renderApp);
    document.getElementById('addPlantBtn').addEventListener('click', addNewPlant);
    document.getElementById('exportBtn').addEventListener('click', exportData);
    
    renderApp();
};

function getCurrentWeekString() {
    const now = new Date();
    const target = new Date(now.valueOf());
    const dayNr = (now.getDay() + 6) % 7;
    target.setDate(target.getDate() - dayNr + 3);
    const firstThursday = target.valueOf();
    target.setMonth(0, 1);
    if (target.getDay() !== 4) { target.setMonth(0, 1 + ((4 - target.getDay()) + 7) % 7); }
    const weekNum = 1 + Math.ceil((firstThursday - target) / 604800000);
    return `${now.getFullYear()}-W${String(weekNum).padStart(2, '0')}`;
}

function renderApp() {
    renderGrid();
    calculateTrending();
}

function renderGrid() {
    const container = document.getElementById('categoriesContainer');
    container.innerHTML = '';
    const currentWeek = document.getElementById('weekSelect').value;
    const activeWeekData = historyLog[currentWeek] || [];

    for (const [category, items] of Object.entries(masterList)) {
        const block = document.createElement('div');
        block.className = 'category-block';
        
        const title = document.createElement('h3');
        title.className = 'category-title';
        title.innerText = category;
        block.appendChild(title);
        
        const grid = document.createElement('div');
        grid.className = 'plant-grid';
        
        items.sort().forEach(plant => {
            const item = document.createElement('div');
            const isSelected = activeWeekData.includes(plant);
            item.className = `plant-item ${isSelected ? 'selected' : ''}`;
            item.innerText = plant;
            item.onclick = () => togglePlant(currentWeek, plant);
            grid.appendChild(item);
        });
        
        block.appendChild(grid);
        container.appendChild(block);
    }
}

function togglePlant(week, plant) {
    if (!historyLog[week]) historyLog[week] = [];
    const index = historyLog[week].indexOf(plant);
    if (index > -1) {
        historyLog[week].splice(index, 1);
    } else {
        historyLog[week].push(plant);
    }
    localStorage.setItem('plantHistoryLog', JSON.stringify(historyLog));
    renderApp();
}

function addNewPlant() {
    const nameInput = document.getElementById('newPlantName');
    const catSelect = document.getElementById('newPlantCategory');
    const name = nameInput.value.trim();
    const category = catSelect.value;

    if (!name) return alert("Please type a plant name!");
    
    if (!masterList[category].includes(name)) {
        masterList[category].push(name);
        localStorage.setItem('plantMasterList', JSON.stringify(masterList));
        nameInput.value = '';
        renderApp();
    } else {
        alert("This item already exists!");
    }
}

function calculateTrending() {
    const trendContainer = document.getElementById('trendingContainer');
    let frequencyMap = {};
    
    Object.values(masterList).flat().forEach(p => frequencyMap[p] = 0);
    
    Object.values(historyLog).forEach(weekData => {
        weekData.forEach(plant => {
            if (frequencyMap[plant] !== undefined) frequencyMap[plant]++;
        });
    });

    let sortedPlants = Object.entries(frequencyMap)
        .sort((a, b) => a[1] - b[1])
        .slice(0, 6);

    trendContainer.innerHTML = '';
    sortedPlants.forEach(([plant, count]) => {
        const span = document.createElement('span');
        span.className = 'trend-bar';
        span.innerHTML = `🛒 <b>${plant}</b> (${count} weeks)`;
        trendContainer.appendChild(span);
    });
}

function exportData() {
    let csvContent = "data:text/csv;charset=utf-8,Week,Plant_Name\n";
    
    for (const [week, plants] of Object.entries(historyLog)) {
        plants.forEach(plant => {
            csvContent += `${week},"${plant.replace(/"/g, '""')}"\n`;
        });
    }
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "my_plant_variety_history.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}