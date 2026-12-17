/*
 * LEAFLET LOCATION EXPLORER
 * This file creates the interactive map, location markers, popups, and
 * matching location list shown on the Contact page.
 */
const locations = [
    { name: "Home Area", type: "San Roque, Sumilao, Bukidnon", coords: [8.331891931817804, 124.93618551361827] },
    { name: "Northern Bukidnon State College (NBSC)", type: "School", coords: [8.360176, 124.867541] },
    { name: "Jollibee", type: "Restaurant", coords: [8.367579969608654, 124.86534935304724] },
    { name: "Church", type: "Church", coords: [8.368376726538932, 124.86582198148514] },
    { name: "Police Station", type: "Public safety", coords: [8.369509406753561, 124.86806314277729] },
    { name: "Fire Station", type: "Public safety", coords: [8.369373918721925, 124.86786605737313] },
    { name: "Hospital / Health Center", type: "Healthcare", coords: [8.385121831266776, 124.83928259537599] },
    { name: "Municipal Hall", type: "Government office", coords: [8.372301104136973, 124.85636830311137] },
    { name: "Public Market", type: "Public market", coords: [8.367566442983835, 124.86542316465722] },
    { name: "Public Plaza", type: "Public place", coords: [8.369518462453138, 124.86610979411637] }
];

document.addEventListener("DOMContentLoaded", () => {
    const mapElement = document.getElementById("map");
    const locationList = document.getElementById("locationList");
    const resetButton = document.getElementById("mapReset");
    const selectionIndex = document.getElementById("mapSelectionIndex");
    const selectionName = document.getElementById("mapSelectionName");
    const selectionType = document.getElementById("mapSelectionType");

    // Leave the page readable when the external Leaflet library cannot load.
    if (!mapElement || !locationList) return;
    if (typeof L === "undefined") {
        mapElement.replaceChildren();
        const errorMessage = document.createElement("p");
        errorMessage.className = "map-loading";
        errorMessage.textContent = "The interactive map could not load. Check your internet connection and refresh the page.";
        mapElement.appendChild(errorMessage);

        // Keep the location index readable even when the external map library is offline.
        locationList.replaceChildren();
        locations.forEach((place, index) => {
            const row = document.createElement("div");
            row.className = "location-button location-unavailable";
            const number = document.createElement("span");
            number.className = "location-number";
            number.textContent = String(index + 1).padStart(2, "0");
            const details = document.createElement("span");
            details.className = "location-details";
            const name = document.createElement("strong");
            name.textContent = place.name;
            const type = document.createElement("small");
            type.textContent = place.type;
            details.append(name, type);
            row.append(number, details);
            locationList.appendChild(row);
        });
        return;
    }

    // The map uses a fixed initial extent and disables wheel zoom to avoid
    // trapping normal page scrolling while a visitor reads the page.
    const map = L.map(mapElement, {
        scrollWheelZoom: false,
        zoomControl: false,
        keyboard: true,
        preferCanvas: true
    });
    L.control.zoom({ position: "topright" }).addTo(map);

    const tileLayer = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a>'
    });
    tileLayer.addTo(map);

    const markers = [];
    const locationButtons = [];
    const allCoordinates = locations.map((place) => place.coords);
    let pendingPopupHandler = null;

    // Cancel an older pending popup if the visitor chooses another marker quickly.
    function clearPendingPopup() {
        if (pendingPopupHandler) {
            map.off("moveend", pendingPopupHandler);
            pendingPopupHandler = null;
        }
    }

    // Update both parts of the interface from one source of truth.
    function updateSelection(index) {
        locationButtons.forEach((button, buttonIndex) => {
            const isSelected = buttonIndex === index;
            button.classList.toggle("is-active", isSelected);
            button.setAttribute("aria-pressed", String(isSelected));
        });

        markers.forEach((marker, markerIndex) => {
            const markerElement = marker.getElement();
            if (!markerElement) return;
            const pin = markerElement.querySelector(".map-number-pin");
            if (pin) pin.classList.toggle("is-selected", markerIndex === index);
            markerElement.setAttribute("role", "button");
            markerElement.setAttribute("tabindex", "0");
            markerElement.setAttribute("aria-label", `Location ${markerIndex + 1}: ${locations[markerIndex].name}`);
            markerElement.setAttribute("aria-pressed", String(markerIndex === index));
        });

        if (index < 0) {
            if (selectionIndex) selectionIndex.textContent = String(locations.length).padStart(2, "0");
            if (selectionName) selectionName.textContent = `${locations.length} locations mapped`;
            if (selectionType) selectionType.textContent = "Select a location from the index or a map pin";
            return;
        }

        const selectedPlace = locations[index];
        if (selectionIndex) selectionIndex.textContent = String(index + 1).padStart(2, "0");
        if (selectionName) selectionName.textContent = selectedPlace.name;
        if (selectionType) selectionType.textContent = selectedPlace.type;
    }

    // When a user selects a row, focus the map and open the matching popup.
    function focusLocation(index, options = {}) {
        const place = locations[index];
        const marker = markers[index];
        if (!place || !marker) return;

        clearPendingPopup();
        updateSelection(index);

        if (options.moveMap !== false) {
            const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            const targetPoint = L.latLng(place.coords);
            const alreadyAtTarget = map.getCenter().equals(targetPoint) && map.getZoom() === 17;

            if (reduceMotion || alreadyAtTarget) {
                map.setView(place.coords, 17);
                marker.openPopup();
            } else {
                // Open the popup after the flight finishes so its auto-pan does
                // not compete with the map's zoom-and-center animation.
                pendingPopupHandler = () => {
                    pendingPopupHandler = null;
                    marker.openPopup();
                };
                map.once("moveend", pendingPopupHandler);
                map.flyTo(place.coords, 17, { duration: 0.75 });
            }
        } else {
            marker.openPopup();
        }

        // On phones, the list sits below the map; bring the selected pin into view.
        if (options.fromList && window.matchMedia("(max-width: 840px)").matches) {
            const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            window.setTimeout(() => {
                const mapScrollTarget = mapElement.closest(".map-frame") || mapElement;
                mapScrollTarget.scrollIntoView({
                    behavior: reduceMotion ? "auto" : "smooth",
                    block: "start"
                });
                map.invalidateSize();
            }, 90);
        }
    }

    // Create numbered markers and accessible matching buttons for all locations.
    locations.forEach((place, index) => {
        const markerMarkup = `<span>${String(index + 1).padStart(2, "0")}</span>`;
        const markerIcon = L.divIcon({
            className: "map-number-pin-wrap",
            html: `<div class="map-number-pin${index === 0 ? " is-home" : ""}">${markerMarkup}</div>`,
            iconSize: [29, 36],
            iconAnchor: [14, 34],
            popupAnchor: [0, -31]
        });

        const marker = L.marker(place.coords, {
            icon: markerIcon,
            title: `${index + 1}. ${place.name}`,
            keyboard: true,
            riseOnHover: true
        }).addTo(map);

        // Build popup text with DOM nodes so edited location names remain text.
        const popupContent = document.createElement("div");
        const popupTitle = document.createElement("strong");
        popupTitle.textContent = `${String(index + 1).padStart(2, "0")} · ${place.name}`;
        const popupType = document.createElement("span");
        popupType.textContent = place.type;
        popupContent.append(popupTitle, popupType);
        marker.bindPopup(popupContent, { closeButton: true, autoPan: true });
        marker.bindTooltip(`${String(index + 1).padStart(2, "0")} · ${place.name}`, { direction: "top", offset: [0, -25] });

        marker.on("click", () => {
            clearPendingPopup();
            updateSelection(index);
            if (locationButtons[index]) {
                const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
                locationButtons[index].scrollIntoView({
                    block: "nearest",
                    behavior: reduceMotion ? "auto" : "smooth"
                });
            }
        });
        markers.push(marker);

        // Use real buttons, not clickable generic containers, for keyboard access.
        const button = document.createElement("button");
        button.type = "button";
        button.className = "location-button";
        button.setAttribute("aria-label", `Show ${place.name} on the map`);
        button.setAttribute("aria-pressed", "false");

        const number = document.createElement("span");
        number.className = "location-number";
        number.setAttribute("aria-hidden", "true");
        number.textContent = String(index + 1).padStart(2, "0");

        const details = document.createElement("span");
        details.className = "location-details";
        const name = document.createElement("strong");
        name.textContent = place.name;
        const type = document.createElement("small");
        type.textContent = place.type;
        details.append(name, type);
        button.append(number, details);

        button.addEventListener("click", () => focusLocation(index, { fromList: true }));
        locationList.appendChild(button);
        locationButtons.push(button);
    });

    // Fit all pins on first load; the visitor can reset to this view at any time.
    const allPinsBounds = L.latLngBounds(allCoordinates);
    map.fitBounds(allPinsBounds, { padding: [36, 36], maxZoom: 15 });
    if (resetButton) resetButton.disabled = false;

    resetButton?.addEventListener("click", () => {
        clearPendingPopup();
        map.stop();
        updateSelection(-1);
        map.closePopup();
        map.flyToBounds(allPinsBounds, {
            padding: [36, 36],
            maxZoom: 15,
            animate: !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
            duration: 0.7
        });
    });

    // A resize observer keeps Leaflet tiles aligned when the responsive layout changes.
    if ("ResizeObserver" in window) {
        const mapResizeObserver = new ResizeObserver(() => map.invalidateSize({ pan: false }));
        mapResizeObserver.observe(mapElement);
    } else {
        window.addEventListener("resize", () => map.invalidateSize({ pan: false }), { passive: true });
    }

    // Leaflet sometimes initializes before font/layout painting has finished.
    window.requestAnimationFrame(() => map.invalidateSize({ pan: false }));
    updateSelection(-1);
});
