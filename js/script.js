/*
 * SHARED SITE INTERACTIONS
 * This file is loaded by all three pages. It only activates controls that
 * actually exist on the current page, so each page can stay lightweight.
 */

document.addEventListener("DOMContentLoaded", () => {
    const menuButton = document.getElementById("menuToggle");
    const menu = document.getElementById("navMenu");
    const navbar = document.querySelector(".navbar");
    const progressBar = document.getElementById("pageProgress");
    const backToTop = document.getElementById("pageTop");
    const yearElement = document.getElementById("year");

    // Keep the copyright year current without requiring yearly HTML edits.
    if (yearElement) {
        yearElement.textContent = String(new Date().getFullYear());
    }

    // Mobile navigation: Escape, outside clicks, and link selection all close it.
    if (menuButton && menu) {
        const setMenuOpen = (isOpen) => {
            menu.classList.toggle("is-open", isOpen);
            menuButton.setAttribute("aria-expanded", String(isOpen));
            menuButton.setAttribute("aria-label", isOpen ? "Close navigation menu" : "Open navigation menu");
        };

        menuButton.addEventListener("click", () => {
            setMenuOpen(menuButton.getAttribute("aria-expanded") !== "true");
        });

        menu.querySelectorAll("a").forEach((link) => {
            link.addEventListener("click", () => setMenuOpen(false));
        });

        document.addEventListener("keydown", (event) => {
            if (event.key === "Escape" && menuButton.getAttribute("aria-expanded") === "true") {
                setMenuOpen(false);
                menuButton.focus();
            }
        });

        document.addEventListener("click", (event) => {
            const clickedInsideMenu = menu.contains(event.target);
            const clickedMenuButton = menuButton.contains(event.target);
            if (!clickedInsideMenu && !clickedMenuButton) {
                setMenuOpen(false);
            }
        });
    }

    // Update the reading progress and navbar state using one animation frame.
    let scrollUpdatePending = false;
    const updateScrollInterface = () => {
        const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
        const scrollPercent = scrollableHeight > 0
            ? Math.min(100, Math.max(0, (window.scrollY / scrollableHeight) * 100))
            : 0;

        if (progressBar) {
            progressBar.style.width = `${scrollPercent}%`;
        }
        if (navbar) {
            navbar.classList.toggle("scrolled", window.scrollY > 18);
        }
        if (backToTop) {
            backToTop.classList.toggle("show", window.scrollY > 420);
        }
        scrollUpdatePending = false;
    };

    window.addEventListener("scroll", () => {
        if (!scrollUpdatePending) {
            window.requestAnimationFrame(updateScrollInterface);
            scrollUpdatePending = true;
        }
    }, { passive: true });
    window.addEventListener("resize", () => {
        updateScrollInterface();
        // Prevent an open mobile menu from carrying over into the desktop layout.
        if (window.innerWidth > 840 && menu && menuButton) {
            menu.classList.remove("is-open");
            menuButton.setAttribute("aria-expanded", "false");
            menuButton.setAttribute("aria-label", "Open navigation menu");
        }
    }, { passive: true });
    updateScrollInterface();

    // The back-to-top control respects the visitor's reduced-motion preference.
    backToTop?.addEventListener("click", () => {
        const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    });

    // If no portrait has been added yet, replace the broken-image icon with initials.
    document.querySelectorAll(".profile-image").forEach((image) => {
        const usePortraitFallback = () => {
            image.closest(".portrait-backdrop")?.classList.add("has-fallback");
        };

        image.addEventListener("error", usePortraitFallback, { once: true });
        if (image.complete && image.naturalWidth === 0) {
            usePortraitFallback();
        }
    });

    // Contact page: copy the visible email address and announce the result.
    const copyButton = document.getElementById("copyEmail");
    const copyFeedback = document.getElementById("copyFeedback");
    copyButton?.addEventListener("click", async () => {
        const email = copyButton.dataset.email || "";
        if (!email || !copyFeedback) return;

        try {
            await navigator.clipboard.writeText(email);
            copyFeedback.textContent = "Email address copied.";
            copyButton.innerHTML = '<span aria-hidden="true">✓</span> Copied';
        } catch (error) {
            // Clipboard access may be blocked on non-secure or restricted pages.
            copyFeedback.textContent = "Copy is unavailable here. Use the email link above instead.";
        }
    });

    // Reveal selected content as it enters view. Content remains visible when
    // IntersectionObserver is unsupported or reduced motion is requested.
    const revealTargets = document.querySelectorAll(
        ".section-heading, .about-text, .detail-card, .skill-card, .achievement-item, .interest-card, .contact-panel, .closing-inner"
    );
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if ("IntersectionObserver" in window && !reduceMotion) {
        const revealObserver = new IntersectionObserver((entries, observer) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add("visible");
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.12, rootMargin: "0px 0px -25px 0px" });

        revealTargets.forEach((element) => {
            element.classList.add("reveal");
            revealObserver.observe(element);
        });
    }
});
