document.addEventListener("DOMContentLoaded", () => {
  const HOTEL_WHATSAPP_NUMBER = "254142753233"; // Replace with your WhatsApp number (digits only, no + or leading 0)

  const form = document.querySelector("#booking form");
  if (!form) return;

  const checkinInput = document.getElementById("checkin-date");
  const checkoutInput = document.getElementById("checkout-date");
  const roomSelect = document.getElementById("room-type");
  const adultsInput = document.getElementById("adults");
  const childrenInput = document.getElementById("children");
  const extraCheckboxes = document.querySelectorAll('input[name="extras"]');

  const ROOM_RATES = {
    standard: { name: "Standard Garden Room", rate: 120 },
    deluxe: { name: "Deluxe City View Room", rate: 175 },
    suite: { name: "Executive Horizon Suite", rate: 290 }
  };

  const EXTRA_RATES = {
    airport_pickup: 25,
    spa_voucher: 50,
    late_checkout: 30
  };

  const today = new Date().toISOString().split("T")[0];
  checkinInput.min = today;
  checkoutInput.min = today;

  const estimateBox = document.createElement("div");
  estimateBox.id = "price-estimate";
  estimateBox.setAttribute("aria-live", "polite");
  estimateBox.style.cssText =
    "background:#f1ece3;border-left:4px solid #b0893e;padding:1rem;border-radius:8px;margin-bottom:1.25rem;font-size:0.95rem;";
  estimateBox.innerHTML =
    "<strong>Estimated Stay Total:</strong> Select your dates and room category to see an instant quote.";

  const submitButton = form.querySelector('button[type="submit"]');
  const submitParagraph = submitButton ? submitButton.parentElement : form;
  form.insertBefore(estimateBox, submitParagraph);

  const confirmationBox = document.createElement("div");
  confirmationBox.id = "booking-confirmation";
  confirmationBox.setAttribute("role", "status");
  confirmationBox.style.cssText =
    "display:none;background:#e6f4ea;border:1px solid #2d6a4f;border-left:5px solid #1b4332;color:#132e22;padding:1.25rem;border-radius:8px;margin-top:1.25rem;";
  form.insertAdjacentElement("afterend", confirmationBox);

  function calculateNights() {
    if (!checkinInput.value || !checkoutInput.value) return 0;
    const start = new Date(checkinInput.value + "T00:00:00");
    const end = new Date(checkoutInput.value + "T00:00:00");
    const diffDays = Math.round((end - start) / (1000 * 60 * 60 * 24));
    return diffDays > 0 ? diffDays : 0;
  }

  function validateDates() {
    checkoutInput.setCustomValidity("");

    if (checkinInput.value) {
      const nextDay = new Date(checkinInput.value + "T00:00:00");
      nextDay.setDate(nextDay.getDate() + 1);
      checkoutInput.min = nextDay.toISOString().split("T")[0];
    }

    if (checkinInput.value && checkoutInput.value) {
      const nights = calculateNights();
      if (nights <= 0) {
        checkoutInput.setCustomValidity("Check-out date must be at least 1 night after check-in.");
        return false;
      }
    }
    return true;
  }

  function updateEstimate() {
    const isValidDates = validateDates();
    const nights = calculateNights();
    const room = ROOM_RATES[roomSelect.value];

    if (!isValidDates) {
      estimateBox.innerHTML =
        '<strong style="color:#a4161a;">Date Error:</strong> Check-out date must be after your check-in date.';
      return null;
    }

    if (!room || nights === 0) {
      estimateBox.innerHTML =
        "<strong>Estimated Stay Total:</strong> Select valid check-in/check-out dates and a room category.";
      return null;
    }

    const roomSubtotal = room.rate * nights;
    let extrasSubtotal = 0;
    const selectedExtras = [];

    extraCheckboxes.forEach((checkbox) => {
      if (checkbox.checked) {
        const cost = EXTRA_RATES[checkbox.value] || 0;
        extrasSubtotal += cost;
        const label = form.querySelector(`label[for="${checkbox.id}"]`);
        selectedExtras.push(label ? label.textContent.trim() : checkbox.value);
      }
    });

    const grandTotal = roomSubtotal + extrasSubtotal;

    estimateBox.innerHTML = `
      <strong>Estimated Stay Total: $${grandTotal.toFixed(2)}</strong><br>
      <span>${room.name}: $${room.rate}/night &times; ${nights} night${nights > 1 ? "s" : ""} = $${roomSubtotal}</span>
      ${extrasSubtotal > 0 ? `<br><span>Optional Extras: $${extrasSubtotal}</span>` : ""}
    `;

    return {
      roomName: room.name,
      nights,
      grandTotal,
      selectedExtras
    };
  }

  [checkinInput, checkoutInput, roomSelect].forEach((el) => {
    el.addEventListener("change", updateEstimate);
  });
  extraCheckboxes.forEach((cb) => cb.addEventListener("change", updateEstimate));

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    if (!validateDates()) {
      checkoutInput.reportValidity();
      return;
    }

    const summary = updateEstimate();
    if (!summary) {
      roomSelect.reportValidity();
      return;
    }

    const guestName = document.getElementById("full-name").value.trim();
    const guestEmail = document.getElementById("guest-email").value.trim();
    const guestPhone = document.getElementById("guest-phone").value.trim();
    const requests = document.getElementById("special-requests").value.trim() || "None";
    const adults = adultsInput.value;
    const children = childrenInput.value;
    const referenceCode = "SH-" + Math.floor(100000 + Math.random() * 900000);

    const messageLines = [
      `Hello Savanna Horizon Hotel, I would like to book a room:`,
      `Ref: ${referenceCode}`,
      `Name: ${guestName}`,
      `Email: ${guestEmail}`,
      `Phone: ${guestPhone}`,
      `Room: ${summary.roomName}`,
      `Check-in: ${checkinInput.value}`,
      `Check-out: ${checkoutInput.value} (${summary.nights} night${summary.nights > 1 ? "s" : ""})`,
      `Guests: ${adults} Adult(s), ${children} Child(ren)`,
      `Extras: ${summary.selectedExtras.length ? summary.selectedExtras.join(", ") : "None"}`,
      `Requests: ${requests}`,
      `Estimated Total: $${summary.grandTotal.toFixed(2)}`
    ];

    const whatsappUrl = `https://wa.me/${HOTEL_WHATSAPP_NUMBER}?text=${encodeURIComponent(messageLines.join("\n"))}`;

    confirmationBox.style.display = "block";
    confirmationBox.innerHTML = `
      <h3 style="margin-top:0;color:#1b4332;">Opening WhatsApp (${referenceCode})...</h3>
      <p style="margin-bottom:0.75rem;">Your booking details are ready. Tap <strong>Send</strong> in WhatsApp to complete your request, or use the button below:</p>
      <a href="${whatsappUrl}" style="display:inline-block;background:#25D366;color:#ffffff;text-decoration:none;padding:0.65rem 1.1rem;border-radius:6px;font-weight:700;">
        Open WhatsApp to Send
      </a>
    `;

    window.location.href = whatsappUrl;
  });

  form.addEventListener("reset", () => {
    setTimeout(() => {
      checkoutInput.setCustomValidity("");
      checkoutInput.min = today;
      confirmationBox.style.display = "none";
      estimateBox.innerHTML =
        "<strong>Estimated Stay Total:</strong> Select your dates and room category to see an instant quote.";
    }, 0);
  });
});