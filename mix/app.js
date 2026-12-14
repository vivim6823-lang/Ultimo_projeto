"use strict";

const searchInput = document.querySelector("#movie-search");
const genreSelect = document.querySelector("#genre-select");
const chips = [...document.querySelectorAll(".chip")];
const cards = [...document.querySelectorAll(".movie-card")];
const emptyState = document.querySelector("#empty-state");
const backdrop = document.querySelector("#dialog-backdrop");
const dialog = backdrop.querySelector(".dialog");
const dialogTitle = document.querySelector("#dialog-title");
const dialogContent = document.querySelector("#dialog-content");
const menuToggle = document.querySelector(".menu-toggle");
const mainNav = document.querySelector(".main-nav");
const storageKey = "cinemax-demo-reservations";
const movieInfo = {
  "Duna: Parte Dois": {
    genre: "Ficção científica", duration: "2h 46min", rating: "14", room: "Sala IMAX",
    description: "Paul Atreides une forças com Chani e os Fremen enquanto enfrenta escolhas decisivas pelo futuro de Arrakis.",
    reviews: [
      ["Marina R.", "Visual grandioso e uma trilha sonora que deixa a experiência ainda mais intensa.", 5],
      ["Caio M.", "Aventura envolvente; vale muito a pena ver na tela grande.", 5]
    ]
  },
  Interestelar: {
    genre: "Ficção científica", duration: "2h 49min", rating: "10", room: "Sala 3",
    description: "Quando a Terra enfrenta um futuro incerto, uma equipe parte em uma jornada espacial em busca de um novo lar para a humanidade.",
    reviews: [
      ["Beatriz L.", "Uma história emocionante que dá vontade de conversar depois da sessão.", 5],
      ["Rafael P.", "Fotografia incrível. A experiência no cinema faz diferença.", 5]
    ]
  },
  Oppenheimer: {
    genre: "Drama histórico", duration: "3h 00min", rating: "16", room: "Sala 2",
    description: "A trajetória do físico J. Robert Oppenheimer e os dilemas enfrentados durante o desenvolvimento da bomba atômica.",
    reviews: [
      ["Luiza F.", "Atuações marcantes e um retrato que prende a atenção do começo ao fim.", 5],
      ["Pedro A.", "Um filme denso, com muita coisa para refletir depois.", 4]
    ]
  },
  "Divertida Mente 2": {
    genre: "Animação", duration: "1h 36min", rating: "Livre", room: "Sala Família",
    description: "Com a chegada da adolescência, Riley conhece novas emoções enquanto sua mente passa por grandes mudanças.",
    reviews: [
      ["Nina C.", "Divertido para as crianças e cheio de momentos com que os adultos se identificam.", 5],
      ["André G.", "Uma sessão leve e ótima para assistir em família.", 5]
    ]
  }
};

const snacks = [
  { id: "combo-cine", name: "Combo Cine", detail: "Pipoca grande + 2 refrigerantes", price: 52, icon: "🍿", kind: "combo" },
  { id: "combo-familia", name: "Combo Família", detail: "2 pipocas grandes + 4 refrigerantes", price: 84, icon: "🍿", kind: "combo" },
  { id: "pipoca", name: "Pipoca grande", detail: "Clássica, para compartilhar", price: 28, icon: "🍿", kind: "item" },
  { id: "refri", name: "Refrigerante", detail: "Copo de 700 ml", price: 16, icon: "🥤", kind: "item" },
  { id: "chocolate", name: "Chocolate", detail: "Barra individual", price: 12, icon: "🍫", kind: "item" }
];

const booking = {
  movie: "",
  date: "",
  time: "",
  tickets: { full: 0, half: 0 },
  seats: [],
  snacks: Object.fromEntries(snacks.map((snack) => [snack.id, 0])),
  payment: "pix"
};
let activeGenre = "all";
let lastFocusedElement;
let currentUser = null;
let pendingMovie = "";

function filterMovies() {
  const query = searchInput.value.trim().toLocaleLowerCase("pt-BR");
  let visibleCount = 0;
  cards.forEach((card) => {
    const matchesName = card.dataset.title.toLocaleLowerCase("pt-BR").includes(query);
    const matchesGenre = activeGenre === "all" || card.dataset.genre === activeGenre;
    const visible = matchesName && matchesGenre;
    card.hidden = !visible;
    if (visible) visibleCount += 1;
  });
  emptyState.style.display = visibleCount ? "none" : "block";
}

function setGenre(genre) {
  activeGenre = genre;
  genreSelect.value = genre;
  chips.forEach((chip) => {
    const selected = chip.dataset.genre === genre;
    chip.classList.toggle("selected", selected);
    chip.setAttribute("aria-pressed", String(selected));
  });
  filterMovies();
}

function openDialog(title, content, wide = false) {
  if (!backdrop.classList.contains("open")) lastFocusedElement = document.activeElement;
  dialogTitle.textContent = title;
  dialogContent.innerHTML = content;
  dialog.classList.toggle("dialog-wide", wide);
  backdrop.classList.add("open");
  document.body.style.overflow = "hidden";
  backdrop.querySelector(".dialog-close").focus();
}

function closeDialog() {
  backdrop.classList.remove("open");
  dialog.classList.remove("dialog-wide");
  document.body.style.overflow = "";
  if (lastFocusedElement && document.contains(lastFocusedElement)) lastFocusedElement.focus();
}

function formatCurrency(value) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
}

function readReservations() {
  const saved = localStorage.getItem(storageKey);
  if (!saved) return [];
  const reservations = JSON.parse(saved);
  if (!Array.isArray(reservations)) throw new Error("Não foi possível ler as reservas salvas.");
  return reservations.filter((item) =>
    item && typeof item.movie === "string" && typeof item.date === "string" &&
    typeof item.time === "string" && Array.isArray(item.seats) &&
    typeof item.total === "number" && typeof item.reference === "string"
  );
}

function saveReservation(reservation) {
  const reservations = readReservations();
  reservations.unshift(reservation);
  localStorage.setItem(storageKey, JSON.stringify(reservations.slice(0, 20)));
}

function makeDateOptions() {
  const formatter = new Intl.DateTimeFormat("pt-BR", { weekday: "short", day: "2-digit", month: "short" });
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(2026, 11, 21 + index);
    return {
      value: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`,
      label: formatter.format(date).replace(".", "")
    };
  });
}

function startBooking(movie) {
  if (!currentUser) {
    pendingMovie = movie;
    showAuthDialog("entrar", true);
    return;
  }
  booking.movie = movie;
  booking.date = makeDateOptions()[0].value;
  booking.time = "";
  booking.tickets = { full: 0, half: 0 };
  booking.seats = [];
  booking.snacks = Object.fromEntries(snacks.map((snack) => [snack.id, 0]));
  booking.payment = "pix";
  renderSessions();
}

function renderSessions() {
  const dates = makeDateOptions();
  const dateOptions = dates.map((date) =>
    `<button class="date-option${booking.date === date.value ? " selected" : ""}" type="button" data-book-action="date" data-date="${date.value}" aria-pressed="${booking.date === date.value}">${date.label}</button>`
  ).join("");
  const times = ["14:20", "17:10", "20:00", "22:40"];
  const timeOptions = times.map((time) =>
    `<button class="session-time" type="button" data-book-action="session" data-time="${time}">${time}<span> · ${movieInfo[booking.movie].room}</span></button>`
  ).join("");
  openDialog(`Sessões — ${booking.movie}`, `
    <div class="booking-flow">
      ${stepMarkup(1)}
      <p class="booking-intro">Escolha o dia e o horário da sua sessão. <span>Programação ilustrativa</span></p>
      <h3 class="booking-label">Escolha o dia</h3>
      <div class="date-options">${dateOptions}</div>
      <h3 class="booking-label">Horários disponíveis</h3>
      <div class="session-list">${timeOptions}</div>
      <p class="demo-note">Sessões e disponibilidade são demonstrativas neste protótipo.</p>
    </div>`, true);
}

function getTicketCount() {
  return booking.tickets.full + booking.tickets.half;
}

function getTicketTotal() {
  return booking.tickets.full * 32 + booking.tickets.half * 16;
}

function renderTickets() {
  const count = getTicketCount();
  const ticketOptions = [
    { type: "full", title: "Inteira", detail: "Ingresso integral", price: 32 },
    { type: "half", title: "Meia-entrada", detail: "Mediante comprovação na entrada", price: 16 }
  ];
  const ticketMarkup = ticketOptions.map((ticket) => `
    <article class="ticket-option">
      <div><h3>${ticket.title}</h3><p>${ticket.detail}</p><strong>${formatCurrency(ticket.price)}</strong></div>
      <div class="quantity-control" aria-label="Quantidade de ingressos ${ticket.title}">
        <button type="button" data-book-action="ticket-quantity" data-ticket="${ticket.type}" data-change="-1" aria-label="Remover ingresso ${ticket.title}" ${booking.tickets[ticket.type] === 0 ? "disabled" : ""}>−</button>
        <span>${booking.tickets[ticket.type]}</span>
        <button type="button" data-book-action="ticket-quantity" data-ticket="${ticket.type}" data-change="1" aria-label="Adicionar ingresso ${ticket.title}" ${count >= 8 ? "disabled" : ""}>+</button>
      </div>
    </article>`).join("");
  openDialog("Escolha seus ingressos", `
    <div class="booking-flow">
      ${stepMarkup(2)}
      <p class="booking-intro">${booking.movie} · ${booking.date.split("-").reverse().join("/")} às ${booking.time}</p>
      <div class="ticket-list">${ticketMarkup}</div>
      <div class="booking-summary-line"><span>Ingressos selecionados</span><strong>${count} · ${formatCurrency(getTicketTotal())}</strong></div>
      <p class="demo-note">A meia-entrada é ilustrativa e exige comprovação conforme as regras aplicáveis ao cinema.</p>
      <div class="flow-actions"><button class="button button-outline" type="button" data-book-action="back-sessions">Voltar</button><button class="button button-gold" type="button" data-book-action="to-seats" ${count ? "" : "disabled"}>Escolher assentos</button></div>
    </div>`, true);
}

function getReservedSeats() {
  return readReservations()
    .filter((item) => item.movie === booking.movie && item.date === booking.date && item.time === booking.time)
    .flatMap((item) => item.seats);
}

function renderSeats() {
  const occupied = new Set(["A3", "B6", "C2", "D7", "F4"]);
  getReservedSeats().forEach((seat) => occupied.add(seat));
  const selectionComplete = booking.seats.length >= getTicketCount();
  const rows = ["A", "B", "C", "D", "E", "F", "G", "H"];
  const seatMarkup = rows.map((row) => `
    <div class="seat-row" aria-label="Fileira ${row}">
      <span class="row-label">${row}</span>
      ${Array.from({ length: 8 }, (_, index) => {
        const seat = `${row}${index + 1}`;
        const isOccupied = occupied.has(seat);
        const isSelected = booking.seats.includes(seat);
        const isLimitReached = selectionComplete && !isSelected;
        return `<button class="seat${isOccupied ? " occupied" : ""}${isSelected ? " selected" : ""}" type="button" data-book-action="seat" data-seat="${seat}" aria-label="Assento ${seat}${isOccupied ? ", ocupado" : isSelected ? ", selecionado" : isLimitReached ? ", quantidade de ingressos completa" : ", disponível"}" aria-pressed="${isSelected}" ${isOccupied || isLimitReached ? "disabled" : ""}>${index + 1}</button>`;
      }).join("")}
      <span class="row-label">${row}</span>
    </div>`).join("");
  const selectedSummary = booking.seats.length
    ? booking.seats.join(", ")
    : "Nenhum assento selecionado";
  openDialog(`Escolha seus assentos — ${booking.movie}`, `
    <div class="booking-flow">
      ${stepMarkup(3)}
      <p class="booking-intro">${booking.date.split("-").reverse().join("/")} · ${booking.time} · ${movieInfo[booking.movie].room}</p>
      <div class="screen" aria-label="Tela do cinema">TELA</div>
      <div class="seat-map">${seatMarkup}</div>
      <div class="seat-legend"><span><i></i> Disponível</span><span><i class="legend-selected"></i> Selecionado</span><span><i class="legend-occupied"></i> Indisponível</span></div>
      <div class="booking-summary-line"><span>Assentos selecionados</span><strong>${booking.seats.length} de ${getTicketCount()} · ${selectedSummary}</strong></div>
      <p class="demo-note">Selecione exatamente ${getTicketCount()} assento(s) para os ingressos escolhidos.</p>
      <div class="flow-actions"><button class="button button-outline" type="button" data-book-action="back-tickets">Voltar aos ingressos</button><button class="button button-gold" type="button" data-book-action="to-snacks" ${booking.seats.length === getTicketCount() ? "" : "disabled"}>Escolher combos</button></div>
    </div>`, true);
}

function stepMarkup(step) {
  const labels = ["Sessão", "Ingressos", "Assentos", "Combos", "Pagamento"];
  return `<ol class="booking-steps" aria-label="Etapas da reserva">${labels.map((label, index) =>
    `<li class="${index + 1 === step ? "current" : index + 1 < step ? "complete" : ""}">${label}</li>`
  ).join("")}</ol>`;
}

function renderSnacks() {
  const renderProducts = (items) => items.map((snack) => `
    <article class="snack-item">
      <div class="snack-icon" aria-hidden="true">${snack.icon}</div>
      <div class="snack-description"><h3>${snack.name}</h3><p>${snack.detail}</p><strong>${formatCurrency(snack.price)}</strong></div>
      <div class="quantity-control" aria-label="Quantidade de ${snack.name}">
        <button type="button" data-book-action="quantity" data-product="${snack.id}" data-change="-1" aria-label="Remover ${snack.name}" ${booking.snacks[snack.id] === 0 ? "disabled" : ""}>−</button>
        <span>${booking.snacks[snack.id]}</span>
        <button type="button" data-book-action="quantity" data-product="${snack.id}" data-change="1" aria-label="Adicionar ${snack.name}">+</button>
      </div>
    </article>`).join("");
  const snacksTotal = getSnacksTotal();
  openDialog("Complete sua experiência", `
    <div class="booking-flow">
      ${stepMarkup(4)}
      <p class="booking-intro">${booking.movie} · ${booking.time} · ${booking.seats.join(", ")}</p>
      <h3 class="booking-label">Combos para compartilhar</h3>
      <div class="snack-list">${renderProducts(snacks.filter((snack) => snack.kind === "combo"))}</div>
      <h3 class="booking-label">Itens avulsos</h3>
      <div class="snack-list">${renderProducts(snacks.filter((snack) => snack.kind === "item"))}</div>
      <div class="booking-summary-line"><span>Comidas e bebidas</span><strong>${formatCurrency(snacksTotal)}</strong></div>
      <div class="flow-actions"><button class="button button-outline" type="button" data-book-action="back-seats">Voltar aos assentos</button><div><button class="button button-quiet" type="button" data-book-action="skip-snacks">Pular</button> <button class="button button-gold" type="button" data-book-action="to-payment">Pagamento</button></div></div>
    </div>`, true);
}

function getSnacksTotal() {
  return snacks.reduce((total, snack) => total + snack.price * booking.snacks[snack.id], 0);
}

function renderPayment() {
  const total = getTicketTotal() + getSnacksTotal();
  const cardFields = booking.payment === "card" ? `
    <div class="form-grid">
      <label class="form-field full">Nome impresso no cartão<input name="cardholder" autocomplete="cc-name" placeholder="NOME PARA DEMONSTRAÇÃO" required></label>
      <label class="form-field full">Número de demonstração<input name="cardnumber" inputmode="numeric" autocomplete="off" placeholder="0000 0000 0000 0000" pattern="[0-9 ]{12,19}" minlength="12" maxlength="19" required></label>
      <label class="form-field">Validade<input name="expiry" autocomplete="off" placeholder="MM/AA" pattern="[0-9]{2}/[0-9]{2}" maxlength="5" required></label>
      <label class="form-field">CVV<input name="cvv" inputmode="numeric" autocomplete="off" placeholder="000" pattern="[0-9]{3,4}" minlength="3" maxlength="4" required></label>
    </div>` : `<div class="pix-demo"><span class="pix-mark">PIX</span><span>O pagamento será apenas simulado. Nenhum QR Code real será gerado.</span></div>`;
  openDialog("Revise e pague", `
    <div class="booking-flow">
      ${stepMarkup(5)}
      <p class="booking-intro">${booking.movie} · ${booking.date.split("-").reverse().join("/")} às ${booking.time} · ${movieInfo[booking.movie].room}</p>
      <div class="payment-summary">
        ${booking.tickets.full ? `<div><span>${booking.tickets.full} × Inteira</span><strong>${formatCurrency(booking.tickets.full * 32)}</strong></div>` : ""}
        ${booking.tickets.half ? `<div><span>${booking.tickets.half} × Meia-entrada</span><strong>${formatCurrency(booking.tickets.half * 16)}</strong></div>` : ""}
        <div><span>Assentos · ${booking.seats.join(", ")}</span><strong>${booking.seats.length} lugar(es)</strong></div>
        ${snacks.filter((snack) => booking.snacks[snack.id] > 0).map((snack) =>
          `<div><span>${booking.snacks[snack.id]} × ${snack.name}</span><strong>${formatCurrency(booking.snacks[snack.id] * snack.price)}</strong></div>`
        ).join("")}
        <div class="total-line"><span>Total demonstrativo</span><strong>${formatCurrency(total)}</strong></div>
      </div>
      <form id="payment-form">
        <div class="form-grid">
          <label class="form-field">Seu nome<input name="customer" autocomplete="name" placeholder="Nome completo" required></label>
          <label class="form-field">E-mail<input name="email" type="email" autocomplete="email" placeholder="voce@email.com" required></label>
        </div>
        <fieldset class="payment-methods">
          <legend>Forma de pagamento</legend>
          <label><input type="radio" name="payment" value="pix" ${booking.payment === "pix" ? "checked" : ""}> Pix demonstrativo</label>
          <label><input type="radio" name="payment" value="card" ${booking.payment === "card" ? "checked" : ""}> Cartão de demonstração</label>
        </fieldset>
        <div id="payment-fields">${cardFields}</div>
        <p class="demo-note payment-warning">Protótipo: não use dados reais. O pagamento é simulado e nenhuma transação será realizada.</p>
        <div class="flow-actions"><button class="button button-outline" type="button" data-book-action="back-snacks">Voltar</button><button class="button button-gold" type="submit">Finalizar pedido · ${formatCurrency(total)}</button></div>
      </form>
    </div>`, true);
}

function renderMovieDetails(movie) {
  const info = movieInfo[movie];
  if (!info) return;
  const reviews = info.reviews.map(([name, text, rating]) => `
    <article class="review">
      <div class="review-heading"><strong>${name}</strong><span aria-label="${rating} de 5 estrelas">${"★".repeat(rating)}${"☆".repeat(5 - rating)}</span></div>
      <p>${text}</p>
    </article>`).join("");
  openDialog(movie, `
    <div class="movie-detail">
      <p class="movie-detail-meta">${info.genre} <span>·</span> ${info.duration} <span>·</span> Classificação ${info.rating}</p>
      <p class="movie-description">${info.description}</p>
      <div class="reviews-heading"><h3>O que o público achou</h3><span>Comentários demonstrativos</span></div>
      <div class="review-list">${reviews}</div>
      <button class="button button-gold detail-booking" type="button" data-movie="${movie}" data-action="sessions">Escolher sessão</button>
    </div>`);
}

function renderReservations() {
  const reservations = readReservations();
  if (!reservations.length) {
    openDialog("Minhas reservas", `<p>Suas reservas de demonstração aparecerão aqui depois de concluir um pedido.</p><p class="demo-note">As informações ficam armazenadas apenas neste navegador.</p>`);
    return;
  }
  openDialog("Minhas reservas", `<div class="reservation-list" id="reservation-list"></div><p class="demo-note">Reservas de demonstração salvas apenas neste navegador; não são ingressos válidos.</p>`);
  const list = document.querySelector("#reservation-list");
  reservations.forEach((reservation) => {
    const item = document.createElement("article");
    item.className = "saved-reservation";
    const heading = document.createElement("strong");
    heading.textContent = reservation.movie;
    const detail = document.createElement("span");
    const ticketSummary = reservation.tickets
      ? `${reservation.tickets.full || 0} inteira(s), ${reservation.tickets.half || 0} meia(s)`
      : `${reservation.seats.length} ingresso(s)`;
    detail.textContent = `${reservation.date.split("-").reverse().join("/")} · ${reservation.time} · ${ticketSummary} · ${reservation.seats.join(", ")}`;
    const price = document.createElement("span");
    price.textContent = `${reservation.reference} · ${formatCurrency(reservation.total)}`;
    item.append(heading, detail, price);
    list.append(item);
  });
}

function finishOrder(form) {
  if (!form.reportValidity()) return;
  const formData = new FormData(form);
  const reservation = {
    movie: booking.movie,
    date: booking.date,
    time: booking.time,
    seats: [...booking.seats],
    snacks: { ...booking.snacks },
    tickets: { ...booking.tickets },
    total: getTicketTotal() + getSnacksTotal(),
    reference: `CM-${Math.random().toString(36).slice(2, 8).toUpperCase()}`
  };
  try {
    saveReservation(reservation);
  } catch (error) {
    dialogContent.innerHTML = `<p role="alert">Não foi possível salvar esta reserva neste navegador. ${error.name === "QuotaExceededError" ? "O armazenamento está cheio." : "Tente novamente."}</p><button class="button button-outline" type="button" data-book-action="back-payment">Voltar ao pagamento</button>`;
    return;
  }
  const purchasedSnacks = snacks.filter((snack) => booking.snacks[snack.id] > 0)
    .map((snack) => `${booking.snacks[snack.id]} × ${snack.name}`)
    .join(", ") || "Nenhum";
  const purchasedTickets = [
    booking.tickets.full ? `${booking.tickets.full} inteira(s)` : "",
    booking.tickets.half ? `${booking.tickets.half} meia(s)` : ""
  ].filter(Boolean).join(" e ");
  const email = String(formData.get("email"));
  const name = String(formData.get("customer"));
  const heading = document.createElement("h3");
  heading.className = "success-heading";
  heading.textContent = "Pedido confirmado!";
  const message = document.createElement("p");
  message.textContent = `Obrigado, ${name}. A reserva demonstrativa ${reservation.reference} para ${reservation.movie} foi registrada neste navegador.`;
  const summary = document.createElement("div");
  summary.className = "confirmation-summary";
  [
    `Sessão: ${reservation.date.split("-").reverse().join("/")} às ${reservation.time}`,
    `Ingressos: ${purchasedTickets}`,
    `Assentos: ${reservation.seats.join(", ")}`,
    `Comidas: ${purchasedSnacks}`,
    `Total simulado: ${formatCurrency(reservation.total)}`,
    `E-mail informado: ${email}`,
    "Pagamento fictício — nenhum valor foi cobrado."
  ].forEach((line) => {
    const paragraph = document.createElement("p");
    paragraph.textContent = line;
    summary.append(paragraph);
  });
  const closeButton = document.createElement("button");
  closeButton.className = "button button-gold";
  closeButton.type = "button";
  closeButton.textContent = "Concluir";
  closeButton.addEventListener("click", closeDialog);
  dialogTitle.textContent = "Tudo pronto";
  dialogContent.replaceChildren(heading, message, summary, closeButton);
}

function showAuthDialog(kind) {
  const bookingLogin = Boolean(pendingMovie);
  if (kind === "entrar") {
    openDialog(bookingLogin ? "Entre para escolher sua sessão" : "Boas-vindas de volta", `<p>${bookingLogin ? "Faça login ou crie sua conta para consultar os horários e reservar seus assentos." : "Entre na sua conta para acessar suas reservas e continuar planejando sua próxima sessão."}</p>
      <form class="auth-form"><label class="form-field full">E-mail<input name="email" type="email" autocomplete="email" placeholder="voce@email.com" required></label>
      <label class="form-field full">Senha<input name="password" type="password" autocomplete="current-password" placeholder="Sua senha" required></label>
      <button class="button button-gold" type="submit">Entrar e continuar</button>
      ${bookingLogin ? `<p class="auth-switch">Ainda não tem conta? <button type="button" data-dialog="cadastrar">Cadastrar</button></p>` : ""}
      <p class="demo-note">Login demonstrativo: não há autenticação de servidor nem envio de dados.</p></form>`);
  } else {
    openDialog("Seu lugar é aqui", `<p>Crie sua conta CineMax para continuar com a sessão escolhida e acompanhar suas reservas.</p>
      <form class="auth-form"><label class="form-field full">Seu nome<input name="name" autocomplete="name" placeholder="Como podemos chamar você?" required></label>
      <label class="form-field full">E-mail<input name="email" type="email" autocomplete="email" placeholder="voce@email.com" required></label>
      <label class="form-field full">Senha<input name="password" type="password" autocomplete="new-password" placeholder="Crie uma senha" minlength="6" required></label>
      <button class="button button-gold" type="submit">Criar conta e continuar</button>
      <p class="auth-switch">Já tem conta? <button type="button" data-dialog="entrar">Entrar</button></p>
      <p class="demo-note">Cadastro demonstrativo: não há autenticação de servidor nem envio de dados.</p></form>`);
  }
}

function updateAuthUI() {
  const accountButton = document.querySelector(".header-actions [data-dialog]");
  accountButton.textContent = currentUser ? "Minha conta" : "Entrar";
  accountButton.dataset.dialog = currentUser ? "conta" : "entrar";
}

function showAccountDialog() {
  openDialog("Minha conta", `<p id="account-email"></p><p class="demo-note">Sessão demonstrativa ativa somente nesta página.</p><button class="button button-outline" type="button" data-book-action="logout">Sair da conta</button>`);
  const accountEmail = document.querySelector("#account-email");
  accountEmail.textContent = `Você está conectado como ${currentUser.email}.`;
}

function completeLogin(form) {
  const formData = new FormData(form);
  const email = String(formData.get("email"));
  const name = String(formData.get("name") || email.split("@")[0]);
  currentUser = { name, email };
  updateAuthUI();
  const movie = pendingMovie;
  pendingMovie = "";
  if (movie) {
    startBooking(movie);
    return;
  }
  openDialog("Login demonstrativo concluído", `<p id="login-success"></p>`);
  document.querySelector("#login-success").textContent = `Olá, ${name}. Sua sessão está ativa nesta página. Agora você pode escolher sessões e reservar assentos.`;
}

searchInput.addEventListener("input", filterMovies);
genreSelect.addEventListener("change", (event) => setGenre(event.target.value));
chips.forEach((chip) => chip.addEventListener("click", () => setGenre(chip.dataset.genre)));

document.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;

  const movieButton = target.closest("[data-movie]");
  if (movieButton) {
    const movie = movieButton.dataset.movie;
    if (movieButton.dataset.action === "sessions") startBooking(movie);
    else renderMovieDetails(movie);
    return;
  }

  const bookingButton = target.closest("[data-book-action]");
  if (bookingButton) {
    const action = bookingButton.dataset.bookAction;
    if (action === "date") {
      booking.date = bookingButton.dataset.date;
      renderSessions();
    } else if (action === "session") {
      booking.time = bookingButton.dataset.time;
      renderTickets();
    } else if (action === "ticket-quantity") {
      const ticket = bookingButton.dataset.ticket;
      const change = Number(bookingButton.dataset.change);
      booking.tickets[ticket] = Math.max(0, Math.min(8, booking.tickets[ticket] + change));
      if (getTicketCount() > 8) booking.tickets[ticket] -= change;
      booking.seats = [];
      renderTickets();
    } else if (action === "to-seats") {
      if (getTicketCount()) {
        try {
          renderSeats();
        } catch {
          dialogContent.innerHTML = `<p role="alert">Não foi possível carregar os assentos salvos. Verifique o armazenamento do navegador e tente novamente.</p>`;
        }
      }
    } else if (action === "seat") {
      const seat = bookingButton.dataset.seat;
      booking.seats = booking.seats.includes(seat)
        ? booking.seats.filter((selected) => selected !== seat)
        : booking.seats.length < getTicketCount() ? [...booking.seats, seat] : booking.seats;
      try {
        renderSeats();
      } catch {
        dialogContent.innerHTML = `<p role="alert">Não foi possível carregar os assentos salvos. Verifique o armazenamento do navegador e tente novamente.</p>`;
      }
    } else if (action === "to-snacks") {
      if (booking.seats.length === getTicketCount()) renderSnacks();
    }
    else if (action === "back-sessions") renderSessions();
    else if (action === "back-tickets") renderTickets();
    else if (action === "back-seats") renderSeats();
    else if (action === "to-payment" || action === "skip-snacks") renderPayment();
    else if (action === "back-snacks") renderSnacks();
    else if (action === "back-payment") renderPayment();
    else if (action === "logout") {
      currentUser = null;
      updateAuthUI();
      openDialog("Você saiu da conta", `<p>Para consultar sessões e fazer uma reserva, entre novamente na sua conta.</p><button class="button button-gold" type="button" data-dialog="entrar">Entrar</button>`);
    }
    else if (action === "quantity") {
      const product = bookingButton.dataset.product;
      const change = Number(bookingButton.dataset.change);
      booking.snacks[product] = Math.max(0, Math.min(10, booking.snacks[product] + change));
      renderSnacks();
    }
    return;
  }

  const navButton = target.closest("[data-dialog]");
  if (navButton) {
    event.preventDefault();
    const key = navButton.dataset.dialog;
    if (key === "entrar" || key === "cadastrar") showAuthDialog(key);
    else if (key === "conta" && currentUser) showAccountDialog();
    else {
      try {
        renderReservations();
      } catch {
        openDialog("Minhas reservas", `<p role="alert">Não foi possível carregar suas reservas salvas. O armazenamento local pode estar indisponível.</p>`);
      }
    }
  }
});

document.addEventListener("change", (event) => {
  if (event.target.name === "payment") {
    booking.payment = event.target.value;
    renderPayment();
  }
});

document.addEventListener("submit", (event) => {
  const form = event.target;
  if (form.id === "payment-form") {
    event.preventDefault();
    finishOrder(form);
  } else if (form.classList.contains("auth-form")) {
    event.preventDefault();
    if (form.reportValidity()) completeLogin(form);
  }
});

backdrop.addEventListener("click", (event) => {
  if (event.target === backdrop || (event.target instanceof Element && event.target.closest(".dialog-close"))) closeDialog();
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && backdrop.classList.contains("open")) closeDialog();
  if (event.key === "Tab" && backdrop.classList.contains("open")) {
    const focusable = [...dialog.querySelectorAll("button:not(:disabled), input:not(:disabled), a[href], select, textarea")]
      .filter((element) => element.offsetParent !== null);
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
});

menuToggle.addEventListener("click", () => {
  const expanded = menuToggle.getAttribute("aria-expanded") === "true";
  menuToggle.setAttribute("aria-expanded", String(!expanded));
  menuToggle.setAttribute("aria-label", expanded ? "Abrir menu" : "Fechar menu");
  mainNav.classList.toggle("open", !expanded);
});

mainNav.addEventListener("click", (event) => {
  if (event.target instanceof Element && event.target.closest("a") && !event.target.closest("[data-dialog]")) {
    mainNav.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Abrir menu");
  }
});
