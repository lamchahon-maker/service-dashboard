/**
 * Service Analytics Dashboard - Main Application
 * Loads data.json and renders interactive charts & tables
 */

// ===== Chart color palette =====
const PALETTE = {
  blue:    { bg: 'rgba(99,102,241,0.25)', border: '#6366f1', text: '#818cf8' },
  purple:  { bg: 'rgba(168,85,247,0.25)',  border: '#a855f7', text: '#c084fc' },
  teal:    { bg: 'rgba(20,184,166,0.25)',   border: '#14b8a6', text: '#2dd4bf' },
  amber:   { bg: 'rgba(245,158,11,0.25)',   border: '#f59e0b', text: '#fbbf24' },
  rose:    { bg: 'rgba(244,63,94,0.25)',    border: '#f43f5e', text: '#fb7185' },
  emerald: { bg: 'rgba(16,185,129,0.25)',   border: '#10b981', text: '#34d399' },
  cyan:    { bg: 'rgba(6,182,212,0.25)',    border: '#06b6d4', text: '#22d3ee' },
  indigo:  { bg: 'rgba(79,70,229,0.25)',    border: '#4f46e5', text: '#818cf8' },
  pink:    { bg: 'rgba(236,72,153,0.25)',   border: '#ec4899', text: '#f472b6' },
  lime:    { bg: 'rgba(132,204,22,0.25)',   border: '#84cc16', text: '#a3e635' },
};
const PALETTE_ARR = Object.values(PALETTE);

// ===== Chart.js defaults =====
Chart.defaults.font.family = "'Inter', sans-serif";
Chart.defaults.color = '#94a3b8';
Chart.defaults.borderColor = 'rgba(99,102,241,0.08)';
Chart.defaults.plugins.tooltip.backgroundColor = 'rgba(15,23,42,0.95)';
Chart.defaults.plugins.tooltip.titleFont = { weight: '600', size: 13 };
Chart.defaults.plugins.tooltip.bodyFont = { size: 12 };
Chart.defaults.plugins.tooltip.borderColor = 'rgba(99,102,241,0.3)';
Chart.defaults.plugins.tooltip.borderWidth = 1;
Chart.defaults.plugins.tooltip.padding = 12;
Chart.defaults.plugins.tooltip.cornerRadius = 10;
Chart.defaults.plugins.tooltip.displayColors = true;

// ===== Global state =====
let DATA = null;
let charts = {};

// ===== Utility =====
function formatNumber(n) {
  return n.toLocaleString('en-US');
}

function formatMonth(m) {
  const [y, mo] = m.split('-');
  const months = ['', 'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 
                   'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  return `${months[parseInt(mo)]} ${y}`;
}

function formatDate(d) {
  const [y, m, day] = d.split('-');
  const months = ['', 'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.',
                   'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  return `${parseInt(day)} ${months[parseInt(m)]}`;
}

function getFilteredDates() {
  const monthVal = document.getElementById('month-select').value;
  if (monthVal === 'all') return DATA.dates;
  return DATA.dates.filter(d => d.startsWith(monthVal));
}

// ===== Initialize =====
async function init() {
  try {
    const res = await fetch('data.json');
    DATA = await res.json();
  } catch (err) {
    document.querySelector('main').innerHTML = `
      <div style="text-align:center;padding:80px 20px;color:#f43f5e;">
        <h2>Error loading data</h2>
        <p>กรุณารัน clean_and_analyze.py ก่อนเพื่อสร้างไฟล์ data.json</p>
        <p style="font-size:0.8rem;margin-top:10px;">${err.message}</p>
      </div>`;
    return;
  }

  populateFilters();
  render();

  document.getElementById('month-select').addEventListener('change', render);
  document.getElementById('machine-select').addEventListener('change', render);
  document.getElementById('pathway-select').addEventListener('change', render);
}

function populateFilters() {
  // Months
  const monthSel = document.getElementById('month-select');
  DATA.months.forEach(m => {
    const opt = document.createElement('option');
    opt.value = m;
    opt.textContent = formatMonth(m);
    monthSel.appendChild(opt);
  });

  // Machine categories
  const machSel = document.getElementById('machine-select');
  DATA.machine_categories.forEach(mc => {
    const opt = document.createElement('option');
    opt.value = mc;
    opt.textContent = mc;
    machSel.appendChild(opt);
  });

  // Pathways
  const pathSel = document.getElementById('pathway-select');
  DATA.pathways.forEach(p => {
    const opt = document.createElement('option');
    opt.value = p;
    opt.textContent = p;
    pathSel.appendChild(opt);
  });
}

// ===== Main Render =====
function render() {
  const dates = getFilteredDates();
  const monthVal = document.getElementById('month-select').value;
  const machVal = document.getElementById('machine-select').value;
  const pathVal = document.getElementById('pathway-select').value;

  renderHeader(dates);
  renderKPIs(dates, machVal);
  renderDailyChart(dates, machVal);
  renderMachinePie(dates);
  renderPathwayBar(monthVal);
  renderPathwayTrend(dates, pathVal);
  renderBusiestTable();
  renderPathwayTable(monthVal, pathVal);
  renderMonthlyDetailTable();
  renderDetailTable(dates, machVal);
}

// ===== Header =====
function renderHeader(dates) {
  if (dates.length === 0) {
    document.getElementById('date-range-text').textContent = 'ไม่มีข้อมูล';
    return;
  }
  const first = formatDate(dates[0]);
  const last = formatDate(dates[dates.length - 1]);
  document.getElementById('date-range-text').textContent = `${first} – ${last}`;
}

// ===== KPIs =====
function renderKPIs(dates, machVal) {
  let totalVisits = 0;
  let dailyCounts = [];

  dates.forEach(d => {
    const dayData = DATA.daily_service_counts.find(x => x.date === d);
    if (!dayData) return;
    
    if (machVal === 'all') {
      totalVisits += dayData.total;
      dailyCounts.push(dayData.total);
    } else {
      const machCount = DATA.machine_daily[d]?.[machVal] || 0;
      totalVisits += machCount;
      dailyCounts.push(machCount);
    }
  });

  const avgDaily = dates.length > 0 ? Math.round(totalVisits / dates.length) : 0;

  // Find busiest day
  let busiestDay = '-';
  let busiestCount = 0;
  dates.forEach(d => {
    const dayData = DATA.daily_service_counts.find(x => x.date === d);
    if (!dayData) return;
    const cnt = machVal === 'all' ? dayData.total : (DATA.machine_daily[d]?.[machVal] || 0);
    if (cnt > busiestCount) {
      busiestCount = cnt;
      busiestDay = d;
    }
  });

  document.getElementById('kpi-total-value').textContent = formatNumber(totalVisits);
  document.getElementById('kpi-days-value').textContent = formatNumber(dates.length);
  document.getElementById('kpi-avg-daily-value').textContent = formatNumber(avgDaily);
  document.getElementById('kpi-busiest-value').textContent = busiestDay !== '-' ? formatDate(busiestDay) : '-';
}

// ===== Daily Chart =====
function renderDailyChart(dates, machVal) {
  const ctx = document.getElementById('dailyChart');
  if (charts.daily) charts.daily.destroy();

  const badge = document.getElementById('daily-chart-badge');
  badge.textContent = machVal === 'all' ? 'ทุกเครื่องมือ' : machVal;

  if (machVal === 'all') {
    // Stacked area for the 4 machine categories
    const datasets = DATA.machine_categories.map((cat, i) => {
      const col = PALETTE_ARR[i];
      return {
        label: cat,
        data: dates.map(d => DATA.machine_daily[d]?.[cat] || 0),
        backgroundColor: col.bg,
        borderColor: col.border,
        borderWidth: 2,
        fill: true,
        tension: 0.4,
        pointRadius: dates.length > 40 ? 0 : 3,
        pointHoverRadius: 5,
      };
    });

    charts.daily = new Chart(ctx, {
      type: 'line',
      data: {
        labels: dates.map(d => formatDate(d)),
        datasets: datasets,
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        scales: {
          x: { grid: { display: false } },
          y: { 
            stacked: true, 
            beginAtZero: true,
            grid: { color: 'rgba(99,102,241,0.06)' },
          }
        },
        plugins: {
          legend: { 
            position: 'top', 
            labels: { usePointStyle: true, pointStyle: 'circle', padding: 16 }
          }
        }
      }
    });
  } else {
    // Single machine line
    const col = PALETTE.blue;
    const dataArr = dates.map(d => DATA.machine_daily[d]?.[machVal] || 0);
    
    charts.daily = new Chart(ctx, {
      type: 'line',
      data: {
        labels: dates.map(d => formatDate(d)),
        datasets: [{
          label: machVal,
          data: dataArr,
          backgroundColor: col.bg,
          borderColor: col.border,
          borderWidth: 2,
          fill: true,
          tension: 0.4,
          pointRadius: dates.length > 40 ? 0 : 3,
          pointHoverRadius: 5,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        scales: {
          x: { grid: { display: false } },
          y: { beginAtZero: true, grid: { color: 'rgba(99,102,241,0.06)' } },
        },
        plugins: {
          legend: { display: false }
        }
      }
    });
  }
}

// ===== Machine Pie =====
function renderMachinePie(dates) {
  const ctx = document.getElementById('machinePieChart');
  if (charts.pie) charts.pie.destroy();

  const totals = {};
  DATA.machine_categories.forEach(mc => { totals[mc] = 0; });
  dates.forEach(d => {
    DATA.machine_categories.forEach(mc => {
      totals[mc] += DATA.machine_daily[d]?.[mc] || 0;
    });
  });

  const labels = DATA.machine_categories;
  const data = labels.map(l => totals[l]);
  const colors = [PALETTE.blue.border, PALETTE.rose.border, PALETTE.amber.border, PALETTE.teal.border];
  const bgColors = [PALETTE.blue.bg, PALETTE.rose.bg, PALETTE.amber.bg, PALETTE.teal.bg];

  charts.pie = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: labels,
      datasets: [{
        data: data,
        backgroundColor: colors,
        borderColor: 'transparent',
        borderWidth: 0,
        hoverOffset: 8,
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '60%',
      plugins: {
        legend: {
          position: 'bottom',
          labels: { usePointStyle: true, pointStyle: 'circle', padding: 16 }
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              const total = context.dataset.data.reduce((a, b) => a + b, 0);
              const pct = ((context.parsed / total) * 100).toFixed(1);
              return ` ${context.label}: ${formatNumber(context.parsed)} (${pct}%)`;
            }
          }
        }
      }
    }
  });
}

// ===== Pathway Bar Chart =====
function renderPathwayBar(monthVal) {
  const ctx = document.getElementById('pathwayBarChart');
  if (charts.pathBar) charts.pathBar.destroy();

  const badge = document.getElementById('pathway-chart-badge');
  badge.textContent = monthVal === 'all' ? 'ทุกเดือน' : formatMonth(monthVal);

  const labels = [];
  const avgWaits = [];
  const counts = [];
  const barColors = [];
  const borderColors = [];

  DATA.pathways.forEach((pname, i) => {
    labels.push(pname.replace('VA/NCT > ', ''));
    const col = PALETTE_ARR[i % PALETTE_ARR.length];
    barColors.push(col.bg);
    borderColors.push(col.border);

    if (monthVal === 'all') {
      // Aggregate across all months
      let totalWait = 0;
      let totalCount = 0;
      Object.values(DATA.pathway_monthly[pname] || {}).forEach(md => {
        totalWait += md.avg_wait * md.total_patients;
        totalCount += md.total_patients;
      });
      avgWaits.push(totalCount > 0 ? Math.round(totalWait / totalCount * 100) / 100 : 0);
      counts.push(totalCount);
    } else {
      const md = DATA.pathway_monthly[pname]?.[monthVal];
      avgWaits.push(md ? md.avg_wait : 0);
      counts.push(md ? md.total_patients : 0);
    }
  });

  charts.pathBar = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [{
        label: 'เวลารอเฉลี่ย (นาที)',
        data: avgWaits,
        backgroundColor: barColors,
        borderColor: borderColors,
        borderWidth: 2,
        borderRadius: 8,
        barThickness: 36,
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      indexAxis: 'y',
      scales: {
        x: { 
          beginAtZero: true,
          grid: { color: 'rgba(99,102,241,0.06)' },
          title: { display: true, text: 'นาที', color: '#64748b' }
        },
        y: { grid: { display: false } },
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            afterLabel: function(context) {
              return `จำนวนคนไข้: ${formatNumber(counts[context.dataIndex])} คน`;
            }
          }
        }
      }
    }
  });
}

// ===== Pathway Trend Chart =====
function renderPathwayTrend(dates, pathVal) {
  const ctx = document.getElementById('pathwayTrendChart');
  if (charts.pathTrend) charts.pathTrend.destroy();

  const badge = document.getElementById('pathway-trend-badge');
  badge.textContent = pathVal === 'all' ? 'ทุกเส้นทาง' : pathVal;

  const pathwaysToShow = pathVal === 'all' 
    ? DATA.pathways.slice(0, 4)  // Show first 4 for clarity
    : [pathVal];

  const datasets = pathwaysToShow.map((pname, i) => {
    const col = PALETTE_ARR[i % PALETTE_ARR.length];
    const dailyData = DATA.pathway_daily[pname] || {};
    
    return {
      label: pname,
      data: dates.map(d => {
        const dd = dailyData[d];
        return dd ? dd.avg_wait : null;
      }),
      borderColor: col.border,
      backgroundColor: col.bg,
      borderWidth: 2,
      fill: false,
      tension: 0.3,
      pointRadius: dates.length > 40 ? 0 : 3,
      pointHoverRadius: 5,
      spanGaps: true,
    };
  });

  charts.pathTrend = new Chart(ctx, {
    type: 'line',
    data: {
      labels: dates.map(d => formatDate(d)),
      datasets: datasets,
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      scales: {
        x: { grid: { display: false } },
        y: { 
          beginAtZero: true,
          grid: { color: 'rgba(99,102,241,0.06)' },
          title: { display: true, text: 'นาที', color: '#64748b' }
        },
      },
      plugins: {
        legend: {
          position: 'top',
          labels: { usePointStyle: true, pointStyle: 'circle', padding: 16 }
        },
        tooltip: {
          callbacks: {
            afterLabel: function(context) {
              const pname = pathwaysToShow[context.datasetIndex];
              const date = dates[context.dataIndex];
              const dd = DATA.pathway_daily[pname]?.[date];
              return dd ? `จำนวนคนไข้: ${dd.count} คน` : '';
            }
          }
        }
      }
    }
  });
}

// ===== Busiest Day Table =====
function renderBusiestTable() {
  const tbody = document.getElementById('busiest-table-body');
  tbody.innerHTML = '';

  DATA.pathways.forEach(pname => {
    const d = DATA.busiest_days[pname];
    if (!d) return;
    
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td class="highlight">${pname}</td>
      <td>${d.busiest_date}</td>
      <td class="num">${d.patient_count} คน</td>
      <td class="num highlight">${d.avg_wait_minutes} นาที</td>
      <td class="num">${d.min_wait} นาที</td>
      <td class="num">${d.max_wait} นาที</td>
    `;
    tbody.appendChild(tr);
  });
}

// ===== Pathway Wait Time Table =====
function renderPathwayTable(monthVal, pathVal) {
  const tbody = document.getElementById('pathway-table-body');
  const badge = document.getElementById('pathway-table-badge');
  if (!tbody) return;
  tbody.innerHTML = '';
  
  badge.textContent = monthVal === 'all' ? 'ทุกเดือน' : formatMonth(monthVal);

  const pathways = pathVal === 'all' ? DATA.pathways : [pathVal];

  pathways.forEach((pname, index) => {
    let totalPatients = 0;
    let totalWait = 0;
    
    if (monthVal === 'all') {
      // Aggregate across all months
      Object.values(DATA.pathway_monthly[pname] || {}).forEach(md => {
        totalWait += md.avg_wait * md.total_patients;
        totalPatients += md.total_patients;
      });
    } else {
      // Specific month
      const md = DATA.pathway_monthly[pname]?.[monthVal];
      if (md) {
        totalPatients = md.total_patients;
        totalWait = md.avg_wait * md.total_patients;
      }
    }
    
    if (totalPatients > 0) {
      const avgWait = (totalWait / totalPatients).toFixed(2);
      const tr = document.createElement('tr');
      // Highlight if avg wait is > 90
      if (avgWait > 90) {
        tr.style.backgroundColor = 'rgba(245, 158, 11, 0.1)';
      }
      tr.innerHTML = `
        <td style="text-align:center;">${index + 1}</td>
        <td class="highlight">${pname}</td>
        <td class="num">${formatNumber(totalPatients)}</td>
        <td class="num highlight">${avgWait}</td>
      `;
      tbody.appendChild(tr);
    }
  });

  if (tbody.children.length === 0) {
    const tr = document.createElement('tr');
    tr.innerHTML = '<td colspan="4" style="text-align:center;color:#64748b;padding:24px;">ไม่มีข้อมูล</td>';
    tbody.appendChild(tr);
  }
}

// ===== Monthly Service Detail Table =====
function renderMonthlyDetailTable() {
  const thead = document.getElementById('monthly-detail-head');
  const tbody = document.getElementById('monthly-detail-body');
  if (!thead || !tbody) return;

  // Get top services sorted by total count
  const svcTotals = {};
  (DATA.monthly_service_counts || []).forEach(entry => {
    Object.entries(entry.services).forEach(([svc, cnt]) => {
      svcTotals[svc] = (svcTotals[svc] || 0) + cnt;
    });
  });
  const topServices = Object.entries(svcTotals)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 20)
    .map(x => x[0]);

  // Header
  thead.innerHTML = '';
  const headTr = document.createElement('tr');
  headTr.innerHTML = '<th>เดือน</th><th>จำนวนวัน</th>';
  DATA.machine_categories.forEach(c => { headTr.innerHTML += `<th>${c}</th>`; });
  headTr.innerHTML += '<th>รวมทั้งหมด</th><th>เฉลี่ย/วัน</th>';
  topServices.forEach(s => { headTr.innerHTML += `<th>${s}</th>`; });
  thead.appendChild(headTr);

  // Body
  tbody.innerHTML = '';
  const monthlyData = DATA.monthly_service_counts || [];
  
  // Grand totals for summary row
  const grandMachines = {};
  DATA.machine_categories.forEach(c => grandMachines[c] = 0);
  const grandServices = {};
  topServices.forEach(s => grandServices[s] = 0);
  let grandTotal = 0;
  let grandDays = 0;

  monthlyData.forEach(entry => {
    const tr = document.createElement('tr');
    let cells = `<td class="highlight">${formatMonth(entry.month)}</td>`;
    cells += `<td class="num">${entry.days}</td>`;
    grandDays += entry.days;

    DATA.machine_categories.forEach(c => {
      const cnt = entry.machines[c] || 0;
      grandMachines[c] += cnt;
      cells += `<td class="num">${formatNumber(cnt)}</td>`;
    });

    grandTotal += entry.total;
    const avgPerDay = entry.days > 0 ? Math.round(entry.total / entry.days) : 0;
    cells += `<td class="num highlight">${formatNumber(entry.total)}</td>`;
    cells += `<td class="num">${formatNumber(avgPerDay)}</td>`;

    topServices.forEach(s => {
      const cnt = entry.services[s] || 0;
      grandServices[s] += cnt;
      cells += `<td class="num">${cnt > 0 ? formatNumber(cnt) : '-'}</td>`;
    });

    tr.innerHTML = cells;
    tbody.appendChild(tr);
  });

  // Summary row
  if (monthlyData.length > 1) {
    const tr = document.createElement('tr');
    tr.style.fontWeight = '700';
    tr.style.borderTop = '2px solid rgba(99,102,241,0.3)';
    let cells = '<td class="highlight">รวมทั้งหมด</td>';
    cells += `<td class="num">${grandDays}</td>`;
    DATA.machine_categories.forEach(c => {
      cells += `<td class="num">${formatNumber(grandMachines[c])}</td>`;
    });
    const grandAvg = grandDays > 0 ? Math.round(grandTotal / grandDays) : 0;
    cells += `<td class="num highlight">${formatNumber(grandTotal)}</td>`;
    cells += `<td class="num">${formatNumber(grandAvg)}</td>`;
    topServices.forEach(s => {
      cells += `<td class="num">${formatNumber(grandServices[s])}</td>`;
    });
    tr.innerHTML = cells;
    tbody.appendChild(tr);
  }
}

// ===== Detail Table =====
function renderDetailTable(dates, machVal) {
  const thead = document.getElementById('detail-table-head');
  const tbody = document.getElementById('detail-table-body');
  const badge = document.getElementById('detail-table-badge');
  badge.textContent = machVal === 'all' ? 'ทุกเครื่องมือ' : machVal;

  // Determine which columns to show
  let columns;
  if (machVal === 'all') {
    columns = DATA.machine_categories;
  } else {
    columns = [machVal];
  }

  // Header
  thead.innerHTML = '';
  const headTr = document.createElement('tr');
  headTr.innerHTML = `<th>วันที่</th>`;
  columns.forEach(c => { headTr.innerHTML += `<th>${c}</th>`; });
  headTr.innerHTML += `<th>รวม</th>`;
  thead.appendChild(headTr);

  // Body
  tbody.innerHTML = '';
  dates.forEach(d => {
    const tr = document.createElement('tr');
    let total = 0;
    let cells = `<td>${d}</td>`;
    columns.forEach(c => {
      const cnt = DATA.machine_daily[d]?.[c] || 0;
      total += cnt;
      cells += `<td class="num">${cnt || '-'}</td>`;
    });
    cells += `<td class="num highlight">${total}</td>`;
    tr.innerHTML = cells;
    tbody.appendChild(tr);
  });
}

// ===== Start =====
document.addEventListener('DOMContentLoaded', init);

// ===== Export Functions =====
function exportPathwayTable(format) {
  const table = document.getElementById('pathway-table');
  if (!table) return;

  const monthVal = document.getElementById('month-select').value;
  const monthName = monthVal === 'all' ? 'All_Months' : formatMonth(monthVal).replace(' ', '_');
  const filename = `Pathway_WaitTimes_${monthName}`;

  if (format === 'csv') {
    let csvContent = "data:text/csv;charset=utf-8,\uFEFF"; // Add BOM for Excel UTF-8 support
    
    const rows = table.querySelectorAll("tr");
    rows.forEach(row => {
      let rowData = [];
      const cols = row.querySelectorAll("th, td");
      cols.forEach(col => {
        let text = col.innerText.replace(/"/g, '""');
        rowData.push(`"${text}"`);
      });
      csvContent += rowData.join(",") + "\r\n";
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `${filename}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } 
  else if (format === 'excel') {
    if (typeof XLSX === 'undefined') {
      alert("Error: Excel export library (SheetJS) is not loaded.");
      return;
    }
    
    // Create a new workbook and add the table
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.table_to_sheet(table);
    
    // Append sheet and download
    XLSX.utils.book_append_sheet(wb, ws, "Pathway Wait Times");
    XLSX.writeFile(wb, `${filename}.xlsx`);
  }
}
