let data = [];
let filteredData = [];

document.getElementById('csvUpload').addEventListener('change', handleFileUpload);

function handleFileUpload(event) {
    const file = event.target.files[0];
    // if there is no file, return
    if (!file) return;

    // read the file
    const reader = new FileReader(); // Create a new FileReader instance    
    reader.onload = function(e) {
        const text = e.target.result;
        data = parseCSV(text);
        filteredData = [...data]; // Initialize filteredData with the full dataset
        populateCategoryFilter(data);
        renderTable(filteredData);
        renderCharts(filteredData);
    };
    reader.readAsText(file); // Read the file as text
}

function parseCSV(csvText) {
    const rows = csvText.trim().split('\n'); // create an array of rows by splitting the text at each newline character
    const headers = rows[0].split(','); // split the first row to get the headers
    const result = []; // a result array

    for (let i = 1; i < rows.length; i++) {
        const values = rows[i].split(','); // split each row to get the values
        if (values.length === headers.length) {
            const record = {}; // create an empty object for each record
            headers.forEach((header, idx) => {
                record[header.trim()] = values[idx].trim();
            }) // map headers to values
            result.push(record);
        }// ensure the row has the same number of values as headers
    }

    console.log(result);
    return result;
}

function renderTable(data) {
    const tableBody = document.querySelector('#transactionTable tbody');
    tableBody.innerHTML = ''; // clear existing table data

    data.forEach(row => {
        const tr = document.createElement('tr');
        Object.values(row).forEach(value => {
            const td = document.createElement('td');
            td.textContent = value;
            tr.appendChild(td);
        })
        tableBody.appendChild(tr);
    })
}

// Populate category filter dropdown
function populateCategoryFilter(data) {
    const categorySet = new Set(data.map(item => item.Category));
    const filterCategory = document.getElementById('filterCategory');
    filterCategory.innerHTML = '<option value="">All</option>';
    categorySet.forEach(category => {
        const option = document.createElement('option');
        option.value = category;
        option.textContent = category;
        filterCategory.appendChild(option);
    })
}

// Sorting function
document.getElementById('sortAsc').addEventListener('click', () => {
    const col = document.getElementById('sortColumn').value;
    sortData(col, true);
})

document.getElementById('sortDesc').addEventListener('click', () => {
    const col = document.getElementById('sortColumn').value;
    sortData(col, false);
});

function sortData(column, ascending = true) {
    filteredData.sort((a, b) => {
        let valA = a[column];
        let valB = b[column];
        if (!isNaN(valA) && !isNaN(valB)) {
            valA = parseFloat(valA);
            valB = parseFloat(valB);
        } else {
            valA = valA.toLowerCase();
            valB = valB.toLowerCase();
        }
        return ascending ? (valA > valB ? 1 : valA < valB ? -1 : 0) 
                        : (valA < valB ? 1 : valA > valB ? -1 : 0);
    })
    renderTable(filteredData);
}

// Filtering function
document.getElementById('filterType').addEventListener('input', applyFilters);
document.getElementById('filterCategory').addEventListener('change', applyFilters);


function applyFilters() {
    const typeVal = document.getElementById('filterType').value;
    const catVal = document.getElementById('filterCategory').value;

    filteredData = data.filter(item => {
        return (!typeVal || item.Type === typeVal) && (!catVal || item.Category === catVal);
    });

    setUpChartObserver(filteredData);

}

// Rendering Charts
function renderCharts() {
    // clear existing charts
    d3.select("#lineChart").html("");
    d3.select("#pieChart").html("");
    d3.select("#donutChart").html("");
    d3.select("#barChart").html("");    

    setTimeout(() => buildLineChart(data), 400);
    setTimeout(() => buildCategoryDonut(data), 1000);
    setTimeout(() => buildCreditDebitChart(data), 1600);
    setTimeout(() => buildMerchantBar(data), 2200);
}

// Function to set up chart observer
function setUpChartObserver() {
    const chartSection = document.getElementById('chartSection');   

    // disconnecting existing observer if any
    if (window.chartObserver) {
        window.chartObserver.disconnect();
    }

    window.chartObserver = new IntersectionObserver(
        (entries, observer) => {
            entries.forEach(entry => {
                if(entry.isIntersecting) {
                    renderCharts(data);
                    observer.unobserve(entry.target); // stop observing after first trigger
                }
            })
        },
        { threshold: 0.4 } // trigger when 40% of the section is visible
    )
}


// Line chart
// function buildLineChart(data) {
//     // Filter only Debit and Credit for meaningful totals
//     const parsed = d3.rollups(
//         data,
//         v => d3.sum(v, d => +d.Amount),
//         d => d.Date,
//         d => d.Type
//     );

//     // Flatten into array
//     const chartData = [];
//     parsed.forEach(([date, types]) => {
//         types.forEach(([type, sum]) => chartData.push({ date, type, sum }));
//     });

//     const margin = { top: 20, right: 30, bottom: 40, left: 50 };
//     const width = 1200 - margin.left - margin.right;
//     const height = 300 - margin.top - margin.bottom;

//     const svg = d3.select("#lineChart")
//         .append("svg")
//         .attr("width", width + margin.left + margin.right)
//         .attr("height", height + margin.top + margin.bottom)
//         .append("g")
//         .attr("transform", `translate(${margin.left},${margin.top})`);

//     const x = d3.scalePoint()
//         .domain([...new Set(chartData.map(d => d.date))])
//         .range([0, width]);

//     const y = d3.scaleLinear()
//         .domain([0, d3.max(chartData, d => d.sum)])
//         .nice()
//         .range([height, 0]);

//     const color = d3.scaleOrdinal()
//         .domain(["Credit", "Debit"])
//         .range(["#4caf50", "#e53935"]);

//     const line = d3.line()
//         .x(d => x(d.date))
//         .y(d => y(d.sum))
//         .curve(d3.curveMonotoneX);

//     const grouped = d3.groups(chartData, d => d.type);
//     grouped.forEach(([type, values]) => {
//         svg.append("path")
//         .datum(values)
//         .attr("fill", "none")
//         .attr("stroke", color(type))
//         .attr("stroke-width", 2)
//         .attr("d", line);
//     });

//     svg.append("g").attr("transform", `translate(0,${height})`).call(d3.axisBottom(x));
//     svg.append("g").call(d3.axisLeft(y));
// }


// ANIMATED LINE CHART


function buildLineChart(data) {
    const parsed = d3.rollups(
        data,
        v => d3.sum(v, d => +d.Amount),
        d => d.Date,
        d => d.Type
    );

    const chartData = [];
    parsed.forEach(([date, types]) => {
        types.forEach(([type, sum]) => chartData.push({ date, type, sum }));
    });

    const margin = { top: 20, right: 30, bottom: 40, left: 50 };
    const width = 1200 - margin.left - margin.right;
    const height = 300 - margin.top - margin.bottom;

    const svg = d3.select("#lineChart")
        .append("svg")
        .attr("width", width + margin.left + margin.right)
        .attr("height", height + margin.top + margin.bottom)
        .append("g")
        .attr("transform", `translate(${margin.left},${margin.top})`);

    const x = d3.scalePoint()
        .domain([...new Set(chartData.map(d => d.date))])
        .range([0, width]);

    const y = d3.scaleLinear()
        .domain([0, d3.max(chartData, d => d.sum)])
        .nice()
        .range([height, 0]);

    const color = d3.scaleOrdinal()
        .domain(["Credit", "Debit"])
        .range(["#4caf50", "#e53935"]);

    const line = d3.line()
        .x(d => x(d.date))
        .y(d => y(d.sum))
        .curve(d3.curveMonotoneX);

    svg.append("g").attr("transform", `translate(0,${height})`).call(d3.axisBottom(x));
    svg.append("g").call(d3.axisLeft(y));

    const grouped = d3.groups(chartData, d => d.type);
    grouped.forEach(([type, values]) => {
        const path = svg.append("path")
        .datum(values)
        .attr("fill", "none")
        .attr("stroke", color(type))
        .attr("stroke-width", 2)
        .attr("d", line);

        const totalLength = path.node().getTotalLength();
        path.attr("stroke-dasharray", totalLength + " " + totalLength)
            .attr("stroke-dashoffset", totalLength)
            .transition()
            .duration(1200)
            .ease(d3.easeCubicOut)
            .attr("stroke-dashoffset", 0);
    });
}



// Donut chart for Category distribution
function buildCategoryDonut(data) {
    const totals = d3.rollups(
        data.filter(d => d.Type === "Debit"),
        v => d3.sum(v, d => +d.Amount),
        d => d.Category
    );

    const width = 300, height = 300, radius = 120;

    const svg = d3.select("#pieChart")
        .append("svg")
        .attr("width", width)
        .attr("height", height)
        .append("g")
        .attr("transform", `translate(${width / 2},${height / 2})`);

    const color = d3.scaleOrdinal()
        .domain(totals.map(d => d[0]))
        .range(d3.schemeTableau10);

    const pie = d3.pie().value(d => d[1]);
    const arc = d3.arc().innerRadius(50).outerRadius(radius);

    svg.selectAll("path")
        .data(pie(totals))
        .enter()
        .append("path")
        .attr("d", arc)
        .attr("fill", d => color(d.data[0]))
        .attr("stroke", "white")
        .style("stroke-width", "2px");
}

// ANIMATED DONUT CHART
function buildCategoryDonut(data) {
    const totals = d3.rollups(
        data.filter(d => d.Type === "Debit"),
        v => d3.sum(v, d => +d.Amount),
        d => d.Category
    );

    const width = 300, height = 300, radius = 120;

    const svg = d3.select("#pieChart")
        .append("svg")
        .attr("width", width)
        .attr("height", height)
        .append("g")
        .attr("transform", `translate(${width / 2},${height / 2})`);

    const color = d3.scaleOrdinal()
        .domain(totals.map(d => d[0]))
        .range(d3.schemeTableau10);

    const pie = d3.pie().value(d => d[1]);
    const arc = d3.arc().innerRadius(50).outerRadius(radius);

    const arcs = svg.selectAll("path")
        .data(pie(totals))
        .enter()
        .append("path")
        .attr("fill", d => color(d.data[0]))
        .attr("stroke", "white")
        .style("stroke-width", "2px")
        .each(function(d) { this._current = d; })
        .transition()
        .delay((d, i) => i * 100)
        .duration(800)
        .attrTween("d", function(d) {
        const i = d3.interpolate({ startAngle: 0, endAngle: 0 }, d);
        return t => arc(i(t));
        });
}


// Piece chart for Credit vs Debit
function buildCreditDebitChart(data) {
    const totals = d3.rollups(
        data,
        v => d3.sum(v, d => +d.Amount),
        d => d.Type
    );

    const width = 300, height = 300, radius = 120;

    const svg = d3.select("#donutChart")
        .append("svg")
        .attr("width", width)
        .attr("height", height)
        .append("g")
        .attr("transform", `translate(${width / 2},${height / 2})`);

    const color = d3.scaleOrdinal()
        .domain(["Credit", "Debit"])
        .range(["#4caf50", "#e53935"]);

    const pie = d3.pie().value(d => d[1]);
    const arc = d3.arc().innerRadius(0.01).outerRadius(radius);

    svg.selectAll("path")
        .data(pie(totals))
        .enter()
        .append("path")
        .attr("d", arc)
        .attr("fill", d => color(d.data[0]))
        .attr("stroke", "#fff")
        .style("stroke-width", "2px");
}

// ANIMATED PIE CHART FOR CREDIT VS DEBIT
function buildCreditDebitChart(data) {
    const totals = d3.rollups(
        data,
        v => d3.sum(v, d => +d.Amount),
        d => d.Type
    );

    const width = 300, height = 300, radius = 120;

    const svg = d3.select("#donutChart")
        .append("svg")
        .attr("width", width)
        .attr("height", height)
        .append("g")
        .attr("transform", `translate(${width / 2},${height / 2})`);

    const color = d3.scaleOrdinal()
        .domain(["Credit", "Debit"])
        .range(["#4caf50", "#e53935"]);

    const pie = d3.pie().value(d => d[1]);
    const arc = d3.arc().innerRadius(0).outerRadius(radius);

    const arcs = svg.selectAll("path")
        .data(pie(totals))
        .enter()
        .append("path")
        .attr("fill", d => color(d.data[0]))
        .attr("stroke", "#fff")
        .style("stroke-width", "2px")
        .each(function(d) { this._current = d; })
        .transition()
        .delay((d, i) => i * 150)
        .duration(900)
        .attrTween("d", function(d) {
        const i = d3.interpolate({ startAngle: 0, endAngle: 0 }, d);
            return t => arc(i(t));
        });
}


// function buildMerchantBar(data) {
//     const merchantTotals = d3.rollups(
//         data.filter(d => d.Type === "Debit"),
//         v => d3.sum(v, d => +d.Amount),
//         d => d.Merchant
//     )
//     .sort((a, b) => d3.descending(a[1], b[1]))
//     .slice(0, 5);

//     const margin = { top: 20, right: 30, bottom: 40, left: 100 };
//     const width = 500 - margin.left - margin.right;
//     const height = 300 - margin.top - margin.bottom;

//     const svg = d3.select("#barChart svg g")
//         .append("svg")
//         .attr("width", width + margin.left + margin.right)
//         .attr("height", height + margin.top + margin.bottom)
//         .append("g")
//         .attr("transform", `translate(${margin.left},${margin.top})`);

//     const x = d3.scaleLinear()
//         .domain([0, d3.max(merchantTotals, d => d[1])])
//         .range([0, width]);

//     const y = d3.scaleBand()
//         .domain(merchantTotals.map(d => d[0]))
//         .range([0, height])
//         .padding(0.1);

//     const rects = gc.selectAll("rect").data(merchantTotals, d => d[0]);

//     svg.selectAll("rect")
//         .data(merchantTotals)
//         .enter()
//         .append("rect")
//         .attr("y", d => y(d[0]))
//         .attr("width", d => x(d[1]))
//         .attr("height", y.bandwidth())
//         .attr("fill", "#2196f3");

//     svg.append("g").call(d3.axisLeft(y));
//     svg.append("g").attr("transform", `translate(0,${height})`).call(d3.axisBottom(x));
// }


function buildMerchantBar(data) { // // ANIMATED BAR CHART FOR TOP 5 MERCHANTS
    const merchantTotals = d3.rollups(
        data.filter(d => d.Type === "Debit"),
        v => d3.sum(v, d => +d.Amount),
        d => d.Merchant
    ).sort((a, b) => d3.descending(a[1], b[1])).slice(0, 5);

    const margin = { top: 20, right: 30, bottom: 40, left: 100 };
    const width = 500 - margin.left - margin.right;
    const height = 300 - margin.top - margin.bottom;

    const svg = d3.select("#barChart svg g");

    if (svg.empty()) {
        const base = d3.select("#barChart")
        .append("svg")
        .attr("width", width + margin.left + margin.right)
        .attr("height", height + margin.top + margin.bottom);
        base.append("g").attr("transform", `translate(${margin.left},${margin.top})`);
    }

    const g = d3.select("#barChart svg g");

    const x = d3.scaleLinear()
        .domain([0, d3.max(merchantTotals, d => d[1])])
        .range([0, width]);

    const y = d3.scaleBand()
        .domain(merchantTotals.map(d => d[0]))
        .range([0, height])
        .padding(0.1);

    const rects = g.selectAll("rect").data(merchantTotals, d => d[0]);

    rects.join(
        enter => enter.append("rect")
        .attr("y", d => y(d[0]))
        .attr("width", 0)
        .attr("height", y.bandwidth())
        .attr("fill", "#2196f3")
        .call(enter => enter.transition().duration(800).attr("width", d => x(d[1]))),
        update => update.transition().duration(800).attr("width", d => x(d[1])),
        exit => exit.transition().duration(500).attr("width", 0).remove()
    );

    g.selectAll(".y-axis").data([null])
        .join(enter => enter.append("g").attr("class", "y-axis").call(d3.axisLeft(y)),
            update => update.call(d3.axisLeft(y)));
    g.selectAll(".x-axis").data([null])
        .join(enter => enter.append("g")
                .attr("class", "x-axis")
                .attr("transform", `translate(0,${height})`)
                .call(d3.axisBottom(x)),
            update => update.call(d3.axisBottom(x)));
}


