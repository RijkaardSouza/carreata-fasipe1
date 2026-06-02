const STORAGE_PARTICIPANTS = 'carreataParticipants';
const STORAGE_CHECKINS = 'carreataCheckins';

const defaultStudents = [];

let participants = loadParticipants();
let checkins = loadCheckins();

const registrationForm = document.getElementById('registration-form');
const registerResult = document.getElementById('register-result');
const participantList = document.getElementById('participant-list');
const participantCount = document.getElementById('participant-count');
const checkinCount = document.getElementById('checkin-count');

const checkinForm = document.getElementById('checkin-form');
const resultBox = document.getElementById('checkin-result');
const locationButton = document.getElementById('get-location');
const locationStatus = document.getElementById('location-status');
const latInput = document.getElementById('student-lat');
const lngInput = document.getElementById('student-lng');
const photoUpload = document.getElementById('photo-upload');
const photoPreview = document.getElementById('photo-preview');
const historyList = document.getElementById('checkin-history');

let isSubmitting = false;

renderParticipantList();
renderCheckinHistory();
updateCounts();

if (registrationForm) registrationForm.addEventListener('submit', handleRegistration);
if (checkinForm) checkinForm.addEventListener('submit', handleCheckin);
if (locationButton) locationButton.addEventListener('click', requestLocation);
if (photoUpload) photoUpload.addEventListener('change', handlePhotoPreview);

function loadParticipants() {
    const stored = localStorage.getItem(STORAGE_PARTICIPANTS);
    if (stored) {
        try {
            return JSON.parse(stored);
        } catch {
            return defaultStudents;
        }
    }
    localStorage.setItem(STORAGE_PARTICIPANTS, JSON.stringify(defaultStudents));
    return defaultStudents;
}

function saveParticipants() {
    localStorage.setItem(STORAGE_PARTICIPANTS, JSON.stringify(participants));
}

function loadCheckins() {
    const stored = localStorage.getItem(STORAGE_CHECKINS);
    if (stored) {
        try {
            return JSON.parse(stored);
        } catch {
            return [];
        }
    }
    return [];
}

function saveCheckins() {
    localStorage.setItem(STORAGE_CHECKINS, JSON.stringify(checkins));
}

function handleRegistration(event) {
    event.preventDefault();

    const id = document.getElementById('register-id').value.trim();
    const name = document.getElementById('register-name').value.trim();
    const email = document.getElementById('register-email').value.trim();
    const phone = document.getElementById('register-phone').value.trim();
    const team = document.getElementById('register-team').value.trim();

    if (!id || !name || !team || !email || !phone) {
        showRegisterResult('Preencha todos os campos para cadastrar o participante.', 'error');
        return;
    }

    if (participants.some((p) => p.id === id)) {
        showRegisterResult('Esta matrícula já foi cadastrada. Verifique o número.', 'error');
        return;
    }

    const participant = { id, name, team, email, phone };
    participants.push(participant);
    saveParticipants();
    renderParticipantList();
    updateCounts();
    registrationForm.reset();
    showRegisterResult(`Participante cadastrado com sucesso: ${name} (${id}) - ${team}.`, 'success');
}

function handleCheckin(event) {
    event.preventDefault();
    if (isSubmitting) return;

    const studentId = document.getElementById('student-id').value.trim();
    const studentName = document.getElementById('student-name').value.trim();
    const route = document.getElementById('route-select').value;
    const studentLat = latInput.value;
    const studentLng = lngInput.value;
    const file = photoUpload.files[0];

    if (!studentId || !studentName || !route) {
        showResult('Preencha matrícula, nome e selecione o trajeto.', 'error');
        return;
    }

    if (!studentLat || !studentLng) {
        showResult('Solicite a localização antes de confirmar o check-in.', 'error');
        return;
    }

    if (!file) {
        showResult('Faça upload da foto para completar o check-in.', 'error');
        return;
    }

    const student = participants.find((item) => item.id === studentId && item.name.toLowerCase() === studentName.toLowerCase());

    if (!student) {
        showResult('Participante não encontrado. Cadastre antes de fazer o check-in.', 'error');
        return;
    }

    isSubmitting = true;

    const reader = new FileReader();
    reader.onload = function (e) {
        const photoData = e.target.result;

        const timestamp = new Date().toISOString();
        const displayTime = new Date(timestamp).toLocaleString('pt-BR', {
            dateStyle: 'short',
            timeStyle: 'short'
        });

        const checkin = {
            id: student.id,
            name: student.name,
            team: student.team || 'Não informado',
            email: student.email,
            phone: student.phone,
            route,
            photoName: file.name,
            photoData: photoData,
            timestamp,
            displayTime,
            latitude: parseFloat(studentLat).toFixed(5),
            longitude: parseFloat(studentLng).toFixed(5)
        };

        checkins.unshift(checkin);
        saveCheckins();
        renderCheckinHistory();
        updateCounts();
        showResult(`Check-in confirmado para ${student.name}. Trajeto: ${route}. Hora: ${displayTime}.`, 'success');

        checkinForm.reset();
        locationStatus.textContent = 'Nenhuma localização obtida.';
        latInput.value = '';
        lngInput.value = '';
        photoPreview.textContent = 'Nenhuma foto selecionada.';
        isSubmitting = false;
    };

    reader.onerror = function () {
        showResult('Erro ao ler a foto. Tente novamente.', 'error');
        isSubmitting = false;
    };

    reader.readAsDataURL(file);
}

function requestLocation() {
    if (!navigator.geolocation) {
        showResult('Seu navegador não suporta localização. Use um navegador compatível.', 'error');
        return;
    }

    locationStatus.textContent = 'Solicitando localização...';
    showResult('Aguardando permissão de localização para confirmar o check-in.', 'success');

    navigator.geolocation.getCurrentPosition(
        (position) => {
            const { latitude, longitude } = position.coords;
            latInput.value = latitude;
            lngInput.value = longitude;
            locationStatus.textContent = `Localização obtida: ${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
            showResult('Localização confirmada. Agora finalize o check-in.', 'success');
        },
        () => {
            locationStatus.textContent = 'Não foi possível obter localização.';
            showResult('Permita o acesso à localização para confirmar o check-in.', 'error');
        },
        {
            timeout: 20000,
            enableHighAccuracy: true
        }
    );
}

function handlePhotoPreview() {
    const file = photoUpload.files[0];
    if (!file) {
        photoPreview.textContent = 'Nenhuma foto selecionada.';
        return;
    }

    if (!file.type.startsWith('image/')) {
        photoPreview.textContent = 'Selecione apenas uma imagem.';
        return;
    }

    const reader = new FileReader();
    reader.onload = () => {
        const img = document.createElement('img');
        img.src = reader.result;
        img.alt = 'Prévia da foto do participante';
        photoPreview.innerHTML = '';
        photoPreview.appendChild(img);
    };
    reader.readAsDataURL(file);
}

function renderParticipantList() {
    if (!participantList) return;

    if (participants.length === 0) {
        participantList.textContent = 'Nenhum participante cadastrado ainda.';
        return;
    }

    participantList.innerHTML = '<h3>Participantes cadastrados</h3>' +
        participants.map((p) =>
            `<div class="participant-card">
                <strong>${p.name}</strong>
                <span>${p.id}</span><br>
                <small>${p.team}</small><br>
                ${p.email} · ${p.phone}
            </div>`
        ).join('');
}

function renderCheckinHistory() {
    if (!historyList) return;

    if (checkins.length === 0) {
        historyList.innerHTML = '<p>Nenhum check-in registrado ainda.</p>';
        return;
    }

    historyList.innerHTML = '<h3>Últimos check-ins</h3>' +
        checkins.slice(0, 5).map((c) =>
            `<div class="history-card">
                <strong>${c.name} (${c.id})</strong>
                <p><strong>Equipe:</strong> ${c.team}</p>
                <p><strong>Trajeto:</strong> ${c.route}</p>
                <p><strong>Data/Hora:</strong> ${c.displayTime}</p>
                <p><strong>Localização:</strong> ${c.latitude}, ${c.longitude}</p>
                <p><strong>Foto:</strong> ${c.photoName}</p>
            </div>`
        ).join('');
}

function updateCounts() {
    if (participantCount) participantCount.textContent = participants.length;
    if (checkinCount) checkinCount.textContent = checkins.length;
}

function showResult(message, type) {
    if (!resultBox) return;
    resultBox.textContent = message;
    resultBox.className = 'checkin-result ' + type;
}

function showRegisterResult(message, type) {
    if (!registerResult) return;
    registerResult.textContent = message;
    registerResult.className = 'checkin-result ' + type;
}