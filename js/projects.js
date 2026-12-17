/*
 * PROJECT COLLECTION
 * Each object stores the title, category, description, technology tags,
 * and destination link used to create a project card on the Portfolio page.
 */
// The project details are kept together here so the cards can be generated consistently.
const projects = [
    {
        title: "To-do List",
        category: "lab",
        label: "SIR CLIFF · ACTIVITY",
        description: "A task-management application for adding, editing, completing, and deleting tasks.",
        tags: ["HTML", "JavaScript", "DOM Manipulation"],
        url: "https://piopipo.github.io/IT24A-CLI/todolist.html"
    },
    {
        title: "Campus Map",
        category: "lab",
        label: "SIR CLIFF · ACTIVITY",
        description: "An interactive campus map with location markers, a location list, satellite imagery, and information popups.",
        tags: ["HTML", "JavaScript", "Leaflet", "JSON", "Maps"],
        url: "https://piopipo.github.io/IT24A-CLI/campus-map.html"
    },
    {
        title: "Simple Map",
        category: "lab",
        label: "SIR CLIFF · ACTIVITY",
        description: "A basic interactive map using Leaflet and OpenStreetMap tiles, centered on the campus area.",
        tags: ["HTML", "JavaScript", "Leaflet", "OpenStreetMap"],
        url: "https://piopipo.github.io/IT24A-CLI/ambot.html"
    },
    {
        title: "Weather App",
        category: "lab",
        label: "SIR CLIFF · ACTIVITY",
        description: "A city-search weather application that displays current temperature, conditions, humidity, and wind speed.",
        tags: ["HTML", "JavaScript", "OpenWeather API"],
        url: "https://piopipo.github.io/IT24A-CLI/weather-app.html"
    },
    {
        title: "Weather Application with Map",
        category: "lab",
        label: "SIR CLIFF · ACTIVITY",
        description: "A weather application that combines manual city search, an interactive map, current conditions, and a five-day forecast.",
        tags: ["HTML", "CSS", "JavaScript", "Leaflet", "OpenWeather API"],
        url: "https://piopipo.github.io/IT24A-CLI/weather.html"
    },
    {
        title: "Weather Forecast Application",
        category: "lab",
        label: "SIR CLIFF · ACTIVITY",
        description: "A location-based weather application with GPS and manual location search, current weather, and a five-day forecast.",
        tags: ["HTML", "CSS", "JavaScript", "GPS", "OpenWeather API"],
        url: "https://piopipo.github.io/IT24A-CLI/weather-forecast.html"
    }
];

// Build text nodes instead of injecting project text as HTML.
function createProjectElement(project, originalIndex, visibleIndex) {
    const card = document.createElement("article");
    card.className = "project-card";
    card.style.setProperty("--card-delay", `${Math.min(visibleIndex * 55, 330)}ms`);

    const top = document.createElement("div");
    top.className = "project-top";

    const category = document.createElement("span");
    category.className = "project-category";
    category.textContent = project.label || (project.category === "lab" ? "SIR CLIFF · ACTIVITY" : "PERSONAL PROJECT");

    const number = document.createElement("span");
    number.className = "project-index";
    number.setAttribute("aria-hidden", "true");
    number.textContent = String(originalIndex + 1).padStart(2, "0");
    top.append(category, number);

    const title = document.createElement("h3");
    title.textContent = project.title;

    const description = document.createElement("p");
    description.textContent = project.description;

    const tags = document.createElement("div");
    tags.className = "project-tags";
    (Array.isArray(project.tags) ? project.tags : []).forEach((tagText) => {
        const tag = document.createElement("span");
        tag.textContent = String(tagText);
        tags.appendChild(tag);
    });

    card.append(top, title, description, tags);

    // Only open real HTTP(S) project URLs. Empty or invalid links stay non-clickable.
    const rawUrl = typeof project.url === "string" ? project.url.trim() : "";
    let safeUrl = "";
    if (rawUrl) {
        try {
            const parsedUrl = new URL(rawUrl, window.location.href);
            if (parsedUrl.protocol === "https:" || parsedUrl.protocol === "http:") {
                safeUrl = parsedUrl.href;
            }
        } catch (error) {
            safeUrl = "";
        }
    }

    if (safeUrl) {
        const link = document.createElement("a");
        link.className = "project-link";
        link.href = safeUrl;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.setAttribute("aria-label", `Open ${project.title} in a new tab`);
        link.append(document.createTextNode("EXPLORE PROJECT "));
        const arrow = document.createElement("span");
        arrow.setAttribute("aria-hidden", "true");
        arrow.textContent = "↗";
        link.appendChild(arrow);
        card.appendChild(link);
    } else {
        const note = document.createElement("span");
        note.className = "project-link disabled";
        note.textContent = rawUrl
            ? "Check this project URL in js/projects.js"
            : "Add your live URL in js/projects.js";
        card.appendChild(note);
    }

    return card;
}

document.addEventListener("DOMContentLoaded", () => {
    const grid = document.getElementById("projectsGrid");
    const searchInput = document.getElementById("projectSearch");
    const resultCount = document.getElementById("projectResultCount");
    const filterButtons = Array.from(document.querySelectorAll(".filter-btn"));

    if (!grid) return;

    let activeFilter = "all";

    function renderProjects() {
        const searchTerm = (searchInput?.value || "").trim().toLocaleLowerCase();
        const filteredProjects = projects
            .map((project, originalIndex) => ({ project, originalIndex }))
            .filter(({ project }) => {
                const matchesCategory = activeFilter === "all" || project.category === activeFilter;
                const searchableText = [
                    project.title,
                    project.label,
                    project.description,
                    ...(Array.isArray(project.tags) ? project.tags : [])
                ].join(" ").toLocaleLowerCase();
                return matchesCategory && searchableText.includes(searchTerm);
            });

        grid.replaceChildren();
        grid.setAttribute("aria-busy", "false");

        if (resultCount) {
            const noun = filteredProjects.length === 1 ? "ACTIVITY" : "ACTIVITIES";
            resultCount.textContent = `SHOWING ${filteredProjects.length} OF ${projects.length} ${noun}`;
        }

        if (filteredProjects.length === 0) {
            const emptyState = document.createElement("div");
            emptyState.className = "project-empty";
            const heading = document.createElement("strong");
            heading.textContent = "No matching activities.";
            const message = document.createElement("span");
            message.textContent = "Try a different keyword or clear the search.";
            emptyState.append(heading, message);
            grid.appendChild(emptyState);
            return;
        }

        filteredProjects.forEach(({ project, originalIndex }, visibleIndex) => {
            grid.appendChild(createProjectElement(project, originalIndex, visibleIndex));
        });
    }

    searchInput?.addEventListener("input", renderProjects);

    filterButtons.forEach((button) => {
        button.addEventListener("click", () => {
            activeFilter = button.dataset.filter || "all";
            filterButtons.forEach((filterButton) => {
                const selected = filterButton === button;
                filterButton.classList.toggle("active", selected);
                filterButton.setAttribute("aria-pressed", String(selected));
            });
            renderProjects();
        });
    });

    renderProjects();
});
