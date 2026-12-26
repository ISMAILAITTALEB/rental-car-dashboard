// Rental Car Dashboard — pure JavaScript, data saved in localStorage.

const seedCars = [
  { id: 1, name: "Dacia Logan", category: "Economy", price: 250, seats: 5, status: "available" },
  { id: 2, name: "Renault Clio", category: "Compact", price: 300, seats: 5, status: "rented" },
  { id: 3, name: "Hyundai Tucson", category: "SUV", price: 550, seats: 5, status: "available" },
  { id: 4, name: "Toyota Corolla", category: "Business", price: 450, seats: 5, status: "available" },
  { id: 5, name: "Mercedes C-Class", category: "Luxury", price: 900, seats: 5, status: "rented" },
  { id: 6, name: "Dacia Duster", category: "SUV", price: 400, seats: 5, status: "maintenance" },
];

const seedBookings = [
  { id: 1, customer: "Yasmine El Amrani", carId: 2, pickup: "2026-12-24", returnDate: "2026-12-28", status: "confirmed" },
  { id: 2, customer: "Omar Benali", carId: 5, pickup: "2026-12-25", returnDate: "2026-12-27", status: "confirmed" },
  { id: 3, customer: "Sara Haddad", carId: 1, pickup: "2026-12-18", returnDate: "2026-12-21", status: "completed" },
  { id: 4, customer: "Mehdi Rami", carId: 3, pickup: "2026-12-20", returnDate: "2026-12-23", status: "completed" },
];

let cars = load("rentalCars", seedCars);
let bookings = load("rentalBookings", seedBookings);

function load(key, fallback) {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    return Array.isArray(saved) && saved.length ? saved : structuredClone(fallback);
  } catch {
    return structuredClone(fallback);
  }
}

function save() {
  localStorage.setItem("rentalCars", JSON.stringify(cars));
  localStorage.setItem("rentalBookings", JSON.stringify(bookings));
}

const money = (n) => n.toLocaleString("fr-MA") + " MAD";
const carById = (id) => cars.find((c) => c.id === id);

function bookingTotal(b) {
  const car = carById(b.carId);
  if (!car) return 0;
  const days = Math.max(1, Math.round((new Date(b.returnDate) - new Date(b.pickup)) / 86400000));
  return days * car.price;
}

function renderStats() {
  const revenue = bookings.reduce((sum, b) => sum + bookingTotal(b), 0);
  const stats = [
    ["Total cars", cars.length],
    ["Available", cars.filter((c) => c.status === "available").length],
    ["Rented now", cars.filter((c) => c.status === "rented").length],
    ["Revenue", money(revenue)],
  ];
  document.getElementById("stats").innerHTML = stats
    .map(([label, value]) => `<div class="stat"><small>${label}</small><strong>${value}</strong></div>`)
    .join("");
}

function initials(name) {
  return name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
}

function renderFleet() {
  const query = document.getElementById("search").value.trim().toLowerCase();
  const status = document.getElementById("statusFilter").value;
  const visible = cars.filter(
    (c) =>
      (status === "all" || c.status === status) &&
      (c.name.toLowerCase().includes(query) || c.category.toLowerCase().includes(query))
  );

  document.getElementById("fleetGrid").innerHTML = visible
    .map(
      (c) => `
      <article class="car">
        <div class="car-visual">${initials(c.name)}</div>
        <h3>${c.name}</h3>
        <div class="meta">${c.category} · ${c.seats} seats · Automatic</div>
        <div class="row">
          <span class="price">${money(c.price)} <small>/ day</small></span>
          <span class="badge ${c.status}">${c.status}</span>
        </div>
        <button class="btn" type="button" data-toggle="${c.id}">
          ${c.status === "available" ? "Mark as rented" : "Mark as available"}
        </button>
      </article>`
    )
    .join("");
  document.getElementById("fleetEmpty").hidden = visible.length > 0;
}

function renderBookings() {
  document.getElementById("bookingRows").innerHTML = bookings
    .map((b) => {
      const car = carById(b.carId);
      return `<tr>
        <td>${b.customer}</td>
        <td>${car ? car.name : "—"}</td>
        <td>${b.pickup}</td>
        <td>${b.returnDate}</td>
        <td>${money(bookingTotal(b))}</td>
        <td><span class="badge ${b.status}">${b.status}</span></td>
      </tr>`;
    })
    .join("");
}

function renderBookingCarOptions() {
  document.getElementById("bookingCar").innerHTML = cars
    .filter((c) => c.status === "available")
    .map((c) => `<option value="${c.id}">${c.name} — ${money(c.price)}/day</option>`)
    .join("");
}

function render() {
  renderStats();
  renderFleet();
  renderBookings();
  renderBookingCarOptions();
  save();
}

document.getElementById("search").addEventListener("input", renderFleet);
document.getElementById("statusFilter").addEventListener("change", renderFleet);

document.getElementById("fleetGrid").addEventListener("click", (e) => {
  const id = Number(e.target.dataset.toggle);
  if (!id) return;
  const car = carById(id);
  car.status = car.status === "available" ? "rented" : "available";
  render();
});

const carDialog = document.getElementById("carDialog");
document.getElementById("addCarBtn").addEventListener("click", () => carDialog.showModal());
document.getElementById("carForm").addEventListener("submit", (e) => {
  if (e.submitter.value !== "save") return;
  const data = new FormData(e.target);
  cars.push({
    id: Date.now(),
    name: data.get("name").trim(),
    category: data.get("category"),
    price: Number(data.get("price")),
    seats: Number(data.get("seats")),
    status: "available",
  });
  e.target.reset();
  render();
});

const bookingDialog = document.getElementById("bookingDialog");
document.getElementById("addBookingBtn").addEventListener("click", () => {
  renderBookingCarOptions();
  bookingDialog.showModal();
});
document.getElementById("bookingForm").addEventListener("submit", (e) => {
  if (e.submitter.value !== "save") return;
  const data = new FormData(e.target);
  const carId = Number(data.get("carId"));
  bookings.unshift({
    id: Date.now(),
    customer: data.get("customer").trim(),
    carId,
    pickup: data.get("pickup"),
    returnDate: data.get("returnDate"),
    status: "confirmed",
  });
  const car = carById(carId);
  if (car) car.status = "rented";
  e.target.reset();
  render();
});

render();
