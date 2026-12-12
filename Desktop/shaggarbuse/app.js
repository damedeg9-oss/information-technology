 const BUSES = [
    { id: 1, route: "Route 04: Mexico -> Megenagna", origin: "Mexico", destination: "Megenagna", time: "07:30 AM", fare: 25, booked: [1, 2, 7, 14] },
    { id: 2, route: "Route 12: Piassa -> Kaliti", origin: "Piassa", destination: "Kaliti", time: "08:15 AM", fare: 30, booked: [3, 8, 19, 20] },
    { id: 3, route: "Route 08: Bole -> CMC", origin: "Bole", destination: "CMC", time: "09:00 AM", fare: 25, booked: [5, 6, 11, 25] }
];

const LIVE_BUSES = [
    { plate: "AA-03-4821", route: "Mexico -> Megenagna", currentStop: "Stadium", nextStop: "Legehar", eta: "6 min" },
    { plate: "AA-03-7190", route: "Piassa -> Kaliti", currentStop: "Mexico", nextStop: "Gotera", eta: "11 min" }
];

let selectedSeats = [];
let activeBus = BUSES[0];

function renderBuses(list) {
    const busList = document.getElementById("busList");
    if (!busList) return;
    busList.innerHTML = list.map(bus => `
        <div style="border: 1px solid var(--border); border-radius: 8px; padding: 1rem; margin-bottom: 0.75rem; display: flex; justify-content: space-between; align-items: center;">
            <div>
                <strong>${bus.route}</strong>
                <div style="color: var(--muted); font-size: 0.9rem;">Departure: ${bus.time} | Fare: ${bus.fare} ETB</div>
            </div>
            <a class="btn" href="seats.html?busId=${bus.id}">Select Seat</a>
        </div>
    `).join("");
}

function renderMapStatus() {
    const mapStatus = document.getElementById("mapStatus");
    if (!mapStatus) return;
    mapStatus.innerHTML = LIVE_BUSES.map(b => `
        <div style="margin-bottom: 0.5rem;">
            <strong>${b.plate}</strong> (${b.route}) — Near <em>${b.currentStop}</em>, next: <em>${b.nextStop}</em> (ETA: ${b.eta})
        </div>
    `).join("");
}

function initHomePage() {
    renderBuses(BUSES);
    renderMapStatus();

    const searchForm = document.getElementById("searchForm");
    if (searchForm) {
        searchForm.addEventListener("submit", (e) => {
            e.preventDefault();
            const origin = document.getElementById("origin").value;
            const destination = document.getElementById("destination").value;
            const filtered = BUSES.filter(b => b.origin === origin && b.destination === destination);
            renderBuses(filtered.length ? filtered : BUSES);
        });
    }
}
function renderSeats() {
    const grid = document.getElementById("seatGrid");
    const info = document.getElementById("selectedBusInfo");
     if (!grid || !info) return;

    const params = new URLSearchParams(window.location.search);
    const busId = Number(params.get("busId")) || 1;
    activeBus = BUSES.find(b => b.id === busId) || BUSES[0];
    info.textContent = `${activeBus.route} | Departure: ${activeBus.time} | ${activeBus.fare} ETB per seat`;

    // 10 rows of 2x2 seats (4 seats per row across 5 grid columns with column 3 as aisle)
    const cells = [];
    for (let row = 0; row < 10; row++) {
        const rowSeats = [row * 4 + 1, row * 4 + 2, null, row * 4 + 3, row * 4 + 4];
        rowSeats.forEach(seatNum => {
            if (seatNum === null) {
                cells.push(`<div></div>`);
                return;
            }
            const isBooked = activeBus.booked.includes(seatNum);
            const isSelected = selectedSeats.includes(seatNum);
            const bg = isBooked ? "#CBD5E1" : isSelected ? "#F59E0B" : "#FFFFFF";
            const color = isSelected ? "#FFFFFF" : "#1E293B";
            cells.push(`
                <button type="button" ${isBooked ? "disabled" : ""} onclick="toggleSeat(${seatNum})"
                    style="padding: 0.65rem 0; border-radius: 6px; border: 1px solid #0D7A5F; background: ${bg}; color: ${color}; font-weight: 600; cursor: ${isBooked ? "not-allowed" : "pointer"};">
                    ${seatNum}
                </button>
            `);
        });
    }
    grid.innerHTML = cells.join("");
    updateSummary();
}

function toggleSeat(seatNum) {
    if (activeBus.booked.includes(seatNum)) return;
    if (selectedSeats.includes(seatNum)) {
        selectedSeats = selectedSeats.filter(s => s !== seatNum);
    } else {
        selectedSeats.push(seatNum);
    }
    renderSeats();
}

function updateSummary() {
    const seatsEl = document.getElementById("selectedSeatsText");
    const fareEl = document.getElementById("totalFareText");
     if (!seatsEl || !fareEl) return;

    const sorted = [...selectedSeats].sort((a, b) => a - b);
    seatsEl.textContent = sorted.length ? sorted.join(", ") : "None";
    fareEl.textContent = `${sorted.length * activeBus.fare} ETB`;
}

function initSeatsPage() {
    renderSeats();
    const form = document.getElementById("bookingForm");
    if (form) {
        form.addEventListener("submit", (e) => {
            e.preventDefault();
            if (!selectedSeats.length) {
                alert("Please select at least one seat.");
                return;
            }
            const name = document.getElementById("passengerName").value.trim();
            const ticketId = "SHG-" + Math.floor(100000 + Math.random() * 900000);
            const total = selectedSeats.length * activeBus.fare;
            document.getElementById("confirmationBox").innerHTML = `
                <div style="background: var(--bg); border: 1px solid var(--primary); padding: 0.85rem; border-radius: 8px;">
                    <strong>Confirmed: ${ticketId}</strong><br/>
                    Passenger: ${name}<br/>
                    Seats: ${selectedSeats.join(", ")} (${total} ETB)
                </div>
            `;
        });
    }
}

document.addEventListener("DOMContentLoaded", () => {
    initHomePage();
    initSeatsPage();
});