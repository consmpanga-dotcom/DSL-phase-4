// Storage Key
const STORAGE_KEY = "lootSplitterState";

//  PHASE 4: Student ID (MUST MATCH FORMAT firstnameLastinitial)
const studentId = "consolateM";

// Application State
let lootArray = [];
let partySize = 1;

// DOM Elements
let partySizeInput = document.getElementById("partySize");
let lootNameInput = document.getElementById("lootName");
let lootValueInput = document.getElementById("lootValue");
let quantityInput = document.getElementById("quantity");

let addLootBtn = document.getElementById("addLootBtn");
let splitBtn = document.getElementById("splitBtn");
let resetBtn = document.getElementById("resetBtn");

let partyError = document.getElementById("partyError");
let lootError = document.getElementById("lootError");

let totalLootDisplay = document.getElementById("totalLoot");
let finalTotalDisplay = document.getElementById("finalTotal");
let perMemberDisplay = document.getElementById("perMember");

let noLootMessage = document.getElementById("noLootMessage");
let lootRows = document.getElementById("lootRows");

let resultsSection = document.getElementById("resultsSection");
let lootTotals = document.getElementById("lootTotals");

// 🔥 PHASE 4 UI
let serverMessage = document.getElementById("serverMessage");

// Events
addLootBtn.addEventListener("click", addLoot);
splitBtn.addEventListener("click", updateUI);
resetBtn.addEventListener("click", resetAll);

document.getElementById("syncBtn").addEventListener("click", syncToServer);
document.getElementById("loadBtn").addEventListener("click", loadFromServer);

partySizeInput.addEventListener("input", function () {
    saveState();
    updateUI();
});

// SAVE STATE
function saveState() {
    const state = {
        loot: lootArray,
        partySize: partySize
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

// RESTORE STATE
function restoreState() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return;

    try {
        const parsed = JSON.parse(saved);

        if (typeof parsed !== "object" || parsed === null) return;

        if (typeof parsed.partySize === "number" && parsed.partySize >= 1) {
            partySize = parsed.partySize;
            partySizeInput.value = partySize;
        }

        if (Array.isArray(parsed.loot)) {
            parsed.loot.forEach(item => {
                if (
                    item &&
                    typeof item.name === "string" &&
                    typeof item.value === "number" &&
                    typeof item.quantity === "number"
                ) {
                    lootArray.push(item);
                }
            });
        }

    } catch (e) {
        lootArray = [];
        partySize = 1;
    }
}

// ADD LOOT
function addLoot() {
    let name = lootNameInput.value.trim();
    let value = parseFloat(lootValueInput.value);
    let quantity = parseInt(quantityInput.value);

    lootError.textContent = "";

    if (name === "") return lootError.textContent = "Loot name required.";
    if (isNaN(value) || value < 0) return lootError.textContent = "Invalid value.";
    if (isNaN(quantity) || quantity < 1) return lootError.textContent = "Invalid quantity.";

    lootArray.push({ name, value, quantity });

    lootNameInput.value = "";
    lootValueInput.value = "";
    quantityInput.value = "";

    saveState();
    updateUI();
}

// REMOVE LOOT
function removeLoot(index) {
    lootArray.splice(index, 1);
    saveState();
    updateUI();
}

// RESET
function resetAll() {
    lootArray = [];
    partySize = 1;

    localStorage.removeItem(STORAGE_KEY);

    partySizeInput.value = 1;

    updateUI();
}

// UPDATE UI
function updateUI() {

    partyError.textContent = "";

    partySize = parseInt(partySizeInput.value);

    let total = 0;

    for (let i = 0; i < lootArray.length; i++) {
        total += lootArray[i].value * lootArray[i].quantity;
    }

    lootRows.innerHTML = "";

    for (let i = 0; i < lootArray.length; i++) {
        let row = document.createElement("div");
        row.className = "loot-row";

        row.innerHTML = `
            <div class="loot-cell">${lootArray[i].name}</div>
            <div class="loot-cell">$${lootArray[i].value.toFixed(2)}</div>
            <div class="loot-cell">${lootArray[i].quantity}</div>
            <div class="loot-cell">
                <button onclick="removeLoot(${i})">Remove</button>
            </div>
        `;

        lootRows.appendChild(row);
    }

    if (lootArray.length === 0) {
        noLootMessage.classList.remove("hidden");
        resultsSection.classList.add("hidden");
        splitBtn.disabled = true;
        totalLootDisplay.textContent = "0.00";
        return;
    }

    noLootMessage.classList.add("hidden");
    totalLootDisplay.textContent = total.toFixed(2);

    if (isNaN(partySize) || partySize < 1) {
        partyError.textContent = "Party size must be at least 1.";
        splitBtn.disabled = true;
        return;
    }

    let perMember = total / partySize;

    finalTotalDisplay.textContent = total.toFixed(2);
    perMemberDisplay.textContent = perMember.toFixed(2);

    resultsSection.classList.remove("hidden");
    splitBtn.disabled = false;
}

// INIT
document.addEventListener("DOMContentLoaded", function () {
    restoreState();
    updateUI();
});


// ===============================
// 🔥 PHASE 4: EXTERNAL SYNC
// ===============================

function syncToServer() {

    const payload = {
        studentId: studentId,
        state: {
            loot: lootArray,
            partySize: partySize
        }
    };

    fetch(`https://goldtop.hopto.org/save/${studentId}`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
    })
    .then(res => res.json())
    .then(data => {
        if (data.status === "saved") {
            serverMessage.textContent = "Sync successful!";
        } else {
            serverMessage.textContent = "Sync failed.";
        }
    })
    .catch(() => {
        serverMessage.textContent = "Network error during sync.";
    });
}

function loadFromServer() {

    fetch(`https://goldtop.hopto.org/load/${studentId}`)
        .then(res => {
            if (!res.ok) throw new Error("Network error");
            return res.json();
        })
        .then(data => {

            if (data.status === "empty") {
                serverMessage.textContent = "No server data.";
                return;
            }

            if (
                data.studentId !== studentId ||
                !Array.isArray(data.state.loot) ||
                typeof data.state.partySize !== "number"
            ) {
                serverMessage.textContent = "Invalid server data.";
                return;
            }

            lootArray = [...data.state.loot];
            partySize = data.state.partySize;
            partySizeInput.value = partySize;

            saveState();
            updateUI();

            serverMessage.textContent = "Load successful!";
        })
        .catch(() => {
            serverMessage.textContent = "Load failed.";
        });
}