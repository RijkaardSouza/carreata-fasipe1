const STORAGE_PARTICIPANTS = 'carreataParticipants';
const STORAGE_CHECKINS = 'carreataCheckins';

function loadData(key) {
    const stored = localStorage.getItem(key);
    if (stored) {
        try {
            return JSON.parse(stored);
        } catch {
            return [];
        }
    }
    return [];
}

const participants = loadData(STORAGE_PARTICIPANTS);
const checkins = loadData(STORAGE_CHECKINS);

function updateStats() {
    const today = new Date().toISOString().slice(0, 10);
    const todayCheckins = checkins.filter(c => c.timestamp && c.timestamp.slice(0, 10) === today);
    const teams = new Set(participants.map(p => p.team));

    document.getElementById('dash-participant-count').textContent = participants.length;
    document.getElementById('dash-checkin-count').textContent = checkins.length;
    document.getElementById('dash-team-count').textContent = teams.size;
    document.getElementById('dash-today-count').textContent = todayCheckins.length;
}

function renderParticipants() {
    const tbody = document.getElementById('participants-tbody');
    const msg = document.getElementById('no-participants-msg');

    if (participants.length === 0) {
        tbody.innerHTML = '';
        msg.style.display = 'block';
        return;
    }

    msg.style.display = 'none';
    tbody.innerHTML = participants.map(p => `
        <tr>
            <td>${p.id}</td>
            <td>${p.name}</td>
            <td>${p.team}</td>
            <td>${p.email}</td>
            <td>${p.phone}</td>
        </tr>
    `).join('');
}

function renderCheckins() {
    const tbody = document.getElementById('checkins-tbody');
    const msg = document.getElementById('no-checkins-msg');

    if (checkins.length === 0) {
        tbody.innerHTML = '';
        msg.style.display = 'block';
        return;
    }

    msg.style.display = 'none';
    tbody.innerHTML = checkins.map(c => `
        <tr>
            <td>${c.id}</td>
            <td>${c.name}</td>
            <td>${c.team}</td>
            <td>${c.route}</td>
            <td>${c.displayTime || c.timestamp}</td>
            <td>${c.latitude}, ${c.longitude}</td>
            <td>
                ${c.photoData
                    ? `<img src="${c.photoData}" alt="Foto de ${c.name}" class="dash-photo" onclick="window.open('${c.photoData}','_blank')">`
                    : `<span class="no-photo">${c.photoName || 'Sem foto'}</span>`
                }
            </td>
        </tr>
    `).join('');
}

updateStats();
renderParticipants();
renderCheckins();