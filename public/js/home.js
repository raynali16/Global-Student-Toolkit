document.addEventListener('DOMContentLoaded', function () {
    loadRecentActivity('historyList', 'historyStatus');
});

async function loadRecentActivity(listId, statusId) {
    const list = document.getElementById(listId);
    const status = document.getElementById(statusId);

    status.textContent = 'Loading saved activity...';
    list.innerHTML = '';

    try {
        const response = await fetch('/api/history');
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Could not load saved activity.');
        }

        if (data.length === 0) {
            status.textContent = 'No saved activity yet. Try one of the tools on the Explore page.';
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
        status.textContent = error.message + ' Set up Supabase to enable saved activity.';
    }
}
