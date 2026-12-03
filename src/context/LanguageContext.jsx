import { useEffect, useMemo, useState } from "react";
import { LanguageContext } from "./language-context";

const STORAGE_KEY = "visit-santa-rosa-language";
const BASE_URL = import.meta.env.BASE_URL || "/";

const AVAILABLE_LANGUAGES = [
  { code: "es", label: "Español", flagIcon: `${BASE_URL}flags/es.svg`, locale: "es-EC" },
  { code: "en", label: "English", flagIcon: `${BASE_URL}flags/us.svg`, locale: "en-US" },
  { code: "pt", label: "Português", flagIcon: `${BASE_URL}flags/br.svg`, locale: "pt-BR" },
];

// Contiene solo interfaz, estados y accesibilidad. Los registros turísticos
// y sus traducciones se leen de Firebase en ContentContext.
const translations = {
  es: {
    meta: { browserTitle: "Promoweapp" },
    common: {
      loading: "Cargando...", sending: "Enviando...", all: "Todos", allFemale: "Todas",
      search: "Buscar", filters: "Filtros", clearFilters: "Limpiar filtros", viewInformation: "Ver información",
      viewAll: "Ver todos", noImage: "Imagen no publicada", noContent: "Sin contenido publicado",
      firebaseEmptyTitle: "Aún no hay contenido publicado",
      firebaseEmptyMessage: "Esta sección aparecerá cuando Firebase tenga publicaciones activas.",
      noSearchResults: "No hay resultados para esta búsqueda",
      tryAnotherSearch: "Prueba con otro nombre, categoría o ubicación.",
    },
    header: {
      nav: {
        home: "Inicio", destinations: "Explorar", gastronomy: "Gastronomía", lodging: "Hospedaje",
        transport: "Transporte", floraFauna: "Flora y fauna", activities: "Actividades", events: "Eventos",
        gallery: "Galería", reviews: "Reseñas",
      },
      logoAlt: "Escudo del GAD Municipal de Santa Rosa", logoTitle: "Promoweapp", logoSubtitle: "El Oro · Ecuador",
      admin: "Administrador", logout: "Salir", menu: "Menú", languageSwitcherAria: "Cambiar idioma",
    },
    hero: {
      prevSlide: "Foto anterior", nextSlide: "Siguiente foto", goToSlide: "Ir a la foto",
      pause: "Pausar carrusel", resume: "Reanudar carrusel", empty: "No hay fotos de portada publicadas.", coverAria: "Portada fotográfica",
    },
    modules: {
      destinos: { label: "Destinos", singular: "Destino", title: "Destinos", subtitle: "Lugares activos publicados para explorar Santa Rosa." },
      actividades: { label: "Actividades", singular: "Actividad", title: "Actividades turísticas", subtitle: "Experiencias activas publicadas para disfrutar Santa Rosa." },
      gastronomia: { label: "Gastronomía", singular: "Restaurante", title: "Gastronomía", subtitle: "Establecimientos y propuestas gastronómicas publicados en Firebase." },
      hospedajes: { label: "Hospedaje", singular: "Hospedaje", title: "Hospedaje", subtitle: "Alojamientos activos con ubicación, servicios y contacto publicados." },
      eventos: { label: "Eventos", singular: "Evento", title: "Cultura y eventos", subtitle: "Agenda, manifestaciones culturales y patrimonio publicados." },
      blog: { label: "Blog", singular: "Artículo", title: "Blog", subtitle: "Artículos y noticias publicados." },
      floraFauna: { label: "Flora y fauna", singular: "Registro natural", title: "Flora y fauna", subtitle: "Especies y biodiversidad registradas en el contenido oficial." },
      cooperativas: { label: "Transporte", singular: "Cooperativa", title: "Transporte", subtitle: "Operadoras y rutas de transporte publicadas para visitantes." },
      comoLlegar: { label: "Cómo llegar", singular: "Ruta", title: "Cómo llegar", subtitle: "Rutas y consejos oficiales publicados." },
      paquetes: { label: "Paquetes", singular: "Paquete", title: "Paquetes turísticos", subtitle: "Recorridos y servicios publicados." },
      galeria: { label: "Galería", singular: "Fotografía", title: "Galería", subtitle: "Fotografías publicadas en el catálogo oficial." },
    },
    home: {
      activitiesTitle: "Qué hacer", exploreActivities: "Explorar actividades", eventsTitle: "Cultura y eventos",
      eventInfo: "Ver información", destinationInfoTitle: "Información del destino",
      stats: { published: "Publicados", modules: "Módulos activos", mapped: "En el mapa", events: "Eventos", islands: "Islas", population: "Habitantes", temperature: "Temperatura", foundation: "Fundación" },
      placeFields: { altitude: "Altitud", population: "Población", province: "Provincia", currency: "Moneda", temperature: "Temperatura", timeZone: "Zona horaria", language: "Idioma", country: "País" },
    },
    map: {
      titleStart: "Mapa", titleAccent: "georreferenciado", subtitle: "Puntos con coordenadas publicados en Firebase.",
      filtersAria: "Filtros del mapa", searchPlaceholder: "Buscar por nombre, categoría o ubicación", searchAria: "Buscar en el mapa",
      categoriesAria: "Categorías", islandsAria: "Islas del archipiélago", exploreIsland: "Explora por isla",
      allArchipelago: "Todo el archipiélago", empty: "Aún no hay lugares georreferenciados publicados en Firebase.", viewModule: "Ver módulo",
    },
    explore: {
      kicker: "Catálogo oficial", title: "Explora Santa Rosa",
      subtitle: "Busca publicaciones activas de Firebase por nombre, tipo o isla. Los filtros quedan guardados en el enlace.",
      filtersAria: "Filtros de contenido", queryPlaceholder: "Nombre, categoría o ubicación", type: "Tipo", island: "Isla o zona",
      loading: "Cargando", results: "{{count}} resultados", published: "Contenido publicado",
      emptyAlt: "Sin resultados publicados", emptyTitle: "No hay publicaciones para estos filtros",
      emptyMessage: "Firebase no devolvió registros activos que coincidan.",
    },
    detail: {
      loading: "Preparando el contenido...", unavailable: "Contenido no disponible",
      unavailableMessage: "Este contenido pudo cambiar o ya no está publicado.", backSection: "Volver a la sección",
      backTo: "Volver a {{section}}", informationAria: "Información", detailedAria: "Contenido detallado",
      galleryAria: "Galería de fotos", gallery: "Galería de fotos", viewPhoto: "Ver foto {{number}} de {{title}}",
      continue: "Seguir explorando", related: "También puede interesarte", viewItem: "Ver información de {{title}}",
      viewInformation: "Ver información", touristContent: "Contenido turístico",
      facts: { category: "Categoría", island: "Isla o zona", location: "Ubicación", contact: "Contacto", schedule: "Horario", price: "Tarifa", scientificName: "Nombre científico" },
    },
    information: {
      title: "Información turística", emptyTitle: "Aún no hay información publicada",
      emptyMessage: "Las rutas, destinos y paquetes aparecerán al publicarse en Firebase.", contact: "Contacto institucional",
    },
    galeriaSection: { titleStart: "Galería", titleAccent: "visual", subtitle: "Fotografías publicadas en el catálogo oficial." },
    gallery: { photo: "Fotografía", empty: "No hay fotografías publicadas.", dialog: "Imagen de galería", close: "Cerrar imagen" },
    errors: { screenTitle: "No pudimos mostrar esta pantalla.", screenMessage: "Recarga la página para intentarlo nuevamente.", reload: "Recargar" },
    privacy: {
      eyebrow: "Privacidad", title: "¿Nos permites mejorar tu visita?",
      description: "Usamos métricas anónimas para conocer qué páginas se visitan y mejorar la guía turística. No usamos publicidad personalizada.",
      accept: "Aceptar métricas", necessary: "Solo necesarias",
    },
    footer: {
      discoverTitle: "Descubre", contactTitle: "Contacto", writeUsTitle: "Escríbenos",
      messageSent: "Mensaje enviado. Te responderemos pronto.", sendMessage: "Enviar mensaje", sending: "Enviando...",
      developmentCredit: "Plataforma turística Promoweapp", bottomCopyright: "Promoweapp",
      links: { events: "Eventos", touristInfo: "Información turística", activities: "Actividades", gallery: "Galería" },
      form: { namePlaceholder: "Tu nombre", emailPlaceholder: "Tu correo electrónico", messagePlaceholder: "Tu mensaje", required: "Completa todos los campos.", invalidEmail: "Correo inválido.", error: "No se pudo enviar el mensaje. Intenta más tarde." },
    },
    login: {
      eyebrow: "Acceso administrativo", title: "Panel de administración", brandTagline: "Gestiona el contenido turístico publicado.",
      emailLabel: "Correo electrónico", passwordLabel: "Contraseña", loading: "Ingresando...", enterButton: "Ingresar al panel",
      invalidCredentials: "Credenciales incorrectas", backAria: "Regresar a la página principal", crestAlt: "Escudo de Santa Rosa",
      showPassword: "Mostrar contraseña", hidePassword: "Ocultar contraseña", forgot: "¿Olvidaste tu contraseña?",
      resetSent: "Si el correo está registrado, recibirás un enlace para restablecer tu contraseña.", resetError: "No se pudo solicitar el cambio de contraseña.",
      merchant: "¿Eres un comerciante local?", requestEditor: "Solicita una cuenta de editor",
    },
    account: { checking: "Verificando acceso al panel...", blockedTitle: "Cuenta bloqueada", blockedMessage: "Tu acceso fue desactivado. Contacta al administrador.", rejectedTitle: "Solicitud rechazada", rejectedMessage: "La solicitud de negocio no fue aprobada. Contacta al administrador si necesitas una revisión.", pendingTitle: "Cuenta en revisión", pendingMessage: "Tu solicitud está pendiente. El estado se actualizará cuando el administrador la revise.", viewerTitle: "Sin permisos de edición", viewerMessage: "Tu cuenta puede consultar su estado, pero todavía no tiene un rol aprobado para editar contenido." },
    register: { title: "Registro de editores", badge: "Comerciantes locales", heading: "Solicita tu acceso de editor", intro: "Registra tu negocio. La cuenta queda en revisión y podrá publicar cuando el administrador valide el RUC.", done: "Solicitud enviada. El GAD Municipal validará tu RUC; el estado se actualizará en tu cuenta.", doneBefore: "Ya puedes", doneLink: "iniciar sesión", doneAfter: "con tu correo y consultar el estado de la solicitud.", name: "Nombre y apellido", namePlaceholder: "Tu nombre completo", business: "Nombre del negocio", businessPlaceholder: "Nombre comercial", ruc: "RUC (13 dígitos)", island: "Isla", category: "Categoría", phone: "Teléfono / contacto (opcional)", email: "Correo electrónico", password: "Contraseña", passwordPlaceholder: "Mínimo 10 caracteres", send: "Enviar solicitud", sending: "Enviando...", haveAccount: "¿Ya tienes cuenta?", signIn: "Inicia sesión", nameError: "Ingresa tu nombre y el nombre de tu negocio.", rucError: "El RUC debe tener 13 dígitos.", passwordError: "La contraseña debe tener al menos 10 caracteres.", existing: "Ya existe una cuenta con ese correo electrónico.", genericError: "No se pudo enviar la solicitud. Verifica tus datos e inténtalo de nuevo.", categories: { gastronomia: "Gastronomía / Restaurante", hospedajes: "Hospedaje", actividades: "Actividades turísticas", eventos: "Eventos", transporte: "Transporte fluvial", floraFauna: "Naturaleza / Flora y fauna", otro: "Otro" } },
    reviews: {
      title: "Reseñas turísticas", visitorOpinion: "Opinión visitante", share: "Comparte tu experiencia",
      moderation: "Tu comentario se publica cuando el administrador lo aprueba.", name: "Nombre", namePlaceholder: "Nombre y apellido",
      id: "Cédula", idPlaceholder: "10 dígitos", reviewBy: "Reseña por", rating: "Calificación", opinion: "Opinión",
      opinionPlaceholder: "Cuenta qué te gustó, qué recomiendas o cómo fue tu visita.", send: "Enviar reseña",
      sending: "Enviando...", invalid: "Completa tu nombre real, cédula válida y una opinión más detallada.",
      sent: "Gracias. Tu reseña quedó pendiente de aprobación.", error: "No se pudo enviar la reseña. Inténtalo nuevamente.",
      approved: "Reseñas aprobadas", published: "{{count}} publicadas", filtersAria: "Filtrar reseñas",
      loading: "Cargando reseñas...", empty: "Aún no hay reseñas aprobadas para mostrar.", emptyFilter: "No hay reseñas aprobadas en esta categoría.",
      stars: "{{count}} estrellas", fallback: "Reseña", types: { isla: "Isla", establecimiento: "Establecimiento", atractivo: "Atractivo turístico" },
    },
    survey: {
      titleStart: "Cuéntanos cómo fue", titleAccent: "tu experiencia", subtitle: "Tu opinión nos ayuda a mejorar la página turística. La encuesta es breve y no requiere iniciar sesión.",
      privacy: "Solo pedimos el documento para evitar respuestas duplicadas. El celular y correo son opcionales y no se comparten.",
      fullName: "Nombre completo", namePlaceholder: "Ej. María Pérez", id: "Cédula", passport: "Cédula o pasaporte", documentPlaceholder: "Documento de identidad",
      visitorType: "Tipo de visitante", national: "Nacional", foreign: "Extranjero", country: "País de residencia", countryPlaceholder: "Ej. Ecuador",
      province: "Estado o provincia", provincePlaceholder: "Ej. El Oro", usability: "Facilidad de uso", design: "Diseño visual", information: "Información turística",
      found: "¿Encontraste la información que buscabas?", yes: "Sí", partially: "Parcialmente", no: "No", comment: "Comentario opcional",
      commentPlaceholder: "Cuéntanos qué podríamos mejorar", phone: "Celular (opcional)", email: "Correo electrónico (opcional)",
      submit: "Enviar respuesta", sending: "Enviando...", newSurvey: "Nueva encuesta", ratingAria: "{{count}} de 5",
      success: "Gracias. Tu respuesta fue registrada correctamente.", genericError: "Ocurrió un error. Intenta nuevamente.", validationRequired: "Completa todos los campos obligatorios y las calificaciones.",
      invalidId: "El número de cédula o documento no parece válido.", invalidPhone: "El celular no parece válido. Es opcional y puedes dejarlo vacío.", invalidEmail: "El correo no parece válido. Es opcional y puedes dejarlo vacío.",
      duplicate: "Ya recibimos una encuesta con este documento. Gracias por participar.", captchaRequired: "Confirma el captcha antes de enviar.", captchaFailed: "No pudimos validar el captcha. Intenta nuevamente.", rateLimited: "Hemos recibido muchos intentos. Espera unos minutos.",
    },
    pages: { gallery: "Galería visual", notFound: "Página no encontrada", notFoundMessage: "La dirección solicitada no existe.", backHome: "Volver al inicio" },
  },
  en: {
    meta: { browserTitle: "Promoweapp" },
    common: { loading: "Loading...", sending: "Sending...", all: "All", allFemale: "All", search: "Search", filters: "Filters", clearFilters: "Clear filters", viewInformation: "View information", viewAll: "View all", noImage: "No image published", noContent: "No published content", firebaseEmptyTitle: "No content has been published yet", firebaseEmptyMessage: "This section will appear when Firebase has active publications.", noSearchResults: "No results for this search", tryAnotherSearch: "Try another name, category, or location." },
    header: { nav: { home: "Home", destinations: "Explore", gastronomy: "Gastronomy", lodging: "Lodging", transport: "Transport", floraFauna: "Flora & fauna", activities: "Activities", events: "Events", gallery: "Gallery", reviews: "Reviews" }, logoAlt: "Santa Rosa municipal crest", logoTitle: "Promoweapp", logoSubtitle: "El Oro · Ecuador", admin: "Admin", logout: "Log out", menu: "Menu", languageSwitcherAria: "Change language" },
    hero: { prevSlide: "Previous photo", nextSlide: "Next photo", goToSlide: "Go to photo", pause: "Pause carousel", resume: "Resume carousel", empty: "No cover photos have been published.", coverAria: "Photo cover" },
    modules: {
      destinos: { label: "Destinations", singular: "Destination", title: "Destinations", subtitle: "Active places published for exploring Santa Rosa." }, actividades: { label: "Activities", singular: "Activity", title: "Tourism activities", subtitle: "Active experiences published for enjoying Santa Rosa." },
      gastronomia: { label: "Gastronomy", singular: "Restaurant", title: "Gastronomy", subtitle: "Food businesses and experiences published in Firebase." }, hospedajes: { label: "Lodging", singular: "Lodging", title: "Lodging", subtitle: "Active lodging with published location, services, and contact." },
      eventos: { label: "Events", singular: "Event", title: "Culture and events", subtitle: "Published calendar, cultural events, and heritage." }, blog: { label: "Blog", singular: "Article", title: "Blog", subtitle: "Published articles and news." },
      floraFauna: { label: "Flora & fauna", singular: "Nature record", title: "Flora & fauna", subtitle: "Species and biodiversity in the official content." }, cooperativas: { label: "Transport", singular: "Operator", title: "Transport", subtitle: "Published transport operators and routes for visitors." },
      comoLlegar: { label: "How to get there", singular: "Route", title: "How to get there", subtitle: "Published official routes and advice." }, paquetes: { label: "Packages", singular: "Package", title: "Tour packages", subtitle: "Published tours and services." }, galeria: { label: "Gallery", singular: "Photo", title: "Gallery", subtitle: "Photos published in the official catalog." },
    },
    home: { activitiesTitle: "What to do", exploreActivities: "Explore activities", eventsTitle: "Culture and events", eventInfo: "View information", destinationInfoTitle: "Destination information", stats: { published: "Published", modules: "Active modules", mapped: "On the map", events: "Events", islands: "Islands", population: "Population", temperature: "Temperature", foundation: "Founded" }, placeFields: { altitude: "Altitude", population: "Population", province: "Province", currency: "Currency", temperature: "Temperature", timeZone: "Time zone", language: "Language", country: "Country" } },
    map: { titleStart: "Georeferenced", titleAccent: "map", subtitle: "Points with coordinates published in Firebase.", filtersAria: "Map filters", searchPlaceholder: "Search by name, category, or location", searchAria: "Search the map", categoriesAria: "Categories", islandsAria: "Archipelago islands", exploreIsland: "Explore by island", allArchipelago: "Entire archipelago", empty: "No georeferenced places have been published in Firebase yet.", viewModule: "View module" },
    explore: { kicker: "Official catalog", title: "Explore Santa Rosa", subtitle: "Search active Firebase publications by name, type, or island. Filters are saved in the link.", filtersAria: "Content filters", queryPlaceholder: "Name, category, or location", type: "Type", island: "Island or area", loading: "Loading", results: "{{count}} results", published: "Published content", emptyAlt: "No published results", emptyTitle: "No publications match these filters", emptyMessage: "Firebase returned no matching active records." },
    detail: { loading: "Preparing content...", unavailable: "Content unavailable", unavailableMessage: "This content may have changed or is no longer published.", backSection: "Back to section", backTo: "Back to {{section}}", informationAria: "Information", detailedAria: "Detailed content", galleryAria: "Photo gallery", gallery: "Photo gallery", viewPhoto: "View photo {{number}} of {{title}}", continue: "Keep exploring", related: "You may also like", viewItem: "View information about {{title}}", viewInformation: "View information", touristContent: "Tourism content", facts: { category: "Category", island: "Island or area", location: "Location", contact: "Contact", schedule: "Hours", price: "Price", scientificName: "Scientific name" } },
    information: { title: "Tourist information", emptyTitle: "No information has been published yet", emptyMessage: "Routes, destinations, and packages will appear when they are published in Firebase.", contact: "Institutional contact" },
    galeriaSection: { titleStart: "Visual", titleAccent: "gallery", subtitle: "Photos published in the official catalog." }, gallery: { photo: "Photo", empty: "No photos have been published.", dialog: "Gallery image", close: "Close image" },
    errors: { screenTitle: "This screen could not be displayed.", screenMessage: "Reload the page to try again.", reload: "Reload" },
    privacy: { eyebrow: "Privacy", title: "May we improve your visit?", description: "We use anonymous metrics to understand which pages are visited and improve the tourism guide. We do not use personalized advertising.", accept: "Accept metrics", necessary: "Necessary only" },
    footer: { discoverTitle: "Discover", contactTitle: "Contact", writeUsTitle: "Write to us", messageSent: "Message sent. We will reply soon.", sendMessage: "Send message", sending: "Sending...", developmentCredit: "Promoweapp tourism platform", bottomCopyright: "Promoweapp", links: { events: "Events", touristInfo: "Tourist information", activities: "Activities", gallery: "Gallery" }, form: { namePlaceholder: "Your name", emailPlaceholder: "Your email", messagePlaceholder: "Your message", required: "Complete all fields.", invalidEmail: "Invalid email.", error: "The message could not be sent. Try again later." } },
    login: { eyebrow: "Administrative access", title: "Administration panel", brandTagline: "Manage published tourism content.", emailLabel: "Email", passwordLabel: "Password", loading: "Signing in...", enterButton: "Open panel", invalidCredentials: "Invalid credentials", backAria: "Return to the home page", crestAlt: "Santa Rosa crest", showPassword: "Show password", hidePassword: "Hide password", forgot: "Forgot your password?", resetSent: "If the email is registered, you will receive a password reset link.", resetError: "The password reset request could not be sent.", merchant: "Are you a local merchant?", requestEditor: "Request an editor account" },
    account: { checking: "Checking panel access...", blockedTitle: "Account blocked", blockedMessage: "Your access was disabled. Contact the administrator.", rejectedTitle: "Request rejected", rejectedMessage: "The business request was not approved. Contact the administrator if you need a review.", pendingTitle: "Account under review", pendingMessage: "Your request is pending. Its status will update when an administrator reviews it.", viewerTitle: "No editing permissions", viewerMessage: "Your account can check its status but does not yet have an approved editing role." },
    register: { title: "Editor registration", badge: "Local merchants", heading: "Request editor access", intro: "Register your business. The account remains under review and can publish after the administrator validates the tax ID.", done: "Request submitted. The municipality will validate your tax ID; the status will update in your account.", doneBefore: "You can now", doneLink: "sign in", doneAfter: "with your email and check the request status.", name: "First and last name", namePlaceholder: "Your full name", business: "Business name", businessPlaceholder: "Business name", ruc: "Tax ID (13 digits)", island: "Island", category: "Category", phone: "Phone / contact (optional)", email: "Email", password: "Password", passwordPlaceholder: "At least 10 characters", send: "Send request", sending: "Sending...", haveAccount: "Already have an account?", signIn: "Sign in", nameError: "Enter your name and business name.", rucError: "The tax ID must have 13 digits.", passwordError: "The password must contain at least 10 characters.", existing: "An account already exists with this email.", genericError: "The request could not be sent. Check your details and try again.", categories: { gastronomia: "Gastronomy / Restaurant", hospedajes: "Lodging", actividades: "Tourism activities", eventos: "Events", transporte: "Water transport", floraFauna: "Nature / Flora & fauna", otro: "Other" } },
    reviews: { title: "Tourism reviews", visitorOpinion: "Visitor opinion", share: "Share your experience", moderation: "Your comment is published after administrator approval.", name: "Name", namePlaceholder: "First and last name", id: "ID", idPlaceholder: "10 digits", reviewBy: "Review", rating: "Rating", opinion: "Opinion", opinionPlaceholder: "Tell us what you liked, recommend, or experienced.", send: "Send review", sending: "Sending...", invalid: "Enter your real name, a valid ID, and a more detailed opinion.", sent: "Thank you. Your review is awaiting approval.", error: "The review could not be sent. Try again.", approved: "Approved reviews", published: "{{count}} published", filtersAria: "Filter reviews", loading: "Loading reviews...", empty: "There are no approved reviews yet.", emptyFilter: "There are no approved reviews in this category.", stars: "{{count}} stars", fallback: "Review", types: { isla: "Island", establecimiento: "Business", atractivo: "Tourist attraction" } },
    survey: { titleStart: "Tell us about", titleAccent: "your experience", subtitle: "Your opinion helps us improve the tourism website. The survey is short and requires no sign-in.", privacy: "We only request an ID to prevent duplicate responses. Phone and email are optional and are not shared.", fullName: "Full name", namePlaceholder: "E.g. Maria Perez", id: "ID", passport: "ID or passport", documentPlaceholder: "Identity document", visitorType: "Visitor type", national: "National", foreign: "International", country: "Country of residence", countryPlaceholder: "E.g. Ecuador", province: "State or province", provincePlaceholder: "E.g. El Oro", usability: "Ease of use", design: "Visual design", information: "Tourism information", found: "Did you find the information you needed?", yes: "Yes", partially: "Partially", no: "No", comment: "Optional comment", commentPlaceholder: "Tell us what we could improve", phone: "Phone (optional)", email: "Email (optional)", submit: "Send response", sending: "Sending...", newSurvey: "New survey", ratingAria: "{{count}} out of 5", success: "Thank you. Your response was recorded.", genericError: "An error occurred. Try again.", validationRequired: "Complete all required fields and ratings.", invalidId: "The ID or document number does not appear valid.", invalidPhone: "The phone number does not appear valid. It is optional and can be left blank.", invalidEmail: "The email does not appear valid. It is optional and can be left blank.", duplicate: "We already received a survey with this document. Thank you for participating.", captchaRequired: "Confirm the captcha before sending.", captchaFailed: "The captcha could not be validated. Try again.", rateLimited: "Too many attempts were received. Wait a few minutes." },
    pages: { gallery: "Visual gallery", notFound: "Page not found", notFoundMessage: "The requested address does not exist.", backHome: "Back to home" },
  },
  pt: {
    meta: { browserTitle: "Promoweapp" },
    common: { loading: "Carregando...", sending: "Enviando...", all: "Todos", allFemale: "Todas", search: "Buscar", filters: "Filtros", clearFilters: "Limpar filtros", viewInformation: "Ver informação", viewAll: "Ver todos", noImage: "Imagem não publicada", noContent: "Sem conteúdo publicado", firebaseEmptyTitle: "Ainda não há conteúdo publicado", firebaseEmptyMessage: "Esta seção aparecerá quando o Firebase tiver publicações ativas.", noSearchResults: "Nenhum resultado para esta busca", tryAnotherSearch: "Tente outro nome, categoria ou localização." },
    header: { nav: { home: "Início", destinations: "Explorar", gastronomy: "Gastronomia", lodging: "Hospedagem", transport: "Transporte", floraFauna: "Flora e fauna", activities: "Atividades", events: "Eventos", gallery: "Galeria", reviews: "Avaliações" }, logoAlt: "Brasão municipal de Santa Rosa", logoTitle: "Promoweapp", logoSubtitle: "El Oro · Equador", admin: "Administrador", logout: "Sair", menu: "Menu", languageSwitcherAria: "Mudar idioma" },
    hero: { prevSlide: "Foto anterior", nextSlide: "Próxima foto", goToSlide: "Ir para a foto", pause: "Pausar carrossel", resume: "Retomar carrossel", empty: "Nenhuma foto de capa foi publicada.", coverAria: "Capa fotográfica" },
    modules: {
      destinos: { label: "Destinos", singular: "Destino", title: "Destinos", subtitle: "Locais ativos publicados para explorar Santa Rosa." }, actividades: { label: "Atividades", singular: "Atividade", title: "Atividades turísticas", subtitle: "Experiências ativas publicadas para aproveitar Santa Rosa." },
      gastronomia: { label: "Gastronomia", singular: "Restaurante", title: "Gastronomia", subtitle: "Empresas e propostas gastronômicas publicadas no Firebase." }, hospedajes: { label: "Hospedagem", singular: "Hospedagem", title: "Hospedagem", subtitle: "Hospedagens ativas com localização, serviços e contato publicados." },
      eventos: { label: "Eventos", singular: "Evento", title: "Cultura e eventos", subtitle: "Agenda, manifestações culturais e patrimônio publicados." }, blog: { label: "Blog", singular: "Artigo", title: "Blog", subtitle: "Artigos e notícias publicados." },
      floraFauna: { label: "Flora e fauna", singular: "Registro natural", title: "Flora e fauna", subtitle: "Espécies e biodiversidade no conteúdo oficial." }, cooperativas: { label: "Transporte", singular: "Operadora", title: "Transporte", subtitle: "Operadoras e rotas de transporte publicadas para visitantes." },
      comoLlegar: { label: "Como chegar", singular: "Rota", title: "Como chegar", subtitle: "Rotas e conselhos oficiais publicados." }, paquetes: { label: "Pacotes", singular: "Pacote", title: "Pacotes turísticos", subtitle: "Passeios e serviços publicados." }, galeria: { label: "Galeria", singular: "Fotografia", title: "Galeria", subtitle: "Fotos publicadas no catálogo oficial." },
    },
    home: { activitiesTitle: "O que fazer", exploreActivities: "Explorar atividades", eventsTitle: "Cultura e eventos", eventInfo: "Ver informação", destinationInfoTitle: "Informação do destino", stats: { published: "Publicados", modules: "Módulos ativos", mapped: "No mapa", events: "Eventos", islands: "Ilhas", population: "Habitantes", temperature: "Temperatura", foundation: "Fundação" }, placeFields: { altitude: "Altitude", population: "População", province: "Província", currency: "Moeda", temperature: "Temperatura", timeZone: "Fuso horário", language: "Idioma", country: "País" } },
    map: { titleStart: "Mapa", titleAccent: "georreferenciado", subtitle: "Pontos com coordenadas publicados no Firebase.", filtersAria: "Filtros do mapa", searchPlaceholder: "Buscar por nome, categoria ou localização", searchAria: "Buscar no mapa", categoriesAria: "Categorias", islandsAria: "Ilhas do arquipélago", exploreIsland: "Explore por ilha", allArchipelago: "Todo o arquipélago", empty: "Ainda não há locais georreferenciados publicados no Firebase.", viewModule: "Ver módulo" },
    explore: { kicker: "Catálogo oficial", title: "Explore Santa Rosa", subtitle: "Busque publicações ativas do Firebase por nome, tipo ou ilha. Os filtros ficam salvos no link.", filtersAria: "Filtros de conteúdo", queryPlaceholder: "Nome, categoria ou localização", type: "Tipo", island: "Ilha ou área", loading: "Carregando", results: "{{count}} resultados", published: "Conteúdo publicado", emptyAlt: "Sem resultados publicados", emptyTitle: "Nenhuma publicação corresponde aos filtros", emptyMessage: "O Firebase não retornou registros ativos correspondentes." },
    detail: { loading: "Preparando o conteúdo...", unavailable: "Conteúdo indisponível", unavailableMessage: "Este conteúdo pode ter mudado ou não está mais publicado.", backSection: "Voltar à seção", backTo: "Voltar para {{section}}", informationAria: "Informação", detailedAria: "Conteúdo detalhado", galleryAria: "Galeria de fotos", gallery: "Galeria de fotos", viewPhoto: "Ver foto {{number}} de {{title}}", continue: "Continue explorando", related: "Você também pode gostar", viewItem: "Ver informação de {{title}}", viewInformation: "Ver informação", touristContent: "Conteúdo turístico", facts: { category: "Categoria", island: "Ilha ou área", location: "Localização", contact: "Contato", schedule: "Horário", price: "Tarifa", scientificName: "Nome científico" } },
    information: { title: "Informação turística", emptyTitle: "Ainda não há informação publicada", emptyMessage: "Rotas, destinos e pacotes aparecerão quando forem publicados no Firebase.", contact: "Contato institucional" },
    galeriaSection: { titleStart: "Galeria", titleAccent: "visual", subtitle: "Fotos publicadas no catálogo oficial." }, gallery: { photo: "Fotografia", empty: "Nenhuma foto foi publicada.", dialog: "Imagem da galeria", close: "Fechar imagem" },
    errors: { screenTitle: "Não foi possível exibir esta tela.", screenMessage: "Recarregue a página para tentar novamente.", reload: "Recarregar" },
    privacy: { eyebrow: "Privacidade", title: "Podemos melhorar sua visita?", description: "Usamos métricas anônimas para entender quais páginas são visitadas e melhorar o guia turístico. Não usamos publicidade personalizada.", accept: "Aceitar métricas", necessary: "Somente necessárias" },
    footer: { discoverTitle: "Descubra", contactTitle: "Contato", writeUsTitle: "Fale conosco", messageSent: "Mensagem enviada. Responderemos em breve.", sendMessage: "Enviar mensagem", sending: "Enviando...", developmentCredit: "Plataforma turística Promoweapp", bottomCopyright: "Promoweapp", links: { events: "Eventos", touristInfo: "Informação turística", activities: "Atividades", gallery: "Galeria" }, form: { namePlaceholder: "Seu nome", emailPlaceholder: "Seu e-mail", messagePlaceholder: "Sua mensagem", required: "Preencha todos os campos.", invalidEmail: "E-mail inválido.", error: "Não foi possível enviar a mensagem. Tente mais tarde." } },
    login: { eyebrow: "Acesso administrativo", title: "Painel de administração", brandTagline: "Gerencie o conteúdo turístico publicado.", emailLabel: "E-mail", passwordLabel: "Senha", loading: "Entrando...", enterButton: "Entrar no painel", invalidCredentials: "Credenciais inválidas", backAria: "Voltar para a página inicial", crestAlt: "Brasão de Santa Rosa", showPassword: "Mostrar senha", hidePassword: "Ocultar senha", forgot: "Esqueceu sua senha?", resetSent: "Se o e-mail estiver registrado, você receberá um link para redefinir a senha.", resetError: "Não foi possível solicitar a redefinição de senha.", merchant: "Você é comerciante local?", requestEditor: "Solicite uma conta de editor" },
    account: { checking: "Verificando acesso ao painel...", blockedTitle: "Conta bloqueada", blockedMessage: "Seu acesso foi desativado. Entre em contato com o administrador.", rejectedTitle: "Solicitação rejeitada", rejectedMessage: "A solicitação da empresa não foi aprovada. Entre em contato com o administrador se precisar de revisão.", pendingTitle: "Conta em análise", pendingMessage: "Sua solicitação está pendente. O status será atualizado quando o administrador analisá-la.", viewerTitle: "Sem permissões de edição", viewerMessage: "Sua conta pode consultar o status, mas ainda não possui uma função de edição aprovada." },
    register: { title: "Cadastro de editores", badge: "Comerciantes locais", heading: "Solicite acesso de editor", intro: "Cadastre sua empresa. A conta fica em análise e poderá publicar após a validação do documento fiscal.", done: "Solicitação enviada. O município validará o documento fiscal; o status será atualizado em sua conta.", doneBefore: "Agora você pode", doneLink: "entrar", doneAfter: "com seu e-mail e consultar o status da solicitação.", name: "Nome e sobrenome", namePlaceholder: "Seu nome completo", business: "Nome da empresa", businessPlaceholder: "Nome comercial", ruc: "Documento fiscal (13 dígitos)", island: "Ilha", category: "Categoria", phone: "Telefone / contato (opcional)", email: "E-mail", password: "Senha", passwordPlaceholder: "Mínimo de 10 caracteres", send: "Enviar solicitação", sending: "Enviando...", haveAccount: "Já tem uma conta?", signIn: "Entrar", nameError: "Informe seu nome e o nome da empresa.", rucError: "O documento fiscal deve ter 13 dígitos.", passwordError: "A senha deve ter pelo menos 10 caracteres.", existing: "Já existe uma conta com este e-mail.", genericError: "Não foi possível enviar a solicitação. Verifique os dados e tente novamente.", categories: { gastronomia: "Gastronomia / Restaurante", hospedajes: "Hospedagem", actividades: "Atividades turísticas", eventos: "Eventos", transporte: "Transporte aquático", floraFauna: "Natureza / Flora e fauna", outro: "Outro" } },
    reviews: { title: "Avaliações turísticas", visitorOpinion: "Opinião do visitante", share: "Compartilhe sua experiência", moderation: "Seu comentário é publicado após aprovação do administrador.", name: "Nome", namePlaceholder: "Nome e sobrenome", id: "Documento", idPlaceholder: "10 dígitos", reviewBy: "Avaliar", rating: "Nota", opinion: "Opinião", opinionPlaceholder: "Conte o que gostou, recomenda ou como foi sua visita.", send: "Enviar avaliação", sending: "Enviando...", invalid: "Informe seu nome real, documento válido e uma opinião mais detalhada.", sent: "Obrigado. Sua avaliação aguarda aprovação.", error: "Não foi possível enviar a avaliação. Tente novamente.", approved: "Avaliações aprovadas", published: "{{count}} publicadas", filtersAria: "Filtrar avaliações", loading: "Carregando avaliações...", empty: "Ainda não há avaliações aprovadas.", emptyFilter: "Não há avaliações aprovadas nesta categoria.", stars: "{{count}} estrelas", fallback: "Avaliação", types: { isla: "Ilha", establecimiento: "Empresa", atractivo: "Atração turística" } },
    survey: { titleStart: "Conte-nos como foi", titleAccent: "sua experiência", subtitle: "Sua opinião nos ajuda a melhorar o site turístico. A pesquisa é breve e não exige login.", privacy: "Pedimos o documento apenas para evitar respostas duplicadas. Telefone e e-mail são opcionais e não são compartilhados.", fullName: "Nome completo", namePlaceholder: "Ex. Maria Perez", id: "Documento", passport: "Documento ou passaporte", documentPlaceholder: "Documento de identidade", visitorType: "Tipo de visitante", national: "Nacional", foreign: "Estrangeiro", country: "País de residência", countryPlaceholder: "Ex. Equador", province: "Estado ou província", provincePlaceholder: "Ex. El Oro", usability: "Facilidade de uso", design: "Design visual", information: "Informação turística", found: "Encontrou a informação que buscava?", yes: "Sim", partially: "Parcialmente", no: "Não", comment: "Comentário opcional", commentPlaceholder: "Conte-nos o que poderíamos melhorar", phone: "Celular (opcional)", email: "E-mail (opcional)", submit: "Enviar resposta", sending: "Enviando...", newSurvey: "Nova pesquisa", ratingAria: "{{count}} de 5", success: "Obrigado. Sua resposta foi registrada.", genericError: "Ocorreu um erro. Tente novamente.", validationRequired: "Preencha todos os campos obrigatórios e as avaliações.", invalidId: "O documento informado não parece válido.", invalidPhone: "O celular não parece válido. Ele é opcional e pode ficar vazio.", invalidEmail: "O e-mail não parece válido. Ele é opcional e pode ficar vazio.", duplicate: "Já recebemos uma pesquisa com este documento. Obrigado por participar.", captchaRequired: "Confirme o captcha antes de enviar.", captchaFailed: "Não foi possível validar o captcha. Tente novamente.", rateLimited: "Recebemos muitas tentativas. Aguarde alguns minutos." },
    pages: { gallery: "Galeria visual", notFound: "Página não encontrada", notFoundMessage: "O endereço solicitado não existe.", backHome: "Voltar ao início" },
  },
};

function findLanguage(code) {
  return AVAILABLE_LANGUAGES.find((entry) => entry.code === code);
}

function readStoredLanguage() {
  if (typeof window === "undefined") return "es";
  const stored = window.localStorage.getItem(STORAGE_KEY);
  return findLanguage(stored) ? stored : "es";
}

function resolveTranslation(languageCode, key, parameters = {}) {
  const parts = key.split(".");
  let resolved = key;
  for (const dictionary of [translations[languageCode], translations.es]) {
    const value = parts.reduce((current, part) => current?.[part], dictionary);
    if (typeof value === "string") {
      resolved = value;
      break;
    }
  }
  return Object.entries(parameters).reduce(
    (text, [name, value]) => text.replaceAll(`{{${name}}}`, String(value)),
    resolved,
  );
}

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(readStoredLanguage);
  const currentLanguage = findLanguage(language) || AVAILABLE_LANGUAGES[0];

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, language);
    document.documentElement.lang = language;
    document.title = resolveTranslation(language, "meta.browserTitle");
  }, [language]);

  const value = useMemo(
    () => ({
      language,
      locale: currentLanguage.locale,
      availableLanguages: AVAILABLE_LANGUAGES,
      setLanguage,
      t: (key, parameters) => resolveTranslation(language, key, parameters),
    }),
    [currentLanguage.locale, language],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}
