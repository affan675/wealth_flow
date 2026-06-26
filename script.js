    // Default Core Data State
        let state = {
            currency: '$',
            budget: [
                { id: '1', type: 'income', label: 'Primary Job', category: 'career', amount: 5000 },
                { id: '2', type: 'income', label: 'Side Gig', category: 'career', amount: 800 },
                { id: '3', type: 'expense', label: 'Apartment Rent', category: 'housing', amount: 1500 },
                { id: '4', type: 'expense', label: 'Groceries & Eats', category: 'groceries', amount: 600 },
                { id: '5', type: 'expense', label: 'Car Loan & Insurance', category: 'transportation', amount: 450 },
                { id: '6', type: 'expense', label: 'Subscribers & Fun', category: 'leisure', amount: 300 }
            ],
            goals: [
                { id: 'g1', title: '6-Month Emergency Fund', target: 15000, current: 8000, icon: 'fa-piggy-bank' },
                { id: 'g2', title: 'Real Estate Deposit', target: 60000, current: 15000, icon: 'fa-house' },
                { id: 'g3', title: 'Dream Europe Getaway', target: 5000, current: 2800, icon: 'fa-plane' }
            ],
            currentSimView: 'chart', // 'chart' | 'table'
            modalBudgetType: 'income' // 'income' | 'expense'
        };

        // UI references
        let wealthChartInstance = null;
        let budgetChartInstance = null;

        // On DOM Load Setup
        window.addEventListener('DOMContentLoaded', () => {
            // Apply Dark Mode check from system if saved preference isn't present
            if (localStorage.theme === 'dark' || (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
                document.documentElement.classList.add('dark');
                updateThemeIcon(true);
            } else {
                document.documentElement.classList.remove('dark');
                updateThemeIcon(false);
            }

            renderBudgetItems();
            renderGoalsGrid();
            updateDashboardMetrics();
            runWealthSimulation();
        });

        // ------------------------- Theme Management -------------------------
        function toggleDarkMode() {
            const isDarkNow = document.documentElement.classList.toggle('dark');
            localStorage.theme = isDarkNow ? 'dark' : 'theme';
            updateThemeIcon(isDarkNow);
            // Redraw charts with adapted grid lines if needed
            runWealthSimulation();
            updateBudgetChart();
        }

        function updateThemeIcon(isDark) {
            const icon = document.getElementById('themeIcon');
            if (isDark) {
                icon.className = "fa-solid fa-sun text-yellow-400";
            } else {
                icon.className = "fa-solid fa-moon text-slate-600";
            }
        }

        function toggleMobileMenu() {
            const menu = document.getElementById('mobileMenu');
            const icon = document.getElementById('menuIcon');
            menu.classList.toggle('hidden');
            icon.classList.toggle('fa-bars');
            icon.classList.toggle('fa-xmark');
        }

        // ------------------------- Toast Handler -------------------------
        function showToast(message, type = 'success') {
            const toast = document.getElementById('toastNotification');
            const msgEl = document.getElementById('toastMessage');
            const iconEl = document.getElementById('toastIcon');

            msgEl.textContent = message;
            if (type === 'success') {
                iconEl.className = "text-emerald-500";
                iconEl.innerHTML = '<i class="fa-solid fa-circle-check"></i>';
            } else if (type === 'info') {
                iconEl.className = "text-brand-500";
                iconEl.innerHTML = '<i class="fa-solid fa-info-circle"></i>';
            } else {
                iconEl.className = "text-red-500";
                iconEl.innerHTML = '<i class="fa-solid fa-circle-exclamation"></i>';
            }

            // Pop toast up
            toast.classList.remove('translate-y-10', 'opacity-0', 'pointer-events-none');
            setTimeout(() => {
                toast.classList.add('translate-y-10', 'opacity-0', 'pointer-events-none');
            }, 3000);
        }

        // ------------------------- Currency Conversion -------------------------
        function updateCurrencySymbol() {
            const select = document.getElementById('currencySelector');
            state.currency = select.value;

            // Change every static currency label on page
            document.querySelectorAll('.curr-sym').forEach(el => {
                el.textContent = state.currency;
            });

            // Recompute values for clean presentation
            updateDashboardMetrics();
            runWealthSimulation();
            renderBudgetItems();
            renderGoalsGrid();
            showToast(`Currency updated to ${state.currency}`, 'info');
        }

        function formatVal(value) {
            return state.currency + Math.round(value).toLocaleString();
        }

        // ------------------------- Dashboard Core Math -------------------------
        function updateDashboardMetrics() {
            const totalIncome = state.budget
                .filter(item => item.type === 'income')
                .reduce((acc, curr) => acc + curr.amount, 0);

            const totalExpenses = state.budget
                .filter(item => item.type === 'expense')
                .reduce((acc, curr) => acc + curr.amount, 0);

            const monthlySavings = Math.max(0, totalIncome - totalExpenses);

            // Set dashboard widgets
            document.getElementById('statMonthlyIncome').textContent = formatVal(totalIncome);
            document.getElementById('statMonthlyExpenses').textContent = formatVal(totalExpenses);
            document.getElementById('statMonthlySavings').textContent = formatVal(monthlySavings);

            // Update Quick Surplus Metric Card
            const surplusRate = totalIncome > 0 ? (monthlySavings / totalIncome) * 100 : 0;
            const quickSurplusPercent = document.getElementById('quickSurplusPercent');
            const quickSurplusBar = document.getElementById('quickSurplusBar');
            const quickSurplusLabel = document.getElementById('quickSurplusLabel');

            quickSurplusPercent.textContent = Math.round(surplusRate) + '%';
            quickSurplusBar.style.width = Math.min(100, surplusRate) + '%';

            // Adaptive badge text
            if (surplusRate >= 35) {
                quickSurplusLabel.textContent = "High Savings";
                quickSurplusLabel.className = "text-xs font-semibold text-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded";
                quickSurplusBar.className = "bg-gradient-to-r from-emerald-400 to-emerald-600 h-full rounded-full transition-all";
            } else if (surplusRate >= 15) {
                quickSurplusLabel.textContent = "Healthy Growth";
                quickSurplusLabel.className = "text-xs font-semibold text-brand-500 bg-brand-50 dark:bg-brand-950/40 px-2 py-0.5 rounded";
                quickSurplusBar.className = "bg-gradient-to-r from-brand-400 to-brand-600 h-full rounded-full transition-all";
            } else if (surplusRate > 0) {
                quickSurplusLabel.textContent = "Tight Margin";
                quickSurplusLabel.className = "text-xs font-semibold text-amber-500 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded";
                quickSurplusBar.className = "bg-gradient-to-r from-amber-400 to-amber-600 h-full rounded-full transition-all";
            } else {
                quickSurplusLabel.textContent = "Deficit Alert";
                quickSurplusLabel.className = "text-xs font-semibold text-red-500 bg-red-50 dark:bg-red-950/40 px-2 py-0.5 rounded";
                quickSurplusBar.className = "bg-gradient-to-r from-red-400 to-red-600 h-full rounded-full transition-all";
            }

            // Monthly Budget Live Breakdown Info
            document.getElementById('budgetSurplusDisplay').textContent = formatVal(monthlySavings);
            const usagePercent = totalIncome > 0 ? (totalExpenses / totalIncome) * 100 : 100;
            document.getElementById('budgetUsageBar').style.width = Math.min(100, usagePercent) + '%';
            document.getElementById('budgetUsagePercent').textContent = `Expenses consume ${Math.round(usagePercent)}% of Income`;
            
            const budgetStatus = document.getElementById('budgetStatusLabel');
            if (usagePercent > 100) {
                budgetStatus.textContent = "Deficit Spending";
                budgetStatus.className = "text-red-500 font-bold";
            } else if (usagePercent > 80) {
                budgetStatus.textContent = "Narrow Safe Margin";
                budgetStatus.className = "text-amber-500 font-bold";
            } else {
                budgetStatus.textContent = "Excellent Savings Margin";
                budgetStatus.className = "text-emerald-500 font-bold";
            }

            generateAIReviewMessage(totalIncome, totalExpenses, monthlySavings, surplusRate);
        }

        // Helper to simulate smart suggestions based on state
        function generateAIReviewMessage(income, expenses, surplus, rate) {
            const textEl = document.getElementById('aiInsightText');
            if (income === 0) {
                textEl.innerHTML = "💡 Please record monthly income inside your budget tracker to initialize custom analysis recommendations.";
                return;
            }

            let advice = "";
            if (rate > 35) {
                advice = `Outstanding! Your savings rate is <strong class='text-emerald-500'>${Math.round(rate)}%</strong>. This provides optimal room for investing. Consider taking the extra surplus (${formatVal(surplus)}) and scheduling direct compounding calculations with the <strong>Wealth Simulator</strong> module above.`;
            } else if (rate >= 15) {
                advice = `Solid performance! Your surplus rate stands at <strong class='text-brand-500'>${Math.round(rate)}%</strong>. You are matching the standard financial index recommendations. Focus on optimizing high interest debt payoffs or automated deposit transfers to push toward high equity goals.`;
            } else if (rate > 0) {
                advice = `Caution is advised. You are allocating <strong class='text-amber-500'>${Math.round(100 - rate)}%</strong> of your earnings to living expenses. Consider scaling back leisure expenditures or reviewing utilities categories. An ideal emergency runway requires setting aside at least 15% of your gross streams.`;
            } else {
                advice = `<strong class='text-red-500'>Deficit recorded!</strong> Monthly expenses exceed your verified income by ${formatVal(Math.abs(surplus))}. It's critical to isolate flexible leisure and dining costs, or explore active side streams to secure emergency cash buffer structures.`;
            }
            textEl.innerHTML = advice;
        }

        // ------------------------- Compound Interest Simulator Logic -------------------------
        function toggleSimView(view) {
            state.currentSimView = view;
            const chartBtn = document.getElementById('chartViewBtn');
            const tableBtn = document.getElementById('tableViewBtn');
            const chartArea = document.getElementById('simChartView');
            const tableArea = document.getElementById('simTableView');

            if (view === 'chart') {
                chartBtn.className = "px-3.5 py-1.5 rounded-lg text-xs font-bold bg-brand-600 text-white shadow shadow-brand-500/10";
                tableBtn.className = "px-3.5 py-1.5 rounded-lg text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all";
                chartArea.classList.remove('hidden');
                tableArea.classList.add('hidden');
            } else {
                tableBtn.className = "px-3.5 py-1.5 rounded-lg text-xs font-bold bg-brand-600 text-white shadow shadow-brand-500/10";
                chartBtn.className = "px-3.5 py-1.5 rounded-lg text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all";
                chartArea.classList.add('hidden');
                tableArea.classList.remove('hidden');
            }
        }

        function syncBudgetSavingsToSimulator() {
            // Retrieve available net monthly savings
            const totalIncome = state.budget
                .filter(item => item.type === 'income')
                .reduce((acc, curr) => acc + curr.amount, 0);
            const totalExpenses = state.budget
                .filter(item => item.type === 'expense')
                .reduce((acc, curr) => acc + curr.amount, 0);
            const monthlySavings = Math.max(0, totalIncome - totalExpenses);

            // Set to input range value
            const contributionInput = document.getElementById('monthlyContribution');
            contributionInput.value = Math.min(10000, monthlySavings);
            runWealthSimulation();
            showToast("Linked monthly surplus from Budget Planner!", "success");
        }

        function runWealthSimulation() {
            const p = parseFloat(document.getElementById('initialPrincipal').value);
            const pValEl = document.getElementById('initialPrincipalVal');
            pValEl.textContent = p.toLocaleString();

            const c = parseFloat(document.getElementById('monthlyContribution').value);
            const cValEl = document.getElementById('monthlyContributionVal');
            cValEl.textContent = c.toLocaleString();

            const rInput = parseFloat(document.getElementById('annualRate').value);
            const r = rInput / 100;
            const rValEl = document.getElementById('annualRateVal');
            rValEl.textContent = rInput;

            const t = parseInt(document.getElementById('simulationYears').value);
            const tValEl = document.getElementById('simulationYearsVal');
            tValEl.textContent = t;

            const n = parseInt(document.getElementById('compoundInterval').value); // 12 standard

            // Generate monthly values
            const totalMonths = t * 12;
            const dataLabels = [];
            const dataTotalBalance = [];
            const dataPrincipalInvested = [];
            const dataInterestEarned = [];

            let currentBalance = p;
            let totalInvested = p;

            // Generate yearly metrics
            let tableData = [];

            // Add starting index (Year 0)
            dataLabels.push('Start');
            dataTotalBalance.push(currentBalance);
            dataPrincipalInvested.push(totalInvested);
            dataInterestEarned.push(0);

            for (let month = 1; month <= totalMonths; month++) {
                // Compound calculations (approximate standard compound with additions formula)
                // PMT * [ ((1 + r/n)^(nt) - 1) / (r/n) ]
                const monthlyRate = r / 12;
                currentBalance = currentBalance * (1 + monthlyRate) + c;
                totalInvested += c;

                if (month % 12 === 0) {
                    const currentYear = month / 12;
                    dataLabels.push(`Yr ${currentYear}`);
                    dataTotalBalance.push(currentBalance);
                    dataPrincipalInvested.push(totalInvested);
                    dataInterestEarned.push(currentBalance - totalInvested);

                    tableData.push({
                        year: currentYear,
                        totalInvested: totalInvested,
                        interest: currentBalance - totalInvested,
                        balance: currentBalance
                    });
                }
            }

            // Peak simulated update inside Dashboard Command bar
            document.getElementById('statSimulatedWealth').textContent = formatVal(currentBalance);

            // Update breakdown display widget
            document.getElementById('breakdownPrincipal').textContent = formatVal(totalInvested);
            document.getElementById('breakdownInterest').textContent = formatVal(currentBalance - totalInvested);
            document.getElementById('breakdownTotal').textContent = formatVal(currentBalance);

            // Rebuild Table
            buildSimulationTable(tableData);

            // Rebuild Chart
            renderWealthChart(dataLabels, dataPrincipalInvested, dataTotalBalance);
        }

        function buildSimulationTable(tableData) {
            const body = document.getElementById('simTableBody');
            body.innerHTML = '';

            tableData.forEach(row => {
                const tr = document.createElement('tr');
                tr.className = "hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors";
                tr.innerHTML = `
                    <td class="p-3 font-semibold text-slate-800 dark:text-slate-100">Year ${row.year}</td>
                    <td class="p-3 text-slate-500 dark:text-slate-400">${formatVal(row.totalInvested)}</td>
                    <td class="p-3 text-emerald-500 font-medium">+${formatVal(row.interest)}</td>
                    <td class="p-3 font-bold text-slate-900 dark:text-white">${formatVal(row.balance)}</td>
                `;
                body.appendChild(tr);
            });
        }

        function renderWealthChart(labels, principalData, totalData) {
            const ctx = document.getElementById('wealthChart').getContext('2d');
            const isDarkMode = document.documentElement.classList.contains('dark');

            const gridColor = isDarkMode ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)';
            const labelColor = isDarkMode ? '#94a3b8' : '#64748b';

            if (wealthChartInstance) {
                wealthChartInstance.destroy();
            }

            wealthChartInstance = new Chart(ctx, {
                type: 'line',
                data: {
                    labels: labels,
                    datasets: [
                        {
                            label: 'Total Accumulated Wealth',
                            data: totalData,
                            backgroundColor: 'rgba(99, 102, 241, 0.1)',
                            borderColor: '#6366f1',
                            borderWidth: 3,
                            fill: true,
                            tension: 0.3,
                            pointBackgroundColor: '#6366f1'
                        },
                        {
                            label: 'Your Total Principal Invested',
                            data: principalData,
                            backgroundColor: 'transparent',
                            borderColor: '#10b981',
                            borderWidth: 2,
                            borderDash: [5, 5],
                            tension: 0.1,
                            pointBackgroundColor: '#10b981'
                        }
                    ]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            position: 'top',
                            labels: {
                                color: labelColor,
                                font: {
                                    family: 'Inter',
                                    weight: 'bold'
                                }
                            }
                        },
                        tooltip: {
                            callbacks: {
                                label: function(context) {
                                    return context.dataset.label + ': ' + formatVal(context.raw);
                                }
                            }
                        }
                    },
                    scales: {
                        x: {
                            grid: {
                                color: gridColor
                            },
                            ticks: {
                                color: labelColor,
                                font: {
                                    family: 'Inter'
                                }
                            }
                        },
                        y: {
                            grid: {
                                color: gridColor
                            },
                            ticks: {
                                color: labelColor,
                                font: {
                                    family: 'Inter'
                                },
                                callback: function(value) {
                                    return formatVal(value);
                                }
                            }
                        }
                    }
                }
            });
        }

        // ------------------------- Budget Stream Management -------------------------
        function renderBudgetItems() {
            const incomeList = document.getElementById('incomeItemsList');
            const expenseList = document.getElementById('expenseItemsList');

            incomeList.innerHTML = '';
            expenseList.innerHTML = '';

            state.budget.forEach(item => {
                const itemCard = document.createElement('div');
                itemCard.className = "flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-100 dark:border-slate-800/50 hover:shadow-sm transition-all";
                
                // Color formatting
                const textStyle = item.type === 'income' ? 'text-emerald-500 font-bold' : 'text-slate-800 dark:text-slate-200 font-bold';
                const prefixSign = item.type === 'income' ? '+' : '-';

                itemCard.innerHTML = `
                    <div class="flex items-center gap-2.5">
                        <span class="text-slate-400 text-xs"><i class="fa-solid ${item.type === 'income' ? 'fa-arrow-up-right-from-square' : 'fa-arrow-down-wide-narrow'}"></i></span>
                        <div>
                            <p class="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200">${item.label}</p>
                            ${item.category ? `<span class="text-[10px] uppercase font-bold text-slate-400 tracking-wide">${item.category}</span>` : ''}
                        </div>
                    </div>
                    <div class="flex items-center gap-3">
                        <span class="${textStyle}">${prefixSign}${formatVal(item.amount)}</span>
                        <button onclick="removeBudgetItem('${item.id}')" class="text-slate-400 hover:text-red-500 p-1.5 transition-colors" title="Delete Stream">
                            <i class="fa-solid fa-trash-can text-xs"></i>
                        </button>
                    </div>
                `;

                if (item.type === 'income') {
                    incomeList.appendChild(itemCard);
                } else {
                    expenseList.appendChild(itemCard);
                }
            });

            updateDashboardMetrics();
            updateBudgetChart();
        }

        function removeBudgetItem(id) {
            state.budget = state.budget.filter(item => item.id !== id);
            renderBudgetItems();
            showToast("Budget stream item deleted", "info");
        }

        // Add item Modal controls
        function openAddBudgetItemModal() {
            document.getElementById('budgetItemModal').classList.remove('hidden');
            // Reset modal values
            document.getElementById('budgetItemLabel').value = '';
            document.getElementById('budgetItemAmount').value = '';
            setModalBudgetType('income');
        }

        function closeAddBudgetItemModal() {
            document.getElementById('budgetItemModal').classList.add('hidden');
        }

        function setModalBudgetType(type) {
            state.modalBudgetType = type;
            const incBtn = document.getElementById('modalTypeIncome');
            const expBtn = document.getElementById('modalTypeExpense');
            const catWrapper = document.getElementById('categoryWrapper');

            if (type === 'income') {
                incBtn.className = "py-2 rounded-lg text-xs font-bold bg-white dark:bg-slate-700 text-slate-800 dark:text-white shadow-sm transition-all";
                expBtn.className = "py-2 rounded-lg text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-slate-700 transition-all";
                catWrapper.classList.add('hidden');
            } else {
                expBtn.className = "py-2 rounded-lg text-xs font-bold bg-white dark:bg-slate-700 text-slate-800 dark:text-white shadow-sm transition-all";
                incBtn.className = "py-2 rounded-lg text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-slate-700 transition-all";
                catWrapper.classList.remove('hidden');
            }
        }

        function saveBudgetItem() {
            const label = document.getElementById('budgetItemLabel').value.trim();
            const amount = parseFloat(document.getElementById('budgetItemAmount').value);
            const category = document.getElementById('budgetItemCategory').value;

            if (!label || isNaN(amount) || amount <= 0) {
                showToast("Please supply a valid Name and positive Monthly Amount.", "error");
                return;
            }

            const newItem = {
                id: Date.now().toString(),
                type: state.modalBudgetType,
                label: label,
                category: state.modalBudgetType === 'expense' ? category : 'career',
                amount: amount
            };

            state.budget.push(newItem);
            renderBudgetItems();
            closeAddBudgetItemModal();
            showToast(`"${label}" successfully logged!`, "success");
        }

        // Budget distribution Pie rendering
        function updateBudgetChart() {
            const expenses = state.budget.filter(item => item.type === 'expense');
            const noDataAlert = document.getElementById('noDataAlert');

            if (expenses.length === 0) {
                noDataAlert.classList.remove('hidden');
                if (budgetChartInstance) {
                    budgetChartInstance.destroy();
                    budgetChartInstance = null;
                }
                return;
            } else {
                noDataAlert.classList.add('hidden');
            }

            // Sum expenses categories
            const categories = {};
            expenses.forEach(exp => {
                const cat = exp.category || 'other';
                categories[cat] = (categories[cat] || 0) + exp.amount;
            });

            const labels = Object.keys(categories).map(cat => cat.charAt(0).toUpperCase() + cat.slice(1));
            const dataValues = Object.values(categories);

            // Styling variables
            const isDarkMode = document.documentElement.classList.contains('dark');
            const legendColor = isDarkMode ? '#94a3b8' : '#64748b';

            const ctx = document.getElementById('budgetChart').getContext('2d');

            if (budgetChartInstance) {
                budgetChartInstance.destroy();
            }

            budgetChartInstance = new Chart(ctx, {
                type: 'doughnut',
                data: {
                    labels: labels,
                    datasets: [{
                        data: dataValues,
                        backgroundColor: [
                            '#4f46e5', // Brand Indigo
                            '#10b981', // Emerald
                            '#f59e0b', // Amber
                            '#ef4444', // Red
                            '#8b5cf6', // Purple
                            '#64748b'  // Slate / Misc
                        ],
                        borderWidth: isDarkMode ? 2 : 1,
                        borderColor: isDarkMode ? '#1e293b' : '#ffffff'
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            position: 'right',
                            labels: {
                                color: legendColor,
                                font: {
                                    family: 'Inter',
                                    size: 11
                                }
                            }
                        },
                        tooltip: {
                            callbacks: {
                                label: function(context) {
                                    return ` ${context.label}: ${formatVal(context.raw)}`;
                                }
                            }
                        }
                    },
                    cutout: '65%'
                }
            });
        }

        // ------------------------- Savings Goal Logic -------------------------
        function renderGoalsGrid() {
            const grid = document.getElementById('goalsGrid');
            grid.innerHTML = '';

            state.goals.forEach(goal => {
                const progressPercent = Math.min(100, (goal.current / goal.target) * 100);
                const isCompleted = progressPercent >= 100;

                const card = document.createElement('div');
                card.className = "bg-slate-50 dark:bg-slate-800/40 p-5 rounded-2xl border border-slate-100 dark:border-slate-800 flex flex-col justify-between space-y-4 hover:shadow-md transition-all relative overflow-hidden group";

                if (isCompleted) {
                    card.className += " border-emerald-500/20 bg-emerald-50/10 dark:bg-emerald-950/5";
                }

                card.innerHTML = `
                    <div class="space-y-3">
                        <div class="flex items-center justify-between">
                            <div class="flex items-center gap-2.5">
                                <div class="p-2.5 rounded-xl ${isCompleted ? 'bg-emerald-100 dark:bg-emerald-950/50 text-emerald-600' : 'bg-purple-100 dark:bg-purple-950/50 text-purple-600'} flex items-center justify-center">
                                    <i class="fa-solid ${goal.icon} text-sm"></i>
                                </div>
                                <h3 class="text-sm font-bold text-slate-800 dark:text-slate-100">${goal.title}</h3>
                            </div>
                            <button onclick="deleteGoal('${goal.id}')" class="text-slate-400 hover:text-red-500 transition-colors" title="Delete Goal">
                                <i class="fa-solid fa-xmark text-sm"></i>
                            </button>
                        </div>

                        <!-- Progress Stats -->
                        <div class="space-y-1">
                            <div class="flex justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
                                <span>Saved: ${formatVal(goal.current)}</span>
                                <span>Target: ${formatVal(goal.target)}</span>
                            </div>
                            <!-- Bar -->
                            <div class="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                                <div class="h-full rounded-full transition-all duration-500 ${isCompleted ? 'bg-emerald-500' : 'bg-purple-500'}" style="width: ${progressPercent}%"></div>
                            </div>
                            <div class="flex justify-between items-center text-[10px] pt-0.5">
                                <span class="font-bold text-slate-400">${Math.round(progressPercent)}% achieved</span>
                                ${isCompleted ? '<span class="text-emerald-500 font-extrabold uppercase tracking-wide flex items-center gap-1"><i class="fa-solid fa-circle-check"></i> Complete</span>' : ''}
                            </div>
                        </div>
                    </div>

                    <!-- Dynamic quick allocation controls -->
                    <div class="flex gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                        <button onclick="promptQuickDeposit('${goal.id}')" class="flex-grow py-1.5 bg-slate-200/80 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-600 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1">
                            <i class="fa-solid fa-plus-minus text-[10px]"></i> Modify Balance
                        </button>
                    </div>
                `;
                grid.appendChild(card);
            });
        }

        function deleteGoal(id) {
            state.goals = state.goals.filter(goal => goal.id !== id);
            renderGoalsGrid();
            showToast("Goal item removed", "info");
        }

        function openAddGoalModal() {
            document.getElementById('goalModal').classList.remove('hidden');
            // reset inputs
            document.getElementById('goalName').value = '';
            document.getElementById('goalCurrent').value = '';
            document.getElementById('goalTarget').value = '';
        }

        function closeAddGoalModal() {
            document.getElementById('goalModal').classList.add('hidden');
        }

        function saveGoalItem() {
            const title = document.getElementById('goalName').value.trim();
            const current = parseFloat(document.getElementById('goalCurrent').value) || 0;
            const target = parseFloat(document.getElementById('goalTarget').value);
            const icon = document.getElementById('goalIcon').value;

            if (!title || isNaN(target) || target <= 0) {
                showToast("Please provide a valid Goal Title and Target amount.", "error");
                return;
            }

            const newGoal = {
                id: 'g-' + Date.now().toString(),
                title: title,
                target: target,
                current: current,
                icon: icon
            };

            state.goals.push(newGoal);
            renderGoalsGrid();
            closeAddGoalModal();
            showToast(`New Goal "${title}" is set!`, "success");
        }

        // Inline modal helper since standard prompt is legacy
        function promptQuickDeposit(id) {
            const goal = state.goals.find(g => g.id === id);
            if (!goal) return;

            // Beautiful prompt alternative with system prompts
            const amountInput = prompt(`Enter amount to add/subtract for "${goal.title}" (use negative numbers like -500 to subtract):`);
            if (amountInput === null) return; // User cancelled

            const amount = parseFloat(amountInput);
            if (isNaN(amount)) {
                showToast("Please supply a valid numerical value.", "error");
                return;
            }

            // Update state
            goal.current = Math.max(0, goal.current + amount);
            renderGoalsGrid();
            showToast(`Updated balance for "${goal.title}"`, "success");
        }