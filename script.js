
// ========================================
// MONEYTRACK - INCOME & EXPENSE TRACKER
// ========================================

// Get HTML elements
const transactionForm = document.getElementById("transaction-form");

const descriptionInput = document.getElementById("description");
const amountInput = document.getElementById("amount");
const typeInput = document.getElementById("type");
const categoryInput = document.getElementById("category");
const dateInput = document.getElementById("date");

const totalIncomeElement = document.getElementById("total-income");
const totalExpensesElement = document.getElementById("total-expenses");
const balanceElement = document.getElementById("balance");

const transactionList = document.getElementById("transaction-list");
const emptyState = document.getElementById("empty-state");
const formError = document.getElementById("form-error");
const transactionFilter = document.getElementById("transaction-filter");

// Local storage key
const STORAGE_KEY = "moneyTrackTransactions";

// Load saved transactions
let transactions = [];

try {
    const savedTransactions = JSON.parse(
        localStorage.getItem(STORAGE_KEY)
    );

    if (Array.isArray(savedTransactions)) {
        transactions = savedTransactions.filter(transaction => {
            return transaction &&
                typeof transaction.id === "number" &&
                typeof transaction.description === "string" &&
                Number.isFinite(Number(transaction.amount)) &&
                Number(transaction.amount) > 0 &&
                ["income", "expense"].includes(transaction.type) &&
                typeof transaction.category === "string" &&
                typeof transaction.date === "string";
        }).map(transaction => ({
            ...transaction,
            amount: Number(transaction.amount)
        }));
    }
} catch (error) {
    console.error("Could not load saved transactions:", error);
    transactions = [];
}

// Format amount in Indian Rupees
function formatCurrency(amount) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(amount);
}

// Set today's date as default
function setDefaultDate() {
    const today = new Date();
    const localDate = new Date(
        today.getTime() - today.getTimezoneOffset() * 60000
    );

    dateInput.value = localDate.toISOString().split("T")[0];
}

// Save transactions to local storage
function saveTransactions() {
    try {
        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(transactions)
        );
        return true;
    } catch (error) {
        console.error("Could not save transactions:", error);
        formError.textContent =
            "Unable to save data in this browser. Check browser storage settings.";
        return false;
    }
}

// Update summary cards
function updateSummary() {
    const totalIncome = transactions
        .filter(transaction => transaction.type === "income")
        .reduce((total, transaction) => total + transaction.amount, 0);

    const totalExpenses = transactions
        .filter(transaction => transaction.type === "expense")
        .reduce((total, transaction) => total + transaction.amount, 0);

    const balance = totalIncome - totalExpenses;

    totalIncomeElement.textContent = formatCurrency(totalIncome);
    totalExpensesElement.textContent = formatCurrency(totalExpenses);
    balanceElement.textContent = formatCurrency(balance);
}

// Display transactions
function displayTransactions() {
    transactionList.innerHTML = "";

    if (transactions.length === 0) {
        const message = emptyState.querySelector("h3");
        const description = emptyState.querySelector("p");

        message.textContent = "No Transactions Yet";
        description.textContent =
            "Add your first income or expense to get started.";

        transactionList.appendChild(emptyState);
        return;
    }

    const selectedFilter = transactionFilter.value;

    const filteredTransactions = transactions.filter(transaction => {
        return selectedFilter === "all" ||
            transaction.type === selectedFilter;
    });

    if (filteredTransactions.length === 0) {
        const message = document.createElement("div");
        message.className = "empty-state";

        const heading = document.createElement("h3");
        heading.textContent = "No Matching Transactions";

        const description = document.createElement("p");
        description.textContent =
            "Try selecting another transaction filter.";

        message.appendChild(heading);
        message.appendChild(description);
        transactionList.appendChild(message);

        return;
    }

    // Sort newest transactions first
    const sortedTransactions = [...filteredTransactions].sort((a, b) => {
        return new Date(b.date) - new Date(a.date) || b.id - a.id;
    });

    sortedTransactions.forEach(transaction => {

        const transactionItem = document.createElement("div");
        transactionItem.className = "transaction-item";

        const transactionDetails = document.createElement("div");
        transactionDetails.className = "transaction-details";

        const title = document.createElement("h3");
        title.textContent = transaction.description;

        const details = document.createElement("p");
        details.textContent =
            `${transaction.category} • ${transaction.date}`;

        transactionDetails.appendChild(title);
        transactionDetails.appendChild(details);

        const transactionRight = document.createElement("div");
        transactionRight.className = "transaction-right";

        const amount = document.createElement("span");

        amount.className = transaction.type === "income"
            ? "transaction-amount income-text"
            : "transaction-amount expense-text";

        const sign = transaction.type === "income" ? "+" : "-";

        amount.textContent =
            `${sign}${formatCurrency(transaction.amount)}`;

        const deleteButton = document.createElement("button");

        deleteButton.className = "delete-button";
        deleteButton.textContent = "Delete";
        deleteButton.type = "button";

        deleteButton.setAttribute(
            "aria-label",
            `Delete ${transaction.description}`
        );

        deleteButton.addEventListener("click", () => {
            deleteTransaction(transaction.id);
        });

        transactionRight.appendChild(amount);
        transactionRight.appendChild(deleteButton);

        transactionItem.appendChild(transactionDetails);
        transactionItem.appendChild(transactionRight);

        transactionList.appendChild(transactionItem);
    });
}

// Add a new transaction
function addTransaction(event) {
    event.preventDefault();

    formError.textContent = "";

    const description = descriptionInput.value.trim();
    const amount = Number(amountInput.value);
    const type = typeInput.value;
    const category = categoryInput.value;
    const date = dateInput.value;

    // Validate input
    if (!description) {
        formError.textContent = "Please enter a transaction description.";
        descriptionInput.focus();
        return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
        formError.textContent = "Please enter an amount greater than zero.";
        amountInput.focus();
        return;
    }

    if (!["income", "expense"].includes(type)) {
        formError.textContent = "Please select a valid transaction type.";
        typeInput.focus();
        return;
    }

    if (!category) {
        formError.textContent = "Please select a category.";
        categoryInput.focus();
        return;
    }

    if (!date) {
        formError.textContent = "Please select a transaction date.";
        dateInput.focus();
        return;
    }

    // Create transaction object
    const newTransaction = {
        id: Date.now(),
        description: description,
        amount: amount,
        type: type,
        category: category,
        date: date
    };

    // Add transaction
    transactions.push(newTransaction);

    if (!saveTransactions()) {
        transactions.pop();
        updateSummary();
        displayTransactions();
        return;
    }

    // Reset filter to show the newly added transaction
    transactionFilter.value = "all";

    // Update dashboard
    updateSummary();
    displayTransactions();

    // Reset form
    transactionForm.reset();
    setDefaultDate();

    formError.textContent = "";
}

// Delete a transaction
function deleteTransaction(id) {
    const previousTransactions = transactions;

    transactions = transactions.filter(transaction => {
        return transaction.id !== id;
    });

    if (!saveTransactions()) {
        transactions = previousTransactions;
        updateSummary();
        displayTransactions();
        return;
    }

    updateSummary();
    displayTransactions();
}

// Initialize application
function initializeApp() {
    setDefaultDate();
    updateSummary();
    displayTransactions();
}

// Event listeners
transactionForm.addEventListener("submit", addTransaction);

transactionFilter.addEventListener("change", displayTransactions);

// Start the application
initializeApp();
