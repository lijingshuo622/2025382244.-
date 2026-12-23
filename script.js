/* ============================================================
   张凡 · 个人主页  script.js
   01 环境判断        02 导航与阅读进度    03 滚动出现动画
   04 背景矩阵雨      05 鼠标光斑          06 卡片聚光
   07 返回顶部        08 复制邮箱          09 页脚年份
   ============================================================ */

(function () {
    "use strict";

    /* ---------- 01 环境判断 ---------- */
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    /* ---------- 02 导航与阅读进度 ---------- */
    const nav = document.getElementById("nav");
    const navToggle = document.getElementById("navToggle");
    const navLinks = document.getElementById("navLinks");
    const progressBar = document.getElementById("navProgress");
    const toTop = document.getElementById("toTop");

    function handleScroll() {
        const y = window.scrollY || document.documentElement.scrollTop;
        const max = document.documentElement.scrollHeight - window.innerHeight;

        nav.classList.toggle("is-scrolled", y > 24);
        if (progressBar) {
            progressBar.style.width = (max > 0 ? Math.min(y / max, 1) * 100 : 0) + "%";
        }
        if (toTop) {
            toTop.classList.toggle("is-show", y > 420);
        }
    }

    let scrollTicking = false;
    window.addEventListener("scroll", function () {
        if (scrollTicking) return;
        scrollTicking = true;
        window.requestAnimationFrame(function () {
            handleScroll();
            scrollTicking = false;
        });
    }, { passive: true });
    handleScroll();

    // 移动端菜单
    function closeMenu() {
        nav.classList.remove("is-open");
        navToggle.setAttribute("aria-expanded", "false");
    }

    if (navToggle && navLinks) {
        navToggle.addEventListener("click", function () {
            const open = nav.classList.toggle("is-open");
            navToggle.setAttribute("aria-expanded", open ? "true" : "false");
        });

        navLinks.addEventListener("click", function (event) {
            if (event.target.tagName === "A") closeMenu();
        });

        document.addEventListener("keydown", function (event) {
            if (event.key === "Escape") closeMenu();
        });

        window.addEventListener("resize", function () {
            if (window.innerWidth > 880) closeMenu();
        });
    }

    // 当前区块高亮
    const sections = Array.prototype.slice.call(document.querySelectorAll("main section[id]"));
    const anchors = Array.prototype.slice.call(document.querySelectorAll(".nav-links a[href^='#']"));

    if ("IntersectionObserver" in window && sections.length) {
        const spy = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) return;
                const id = "#" + entry.target.id;
                anchors.forEach(function (link) {
                    link.classList.toggle("is-active", link.getAttribute("href") === id);
                });
            });
        }, { rootMargin: "-45% 0px -50% 0px", threshold: 0 });

        sections.forEach(function (section) {
            spy.observe(section);
        });
    }

    /* ---------- 03 滚动出现动画 ---------- */
    const revealItems = Array.prototype.slice.call(document.querySelectorAll(".reveal"));

    if ("IntersectionObserver" in window && !reduceMotion) {
        // 同一父级内的元素依次错开入场
        revealItems.forEach(function (el) {
            const siblings = Array.prototype.slice.call(el.parentElement.children)
                .filter(function (item) { return item.classList.contains("reveal"); });
            const order = siblings.indexOf(el);
            el.style.transitionDelay = Math.min(order * 70, 320) + "ms";
        });

        const revealObserver = new IntersectionObserver(function (entries, observer) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) return;
                entry.target.classList.add("is-in");
                observer.unobserve(entry.target);
            });
        }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });

        revealItems.forEach(function (el) {
            revealObserver.observe(el);
        });
    } else {
        revealItems.forEach(function (el) {
            el.classList.add("is-in");
        });
    }

    /* ---------- 04 背景矩阵雨 ---------- */
    (function initMatrix() {
        const canvas = document.getElementById("matrixRain");
        if (!canvas || reduceMotion) return;

        const ctx = canvas.getContext("2d");
        const glyphs = "01ABCDEF{}[];:<>/\\|@#$%&*+=";
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        let width = 0;
        let height = 0;
        let fontSize = 16;
        let columns = 0;
        let drops = [];
        let lastFrame = 0;

        function resize() {
            width = canvas.clientWidth || window.innerWidth;
            height = canvas.clientHeight || window.innerHeight;
            canvas.width = Math.round(width * dpr);
            canvas.height = Math.round(height * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

            fontSize = width < 640 ? 14 : 16;
            columns = Math.ceil(width / fontSize);
            drops = new Array(columns).fill(0).map(function () {
                return Math.random() * -height / fontSize;
            });
        }

        function draw(now) {
            window.requestAnimationFrame(draw);
            if (document.hidden) return;

            // 限制在约 20 帧，避免全屏动画持续占用 GPU
            if (now - lastFrame < 50) return;
            lastFrame = now;

            ctx.fillStyle = "rgba(5, 7, 11, 0.09)";
            ctx.fillRect(0, 0, width, height);
            ctx.font = fontSize + 'px "Cascadia Code", Consolas, monospace';

            for (let i = 0; i < columns; i++) {
                const char = glyphs.charAt(Math.floor(Math.random() * glyphs.length));
                const y = drops[i] * fontSize;

                ctx.fillStyle = Math.random() > 0.985 ? "#b6ffe0" : "rgba(62, 242, 164, 0.55)";
                ctx.fillText(char, i * fontSize, y);

                if (y > height && Math.random() > 0.975) {
                    drops[i] = 0;
                }
                drops[i] += 1;
            }
        }

        resize();
        window.addEventListener("resize", resize);
        window.requestAnimationFrame(draw);
    })();

    /* ---------- 05 鼠标光斑 ---------- */
    (function initCursorGlow() {
        const glow = document.querySelector(".cursor-glow");
        if (!glow || !finePointer || reduceMotion) return;

        let targetX = 0;
        let targetY = 0;
        let currentX = 0;
        let currentY = 0;
        let running = false;

        function loop() {
            currentX += (targetX - currentX) * 0.14;
            currentY += (targetY - currentY) * 0.14;
            glow.style.transform =
                "translate(" + currentX + "px, " + currentY + "px) translate(-50%, -50%)";

            if (Math.abs(targetX - currentX) < 0.5 && Math.abs(targetY - currentY) < 0.5) {
                running = false;
                return;
            }
            window.requestAnimationFrame(loop);
        }

        document.addEventListener("pointermove", function (event) {
            targetX = event.clientX;
            targetY = event.clientY;
            if (!running) {
                running = true;
                window.requestAnimationFrame(loop);
            }
        }, { passive: true });
    })();

    /* ---------- 06 卡片聚光 ---------- */
    if (finePointer) {
        Array.prototype.forEach.call(document.querySelectorAll(".spot"), function (card) {
            card.addEventListener("pointermove", function (event) {
                const rect = card.getBoundingClientRect();
                card.style.setProperty("--mx", (event.clientX - rect.left) + "px");
                card.style.setProperty("--my", (event.clientY - rect.top) + "px");
            });
        });
    }

    /* ---------- 07 返回顶部 ---------- */
    if (toTop) {
        toTop.addEventListener("click", function () {
            window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
        });
    }

    /* ---------- 08 复制邮箱 ---------- */
    Array.prototype.forEach.call(document.querySelectorAll("[data-copy]"), function (button) {
        button.addEventListener("click", function () {
            const value = button.getAttribute("data-copy");
            const original = button.textContent.trim();

            function done() {
                button.textContent = "已复制";
                button.classList.add("is-done");
                window.setTimeout(function () {
                    button.textContent = original;
                    button.classList.remove("is-done");
                }, 1600);
            }

            function fallback() {
                const area = document.createElement("textarea");
                area.value = value;
                area.setAttribute("readonly", "");
                area.style.position = "fixed";
                area.style.opacity = "0";
                document.body.appendChild(area);
                area.select();
                try {
                    document.execCommand("copy");
                    done();
                } catch (error) {
                    button.textContent = "复制失败";
                }
                document.body.removeChild(area);
            }

            if (navigator.clipboard && window.isSecureContext) {
                navigator.clipboard.writeText(value).then(done, fallback);
            } else {
                fallback();
            }
        });
    });

    /* ---------- 09 页脚年份 ---------- */
    const year = document.getElementById("year");
    if (year) {
        year.textContent = new Date().getFullYear();
    }
})();
