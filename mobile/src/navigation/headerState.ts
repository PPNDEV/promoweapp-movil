import type { NavigationState, PartialState, Route } from '@react-navigation/native';

type Language = 'es' | 'en' | 'pt';
type HeaderRoute = Route<string>;
type State = NavigationState | PartialState<NavigationState>;

const languages = { es: 0, en: 1, pt: 2 } as const;
const titles: Record<string, readonly [string, string, string]> = {
  Inicio: ['Inicio', 'Home', 'Início'],
  'Catálogo': ['Catálogo', 'Catalog', 'Catálogo'],
  Mapa: ['Mapa', 'Map', 'Mapa'],
  Favoritos: ['Favoritos', 'Favorites', 'Favoritos'],
  QR: ['Escáner QR', 'QR scanner', 'Leitor de QR'],
  Ajustes: ['Ajustes', 'Settings', 'Configurações'],
  Login: ['Acceso a negocios', 'Business sign-in', 'Acesso a negócios'],
  PlaceDetailsScreen: ['Detalle turístico', 'Tourist details', 'Detalhes turísticos'],
  DashboardEditor: ['Mis publicaciones', 'My listings', 'Minhas publicações'],
  CreateContentScreen: ['Crear publicación', 'Create listing', 'Criar publicação'],
  EditContent: ['Editar publicación', 'Edit listing', 'Editar publicação'],
  DashboardMain: ['Administración', 'Administration', 'Administração'],
  ContenidoList: ['Contenido', 'Content', 'Conteúdo'],
  Mensajes: ['Mensajes', 'Messages', 'Mensagens'],
  Usuarios: ['Usuarios', 'Users', 'Usuários'],
  ValidateAccountsScreen: ['Solicitudes de editor', 'Editor requests', 'Solicitações de editores'],
  AdminModerationScreen: ['Publicaciones pendientes', 'Pending listings', 'Publicações pendentes'],
  AdminReviewScreen: ['Reseñas pendientes', 'Pending reviews', 'Avaliações pendentes'],
  AdminPushScreen: ['Alertas turísticas', 'Tourism alerts', 'Alertas turísticos'],
  AdminSurveysScreen: ['Encuestas', 'Surveys', 'Pesquisas'],
  Contact: ['Contacto', 'Contact', 'Contato'],
  EditorRequest: ['Solicitar cuenta de editor', 'Request an editor account', 'Solicitar conta de editor'],
  Survey: ['Encuesta de satisfacción', 'Satisfaction survey', 'Pesquisa de satisfação'],
  Back: ['Volver', 'Back', 'Voltar'],
};

export function headerTitle(name: string, language: Language) {
  return (titles[name] ?? titles.Inicio)[languages[language]];
}

export function activeHeaderTitle(route: HeaderRoute | undefined, language: Language, defaultPage: string) {
  const params = route?.params as { title?: unknown; mode?: unknown; submission?: unknown } | undefined;
  switch (route?.name) {
    case 'AppSettings':
      return headerTitle('Ajustes', language);
    case 'PublicForm':
      return headerTitle(params?.mode === 'contact' ? 'Contact' : params?.mode === 'editor' ? 'EditorRequest' : 'Survey', language);
    case 'CreateContentScreen':
      return headerTitle(params?.submission ? 'EditContent' : route.name, language);
    case 'GenericAdminScreen':
      return typeof params?.title === 'string' && params.title.trim()
        ? params.title
        : headerTitle('ContenidoList', language);
    default:
      return headerTitle(route?.name ?? defaultPage, language);
  }
}

export function hasStackHistory(state: State | undefined): boolean {
  if (!state) return false;
  const index = state.index ?? 0;
  return (state.type === 'stack' && index > 0) || hasStackHistory(state.routes[index]?.state);
}
