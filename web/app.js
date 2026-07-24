const number = new Intl.NumberFormat("en-GB");
let confidenceOnly = true;
let zones = [];

function shade(value, min, max) {
  const t = Math.max(0, Math.min(1, (value - min) / (max - min || 1)));
  const low = [226, 229, 220];
  const high = [36, 81, 61];
  const rgb = low.map((channel, i) => Math.round(channel + (high[i] - channel) * t));
  return `rgb(${rgb.join(",")})`;
}

function renderHeatmap(rows) {
  const group = document.querySelector("#heatmap");
  const values = rows.map((row) => row.actual_regain_rate);
  const min = Math.min(...values);
  const max = Math.max(...values);
  group.replaceChildren(
    ...rows.map((row) => {
      const cell = document.createElementNS("http://www.w3.org/2000/svg", "rect");
      cell.setAttribute("x", String(row.x_bin * 10 + 1));
      cell.setAttribute("y", String(row.y_bin * 10 + 1));
      cell.setAttribute("width", "39");
      cell.setAttribute("height", "25.6");
      cell.setAttribute("fill", shade(row.actual_regain_rate, min, max));
      cell.setAttribute("class", "heat-cell");
      const title = document.createElementNS("http://www.w3.org/2000/svg", "title");
      title.textContent = `${row.third} third · ${row.channel}: ${(row.actual_regain_rate * 100).toFixed(1)}% observed`;
      cell.append(title);
      return cell;
    }),
  );
}

function renderReview(rows) {
  const filtered = (confidenceOnly ? rows.filter((row) => row.pressures >= 20) : rows)
    .sort((a, b) => b.reliable_regain_rate - a.reliable_regain_rate)
    .slice(0, 5);
  document.querySelector("#review-list").replaceChildren(
    ...filtered.map((row, index) => {
      const item = document.createElement("li");
      item.innerHTML = `
        <span class="rank">0${index + 1}</span>
        <div><h3>${row.third} third · ${row.channel}</h3>
        <p>${number.format(row.pressures)} pressures · ${(row.shot_rate * 100).toFixed(1)}% lead to a shot</p></div>
        <span class="score">${(row.actual_regain_rate * 100).toFixed(0)}%</span>`;
      return item;
    }),
  );
}

async function load() {
  const [summaryResponse, zonesResponse] = await Promise.all([
    fetch("/api/summary"),
    fetch("/api/pressing-zones"),
  ]);
  if (!summaryResponse.ok || !zonesResponse.ok) throw new Error("Analysis data unavailable");
  const summary = await summaryResponse.json();
  zones = await zonesResponse.json();
  document.querySelector("#pressure-count").textContent = number.format(summary.pressures);
  document.querySelector("#regain-rate").textContent = `${(summary.regain_rate * 100).toFixed(1)}%`;
  document.querySelector("#shot-count").textContent = number.format(summary.shots);
  document.querySelector("#priority-zone").textContent = summary.priority_zone;
  document.querySelector("#coaching-question").textContent = summary.coaching_question;
  renderHeatmap(zones);
  renderReview(zones);
}

document.querySelector("#threshold-toggle").addEventListener("click", (event) => {
  confidenceOnly = !confidenceOnly;
  event.currentTarget.textContent = confidenceOnly ? "High confidence" : "Show all";
  renderReview(zones);
});

load().catch((error) => {
  document.querySelector("#coaching-question").textContent =
    `${error.message}. Run “npm run build:data” to regenerate the demo evidence.`;
});
