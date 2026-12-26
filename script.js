// Rental Car Dashboard — pure JavaScript (no framework, no backend).
// Full CRUD for cars and bookings, saved in localStorage.

const seedCars = [
  { id: 1, name: "Dacia Logan", category: "Economy", price: 250, seats: 5, status: "available", image: "images/logan.png" },
  { id: 2, name: "Renault Clio", category: "Compact", price: 300, seats: 5, status: "rented", image: "images/clio.jpg" },
  { id: 3, name: "Hyundai Tucson", category: "SUV", price: 550, seats: 5, status: "available", image: "images/tucson.webp" },
  { id: 4, name: "Toyota Corolla", category: "Business", price: 450, seats: 5, status: "available", image: "images/corolla.png" },
  { id: 5, name: "Mercedes C-Class", category: "Luxury", price: 900, seats: 5, status: "rented", image: "images/mercedes.webp" },
  { id: 6, name: "Dacia Duster", category: "SUV", price: 400, seats: 5, status: "maintenance", image: "images/duster.webp" },
];

const seedBookings = [
  { id: 1, customer: "Yasmine El Amrani", carId: 2, pickup: "2026-12-24", returnDate: "2026-12-28", status: "confirmed" },
  { id: 2, customer: "Omar Benali", carId: 5, pickup: "2026-12-25", returnDate: "2026-12-27", status: "confirmed" },
  { id: 3, customer: "Sara Haddad", carId: 1, pickup: "2026-12-18", returnDate: "2026-12-21", status: "completed" },
  { id: 4, customer: "Mehdi Rami", carId: 3, pickup: "2026-12-20", returnDate: "2026-12-23", status: "completed" },
];

let cars = load("rentalCars", seedCars);
let bookings = load("rentalBookings", seedBookings);
cars.forEach((c) => {
  const seed = seedCars.find((s) => s.id === c.id);
  if (seed && (!c.image || c.image.includes("unsplash"))) c.image = seed.image;
});

function load(key, fallback) {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    return Array.isArray(saved) ? saved : structuredClone(fallback);
  } catch {
    return structuredClone(fallback);
  }
}

function save() {
  localStorage.setItem("rentalCars", JSON.stringify(cars));
  localStorage.setItem("rentalBookings", JSON.stringify(bookings));
}

const $ = (id) => document.getElementById(id);
const money = (n) => n.toLocaleString("fr-MA") + " MAD";
const carById = (id) => cars.find((c) => c.id === id);
const escapeHtml = (s) =>
  String(s).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));

let toastTimer;
function toast(message) {
  const el = $("toast");
  el.textContent = message;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (el.hidden = true), 2600);
}

let confirmCallback = null;
function askConfirm(title, message, yesLabel, onYes) {
  $("confirmTitle").textContent = title;
  $("confirmMessage").textContent = message;
  $("confirmYes").textContent = yesLabel;
  confirmCallback = onYes;
  $("confirmDialog").showModal();
}
$("confirmDialog").addEventListener("close", () => {
  if ($("confirmDialog").returnValue === "yes" && confirmCallback) confirmCallback();
  confirmCallback = null;
});

function bookingTotal(b) {
  const car = carById(b.carId);
  if (!car) return 0;
  const days = Math.max(1, Math.round((new Date(b.returnDate) - new Date(b.pickup)) / 86400000));
  return days * car.price;
}

// ---------- Render ----------
function renderStats() {
  const revenue = bookings
    .filter((b) => b.status !== "cancelled")
    .reduce((sum, b) => sum + bookingTotal(b), 0);
  const available = cars.filter((c) => c.status === "available").length;
  const rented = cars.filter((c) => c.status === "rented").length;
  const utilization = cars.length ? Math.round((rented / cars.length) * 100) : 0;
  const icon = (path) =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`;
  const stats = [
    ["Total cars", cars.length, `${cars.filter((c) => c.status === "maintenance").length} in maintenance`,
      icon('<path d="M5 16l1.5-6A2 2 0 0 1 8.4 8.5h7.2a2 2 0 0 1 1.9 1.5L19 16"/><path d="M3 16h18v3h-2.5"/><circle cx="7" cy="19" r="1.6"/><circle cx="17" cy="19" r="1.6"/>'),
      "#E7EAF1", "#1B2A6B"],
    ["Available", available, "Ready to rent now",
      icon('<path d="M20 6L9 17l-5-5"/>'), "#EFE9DA", "#1B2A6B"],
    ["Rented now", rented, `${utilization}% fleet utilization`,
      icon('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/>'), "#EFE9DA", "#111318"],
    ["Revenue", money(revenue), `${bookings.filter((b) => b.status !== "cancelled").length} bookings total`,
      icon('<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>'), "#E7EAF1", "#1B2A6B"],
  ];
  $("stats").innerHTML = stats
    .map(
      ([label, value, sub, svg, bg, color]) => `
      <div class="stat">
        <span class="stat-icon" style="background:${bg};color:${color}">${svg}</span>
        <div><small>${label}</small><strong>${value}</strong><div class="sub">${sub}</div></div>
      </div>`
    )
    .join("");
  $("utilization").textContent = `${utilization}% utilization`;
}

function renderCharts() {
  // Revenue bars grouped by pickup date (last 7 dates)
  const byDate = {};
  bookings
    .filter((b) => b.status !== "cancelled")
    .forEach((b) => (byDate[b.pickup] = (byDate[b.pickup] || 0) + bookingTotal(b)));
  const entries = Object.entries(byDate).sort().slice(-7);
  const max = Math.max(...entries.map(([, v]) => v), 1);
  $("revenueChart").innerHTML = entries.length
    ? entries
        .map(([date, value]) => {
          const label = new Date(date + "T00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" });
          return `<div class="bar-col">
            <span class="bar-val">${value.toLocaleString("fr-MA")}</span>
            <div class="bar" style="height:${Math.max(4, (value / max) * 72)}%" title="${label}: ${money(value)}"></div>
            <span class="bar-label">${label}</span>
          </div>`;
        })
        .join("")
    : '<p class="empty">No revenue yet.</p>';

  // Fleet status donut
  const groups = [
    ["Available", cars.filter((c) => c.status === "available").length, "#1B2A6B"],
    ["Rented", cars.filter((c) => c.status === "rented").length, "#111318"],
    ["Maintenance", cars.filter((c) => c.status === "maintenance").length, "#C9BFA3"],
  ];
  const total = Math.max(cars.length, 1);
  const circumference = 2 * Math.PI * 48;
  let offset = 0;
  $("statusDonut").innerHTML =
    '<circle class="track" cx="60" cy="60" r="48"></circle>' +
    groups
      .map(([, count, color]) => {
        const length = (count / total) * circumference;
        const circle = `<circle cx="60" cy="60" r="48" stroke="${color}" stroke-dasharray="${length} ${circumference}" stroke-dashoffset="${-offset}"></circle>`;
        offset += length;
        return circle;
      })
      .join("");
  $("statusLegend").innerHTML = groups
    .map(([label, count, color]) => `<li><span class="dot" style="background:${color}"></span>${label}<b>${count}</b></li>`)
    .join("");
}

function initials(name) {
  return name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
}

function renderFleet() {
  const query = $("search").value.trim().toLowerCase();
  const status = $("statusFilter").value;
  const visible = cars.filter(
    (c) =>
      (status === "all" || c.status === status) &&
      (c.name.toLowerCase().includes(query) || c.category.toLowerCase().includes(query))
  );

  $("fleetGrid").innerHTML = visible
    .map(
      (c) => `
      <article class="car">
        <div class="car-visual">${c.image ? `<img src="${escapeHtml(c.image)}" alt="${escapeHtml(c.name)}" loading="lazy" onerror="this.remove()" />` : ""}<span class="car-shade"></span><span class="car-initials">${initials(c.name)}</span></div>
        <div class="car-top"><div><h3>${escapeHtml(c.name)}</h3>
        <div class="meta">${escapeHtml(c.category)}</div></div>
        <span class="badge ${c.status}">${c.status}</span></div>
        <div class="specs"><span>${c.seats} seats</span><span>Automatic</span><span>AC</span><span>Petrol</span></div>
        <div class="row">
          <span class="price">${money(c.price)} <small>/ day</small></span>
        </div>
        <div class="car-actions">
          <button class="btn" type="button" data-action="toggle-car" data-id="${c.id}">
            ${c.status === "available" ? "Rent" : "Return"}
          </button>
          <button class="btn" type="button" data-action="edit-car" data-id="${c.id}">Edit</button>
          <button class="btn danger" type="button" data-action="delete-car" data-id="${c.id}">Delete</button>
        </div>
      </article>`
    )
    .join("");
  $("fleetEmpty").hidden = visible.length > 0;
}

function renderBookings() {
  const query = $("bookingSearch").value.trim().toLowerCase();
  const status = $("bookingFilter").value;
  const visible = bookings.filter((b) => {
    const car = carById(b.carId);
    return (
      (status === "all" || b.status === status) &&
      (b.customer.toLowerCase().includes(query) || (car && car.name.toLowerCase().includes(query)))
    );
  });

  $("bookingRows").innerHTML = visible
    .map((b) => {
      const car = carById(b.carId);
      return `<tr>
        <td><div class="customer"><span class="avatar">${initials(b.customer)}</span>${escapeHtml(b.customer)}</div></td>
        <td>${car ? escapeHtml(car.name) : "—"}</td>
        <td>${b.pickup}</td>
        <td>${b.returnDate}</td>
        <td>${money(bookingTotal(b))}</td>
        <td><span class="badge ${b.status}">${b.status}</span></td>
        <td><div class="row-actions">
          ${b.status === "confirmed" ? `<button class="btn small" type="button" data-action="complete-booking" data-id="${b.id}">Complete</button>` : ""}
          <button class="btn small" type="button" data-action="edit-booking" data-id="${b.id}">Edit</button>
          <button class="btn small danger" type="button" data-action="delete-booking" data-id="${b.id}">Delete</button>
        </div></td>
      </tr>`;
    })
    .join("");
  $("bookingEmpty").hidden = visible.length > 0;
}

function renderBookingCarOptions(selectedId) {
  $("bookingCar").innerHTML = cars
    .filter((c) => c.status === "available" || c.id === selectedId)
    .map(
      (c) =>
        `<option value="${c.id}" ${c.id === selectedId ? "selected" : ""}>${escapeHtml(c.name)} — ${money(c.price)}/day</option>`
    )
    .join("");
}

function renderActivity() {
  const items = [...bookings]
    .sort((a, b) => b.pickup.localeCompare(a.pickup))
    .slice(0, 5)
    .map((b) => {
      const car = carById(b.carId);
      return `<li>
        <span class="avatar">${initials(b.customer)}</span>
        <div><strong>${escapeHtml(b.customer)}</strong> booked <strong>${car ? escapeHtml(car.name) : "a car"}</strong>
        <small>${b.pickup} → ${b.returnDate} · ${money(bookingTotal(b))}</small></div>
        <span class="badge ${b.status}">${b.status}</span>
      </li>`;
    });
  $("activityList").innerHTML = items.length ? items.join("") : '<li class="empty">No activity yet.</li>';
}

function render() {
  renderStats();
  renderCharts();
  renderActivity();
  renderFleet();
  renderBookings();
  save();
}

// ---------- Car CRUD ----------
const carDialog = $("carDialog");
const carForm = $("carForm");

$("addCarBtn").addEventListener("click", () => {
  carForm.reset();
  carForm.elements.id.value = "";
  $("carDialogTitle").textContent = "Add a car";
  carDialog.showModal();
});

function editCar(id) {
  const car = carById(id);
  if (!car) return;
  carForm.reset();
  carForm.elements.id.value = car.id;
  carForm.elements.name.value = car.name;
  carForm.elements.category.value = car.category;
  carForm.elements.image.value = car.image || "";
  carForm.elements.price.value = car.price;
  carForm.elements.seats.value = car.seats;
  carForm.elements.status.value = car.status;
  $("carDialogTitle").textContent = "Edit car";
  carDialog.showModal();
}

function deleteCar(id) {
  const car = carById(id);
  if (!car) return;
  const linked = bookings.filter((b) => b.carId === id).length;
  const warning = linked ? ` Its ${linked} booking(s) will also be deleted.` : "";
  askConfirm("Delete car", `Delete ${car.name}?${warning}`, "Delete", () => {
    cars = cars.filter((c) => c.id !== id);
    bookings = bookings.filter((b) => b.carId !== id);
    render();
    toast(`${car.name} deleted`);
  });
}

carForm.addEventListener("submit", (e) => {
  if (e.submitter.value !== "save") return;
  const data = new FormData(carForm);
  const id = data.get("id");
  const values = {
    name: data.get("name").trim(),
    category: data.get("category"),
    image: data.get("image").trim(),
    price: Number(data.get("price")),
    seats: Number(data.get("seats")),
    status: data.get("status"),
  };
  if (id) {
    Object.assign(carById(Number(id)), values);
    toast("Car updated");
  } else {
    cars.push({ id: Date.now(), ...values });
    toast("Car added");
  }
  render();
});

// ---------- Booking CRUD ----------
const bookingDialog = $("bookingDialog");
const bookingForm = $("bookingForm");

$("addBookingBtn").addEventListener("click", () => {
  if (!cars.some((c) => c.status === "available")) {
    toast("No available car to book");
    return;
  }
  bookingForm.reset();
  bookingForm.elements.id.value = "";
  $("bookingDialogTitle").textContent = "New booking";
  renderBookingCarOptions();
  bookingDialog.showModal();
});

function editBooking(id) {
  const booking = bookings.find((b) => b.id === id);
  if (!booking) return;
  bookingForm.reset();
  bookingForm.elements.id.value = booking.id;
  bookingForm.elements.customer.value = booking.customer;
  renderBookingCarOptions(booking.carId);
  bookingForm.elements.pickup.value = booking.pickup;
  bookingForm.elements.returnDate.value = booking.returnDate;
  bookingForm.elements.status.value = booking.status;
  $("bookingDialogTitle").textContent = "Edit booking";
  bookingDialog.showModal();
}

function deleteBooking(id) {
  const booking = bookings.find((b) => b.id === id);
  if (!booking) return;
  askConfirm("Delete booking", `Delete booking for ${booking.customer}?`, "Delete", () => {
    bookings = bookings.filter((b) => b.id !== id);
    const car = carById(booking.carId);
    if (car && booking.status === "confirmed") car.status = "available";
    render();
    toast("Booking deleted");
  });
}

function completeBooking(id) {
  const booking = bookings.find((b) => b.id === id);
  if (!booking) return;
  booking.status = "completed";
  const car = carById(booking.carId);
  if (car) car.status = "available";
  render();
  toast("Booking completed, car is available again");
}

bookingForm.addEventListener("submit", (e) => {
  if (e.submitter.value !== "save") return;
  const data = new FormData(bookingForm);
  const id = data.get("id");
  const values = {
    customer: data.get("customer").trim(),
    carId: Number(data.get("carId")),
    pickup: data.get("pickup"),
    returnDate: data.get("returnDate"),
    status: data.get("status"),
  };
  if (values.returnDate < values.pickup) {
    toast("Return date must be after pickup date");
    e.preventDefault();
    return;
  }
  if (id) {
    Object.assign(bookings.find((b) => b.id === Number(id)), values);
    toast("Booking updated");
  } else {
    bookings.unshift({ id: Date.now(), ...values });
    toast("Booking created");
  }
  const car = carById(values.carId);
  if (car) car.status = values.status === "confirmed" ? "rented" : "available";
  render();
});

// ---------- Global actions / filters ----------
document.addEventListener("click", (e) => {
  const button = e.target.closest("[data-action]");
  if (!button) return;
  const id = Number(button.dataset.id);
  const actions = {
    "toggle-car": () => {
      const car = carById(id);
      car.status = car.status === "available" ? "rented" : "available";
      render();
      toast(`${car.name} is now ${car.status}`);
    },
    "edit-car": () => editCar(id),
    "delete-car": () => deleteCar(id),
    "edit-booking": () => editBooking(id),
    "delete-booking": () => deleteBooking(id),
    "complete-booking": () => completeBooking(id),
  };
  actions[button.dataset.action]?.();
});

$("search").addEventListener("input", renderFleet);
$("globalSearch").addEventListener("input", (e) => {
  $("search").value = e.target.value;
  $("bookingSearch").value = e.target.value;
  renderFleet();
  renderBookings();
});
$("bellBtn").addEventListener("click", () => {
  const confirmed = bookings.filter((b) => b.status === "confirmed").length;
  toast(confirmed ? `${confirmed} confirmed booking(s) in progress` : "No new notifications");
});
$("statusFilter").addEventListener("change", renderFleet);
$("bookingSearch").addEventListener("input", renderBookings);
$("bookingFilter").addEventListener("change", renderBookings);

$("resetBtn").addEventListener("click", () => {
  askConfirm("Reset demo data", "Reset all data to the demo cars and bookings?", "Reset", () => {
    cars = structuredClone(seedCars);
    bookings = structuredClone(seedBookings);
    render();
    toast("Demo data restored");
  });
});

$("todayLine").textContent =
  new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) +
  " · Manage your fleet, bookings and revenue in one place.";
render();
