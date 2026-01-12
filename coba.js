// Konfigurasi Firebase
const firebaseConfig = {
    apiKey: "AIzaSyDQTJBUTnAbNyr1bkkeCWLeein8bFioTT4",
    authDomain: "pintu-otomatis-c7f52.firebaseapp.com",
    databaseURL: "https://pintu-otomatis-c7f52-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "pintu-otomatis-c7f52",
    storageBucket: "pintu-otomatis-c7f52.appspot.com",
    messagingSenderId: "221134373288",
    appId: "1:221134373288:web:915a0af464041154025d9d",
    measurementId: "G-37LXTDQY8T"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.database();

// Fungsi Login

function updateWelcomeMessage() {
    const username = localStorage.getItem("loggedInUser") || "Admin";
    const welcomeElement = document.getElementById("welcome-msg");

    if (welcomeElement) {
        welcomeElement.textContent = `Selamat datang, ${username}!`;
    }

}



// Fungsi Logout
// Fungsi Login
function login() {
    let user = document.getElementById("username").value;
    let pass = document.getElementById("password").value;

    if (user === "chylll" && pass === "1234" || user === "lutfia" && pass === "1234") {
        document.getElementById("loginContainer").style.display = "none";
        document.getElementById("dashboard").style.display = "block";
        document.getElementById("tableContainer").style.display = "none"; // Sembunyikan tabel saat login

        showTable('homeContainer', 'btnHome');
        loadStats();
        showTable('homeContainer', 'btnHome');
    } else {
        alert("Login gagal! Periksa kembali username dan password Anda.");
    }
    // Simpan username untuk ditampilkan di dashboard
    localStorage.setItem("loggedInUser", user);

    // Tampilkan nama di dashboard
    updateWelcomeMessage();
}

function logout() {
    // Tampilkan popup konfirmasi
    const confirmLogout = confirm("Apakah Anda yakin ingin logout?");

    if (confirmLogout) {
        // Sembunyikan dashboard, tampilkan login
        document.getElementById("dashboard").style.display = "none";
        document.getElementById("loginContainer").style.display = "block";

        // Hentikan listener Firebase
        db.ref("DaftarPengguna").off();
        db.ref("RiwayatAkses").off();

        // Hapus data sesi dari localStorage
        localStorage.removeItem("loggedInUser");
        localStorage.removeItem("lastContainer");
        localStorage.removeItem("lastButton");

        // Reload halaman
        window.location.reload();
    }
}


// Fungsi Load Data Pengguna
let allUserData = [];
let currentUserPage = 1;
const usersPerPage = 6;
let currentSearchQuery = "";

function loadData(searchQuery = "") {
    currentSearchQuery = searchQuery;
    const userTable = document.getElementById("userTable");

    db.ref("DaftarPengguna")
        .orderByChild("NamaPengguna")
        .on("value", snapshot => {
            allUserData = [];

            if (snapshot.exists()) {
                snapshot.forEach(childSnapshot => {
                    let uid = childSnapshot.key;
                    let data = childSnapshot.val();

                    let name = data.NamaPengguna || "Tidak diketahui";
                    let nim = data.Nim || "Tidak ada";

                    if (name.toLowerCase().includes(searchQuery.toLowerCase())) {
                        allUserData.push({ uid, name, nim });
                    }
                });

                currentUserPage = 1;
                renderUserTable();
            } else {
                userTable.innerHTML = "<tr><td colspan='5'>Tidak ada data</td></tr>";
                document.getElementById("userPaginationControls").style.display = "none";
            }
        });
}



function renderUserTable() {
    const userTable = document.getElementById("userTable");
    const pageInfo = document.getElementById("userPageInfo");
    const paginationControls = document.getElementById("userPaginationControls");

    const start = (currentUserPage - 1) * usersPerPage;
    const end = start + usersPerPage;
    const pageItems = allUserData.slice(start, end);

    userTable.innerHTML = "";

    if (pageItems.length === 0) {
        userTable.innerHTML = "<tr><td colspan='5'>Tidak ada data</td></tr>";
    } else {
        pageItems.forEach(item => {
            userTable.innerHTML += `
                <tr>
                    <td>${item.uid}</td>
                    <td class="name-column" id="name-${item.uid}">${item.name}</td>
                    <td id="nim-${item.uid}">${item.nim}</td>
                    <td id="action-${item.uid}">
                        <button class="edit-btn" onclick="editUser('${item.uid}')">Edit</button>
                        <button class="delete-btn" onclick="deleteUser('${item.uid}')">Hapus</button>
                    </td>
                </tr>
            `;
        });
    }

    const totalPages = Math.ceil(allUserData.length / usersPerPage);
    pageInfo.textContent = `Halaman ${currentUserPage} dari ${totalPages}`;
    paginationControls.style.display = totalPages > 1 ? "block" : "none";
}





function nextUserPage() {
    const totalPages = Math.ceil(allUserData.length / usersPerPage);
    if (currentUserPage < totalPages) {
        currentUserPage++;
        renderUserTable();
    }
}

function prevUserPage() {
    if (currentUserPage > 1) {
        currentUserPage--;
        renderUserTable();
    }
}


// Fungsi Pencarian Pengguna
function searchUser() {
    const searchInput = document.getElementById("searchInput").value.trim();
    if (searchInput === "") {
        loadData();
    } else {
        loadData(searchInput);
    }
}


// Fungsi untuk mengubah baris menjadi mode edit
function editUser(uid) {
    const nameCell = document.getElementById(`name-${uid}`);
    const nimCell = document.getElementById(`nim-${uid}`);
    const actionCell = document.getElementById(`action-${uid}`);

    const currentName = nameCell.innerText;
    const currentNim = nimCell.innerText;

    nameCell.innerHTML = `<input type="text" id="input-name-${uid}" value="${currentName}" class="input-field">`;
    nimCell.innerHTML = `<input type="text" id="input-nim-${uid}" value="${currentNim}" class="input-field">`;

    actionCell.innerHTML = `
        <button onclick="saveUser('${uid}')" class="save-btn">Simpan</button>
        <button onclick="cancelEdit('${uid}', '${currentName}', '${currentNim}')" class="cancel-btn">Batal</button>
    `;
}




// Fungsi untuk menyimpan perubahan ke Firebase
function saveUser(uid) {
    let newName = document.getElementById(`input-name-${uid}`).value.trim();
    let newNim = document.getElementById(`input-nim-${uid}`).value.trim();

    if (newName === "" || newNim === "") {
        alert("Nama dan NIM tidak boleh kosong.");
        return;
    }

    db.ref(`DaftarPengguna/${uid}`).update({
        NamaPengguna: newName,
        Nim: newNim
    })
    .then(() => {
        document.getElementById(`name-${uid}`).innerText = newName;
        document.getElementById(`nim-${uid}`).innerText = newNim;

        document.getElementById(`action-${uid}`).innerHTML = `
            <button class="edit-btn" onclick="editUser('${uid}')">Edit</button>
            <button class="delete-btn" onclick="deleteUser('${uid}')">Hapus</button>
        `;
    })
    .catch(error => {
        alert("Gagal memperbarui data pengguna: " + error.message);
    });
}


// Fungsi untuk membatalkan edit dan mengembalikan nilai lama
function cancelEdit(uid, originalName, originalNim) {
    document.getElementById(`name-${uid}`).innerText = originalName;
    document.getElementById(`nim-${uid}`).innerText = originalNim;

    document.getElementById(`action-${uid}`).innerHTML = `
        <button class="edit-btn" onclick="editUser('${uid}')">Edit</button>
        <button class="delete-btn" onclick="deleteUser('${uid}')">Hapus</button>
    `;
}



// Fungsi Load Riwayat Akses
let accessHistoryData = [];
let currentPage = 1;
const itemsPerPage = 10;
function loadAccessHistory(searchQuery = "") {
    currentAccessSearchQuery = searchQuery;
    const accessTable = document.getElementById("accessTable");

    db.ref("RiwayatAkses").on("value", snapshot => {
        accessHistoryData = [];

        if (snapshot.exists()) {
            snapshot.forEach(childSnapshot => {
                const data = childSnapshot.val();
                const nama = data.NamaPengguna || "Tidak diketahui";
                const waktu = data.Waktu || "Tidak tersedia";
                const uid = data.UID || "Tidak diketahui";
                const nim = data.Nim || "Tidak diketahui";

                if (nama.toLowerCase().includes(searchQuery.toLowerCase())) {
                    accessHistoryData.push({ waktu, nama, uid, nim });
                }
            });

            // Urutkan data agar yang terbaru berada di atas
            accessHistoryData.reverse();
            currentPage = 1;
            renderAccessTable();
        } else {
            accessTable.innerHTML = "<tr><td colspan='3'>Tidak ada riwayat akses</td></tr>";
            document.getElementById("paginationControls").style.display = "none";
        }
    });
}

function renderAccessTable() {
    const accessTable = document.getElementById("accessTable");
    const pageInfo = document.getElementById("pageInfo");
    const paginationControls = document.getElementById("paginationControls");

    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const pageItems = accessHistoryData.slice(startIndex, endIndex);

    accessTable.innerHTML = "";

    if (pageItems.length === 0) {
        accessTable.innerHTML = "<tr><td colspan='3'>Tidak ada riwayat akses</td></tr>";
    } else {
        pageItems.forEach(item => {
            accessTable.innerHTML += `
                <tr>
                    <td>${item.waktu}</td>
                    <td>${item.nama}</td>
                    <td>${item.uid}</td>
                    <td>${item.nim}</td>
                </tr>`;
        });
    }

    const totalPages = Math.ceil(accessHistoryData.length / itemsPerPage);
    pageInfo.textContent = `Halaman ${currentPage} dari ${totalPages}`;
    paginationControls.style.display = totalPages > 1 ? "block" : "none";
}

function nextPage() {
    const totalPages = Math.ceil(accessHistoryData.length / itemsPerPage);
    if (currentPage < totalPages) {
        currentPage++;
        renderAccessTable();
    }
}

function prevPage() {
    if (currentPage > 1) {
        currentPage--;
        renderAccessTable();
    }
}



function setActiveButton(buttonId) {
    document.getElementById("btnUserList").classList.remove("active-btn");
    document.getElementById("btnAccessHistory").classList.remove("active-btn");
    document.getElementById("btnHome").classList.remove("active-btn");
    document.getElementById(buttonId).classList.add("active-btn");
}

function showTable(containerId, buttonId) {
    // Sembunyikan semua kontainer
    document.getElementById("homeContainer").style.display = "none";
    document.getElementById("userTableContainer").style.display = "none";
    document.getElementById("accessTableContainer").style.display = "none";

    // Tampilkan table-container & kontainer yang sesuai
    document.getElementById("tableContainer").style.display = "block";
    document.getElementById(containerId).style.display = "block";

    // Muat data jika perlu
    if (containerId === "userTableContainer") {
        loadData();
    } else if (containerId === "accessTableContainer") {
        loadAccessHistory();
    }

    setActiveButton(buttonId);

    // Simpan tampilan terakhir
    localStorage.setItem("lastContainer", containerId);
    localStorage.setItem("lastButton", buttonId);
}



// Fungsi Hapus Pengguna
function deleteUser(uid) {
    if (confirm("Apakah Anda yakin ingin menghapus pengguna ini?")) {
        db.ref(`DaftarPengguna/${uid}`).remove()
            .then(() => {
                alert("Pengguna berhasil dihapus!");
                loadData();
            })
            .catch(error => {
                alert("Gagal menghapus pengguna: " + error.message);
            });
    }
}

// Fungsi menghitung total pengguna
function countTotalUsers() {
    db.ref("DaftarPengguna").once("value", snapshot => {
        const count = snapshot.numChildren();
        document.getElementById("totalUsers").textContent = count;
        document.getElementById("totalUserstable").textContent = count;
    });
}

// Fungsi menghitung jumlah akses hari ini
function countAccessToday() {
    const today = new Date();
    const todayStr = today.toISOString().split("T")[0]; // Format YYYY-MM-DD

    db.ref("RiwayatAkses").once("value", snapshot => {
        let count = 0;
        snapshot.forEach(childSnapshot => {
            const waktu = childSnapshot.val().Waktu;
            if (waktu && waktu.startsWith(todayStr)) {
                count++;
            }
        });
        document.getElementById("accessToday").textContent = count;
        document.getElementById("accessTodaytable").textContent = count;
    });
}
function countTotalAccess() {
    db.ref("RiwayatAkses").once("value", snapshot => {
        const count = snapshot.numChildren(); // Hitung jumlah entri
        const displayElement = document.getElementById("totalAccess");

        if (displayElement) {
            displayElement.textContent = count;
        }
    });
}
function loadRecentAccess(limit = 3) {
    const recentList = document.getElementById("recentAccessList");
    recentList.innerHTML = "<li>Loading...</li>";

    db.ref("RiwayatAkses")
        .orderByChild("Waktu")
        .limitToLast(limit)
        .once("value", snapshot => {
            const data = [];

            snapshot.forEach(childSnapshot => {
                data.push(childSnapshot.val());
            });

            // Urutkan berdasarkan waktu terbaru
            data.reverse();

            recentList.innerHTML = "";

            data.forEach(entry => {
                const nama = entry.NamaPengguna || 'Tidak diketahui';
                const waktu = entry.Waktu || '-';

                const item = document.createElement("li");
                item.textContent = `${nama} - ${waktu}`;
                recentList.appendChild(item);
            });
        });
}



// Fungsi memuat semua statistik
function loadStats() {
    countTotalUsers();
    countAccessToday();
    countTotalAccess();
    loadRecentAccess(); // default 5 data terakhir

}

// Panggil pertama kali saat halaman dimuat
loadStats();

// Panggil ulang setiap 5 detik (5000 milidetik)
setInterval(loadStats, 50000);

let currentAccessSearchQuery = "";

function searchAccessHistory() {
    const searchInput = document.getElementById("searchAccessInput").value.trim();
    if (searchInput === "") {
        loadAccessHistory();
    } else {
        loadAccessHistory(searchInput);
    }
}



window.onload = () => {
    console.log('Script loaded');

    const loggedInUser = sessionStorage.getItem("loggedInUser");
    if (loggedInUser) {
        document.getElementById("loginContainer").style.display = "none";
        document.getElementById("dashboard").style.display = "block";

        // Ambil tampilan terakhir dari localStorage
        const lastContainer = localStorage.getItem("lastContainer") || "homeContainer";
        const lastButton = localStorage.getItem("lastButton") || "btnHome";

        if (lastContainer === "homeContainer") {
            // Tampilkan homeContainer terlebih dahulu
            document.getElementById("tableContainer").style.display = "none";
            document.getElementById("homeContainer").style.display = "block";

            // Baru update welcome message
            setTimeout(() => {
                updateWelcomeMessage();
            }, 0);

            setActiveButton(lastButton);
        } else {
            showTable(lastContainer, lastButton);
        }

        loadStats();
    }

    document.getElementById("searchInput").addEventListener("input", function () {
        const searchQuery = this.value.trim();
        console.log('Input search:', searchQuery);
        loadData(searchQuery);
    });

    document.getElementById("searchAccessInput").addEventListener("input", function () {
        const searchQuery = this.value.trim();
        console.log('Input search access:', searchQuery);
        loadAccessHistory(searchQuery);
    });
};

function updateDateTime() {
    const now = new Date();
    const formatted = now.toLocaleString("id-ID", {
        weekday: "long", year: "numeric", month: "long",
        day: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit"
    });
    document.getElementById("datetime").textContent = formatted;
}
setInterval(updateDateTime, 1000);
updateDateTime();