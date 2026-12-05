/* ============================================================
   Contenido del sitio
   Trae desde Supabase solo lo que el panel sigue manejando:
   contacto, entrenadores y apariencia (tema / color de acento).
   El resto del contenido (textos, planes, horarios, galería)
   vive en el HTML para no depender del modelo de turnos.
   Si no hay conexión, queda el contenido de respaldo del HTML.
   ============================================================ */

(function () {
  "use strict";

  var cfg = window.GYM_SITIO;

  /* ---------- Utilidades ---------- */

  function esc(valor) {
    return String(valor == null ? "" : valor).replace(/[&<>"']/g, function (c) {
      return {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      }[c];
    });
  }

  function digitos(valor) {
    return String(valor == null ? "" : valor).replace(/\D/g, "");
  }

  function dinero(valor) {
    var n = Number(valor);
    if (!isFinite(n)) return "";
    return "$" + n.toLocaleString("es-AR", { maximumFractionDigits: 0 });
  }

  function texto(selector, valor) {
    if (valor == null || valor === "") return;
    document.querySelectorAll(selector).forEach(function (el) {
      el.textContent = valor;
    });
  }

  function instagramUrl(valor) {
    var v = String(valor || "").trim();
    if (!v) return "";
    if (/^https?:\/\//i.test(v)) return v;
    return "https://instagram.com/" + v.replace(/^@+/, "");
  }

  function instagramTexto(valor) {
    var v = String(valor || "").trim();
    if (!v) return "";
    if (/^https?:\/\//i.test(v)) {
      return "@" + v.replace(/\/+$/, "").split("/").pop();
    }
    return v.charAt(0) === "@" ? v : "@" + v;
  }

  function mapsUrl(direccion) {
    return "https://www.google.com/maps/search/?api=1&query=" +
      encodeURIComponent(String(direccion || "AltaPinta GYM"));
  }

  /* ---------- WhatsApp ---------- */

  var whatsapp = "";

  function aplicarWhatsapp() {
    if (!whatsapp) return;

    document.querySelectorAll("[data-wa]").forEach(function (enlace) {
      var mensaje = enlace.getAttribute("data-wa-texto") || "";
      var url = "https://wa.me/" + whatsapp;
      if (mensaje) url += "?text=" + encodeURIComponent(mensaje);
      enlace.setAttribute("href", url);
    });

    var contacto = document.getElementById("contactoWhatsapp");
    if (contacto) contacto.setAttribute("href", "https://wa.me/" + whatsapp);
  }

  /* ---------- Precios (los sigue mandando el panel) ---------- */

  function pintarPrecios(planes) {
    if (!planes || !planes.length) return;

    planes.forEach(function (plan, i) {
      var efectivo = document.querySelector('[data-precio="' + i + '-efectivo"]');
      if (efectivo && plan.precioEfectivo != null) {
        efectivo.textContent = dinero(plan.precioEfectivo);
      }
      var transferencia = document.querySelector('[data-precio="' + i + '-transferencia"]');
      if (transferencia) {
        if (plan.precioTransferencia != null && plan.precioTransferencia !== "") {
          transferencia.textContent = dinero(plan.precioTransferencia) + " por transferencia";
          transferencia.hidden = false;
        } else {
          transferencia.hidden = true;
        }
      }
    });
  }

  /* ---------- Entrenador ---------- */

  function pintarEntrenador(entrenador) {
    if (!entrenador) return;

    texto("#entrenadorNombre", entrenador.nombre);
    texto("#entrenadorRol", entrenador.rol);
    texto("#entrenadorDesc", entrenador.descripcion);

    var etiqueta = document.getElementById("entrenadorEtiqueta");
    if (etiqueta) {
      if (entrenador.etiqueta) {
        etiqueta.textContent = entrenador.etiqueta;
        etiqueta.hidden = false;
      } else {
        etiqueta.hidden = true;
      }
    }

    var avatar = document.getElementById("entrenadorAvatar");
    if (avatar && entrenador.foto) {
      avatar.innerHTML = '<img src="' + esc(entrenador.foto) + '" alt="">';
      avatar.classList.add("has-foto");
    }
  }

  /* ---------- Entrenadores: panel (Supabase) o base local ---------- */

  function pintarEntrenadores(lista) {
    var contenedor = document.getElementById("entrenadoresLista");
    var unico = document.getElementById("entrenadorUnico");
    if (!contenedor) return;

    if (!lista || !lista.length) {
      contenedor.hidden = true;
      if (unico) unico.hidden = false;
      return;
    }

    contenedor.innerHTML = lista.map(function (entrenador) {
      var nombre = String(entrenador.nombre || "").trim();
      var nombreVisible = nombre ? nombre.charAt(0).toUpperCase() + nombre.slice(1) : "";
      var inicial = nombre ? nombre.charAt(0).toUpperCase() : "?";
      var foto = entrenador.foto ? String(entrenador.foto) : "";
      var avatar = foto
        ? '<div class="trainer-avatar has-foto" aria-hidden="true">' +
            '<img src="' + esc(foto) + '" alt="">' +
          "</div>"
        : '<div class="trainer-avatar" aria-hidden="true">' + esc(inicial) + "</div>";
      var descripcion = entrenador.descripcion
        ? "<p>" + esc(entrenador.descripcion) + "</p>"
        : "<p>Te arma la rutina, te corrige cuando algo está mal y revisa cómo avanzas de un mes a otro. Si es tu primera vez en un gimnasio, te acompaña en las primeras clases.</p>";
      var etiqueta = entrenador.etiqueta
        ? '<span class="badge badge-soft">' + esc(entrenador.etiqueta) + "</span>"
        : "";

      return (
        '<article class="trainer card">' +
          avatar +
          '<div class="trainer-body">' +
            "<h3>" + esc(nombreVisible) + "</h3>" +
            '<p class="trainer-role">' + esc(entrenador.rol || "Entrenador") + "</p>" +
            descripcion +
            etiqueta +
          "</div>" +
        "</article>"
      );
    }).join("");

    contenedor.hidden = false;
    if (unico) unico.hidden = true;
  }

  function pintarEquipo(entrenadoresPanel) {
    /* Prioridad: lista del panel, después export local, después respaldo */
    var lista = (entrenadoresPanel && entrenadoresPanel.length)
      ? entrenadoresPanel
      : window.ENTRENADORES_WEB;

    pintarEntrenadores(lista);
  }

  /* ---------- Contacto ---------- */

  function pintarContacto(contacto) {
    if (!contacto) return;

    texto("#contactoDireccion", contacto.direccion);

    var mapa = document.getElementById("contactoMapa");
    if (mapa && contacto.direccion) {
      mapa.setAttribute("href", mapsUrl(contacto.direccion));
    }

    var tel = document.getElementById("contactoWhatsapp");
    if (tel) {
      if (contacto.telefonoVisible) tel.textContent = contacto.telefonoVisible;
      whatsapp = digitos(contacto.whatsapp);
      aplicarWhatsapp();
    }

    var insta = document.getElementById("contactoInstagram");
    if (insta && contacto.instagram) {
      insta.setAttribute("href", instagramUrl(contacto.instagram));
      insta.textContent = instagramTexto(contacto.instagram);
    }
  }

  /* ---------- Datos estructurados (Google) ---------- */

  function pintarJsonLd(sitio, contacto) {
    var nodo = document.getElementById("jsonld");
    if (!nodo) return;

    try {
      var datos = JSON.parse(nodo.textContent);
      if (contacto && contacto.telefonoVisible) datos.telephone = contacto.telefonoVisible;
      if (contacto && contacto.direccion) {
        datos.address = datos.address || {};
        datos.address.streetAddress = contacto.direccion;
      }
      if (contacto && contacto.instagram) {
        datos.sameAs = [instagramUrl(contacto.instagram)];
      }
      nodo.textContent = JSON.stringify(datos);
    } catch (e) {
      /* si el JSON está roto, no tocamos nada */
    }
  }

  /* ---------- Hero ---------- */

  function pintarHero(sitio) {
    if (!sitio) return;

    /* Solo la foto de fondo viene del panel; los textos viven en el HTML. */
    var foto = document.getElementById("heroFoto");
    if (foto && sitio.hero && sitio.hero.foto) {
      foto.style.backgroundImage = 'url("' + sitio.hero.foto.replace(/"/g, "%22") + '")';
      foto.hidden = false;
    }
  }

  /* ---------- Apariencia (tema y color de acento) ---------- */

  function contraste(hex) {
    var limpio = String(hex || "").replace("#", "");

    if (limpio.length === 3) {
      limpio = limpio.charAt(0) + limpio.charAt(0) +
        limpio.charAt(1) + limpio.charAt(1) +
        limpio.charAt(2) + limpio.charAt(2);
    }

    if (!/^[0-9a-f]{6}$/i.test(limpio)) return "#0a0a0a";

    var r = parseInt(limpio.slice(0, 2), 16);
    var g = parseInt(limpio.slice(2, 4), 16);
    var b = parseInt(limpio.slice(4, 6), 16);
    var luminancia = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

    return luminancia > 0.6 ? "#0a0a0a" : "#ffffff";
  }

  function aplicarApariencia(apariencia) {
    if (!apariencia) return;

    var porDefecto = apariencia.temaPorDefecto || "auto";

    try {
      localStorage.setItem("gym_tema_defecto", porDefecto);
    } catch (e) {
      /* sin almacenamiento */
    }

    if (apariencia.acento) {
      document.documentElement.style.setProperty("--acento", apariencia.acento);
      document.documentElement.style.setProperty("--acento-texto", contraste(apariencia.acento));
    }

    var elegido = null;
    try {
      elegido = localStorage.getItem("gym_tema");
    } catch (e) {
      elegido = null;
    }

    /* Si el visitante nunca eligió, mandar el tema por defecto del panel */
    if (!elegido) {
      var tema = porDefecto === "auto"
        ? (window.matchMedia("(prefers-color-scheme: light)").matches ? "claro" : "oscuro")
        : porDefecto;

      if (window.GYM_TEMA) {
        window.GYM_TEMA.aplicar(tema, false);
      } else {
        document.documentElement.setAttribute(
          "data-tema",
          tema === "claro" ? "claro" : "oscuro"
        );
      }
    }
  }

  /* ---------- Pintar todo ---------- */

  function pintar(datos) {
    var sitio = datos.sitio || {};
    var contacto = sitio.contacto || {};

    aplicarApariencia(sitio.apariencia);

    whatsapp = digitos(contacto.whatsapp);
    aplicarWhatsapp();

    pintarHero(sitio);
    pintarContacto(contacto);
    pintarPrecios(datos.planes);
    pintarEntrenador(datos.entrenador);
    pintarEquipo(datos.entrenadores);
    pintarJsonLd(sitio, contacto);

    if (window.GYM_CONTADORES) window.GYM_CONTADORES.animar();
  }

  /* ---------- Cargar ---------- */

  function cargar() {
    if (!cfg || !cfg.url || !cfg.key) return;

    fetch(cfg.url + "/rest/v1/" + cfg.tabla + "?id=eq.1&select=datos", {
      headers: {
        apikey: cfg.key,
        Authorization: "Bearer " + cfg.key
      },
      cache: "no-store"
    })
      .then(function (respuesta) {
        if (!respuesta.ok) throw new Error("HTTP " + respuesta.status);
        return respuesta.json();
      })
      .then(function (filas) {
        var datos = filas && filas[0] && filas[0].datos;
        if (datos && Object.keys(datos).length) pintar(datos);
      })
      .catch(function () {
        /* sin conexión o sin datos: queda el contenido de respaldo */
      });
  }

  function iniciar() {
    /* Antes de que cargue Supabase se pinta el export local (entrenadores.js)
       como respaldo; si el panel trae entrenadores, pintar() los reemplaza. */
    pintarEntrenadores(window.ENTRENADORES_WEB);
    cargar();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", iniciar);
  } else {
    iniciar();
  }
})();
