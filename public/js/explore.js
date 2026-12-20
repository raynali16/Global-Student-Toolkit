let currencyChart = null;
let locationMap = null;
let locationMarker = null;

 document.addEventListener('DOMContentLoaded', function () {
    loadCurrencies();
    loadExploreHistory();
    setupCurrencyForm();
    setupBookForm();
    setupMap();

    document.getElementById('refreshHistory').addEventListener('click', loadExploreHistory);
});

async function getBackendData(url) {
    const response = await fetch(url);
    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || 'The request could not be completed.');
    }

    return data;
}

async function loadCurrencies() {
    const fromSelect = document.getElementById('fromCurrency');
    const toSelect = document.getElementById('toCurrency');

    try {
        const currencies = await getBackendData('/api/external?type=currencies');
        fromSelect.innerHTML = '';
        toSelect.innerHTML = '';

        for (let i = 0; i < currencies.length; i++) {
            const fromOption = document.createElement('option');
            fromOption.value = currencies[i].code;
            fromOption.textContent = currencies[i].code + ' - ' + currencies[i].name;

            const toOption = document.createElement('option');
            toOption.value = currencies[i].code;
            toOption.textContent = currencies[i].code + ' - ' + currencies[i].name;

            fromSelect.appendChild(fromOption);
            toSelect.appendChild(toOption);
        }

        fromSelect.value = 'USD';
        toSelect.value = 'EUR';
    } catch (error) {
        document.getElementById('currencyStatus').textContent = error.message;
    }
}

function setupCurrencyForm() {
    document.getElementById('currencyForm').addEventListener('submit', async function (event) {
        event.preventDefault();

        const amount = Number(document.getElementById('amount').value);
        const from = document.getElementById('fromCurrency').value;
        const to = document.getElementById('toCurrency').value;
        const status = document.getElementById('currencyStatus');
        const resultBox = document.getElementById('conversionResult');

        if (!Number.isFinite(amount) || amount <= 0 || !from || !to) {
            status.textContent = 'Enter an amount and choose both currencies.';
            return;
        }

        status.textContent = 'Converting currency...';
        resultBox.hidden = true;

        try {
            const query = new URLSearchParams({ type: 'convert', from: from, to: to, amount: String(amount) });
            const result = await getBackendData('/api/external?' + query.toString());

            resultBox.textContent = amount.toLocaleString() + ' ' + result.base + ' = ' + result.convertedAmount.toLocaleString() + ' ' + result.quote + ' (rate: ' + result.rate + ', date: ' + result.date + ')';
            resultBox.hidden = false;
            status.textContent = 'Conversion complete.';

            await saveActivity('currency', amount + ' ' + from + ' converted to ' + result.convertedAmount + ' ' + to, result);
            await loadRateTrend(from, to);
            await loadExploreHistory();
        } catch (error) {
            status.textContent = error.message;
        }
    });
}

async function loadRateTrend(base, quote) {
    const chartCanvas = document.getElementById('currencyChart');

    try {
        const query = new URLSearchParams({ type: 'trend', base: base, quote: quote, days: '30' });
        const data = await getBackendData('/api/external?' + query.toString());
        const labels = [];
        const values = [];

        for (let i = 0; i < data.length; i++) {
            labels.push(data[i].date);
            values.push(data[i].rate);
        }

        if (currencyChart !== null) {
            currencyChart.destroy();
        }

        currencyChart = new Chart(chartCanvas, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: base + ' to ' + quote,
                    data: values,
                    borderColor: '#2463a6',
                    backgroundColor: 'rgba(36, 99, 166, 0.12)',
                    borderWidth: 2,
                    fill: true,
                    tension: 0.2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                scales: {
                    y: { beginAtZero: false }
                }
            }
        });
    } catch (error) {
        document.getElementById('currencyStatus').textContent = 'Conversion worked, but the rate history chart could not load: ' + error.message;
    }
}

function setupBookForm() {
    document.getElementById('bookForm').addEventListener('submit', async function (event) {
        event.preventDefault();

        const title = document.getElementById('bookTitle').value.trim();
        const status = document.getElementById('bookStatus');
        const results = document.getElementById('bookResults');

        if (title.length < 2) {
            status.textContent = 'Enter at least two characters.';
            return;
        }

        status.textContent = 'Searching Open Library...';
        results.innerHTML = '';

        try {
            const query = new URLSearchParams({ type: 'books', title: title });
            const data = await getBackendData('/api/external?' + query.toString());

            if (!data.docs || data.docs.length === 0) {
                status.textContent = 'No matching books were found.';
                return;
            }

            status.textContent = data.numFound + ' matching records. Showing up to 10 results.';

            for (let i = 0; i < data.docs.length; i++) {
                const book = data.docs[i];
                const card = document.createElement('article');
                card.className = 'book-card';

                const heading = document.createElement('h3');
                heading.textContent = book.title || 'Untitled';

                const author = document.createElement('p');
                author.textContent = 'Author: ' + (book.author_name ? book.author_name.join(', ') : 'Not listed');

                const year = document.createElement('p');
                year.textContent = 'First published: ' + (book.first_publish_year || 'Not listed');

                card.appendChild(heading);
                card.appendChild(author);
                card.appendChild(year);
                results.appendChild(card);
            }

            await saveActivity('book', 'Searched for books: ' + title, { title: title, resultCount: data.docs.length });
            await loadExploreHistory();
        } catch (error) {
            status.textContent = error.message;
        }
    });
}

function setupMap() {
    const mapElement = document.getElementById('locationMap');

    locationMap = L.map(mapElement).setView([38.9, -77.0], 4);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors'
    }).addTo(locationMap);

    locationMap.on('click', async function (event) {
        const latitude = Number(event.latlng.lat.toFixed(5));
        const longitude = Number(event.latlng.lng.toFixed(5));

        if (locationMarker !== null) {
            locationMap.removeLayer(locationMarker);
        }

        locationMarker = L.marker([latitude, longitude]).addTo(locationMap);
        locationMarker.bindPopup('Selected coordinates: ' + latitude + ', ' + longitude).openPopup();

        document.getElementById('mapCoordinates').textContent = 'Selected coordinates: ' + latitude + ', ' + longitude;

        await saveActivity('location', 'Selected map coordinates: ' + latitude + ', ' + longitude, { latitude: latitude, longitude: longitude });
        await loadExploreHistory();
    });
}

async function saveActivity(activityType, description, details) {
    try {
        const response = await fetch('/api/history', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                activityType: activityType,
                description: description,
                details: details
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Could not save activity.');
        }

        return data;
    } catch (error) {
        document.getElementById('exploreHistoryStatus').textContent = 'The tool worked, but activity could not be saved: ' + error.message;
        return null;
    }
}

async function loadExploreHistory() {
    const list = document.getElementById('exploreHistoryList');
    const status = document.getElementById('exploreHistoryStatus');

    status.textContent = 'Loading saved activity...';
    list.innerHTML = '';

    try {
        const data = await getBackendData('/api/history');

        if (data.length === 0) {
            status.textContent = 'No saved activity yet.';
            return;
        }

        status.textContent = '';

        for (let i = 0; i < data.length; i++) {
            const item = document.createElement('div');
            item.className = 'history-item';

            const title = document.createElement('strong');
            title.textContent = data[i].description;

            const info = document.createElement('span');
            info.textContent = data[i].activity_type + ' · ' + new Date(data[i].created_at).toLocaleString();

            item.appendChild(title);
            item.appendChild(info);
            list.appendChild(item);
        }
    } catch (error) {
        status.textContent = error.message + ' Configure Supabase to save and view history.';
    }
}
