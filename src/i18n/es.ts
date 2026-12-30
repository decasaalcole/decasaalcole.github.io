import {
  Province,
  SchoolCenterType,
  SchoolDayType,
  SchoolEducationLevel,
  SchoolEducationType,
  SchoolKind,
  SchoolRegimenType,
} from '../types/types';

// The order of the filter labels is the order of the buttons on screen.
// In "about", links are written as [text](url), see RichText.tsx.
export const es = {
  htmlLang: 'es',
  locale: 'es-ES',

  nav: { label: 'Principal', search: 'Buscar', map: 'Mapa', about: 'Acerca de' },
  language: 'Idioma',
  notFound: 'No encontramos esta página',

  hero: {
    title: '¿Qué coles tienes cerca de casa?',
    text: 'Escribe tu código postal y los ordenamos por tiempo de viaje en coche.',
    zipCode: 'Tu código postal',
    clearZipCode: 'Borrar código postal',
  },

  filters: {
    title: 'Filtros',
    education: 'Nivel educativo',
    regimen: 'Titularidad',
    dayType: 'Jornada',
    province: 'Provincia',
    centerType: 'Tipo de centro',
    maxDistance: 'Distancia máxima',
    maxTime: 'Tiempo máximo',
    byDistance: 'Por distancia',
    byTime: 'Por tiempo',
    allProvinces: 'Las tres provincias',
    open: 'Filtrar',
    close: 'Cerrar',
    apply: 'Ver los centros',
  },

  education: {
    [SchoolEducationType.Infantil1]: 'Infantil 1.er ciclo',
    [SchoolEducationType.Infantil2]: 'Infantil 2.º ciclo',
    [SchoolEducationType.Primaria]: 'Primaria',
    [SchoolEducationType.ESO]: 'ESO',
    [SchoolEducationType.Bachillerato]: 'Bachillerato',
    [SchoolEducationType.FP]: 'FP',
    [SchoolEducationType.Especial]: 'Especial',
    [SchoolEducationType.Adultos]: 'Adultos',
  },
  regimen: {
    [SchoolRegimenType.Public]: 'Público',
    [SchoolRegimenType.PrivateConc]: 'Concertado',
    [SchoolRegimenType.Private]: 'Privado',
  },
  dayType: {
    [SchoolDayType.Continue]: 'Continua',
    [SchoolDayType.Splitted]: 'Partida',
  },
  province: {
    [Province.Castellon]: 'Castellón',
    [Province.Valencia]: 'Valencia',
    [Province.Alicante]: 'Alicante',
  },
  centerType: {
    [SchoolCenterType.ORD]: 'Ordinario',
    [SchoolCenterType.CRA]: 'Rural agrupado',
    [SchoolCenterType.CAES]: 'Singular',
  },

  results: {
    title: 'Centros',
    one: 'centro',
    many: 'centros',
    order: ', del más cercano al más lejano',
    more: 'Ver más centros',
    searching: 'Buscando centros…',
    incompleteZipCode: 'Escribe las cinco cifras de tu código postal para ver los centros.',
    unknownZipCode:
      'No tenemos tiempos de viaje para este código postal. Comprueba que es de la Comunitat Valenciana.',
    empty: 'No hay centros con estos filtros. Prueba a ampliar la distancia o los niveles.',
  },

  load: {
    failed: 'No hemos podido cargar los datos. Comprueba tu conexión a internet.',
    retry: 'Reintentar',
  },

  school: {
    sameZipCode: 'En tu código postal',
    cra: 'Rural agrupado (CRA)',
    caes: 'Singular (CAES)',
    code: 'Código',
    phone: 'Tel.',
    levels: 'Niveles',
    units: 'unidades',
    call: 'Llamar',
    map: 'Ver en el mapa',
    directions: 'Cómo ir',
    record: 'Ver ficha',
    continuousDay: 'Jornada continua, de 9 a 14 h. Actividades hasta las 17 h.',
    splitDay: 'Jornada partida, mañana y tarde',
  },

  // Levels missing here are shown as the registry writes them, in sentence case
  levels: {
    [SchoolEducationLevel.EI1]: 'Infantil 1.er ciclo',
    [SchoolEducationLevel.EI2]: 'Infantil 2.º ciclo',
    [SchoolEducationLevel.EP]: 'Primaria',
    [SchoolEducationLevel.ESP]: 'Especial',
    [SchoolEducationLevel.ESO]: 'ESO',
    [SchoolEducationLevel.ESO1]: 'ESO 1.er ciclo',
    [SchoolEducationLevel.ADU]: 'Adultos',
  } as Record<string, string>,

  // Street types missing here are shown as the registry writes them
  streetTypes: {
    Calle: 'C/',
    Avenida: 'Av.',
    Plaza: 'Pl.',
    Carretera: 'Ctra.',
  } as Record<string, string>,

  // Icons and filters of the map
  kinds: {
    [SchoolKind.Nursery]: 'Infantil 0-3',
    [SchoolKind.Preschool]: 'Infantil 3-6',
    [SchoolKind.Primary]: 'Primaria',
    [SchoolKind.Secondary]: 'Secundaria',
    [SchoolKind.Vocational]: 'Formación profesional',
    [SchoolKind.Special]: 'Educación especial',
    [SchoolKind.Adults]: 'Educación de adultos',
    [SchoolKind.Arts]: 'Música, danza y artes',
    [SchoolKind.Other]: 'Idiomas, deportes y otros',
  },

  map: {
    title: 'Mapa de centros',
    share: 'Compartir este mapa',
    shareResult: {
      copied: 'Enlace copiado',
      failed: 'No se ha podido copiar el enlace. Copia la dirección del navegador.',
    },
    openHint: 'Pulsa para ver detalles',
    locationProblem: {
      denied:
        'El navegador no tiene permiso para usar tu ubicación. Dáselo y vuelve a cargar la página.',
      unavailable:
        'El navegador no ha podido encontrar tu ubicación. Inténtalo de nuevo en unos minutos.',
      outside:
        'Parece que estás fuera de la Comunitat Valenciana. El mapa solo tiene centros de esta comunidad.',
    },
    close: 'Cerrar',
    // Buttons of MapLibre, with its own keys
    controls: {
      'NavigationControl.ZoomIn': 'Acercar',
      'NavigationControl.ZoomOut': 'Alejar',
      'GeolocateControl.FindMyLocation': 'Mostrar mi ubicación',
      'GeolocateControl.LocationNotAvailable': 'No se puede obtener tu ubicación',
      'Popup.Close': 'Cerrar',
      'AttributionControl.ToggleAttribution': 'Mostrar u ocultar los créditos',
      'Map.Title': 'Mapa',
    },
    filter: 'Filtrar',
    legend: 'Colores según la titularidad',
    kinds: 'Niveles',
    showAll: 'Ver todos',
    phone: 'Teléfono',
    moreInfo: 'Más info',
  },

  about: {
    title: 'Sobre De casa al cole',
    intro:
      'Proyecto desarrollado por un grupo de colegas con el objetivo de ayudar a familias y profesionales de la educación a encontrar el colegio más cercano a su domicilio.',
    metadata: 'Metadatos',
    schools: 'Escuelas',
    schoolCount: 'Número de centros',
    updated: 'Última actualización',
    travelTimes: 'Tiempos de viaje',
    routes: 'Rutas',
    zipCodes: 'Códigos postales',
    sources: 'Fuentes',
    sourceList: [
      'Datos de las escuelas extraídos de la [Guía de Centros Docentes](https://ceice.gva.es/es/web/centros-docentes/guia-de-centros-docentes) de la Conselleria de Educación, Cultura, Universidades y Empleo de la Generalitat Valenciana',
      'Códigos postales derivados del juego de datos de direcciones postales del proyecto [Cartociudad](https://www.cartociudad.es/web/portal), disponibles en el [Centro de descargas del CNIG](https://centrodedescargas.cnig.es/CentroDescargas/cartociudad)',
      'Tiempos de viaje calculados utilizando el motor de rutas [OSRM](https://github.com/Project-OSRM/osrm-backend) a partir de la red de carreteras extraída de [OpenStreetMap](https://osm.org) publicado por [Geofabrik](https://download.geofabrik.de/europe/spain/valencia.html)',
      'Mapa renderizado con [MapLibre GL JS](https://maplibre.org) usando teselas de [OpenFreeMap](https://openfreemap.org) basadas en datos de [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) (licencia [ODbL](https://opendatacommons.org/licenses/odbl/))',
    ],
    contact: 'Contacto',
    contactText:
      'Para sugerencias, correcciones o dudas, puedes contactar con el equipo en [info@decasaalcole.es](mailto:info@decasaalcole.es).',
    credits: 'Créditos',
    idea: 'Idea original:',
    developers: 'Proyecto desarrollado en [abierto](https://github.com/decasaalcole/) por:',
    teachers: 'Docentes colaboradores:',
  },
};

export type Texts = typeof es;
