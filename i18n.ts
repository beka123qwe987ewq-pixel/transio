import type { Language } from '../types';

const messages = {
  ru: {
    map: 'Карта', routes: 'Маршруты', stops: 'Остановки', saved: 'Избранное', settings: 'Настройки',
    search: 'Найти остановку', city: 'Город', nearby: 'Ближайшие остановки',
    locate: 'Моё местоположение', loading: 'Загружаем остановки OpenStreetMap…',
    loaded: 'остановок найдено', noStops: 'Остановки не найдены в этой области.',
    source: 'Источник: OpenStreetMap', routesTitle: 'Построение маршрута',
    routeInfo: 'Для маршрутов общественного транспорта нужны проверенные GTFS-данные местных операторов. Пока они не подключены, приложение не будет выдумывать автобусы и расписания.',
    from: 'Откуда', to: 'Куда', chooseStop: 'Выберите остановку на карте или в поиске.',
    savedEmpty: 'Пока ничего не сохранено.', save: 'В избранное', remove: 'Убрать',
    language: 'Язык', theme: 'Тема', light: 'Светлая', dark: 'Тёмная',
    dataError: 'Не удалось загрузить данные. Попробуйте позже.',
    permission: 'Разрешите доступ к геолокации в настройках устройства.',
    stop: 'Остановка', demo: 'Реальные данные OSM; GPS транспорта не подключён.'
  },
  ky: {
    map: 'Карта', routes: 'Каттамдар', stops: 'Аялдамалар', saved: 'Тандалгандар', settings: 'Жөндөөлөр',
    search: 'Аялдаманы издөө', city: 'Шаар', nearby: 'Жакын аялдамалар',
    locate: 'Менин жайгашкан жерим', loading: 'OpenStreetMap аялдамалары жүктөлүүдө…',
    loaded: 'аялдама табылды', noStops: 'Бул аймакта аялдамалар табылган жок.',
    source: 'Булак: OpenStreetMap', routesTitle: 'Маршрут түзүү',
    routeInfo: 'Коомдук транспорт каттамдары үчүн жергиликтүү операторлордун текшерилген GTFS маалыматтары керек. Азырынча автобустар жана графиктер ойдон чыгарылбайт.',
    from: 'Кайдан', to: 'Каякка', chooseStop: 'Картадан же издөөдөн аялдаманы тандаңыз.',
    savedEmpty: 'Азырынча сакталган нерсе жок.', save: 'Тандалгандарга', remove: 'Өчүрүү',
    language: 'Тил', theme: 'Тема', light: 'Ачык', dark: 'Караңгы',
    dataError: 'Маалымат жүктөлгөн жок. Кийин кайра аракет кылыңыз.',
    permission: 'Түзмөктүн жөндөөлөрүнөн геолокацияга уруксат бериңиз.',
    stop: 'Аялдама', demo: 'Чыныгы OSM маалыматтары; транспорттун GPS маалыматы туташкан эмес.'
  },
  en: {
    map: 'Map', routes: 'Routes', stops: 'Stops', saved: 'Saved', settings: 'Settings',
    search: 'Find a stop', city: 'City', nearby: 'Nearby stops',
    locate: 'My location', loading: 'Loading OpenStreetMap stops…',
    loaded: 'stops found', noStops: 'No stops found in this area.',
    source: 'Source: OpenStreetMap', routesTitle: 'Plan a route',
    routeInfo: 'Public transport routing requires verified GTFS data from local operators. Until it is connected, the app will not invent buses or timetables.',
    from: 'From', to: 'To', chooseStop: 'Choose a stop on the map or using search.',
    savedEmpty: 'Nothing saved yet.', save: 'Save', remove: 'Remove',
    language: 'Language', theme: 'Theme', light: 'Light', dark: 'Dark',
    dataError: 'Could not load data. Please try again later.',
    permission: 'Allow location access in your device settings.',
    stop: 'Stop', demo: 'Real OSM data; vehicle GPS is not connected.'
  }
};

export function t(language: Language, key: keyof typeof messages.ru): string {
  return messages[language][key] ?? messages.ru[key];
}
