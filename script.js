/* ============================================================
   AltaPinta GYM — interacciones del sitio
   Sin dependencias.
   ============================================================ */

(function () {
  "use strict";

  var header = document.getElementById("siteHeader");
  var toggle = document.getElementById("navToggle");
  var menu = document.getElementById("navMenu");

  /* ---------- Tema claro / oscuro ---------- */

  var botonTema = document.getElementById("themeToggle");
  var metaTema = document.getElementById("metaTema");

  function temaActual() {
    return document.documentElement.getAttribute("data-tema") === "claro" ? "claro" : "oscuro";
  }

  function aplicarTema(tema, guardar) {
    tema = tema === "claro" ? "claro" : "oscuro";

    if (document.documentElement.getAttribute("data-tema") !== tema) {
      document.documentElement.classList.add("cambiando-tema");
      window.setTimeout(function () {
        document.documentElement.classList.remove("cambiando-tema");
      }, 350);
    }

    document.documentElement.setAttribute("data-tema", tema);

    if (metaTema) {
      metaTema.setAttribute("content", tema === "claro" ? "#f6f6f3" : "#080808");
    }

    if (botonTema) {
      var hacia = tema === "claro" ? "oscuro" : "claro";
      botonTema.setAttribute("aria-label", "Cambiar a modo " + hacia);
      botonTema.setAttribute("title", "Cambiar a modo " + hacia);
    }

    if (guardar) {
      try {
        localStorage.setItem("gym_tema", tema);
      } catch (e) {
        /* sin almacenamiento: el tema vale por esta visita */
      }
    }
  }

  if (botonTema) {
    botonTema.addEventListener("click", function () {
      aplicarTema(temaActual() === "claro" ? "oscuro" : "claro", true);
    });
  }

  aplicarTema(temaActual(), false);

  /* Lo usa contenido.js para aplicar el tema por defecto del panel */
  window.GYM_TEMA = {
    aplicar: aplicarTema,
    actual: temaActual
  };

  /* ---------- Menú móvil ---------- */

  function cerrarMenu() {
    menu.classList.remove("is-open");
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Abrir menú");
    document.body.classList.remove("nav-open");
  }

  if (toggle && menu) {
    toggle.addEventListener("click", function () {
      var abierto = menu.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", String(abierto));
      toggle.setAttribute("aria-label", abierto ? "Cerrar menú" : "Abrir menú");
      document.body.classList.toggle("nav-open", abierto);
    });

    menu.querySelectorAll("a").forEach(function (enlace) {
      enlace.addEventListener("click", cerrarMenu);
    });

    document.addEventListener("keydown", function (evento) {
      if (evento.key === "Escape") {
        cerrarMenu();
      }
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 940) {
        cerrarMenu();
      }
    });
  }

  /* ---------- Sombra del header al scrollear ---------- */

  function actualizarHeader() {
    if (!header) return;
    header.classList.toggle("is-scrolled", window.scrollY > 8);
  }

  actualizarHeader();
  window.addEventListener("scroll", actualizarHeader, { passive: true });

  /* ---------- Aparición de secciones ---------- */

  var sinMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var elementos = document.querySelectorAll(".reveal");

  if (sinMovimiento || !("IntersectionObserver" in window)) {
    elementos.forEach(function (el) {
      el.classList.add("is-visible");
    });
  } else {
    var observador = new IntersectionObserver(
      function (entradas) {
        entradas.forEach(function (entrada) {
          if (!entrada.isIntersecting) return;
          entrada.target.classList.add("is-visible");
          observador.unobserve(entrada.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );

    elementos.forEach(function (el) {
      observador.observe(el);
    });
  }

  /* ---------- Link activo en la navegación ---------- */

  var enlacesNav = Array.prototype.slice.call(
    document.querySelectorAll(".nav a[href^='#']")
  );

  var secciones = enlacesNav
    .map(function (enlace) {
      return document.querySelector(enlace.getAttribute("href"));
    })
    .filter(Boolean);

  if ("IntersectionObserver" in window && secciones.length) {
    var vigia = new IntersectionObserver(
      function (entradas) {
        entradas.forEach(function (entrada) {
          if (!entrada.isIntersecting) return;
          var id = "#" + entrada.target.id;

          enlacesNav.forEach(function (enlace) {
            enlace.classList.toggle(
              "is-active",
              enlace.getAttribute("href") === id
            );
          });
        });
      },
      { rootMargin: "-45% 0px -50% 0px" }
    );

    secciones.forEach(function (seccion) {
      vigia.observe(seccion);
    });
  }

  /* ---------- Contadores del hero ---------- */

  function animarContadores() {
    var items = document.querySelectorAll("[data-contador]");

    items.forEach(function (el) {
      var destino = parseInt(el.textContent.replace(/\D/g, ""), 10);

      if (!isFinite(destino) || destino <= 0 || el.getAttribute("data-animado") === "si") {
        return;
      }

      el.setAttribute("data-animado", "si");

      if (sinMovimiento) return; /* queda el valor final */

      var inicio = null;
      var duracion = 1200;

      function paso(ahora) {
        if (inicio === null) inicio = ahora;
        var t = Math.min(1, (ahora - inicio) / duracion);
        var suave = 1 - Math.pow(1 - t, 3);
        el.textContent = String(Math.round(destino * suave));
        if (t < 1) requestAnimationFrame(paso);
      }

      requestAnimationFrame(paso);
    });
  }

  /* Lo usa contenido.js cuando los números cambian con los datos del panel */
  window.GYM_CONTADORES = { animar: animarContadores };

  var stats = document.querySelector(".hero-stats");

  if (stats && "IntersectionObserver" in window && !sinMovimiento) {
    var vigiaStats = new IntersectionObserver(
      function (entradas, observador) {
        entradas.forEach(function (entrada) {
          if (!entrada.isIntersecting) return;
          animarContadores();
          observador.disconnect();
        });
      },
      { threshold: 0.3 }
    );

    vigiaStats.observe(stats);
  } else {
    animarContadores();
  }

  /* ---------- Lightbox: zoom de las fotos de la galeria ---------- */

  var lightbox = document.getElementById("lightbox");

  if (lightbox) {
    var lightboxImg = document.getElementById("lightboxImg");
    var lightboxTexto = document.getElementById("lightboxTexto");
    var lightboxCerrar = document.getElementById("lightboxCerrar");
    var origen = null;

    function abrirLightbox(boton) {
      var mini = boton.querySelector("img");
      if (!mini) return;
      origen = boton;
      lightboxImg.src = boton.getAttribute("data-grande") || mini.getAttribute("src");
      lightboxImg.alt = mini.getAttribute("alt") || "";
      if (lightboxTexto) lightboxTexto.textContent = mini.getAttribute("alt") || "";
      lightbox.hidden = false;
      document.body.classList.add("sin-scroll");
      lightboxCerrar.focus();
    }

    function cerrarLightbox() {
      lightbox.hidden = true;
      document.body.classList.remove("sin-scroll");
      lightboxImg.src = "";
      if (origen) origen.focus();
    }

    document.querySelectorAll(".gallery-item").forEach(function (boton) {
      boton.addEventListener("click", function () { abrirLightbox(boton); });
    });

    lightboxCerrar.addEventListener("click", cerrarLightbox);
    lightboxImg.addEventListener("click", cerrarLightbox);
    lightbox.addEventListener("click", function (e) {
      if (e.target === lightbox) cerrarLightbox();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !lightbox.hidden) cerrarLightbox();
    });
  }

  /* ---------- Descarga del APK: siempre la ultima release ---------- */

  var enlaceApk = document.getElementById("apkLink");

  if (enlaceApk && "fetch" in window) {
    fetch(enlaceApk.getAttribute("data-api"))
      .then(function (respuesta) {
        return respuesta.ok ? respuesta.json() : null;
      })
      .then(function (release) {
        if (!release || !release.assets) return;

        var apk = release.assets.filter(function (archivo) {
          return /\.apk$/i.test(archivo.name) && archivo.browser_download_url;
        })[0];

        if (!apk) return;

        enlaceApk.href = apk.browser_download_url;
        enlaceApk.setAttribute(
          "download",
          enlaceApk.getAttribute("data-nombre") || apk.name
        );
      })
      .catch(function () {
        /* sin API: queda el enlace fijo del HTML */
      });
  }

  /* ---------- Año del footer ---------- */

  var anio = document.getElementById("year");
  if (anio) {
    anio.textContent = String(new Date().getFullYear());
  }
})();
