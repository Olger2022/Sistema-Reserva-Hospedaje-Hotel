import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const MODULES = [
  "dashboard",
  "reservations",
  "rooms",
  "rates",
  "guests",
  "promotions",
  "payments",
  "housekeeping",
  "services",
  "reviews",
  "content",
  "communications",
  "users",
  "settings",
  "reports",
  "chat",
] as const;

const ACTIONS = ["view", "create", "edit", "delete", "export"] as const;

const ROLE_DEFINITIONS = [
  {
    slug: "SUPER_ADMIN",
    name: "Super Administrador",
    description: "Control total del sistema, seguridad, roles y configuracion",
    isSystem: true,
  },
  {
    slug: "ADMIN",
    name: "Administrador",
    description: "Administracion general del hotel, finanzas y personal",
    isSystem: true,
  },
  {
    slug: "MANAGER",
    name: "Gerente",
    description: "Supervision operativa, tarifas, reportes y ocupacion",
    isSystem: true,
  },
  {
    slug: "RECEPTIONIST",
    name: "Recepcionista",
    description: "Reservas, check-in/check-out, timeline y atencion en chat",
    isSystem: true,
  },
  {
    slug: "FINANCE",
    name: "Contador / Finanzas",
    description: "Pagos, conciliacion, transferencias, facturas y reembolsos",
    isSystem: true,
  },
  {
    slug: "HOUSEKEEPING",
    name: "Housekeeping (Limpieza)",
    description: "Estado de limpieza de habitaciones, tareas y mantenimiento",
    isSystem: true,
  },
  {
    slug: "MARKETING",
    name: "Marketing / Contenido",
    description: "Promociones, blog, FAQ, reseñas y campañas",
    isSystem: true,
  },
  {
    slug: "GUEST",
    name: "Cliente (Huesped)",
    description: "Huesped con acceso a sus reservas, perfil y comprobantes",
    isSystem: true,
  },
];

const ROLE_MODULE_ACCESS: Record<string, Record<string, string[]>> = {
  SUPER_ADMIN: Object.fromEntries(MODULES.map((m) => [m, [...ACTIONS]])),
  ADMIN: Object.fromEntries(MODULES.map((m) => [m, [...ACTIONS]])),
  MANAGER: {
    dashboard: ["view", "export"],
    reservations: ["view", "create", "edit", "export"],
    rooms: ["view", "create", "edit"],
    rates: ["view", "create", "edit"],
    guests: ["view", "create", "edit", "export"],
    promotions: ["view", "create", "edit"],
    payments: ["view", "export"],
    housekeeping: ["view", "create", "edit"],
    services: ["view", "create", "edit"],
    reviews: ["view", "edit"],
    content: ["view", "edit"],
    communications: ["view", "create"],
    users: ["view"],
    settings: ["view"],
    reports: ["view", "export"],
    chat: ["view", "create", "edit"],
  },
  RECEPTIONIST: {
    dashboard: ["view"],
    reservations: ["view", "create", "edit"],
    rooms: ["view", "edit"],
    rates: ["view"],
    guests: ["view", "create", "edit"],
    promotions: ["view"],
    payments: ["view", "create"],
    housekeeping: ["view", "create", "edit"],
    services: ["view", "create"],
    reviews: ["view"],
    chat: ["view", "create", "edit"],
  },
  FINANCE: {
    dashboard: ["view", "export"],
    reservations: ["view", "export"],
    payments: ["view", "create", "edit", "export"],
    reports: ["view", "export"],
    guests: ["view"],
    settings: ["view"],
  },
  HOUSEKEEPING: {
    dashboard: ["view"],
    rooms: ["view", "edit"],
    housekeeping: ["view", "create", "edit"],
  },
  MARKETING: {
    dashboard: ["view"],
    promotions: ["view", "create", "edit", "delete"],
    reviews: ["view", "edit"],
    content: ["view", "create", "edit", "delete"],
    communications: ["view", "create", "edit"],
    guests: ["view", "export"],
  },
  GUEST: {},
};

async function main() {
  console.log("🌿 Iniciando seed de Hospedaje Caballerito (Logroño, Morona Santiago)...");

  // 1. Permissions
  const permMap = new Map<string, string>();
  for (const mod of MODULES) {
    for (const act of ACTIONS) {
      const p = await prisma.permission.upsert({
        where: { module_action: { module: mod, action: act } },
        update: {},
        create: {
          module: mod,
          action: act,
          description: `${act.toUpperCase()} en ${mod}`,
        },
      });
      permMap.set(`${mod}:${act}`, p.id);
    }
  }

  // 2. Roles & RolePermissions
  const roleMap = new Map<string, string>();
  for (const r of ROLE_DEFINITIONS) {
    const role = await prisma.role.upsert({
      where: { slug: r.slug },
      update: { name: r.name, description: r.description },
      create: r,
    });
    roleMap.set(r.slug, role.id);

    const allowedModules = ROLE_MODULE_ACCESS[r.slug] ?? {};
    for (const mod of MODULES) {
      for (const act of ACTIONS) {
        const permId = permMap.get(`${mod}:${act}`)!;
        const isAllowed = (allowedModules[mod] ?? []).includes(act);
        await prisma.rolePermission.upsert({
          where: {
            roleId_permissionId: { roleId: role.id, permissionId: permId },
          },
          update: { allowed: isAllowed },
          create: {
            roleId: role.id,
            permissionId: permId,
            allowed: isAllowed,
          },
        });
      }
    }
  }

  // 3. Users (one per role)
  const demoPass = await bcrypt.hash("Caballerito2026!", 12);

  const demoUsers = [
    {
      name: "Carlos Caballerito",
      email: "superadmin@hospedajecaballerito.com",
      roleSlug: "SUPER_ADMIN",
      phone: "+593961167612",
      twoFactorEnabled: false,
    },
    {
      name: "Maria Fernanda Viteri",
      email: "admin@hospedajecaballerito.com",
      roleSlug: "ADMIN",
      phone: "+593961167613",
      twoFactorEnabled: false,
    },
    {
      name: "Diego Guaman",
      email: "gerente@hospedajecaballerito.com",
      roleSlug: "MANAGER",
      phone: "+593987654321",
    },
    {
      name: "Lucia Jaramillo",
      email: "recepcion@hospedajecaballerito.com",
      roleSlug: "RECEPTIONIST",
      phone: "+593981112233",
    },
    {
      name: "Andrea Maldonado",
      email: "finanzas@hospedajecaballerito.com",
      roleSlug: "FINANCE",
      phone: "+593984445566",
    },
    {
      name: "Rosa Shakai",
      email: "limpieza@hospedajecaballerito.com",
      roleSlug: "HOUSEKEEPING",
      phone: "+593987778899",
    },
    {
      name: "Mateo Ordoñez",
      email: "marketing@hospedajecaballerito.com",
      roleSlug: "MARKETING",
      phone: "+593982223344",
    },
    {
      name: "Sofia Zambrano",
      email: "huesped@hospedajecaballerito.com",
      roleSlug: "GUEST",
      phone: "+593991234567",
      documentNumber: "0104567890",
    },
  ];

  const userMap = new Map<string, string>();
  for (const u of demoUsers) {
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: {
        name: u.name,
        roleId: roleMap.get(u.roleSlug)!,
      },
      create: {
        name: u.name,
        email: u.email,
        passwordHash: demoPass,
        emailVerified: new Date(),
        roleId: roleMap.get(u.roleSlug)!,
        phone: u.phone,
        documentNumber: u.documentNumber ?? null,
        consentAcceptedAt: new Date(),
        isActive: true,
      },
    });
    userMap.set(u.email, user.id);
  }

  // 4. Settings
  const settingsData = [
    { key: "hotel_name", value: "Hospedaje Caballerito", type: "STRING", group: "HOTEL", label: "Nombre del Hotel", isPublic: true },
    { key: "hotel_slogan", value: "Tu refugio calido en el corazon de la Amazonia ecuatoriana", type: "STRING", group: "HOTEL", label: "Slogan", isPublic: true },
    { key: "hotel_description", value: "Hospitalidad amazonica en Logroño, Morona Santiago. Descansa rodeado de rios cristalinos, cascadas sagradas, selva viva y gastronomia autentica.", type: "STRING", group: "HOTEL", label: "Descripcion", isPublic: true },
    { key: "hotel_address", value: "Av. 24 de Mayo y Calle Amazonas, Logroño", type: "STRING", group: "HOTEL", label: "Direccion", isPublic: true },
    { key: "hotel_city", value: "Logroño", type: "STRING", group: "HOTEL", label: "Ciudad", isPublic: true },
    { key: "hotel_province", value: "Morona Santiago", type: "STRING", group: "HOTEL", label: "Provincia", isPublic: true },
    { key: "hotel_country", value: "Ecuador", type: "STRING", group: "HOTEL", label: "Pais", isPublic: true },
    { key: "hotel_phone", value: "+593961167612", type: "STRING", group: "HOTEL", label: "Telefono", isPublic: true },
    { key: "hotel_whatsapp", value: "+593961167612", type: "STRING", group: "WHATSAPP", label: "WhatsApp oficial", isPublic: true },
    { key: "hotel_email", value: "reservas@hospedajecaballerito.com", type: "STRING", group: "HOTEL", label: "Correo de reservas", isPublic: true },
    { key: "hotel_ruc", value: "1490001234001", type: "STRING", group: "HOTEL", label: "RUC del Hotel", isPublic: true },
    { key: "hotel_timezone", value: "America/Guayaquil", type: "STRING", group: "HOTEL", label: "Zona Horaria", isPublic: true },
    { key: "currency", value: "USD", type: "STRING", group: "TAX", label: "Moneda", isPublic: true },
    { key: "tax_rate", value: "15", type: "NUMBER", group: "TAX", label: "Porcentaje IVA (%)", isPublic: true },
    { key: "deposit_percent", value: "30", type: "NUMBER", group: "BOOKING", label: "Anticipo minimo (%)", isPublic: true },
    { key: "check_in_time", value: "14:00", type: "STRING", group: "BOOKING", label: "Hora Check-in", isPublic: true },
    { key: "check_out_time", value: "12:00", type: "STRING", group: "BOOKING", label: "Hora Check-out", isPublic: true },
    { key: "cancellation_hours", value: "48", type: "NUMBER", group: "BOOKING", label: "Horas sin penalidad para cancelar", isPublic: true },
    { key: "cancellation_penalty_percent", value: "30", type: "NUMBER", group: "BOOKING", label: "Penalidad cancelacion tardia (%)", isPublic: true },
    { key: "hero_image_url", value: "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1920&q=80", type: "STRING", group: "SEO", label: "Imagen Hero", isPublic: true },
    { key: "ai_assistant_name", value: "Kuri — Asistente de Hospedaje Caballerito", type: "STRING", group: "AI", label: "Nombre del Asistente IA", isPublic: true },
    { key: "ai_welcome_message", value: "¡Hola! Soy Kuri, asistente virtual de Hospedaje Caballerito en Logroño, Morona Santiago. ¿En que puedo ayudarte hoy con tu estadia?", type: "STRING", group: "AI", label: "Mensaje de bienvenida IA", isPublic: true },
    { key: "bank_account_info", value: "Banco Pichincha • Cuenta Corriente #2100984321 • A nombre de: Hospedaje Caballerito S.A.S. • RUC: 1490001234001", type: "STRING", group: "PAYMENT", label: "Datos cuenta bancaria", isPublic: true },
    { key: "invoice_sequence", value: "4", type: "NUMBER", group: "TAX", label: "Secuencial de facturacion", isPublic: false },
    { key: "sri_environment", value: "PRUEBAS", type: "STRING", group: "TAX", label: "Ambiente SRI", isPublic: false },
    { key: "sri_establishment", value: "001", type: "STRING", group: "TAX", label: "Establecimiento SRI", isPublic: false },
    { key: "sri_emission_point", value: "001", type: "STRING", group: "TAX", label: "Punto de Emision SRI", isPublic: false },
  ];

  for (const s of settingsData) {
    await prisma.setting.upsert({
      where: { key: s.key },
      update: { label: s.label, isPublic: s.isPublic, group: s.group },
      create: s,
    });
  }

  // 5. Amenities
  const amenitiesSeed = [
    { name: "Wi-Fi Alta Velocidad", slug: "wifi", icon: "Wifi", category: "TECH" },
    { name: "Aire Acondicionado", slug: "aire-acondicionado", icon: "Wind", category: "COMFORT" },
    { name: "Desayuno Amazonico", slug: "desayuno", icon: "Coffee", category: "GENERAL" },
    { name: "Balcon con Vista a la Selva", slug: "balcon-selva", icon: "Trees", category: "NATURE" },
    { name: "Agua Caliente 24h", slug: "agua-caliente", icon: "Droplets", category: "COMFORT" },
    { name: "Smart TV 50\"", slug: "smart-tv", icon: "Tv", category: "TECH" },
    { name: "Parqueadero Privado", slug: "parqueadero", icon: "Car", category: "GENERAL" },
    { name: "Hamaca Artesanal", slug: "hamaca", icon: "Sun", category: "NATURE" },
    { name: "Caja Fuerte", slug: "caja-fuerte", icon: "ShieldCheck", category: "GENERAL" },
    { name: "Minibar Amazonico", slug: "minibar", icon: "Wine", category: "COMFORT" },
  ];

  const amenityMap = new Map<string, string>();
  for (const a of amenitiesSeed) {
    const am = await prisma.amenity.upsert({
      where: { slug: a.slug },
      update: { name: a.name, icon: a.icon, category: a.category },
      create: a,
    });
    amenityMap.set(a.slug, am.id);
  }

  // 6. RoomTypes, Images, Rooms
  const roomTypesSeed = [
    {
      name: "Suite Amazonica Caballerito",
      slug: "suite-amazonica-caballerito",
      shortDesc: "Amplia suite con balcon privado, madera de cedro y vista panoramica al bosque humedo.",
      description:
        "Nuestra suite insignia combina arquitectura calida en madera amazonica con confort de primera categoria. Cuenta con cama King ortopedica, balcon con hamaca artesanal frente al verdor de Logroño, zona de descanso, minibar con productos locales (guayusa, cacao fino de aroma) y baño amplio con ducha tipo lluvia.",
      maxAdults: 2,
      maxChildren: 2,
      maxGuests: 4,
      basePrice: 95,
      weekendPrice: 110,
      sizeSqm: 44,
      bedConfig: "1 Cama King + Sofa cama",
      viewType: "Vista panoramica a la selva y rio",
      policies: "No fumar en interiores. Check-in 14:00, Check-out 12:00. Incluye desayuno amazonico para 2 personas.",
      sortOrder: 1,
      amenities: ["wifi", "aire-acondicionado", "desayuno", "balcon-selva", "agua-caliente", "smart-tv", "hamaca", "caja-fuerte", "minibar", "parqueadero"],
      images: [
        { url: "https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1200&q=80", alt: "Suite Amazonica Caballerito interior calido", isPrimary: true },
        { url: "https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=1200&q=80", alt: "Dormitorio principal de la Suite Amazonica", isPrimary: false },
        { url: "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=1200&q=80", alt: "Baño spa con acabados naturales", isPrimary: false },
      ],
      rooms: [
        { number: "301", floor: 3 },
        { number: "302", floor: 3 },
      ],
    },
    {
      name: "Cabaña Familiar Rio Upano",
      slug: "cabana-familiar-rio-upano",
      shortDesc: "Espacio acogedor ideal para familias y grupos exploradores de Morona Santiago.",
      description:
        "Diseñada para compartir aventuras en familia o con amigos despues de recorrer las cascadas y cuevas de Logroño. Dispone de dos ambientes conectados, dos camas dobles, terraza techada con vista al jardin tropical, escritorio de trabajo y estacionamiento directo.",
      maxAdults: 4,
      maxChildren: 2,
      maxGuests: 5,
      basePrice: 82,
      weekendPrice: 95,
      sizeSqm: 38,
      bedConfig: "2 Camas Dobles + Litera opcional",
      viewType: "Jardin tropical y sendero natural",
      policies: "Ideal para familias. Mascotas pequeñas permitidas previa coordinacion.",
      sortOrder: 2,
      amenities: ["wifi", "aire-acondicionado", "desayuno", "balcon-selva", "agua-caliente", "smart-tv", "parqueadero"],
      images: [
        { url: "https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=1200&q=80", alt: "Cabaña Familiar Rio Upano", isPrimary: true },
        { url: "https://images.unsplash.com/photo-1595576508898-0ad5c879a061?auto=format&fit=crop&w=1200&q=80", alt: "Detalle de camas y textiles calidos", isPrimary: false },
      ],
      rooms: [
        { number: "201", floor: 2 },
        { number: "202", floor: 2 },
        { number: "203", floor: 2 },
      ],
    },
    {
      name: "Habitacion Matrimonial Selva Viva",
      slug: "habitacion-matrimonial-selva-viva",
      shortDesc: "Confort intimo para parejas con iluminacion calida y detalles artesanales Shuar.",
      description:
        "Pensada para escapadas romanticas o viajeros de negocios que valoran el silencio de la Amazonia. Cama Queen con sabanas de algodon peinado, ventana amplia con mosquitero, climatizacion silenciosa y escritorio ergonomico.",
      maxAdults: 2,
      maxChildren: 1,
      maxGuests: 2,
      basePrice: 58,
      weekendPrice: 68,
      sizeSqm: 26,
      bedConfig: "1 Cama Queen",
      viewType: "Jardin interior de orquideas",
      policies: "Cancelacion gratuita hasta 48 horas antes del check-in.",
      sortOrder: 3,
      amenities: ["wifi", "aire-acondicionado", "desayuno", "agua-caliente", "smart-tv", "caja-fuerte", "parqueadero"],
      images: [
        { url: "https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=1200&q=80", alt: "Habitacion Matrimonial Selva Viva", isPrimary: true },
        { url: "https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=1200&q=80", alt: "Iluminacion nocturna acogedora", isPrimary: false },
      ],
      rooms: [
        { number: "101", floor: 1 },
        { number: "102", floor: 1 },
        { number: "103", floor: 1 },
      ],
    },
    {
      name: "Habitacion Doble Explorador",
      slug: "habitacion-doble-explorador",
      shortDesc: "Funcional, fresca y luminosa con dos camas individuales para aventureros y ejecutivos.",
      description:
        "La base perfecta para recorrer Logroño, Macas y las rutas turisticas de Morona Santiago. Incluye dos camas de plaza y media, armario amplio, agua caliente, Wi-Fi de fibra optica y desayuno energetico incluido.",
      maxAdults: 2,
      maxChildren: 1,
      maxGuests: 3,
      basePrice: 52,
      weekendPrice: 60,
      sizeSqm: 24,
      bedConfig: "2 Camas Twin (1.5 plazas)",
      viewType: "Vista al patio amazonico",
      policies: "Check-in desde las 14:00.",
      sortOrder: 4,
      amenities: ["wifi", "aire-acondicionado", "desayuno", "agua-caliente", "smart-tv", "parqueadero"],
      images: [
        { url: "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=80", alt: "Habitacion Doble Explorador", isPrimary: true },
      ],
      rooms: [
        { number: "104", floor: 1 },
        { number: "105", floor: 1 },
      ],
    },
  ];

  const roomTypeMap = new Map<string, string>();
  const roomNumberMap = new Map<string, string>();

  for (const rt of roomTypesSeed) {
    const createdRt = await prisma.roomType.upsert({
      where: { slug: rt.slug },
      update: {
        name: rt.name,
        shortDesc: rt.shortDesc,
        description: rt.description,
        basePrice: rt.basePrice,
        weekendPrice: rt.weekendPrice,
        maxAdults: rt.maxAdults,
        maxChildren: rt.maxChildren,
        maxGuests: rt.maxGuests,
      },
      create: {
        name: rt.name,
        slug: rt.slug,
        shortDesc: rt.shortDesc,
        description: rt.description,
        maxAdults: rt.maxAdults,
        maxChildren: rt.maxChildren,
        maxGuests: rt.maxGuests,
        basePrice: rt.basePrice,
        weekendPrice: rt.weekendPrice,
        sizeSqm: rt.sizeSqm,
        bedConfig: rt.bedConfig,
        viewType: rt.viewType,
        policies: rt.policies,
        sortOrder: rt.sortOrder,
      },
    });
    roomTypeMap.set(rt.slug, createdRt.id);

    // Amenities
    for (const amSlug of rt.amenities) {
      const amId = amenityMap.get(amSlug);
      if (amId) {
        await prisma.roomTypeAmenity.upsert({
          where: { roomTypeId_amenityId: { roomTypeId: createdRt.id, amenityId: amId } },
          update: {},
          create: { roomTypeId: createdRt.id, amenityId: amId },
        });
      }
    }

    // Images (ensure seeded once)
    const existingImgs = await prisma.roomImage.count({ where: { roomTypeId: createdRt.id } });
    if (existingImgs === 0) {
      for (let i = 0; i < rt.images.length; i++) {
        await prisma.roomImage.create({
          data: {
            roomTypeId: createdRt.id,
            url: rt.images[i].url,
            alt: rt.images[i].alt,
            isPrimary: rt.images[i].isPrimary,
            sortOrder: i,
          },
        });
      }
    }

    // Physical rooms
    for (const r of rt.rooms) {
      const rm = await prisma.room.upsert({
        where: { number: r.number },
        update: { roomTypeId: createdRt.id, floor: r.floor },
        create: {
          number: r.number,
          floor: r.floor,
          roomTypeId: createdRt.id,
          status: "AVAILABLE",
          cleaningStatus: "CLEAN",
        },
      });
      roomNumberMap.set(r.number, rm.id);
    }
  }

  // 7. Seasons & Ecuadorian Holidays
  const existingSeasons = await prisma.season.count();
  if (existingSeasons === 0) {
    await prisma.season.createMany({
      data: [
        {
          name: "Feriado de Navidad y Fin de Año",
          startDate: new Date("2026-12-20T00:00:00Z"),
          endDate: new Date("2027-01-04T23:59:59Z"),
          multiplier: 1.25,
          isHoliday: true,
          description: "Tarifa festiva de fin de año en Ecuador",
        },
        {
          name: "Carnaval Amazonico 2027",
          startDate: new Date("2027-02-06T00:00:00Z"),
          endDate: new Date("2027-02-10T23:59:59Z"),
          multiplier: 1.3,
          isHoliday: true,
          description: "Feriado nacional de Carnaval en Logroño",
        },
        {
          name: "Temporada Verde (Descuento Lluvias Suaves)",
          startDate: new Date("2026-04-01T00:00:00Z"),
          endDate: new Date("2026-06-30T23:59:59Z"),
          multiplier: 0.9,
          isHoliday: false,
          description: "Tarifa promocional temporada verde",
        },
      ],
    });
  }

  // 8. Promotions & Coupons
  const promoSuite = await prisma.promotion.upsert({
    where: { slug: "escapada-amazonica-20" },
    update: {},
    create: {
      title: "Escapada Amazonica en Logroño",
      slug: "escapada-amazonica-20",
      description: "Reserva 2 o mas noches en nuestra Suite Amazonica y disfruta 20% de descuento + te de guayusa de bienvenida.",
      badgeText: "-20% DTO",
      discountType: "PERCENTAGE",
      discountValue: 20,
      imageUrl: "https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&w=1000&q=80",
      startsAt: new Date(Date.now() - 86400000 * 3),
      endsAt: new Date(Date.now() + 86400000 * 25),
      roomTypeId: roomTypeMap.get("suite-amazonica-caballerito")!,
      minNights: 2,
      isFeatured: true,
      isActive: true,
    },
  });

  await prisma.promotion.upsert({
    where: { slug: "aventura-familiar-morona" },
    update: {},
    create: {
      title: "Aventura Familiar Morona Santiago",
      slug: "aventura-familiar-morona",
      description: "Descuento especial de $15 por noche en la Cabaña Familiar Rio Upano con tour sugerido a las cascadas.",
      badgeText: "$15 OFF",
      discountType: "FIXED",
      discountValue: 15,
      imageUrl: "https://images.unsplash.com/photo-1510798831971-661eb04b3739?auto=format&fit=crop&w=1000&q=80",
      startsAt: new Date(Date.now() - 86400000 * 2),
      endsAt: new Date(Date.now() + 86400000 * 18),
      roomTypeId: roomTypeMap.get("cabana-familiar-rio-upano")!,
      minNights: 2,
      isFeatured: true,
      isActive: true,
    },
  });

  await prisma.coupon.upsert({
    where: { code: "AMAZONIA10" },
    update: {},
    create: {
      code: "AMAZONIA10",
      description: "10% de descuento en tu reserva web",
      discountType: "PERCENTAGE",
      discountValue: 10,
      minAmount: 50,
      maxDiscount: 60,
      maxUses: 200,
      validFrom: new Date("2026-01-01T00:00:00Z"),
      validTo: new Date("2028-12-31T23:59:59Z"),
      isActive: true,
    },
  });

  await prisma.coupon.upsert({
    where: { code: "LOGRONO15" },
    update: {},
    create: {
      code: "LOGRONO15",
      description: "$15 USD de descuento directo en estadias desde $100",
      discountType: "FIXED",
      discountValue: 15,
      minAmount: 100,
      maxUses: 100,
      validFrom: new Date("2026-01-01T00:00:00Z"),
      validTo: new Date("2028-12-31T23:59:59Z"),
      isActive: true,
    },
  });

  // 9. Extra Services
  const extrasSeed = [
    {
      name: "Desayuno Amazonico Completo",
      slug: "desayuno-amazonico",
      description: "Tigrillo o bolon de verde, huevos al gusto, fruta tropical, cafe pasado de altura y guayusa caliente.",
      category: "BREAKFAST",
      price: 8,
      pricingUnit: "PER_PERSON",
    },
    {
      name: "Traslado Terminal / Aeropuerto Macas",
      slug: "transporte-macas-logrono",
      description: "Traslado privado ida o vuelta entre Macas (o terminal terrestre) y Hospedaje Caballerito.",
      category: "TRANSPORT",
      price: 25,
      pricingUnit: "PER_STAY",
    },
    {
      name: "Late Check-Out (hasta 16:00)",
      slug: "late-check-out",
      description: "Extiende tu descanso en Logroño hasta las 4:00 PM sujeto a disponibilidad.",
      category: "LATE_CHECKOUT",
      price: 20,
      pricingUnit: "PER_STAY",
    },
    {
      name: "Cama Adicional",
      slug: "cama-adicional",
      description: "Cama adicional comoda con lenceria completa por noche.",
      category: "EXTRA_BED",
      price: 15,
      pricingUnit: "PER_NIGHT",
    },
    {
      name: "Tour Guiado Cascadas y Cultura Shuar",
      slug: "tour-cascadas-shuar",
      description: "Excursion de medio dia por cascadas locales, miradores del rio Upano y centro cultural comunitario.",
      category: "TOUR",
      price: 35,
      pricingUnit: "PER_PERSON",
    },
    {
      name: "Cena Amazonica (Ayampaco de Tilapia)",
      slug: "cena-ayampaco",
      description: "Plato tradicional envuelto en hoja de bijao con yuca, ensalada fresca y bebida natural.",
      category: "RESTAURANT",
      price: 14,
      pricingUnit: "PER_PERSON",
    },
  ];

  for (const ex of extrasSeed) {
    await prisma.extraService.upsert({
      where: { slug: ex.slug },
      update: { price: ex.price, description: ex.description },
      create: ex,
    });
  }

  // 10. Guests & Sample Reservations
  const guestUserId = userMap.get("huesped@hospedajecaballerito.com")!;
  let mainGuest = await prisma.guest.findFirst({
    where: { email: "huesped@hospedajecaballerito.com" },
  });
  if (!mainGuest) {
    mainGuest = await prisma.guest.create({
      data: {
        userId: guestUserId,
        firstName: "Sofia",
        lastName: "Zambrano",
        email: "huesped@hospedajecaballerito.com",
        phone: "+593991234567",
        documentType: "CEDULA",
        documentNumber: "0104567890",
        nationality: "Ecuatoriana",
        city: "Cuenca",
        country: "Ecuador",
        preferences: "Almohadas firmes, habitacion tranquila con vista al jardin",
        loyaltyPoints: 320,
        loyaltyTier: "PLATA",
        totalStays: 2,
        totalSpent: 280,
        consentGiven: true,
        consentDate: new Date(),
      },
    });
  }

  let secondGuest = await prisma.guest.findFirst({
    where: { email: "juan.perez@ejemplo.ec" },
  });
  if (!secondGuest) {
    secondGuest = await prisma.guest.create({
      data: {
        firstName: "Juan Carlos",
        lastName: "Perez",
        email: "juan.perez@ejemplo.ec",
        phone: "+593987112233",
        documentType: "CEDULA",
        documentNumber: "1712345678",
        nationality: "Ecuatoriana",
        city: "Quito",
        country: "Ecuador",
        loyaltyPoints: 150,
        loyaltyTier: "BRONCE",
        totalStays: 1,
        totalSpent: 190,
        consentGiven: true,
        consentDate: new Date(),
      },
    });
  }

  // Seed 3 sample reservations if none exist
  const existingRes = await prisma.reservation.count();
  if (existingRes === 0) {
    const today = new Date();
    const dayMs = 86400000;

    // 1) Confirmed upcoming reservation
    const res1 = await prisma.reservation.create({
      data: {
        code: "HC-261208-AMZ1",
        guestId: mainGuest.id,
        userId: guestUserId,
        status: "CONFIRMED",
        source: "WEB",
        checkIn: new Date(today.getTime() + dayMs * 2),
        checkOut: new Date(today.getTime() + dayMs * 4),
        nights: 2,
        adults: 2,
        children: 0,
        subtotal: 190,
        extrasTotal: 16,
        discountAmount: 19,
        taxRate: 15,
        taxAmount: 28.05,
        totalAmount: 215.05,
        paidAmount: 64.52,
        depositPercent: 30,
        depositRequired: 64.52,
        specialRequests: "Llegaremos alrededor de las 15:30 desde Macas.",
        rooms: {
          create: {
            roomId: roomNumberMap.get("301")!,
            roomTypeId: roomTypeMap.get("suite-amazonica-caballerito")!,
            nightlyRate: 95,
            nights: 2,
            subtotal: 190,
          },
        },
        payments: {
          create: {
            provider: "PAYPHONE",
            method: "CARD",
            amount: 64.52,
            status: "COMPLETED",
            isDeposit: true,
            transactionId: "PP-DEMO-99881",
            approvedAt: new Date(),
          },
        },
      },
    });

    await prisma.invoice.create({
      data: {
        invoiceNumber: "001-001-000000001",
        reservationId: res1.id,
        guestId: mainGuest.id,
        customerName: "Sofia Zambrano",
        customerDocument: "0104567890",
        customerDocumentType: "CEDULA",
        customerEmail: mainGuest.email,
        subtotal: 187,
        taxRate: 15,
        taxAmount: 28.05,
        discountAmount: 19,
        totalAmount: 215.05,
        sriStatus: "READY",
      },
    });

    // 2) Active CHECKED_IN reservation today
    await prisma.room.update({
      where: { id: roomNumberMap.get("201")! },
      data: { status: "OCCUPIED" },
    });

    await prisma.reservation.create({
      data: {
        code: "HC-261208-UPN2",
        guestId: secondGuest.id,
        status: "CHECKED_IN",
        source: "RECEPTION",
        checkIn: new Date(today.getTime() - dayMs),
        checkOut: new Date(today.getTime() + dayMs * 2),
        nights: 3,
        adults: 3,
        children: 1,
        subtotal: 246,
        extrasTotal: 0,
        discountAmount: 0,
        taxRate: 15,
        taxAmount: 36.9,
        totalAmount: 282.9,
        paidAmount: 282.9,
        depositPercent: 30,
        depositRequired: 84.87,
        checkedInAt: new Date(today.getTime() - dayMs),
        rooms: {
          create: {
            roomId: roomNumberMap.get("201")!,
            roomTypeId: roomTypeMap.get("cabana-familiar-rio-upano")!,
            nightlyRate: 82,
            nights: 3,
            subtotal: 246,
          },
        },
        payments: {
          create: {
            provider: "HOTEL_CASH",
            method: "CASH",
            amount: 282.9,
            status: "COMPLETED",
            transactionId: "CASH-DEMO-002",
            approvedAt: new Date(),
          },
        },
      },
    });

    // 3) Pending bank transfer verification reservation
    await prisma.reservation.create({
      data: {
        code: "HC-261208-SLV3",
        guestId: mainGuest.id,
        userId: guestUserId,
        status: "PENDING",
        source: "WHATSAPP",
        checkIn: new Date(today.getTime() + dayMs * 6),
        checkOut: new Date(today.getTime() + dayMs * 8),
        nights: 2,
        adults: 2,
        children: 0,
        subtotal: 116,
        extrasTotal: 0,
        discountAmount: 0,
        taxRate: 15,
        taxAmount: 17.4,
        totalAmount: 133.4,
        paidAmount: 0,
        depositPercent: 30,
        depositRequired: 40.02,
        rooms: {
          create: {
            roomId: roomNumberMap.get("101")!,
            roomTypeId: roomTypeMap.get("habitacion-matrimonial-selva-viva")!,
            nightlyRate: 58,
            nights: 2,
            subtotal: 116,
          },
        },
        payments: {
          create: {
            provider: "BANK_TRANSFER",
            method: "TRANSFER",
            amount: 40.02,
            status: "UNDER_REVIEW",
            isDeposit: true,
            bankReference: "PICHINCHA-442190",
            proofUrl: "https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=800&q=80",
          },
        },
      },
    });
  }

  // 11. Housekeeping & Maintenance samples
  const existingTasks = await prisma.housekeepingTask.count();
  if (existingTasks === 0) {
    await prisma.housekeepingTask.createMany({
      data: [
        {
          roomId: roomNumberMap.get("201")!,
          assignedToId: userMap.get("limpieza@hospedajecaballerito.com"),
          taskType: "DAILY_CLEANING",
          priority: "NORMAL",
          status: "PENDING",
          notes: "Cambio de toallas y reposicion de agua purificada",
        },
        {
          roomId: roomNumberMap.get("104")!,
          assignedToId: userMap.get("limpieza@hospedajecaballerito.com"),
          taskType: "CHECKOUT_CLEANING",
          priority: "HIGH",
          status: "COMPLETED",
          notes: "Limpieza profunda lista e inspeccionada",
          completedAt: new Date(),
        },
      ],
    });
  }

  // 12. Reviews
  const existingReviews = await prisma.review.count();
  if (existingReviews === 0) {
    await prisma.review.createMany({
      data: [
        {
          authorName: "Valentina Cedeño",
          authorCity: "Guayaquil, Ecuador",
          roomTypeId: roomTypeMap.get("suite-amazonica-caballerito"),
          rating: 5,
          title: "Despertar con el sonido de la selva",
          comment:
            "Excelente atencion en Hospedaje Caballerito. La suite es impecable, el desayuno con ayampaco y cafe amazonico estuvo delicioso y nos ayudaron a coordinar el tour a las cascadas de Logroño.",
          status: "APPROVED",
          adminReply: "¡Muchas gracias Valentina! Que alegria saber que disfrutaste la magia de Logroño. Te esperamos pronto.",
          repliedAt: new Date(),
        },
        {
          authorName: "Roberto Paredes",
          authorCity: "Quito, Ecuador",
          roomTypeId: roomTypeMap.get("cabana-familiar-rio-upano"),
          rating: 5,
          title: "Perfecto para viajar en familia",
          comment:
            "Muy limpio, seguro y con parqueadero privado. La ubicacion en Logroño permite moverse rapido hacia Macas, Mendez y el rio Upano.",
          status: "APPROVED",
        },
        {
          authorName: "Elena & Marc Dupont",
          authorCity: "Lyon, Francia",
          roomTypeId: roomTypeMap.get("habitacion-matrimonial-selva-viva"),
          rating: 5,
          title: "Authentic Amazonian hospitality",
          comment:
            "Warm wooden architecture, spotless rooms, fast Wi-Fi and super helpful staff on WhatsApp. A hidden gem in Morona Santiago!",
          status: "APPROVED",
        },
      ],
    });
  }

  // 13. Blog Posts
  const blogSeed = [
    {
      title: "Que hacer en Logroño, Morona Santiago: Guia de cascadas y rios amazonicos",
      slug: "que-hacer-en-logrono-morona-santiago",
      excerpt: "Descubre los paisajes imperdibles del canton Logroño: senderos ecologicos, balnearios del rio Upano y cultura viva Shuar.",
      content:
        "Logroño es uno de los tesoros mejor guardados de Morona Santiago. Rodeado por la cordillera del Kutuku y bañado por las aguas del rio Upano y el rio Yaupi, este canton amazonico ofrece turismo de naturaleza autentico sin aglomeraciones.\n\nDesde Hospedaje Caballerito puedes planificar excursiones hacia miradores panoramicos, cavernas naturales, rutas de observacion de aves y encuentros culturales con comunidades locales. Recomendamos iniciar tus mañanas con un te energizante de guayusa y calzado comodo para senderismo.",
      coverImage: "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1200&q=80",
      category: "Turismo Amazonico",
      isPublished: true,
    },
    {
      title: "Gastronomia de Morona Santiago: Ayampaco, guayusa y cacao fino",
      slug: "gastronomia-morona-santiago-ayampaco-guayusa",
      excerpt: "Un recorrido por los sabores ancestrales de la Amazonia ecuatoriana que puedes disfrutar durante tu estadia.",
      content:
        "La cocina amazonica de Logroño destaca por sus ingredientes frescos envueltos en aromas de selva. El ayampaco —pescado o pollo sazonado con especias locales y cocido al carbon en hojas de bijao— es el plato emblematico.\n\nEn el restaurante de Hospedaje Caballerito preparamos desayunos y cenas con productos locales de productores de Morona Santiago, incluyendo chontaduro de temporada, yuca, platano verde y chocolate artesanal.",
      coverImage: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=1200&q=80",
      category: "Gastronomia",
      isPublished: true,
    },
    {
      title: "Consejos para viajar a la Amazonia Ecuatoriana todo el año",
      slug: "consejos-viajar-amazonia-ecuatoriana",
      excerpt: "Que empacar, mejor epoca para visitar Logroño y como disfrutar una estadia comoda y segura.",
      content:
        "El clima tropical humedo de Logroño mantiene temperaturas agradables entre 20 °C y 28 °C durante todo el año. Te recomendamos traer ropa ligera de secado rapido, poncho impermeable, repelente biodegradable, protector solar y traje de baño para disfrutar de las pozas y cascadas.\n\nNuestras habitaciones cuentan con aire acondicionado, agua caliente y Wi-Fi estable para que combines aventura y descanso.",
      coverImage: "https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=1200&q=80",
      category: "Guias de Viaje",
      isPublished: true,
    },
  ];

  for (const b of blogSeed) {
    await prisma.blogPost.upsert({
      where: { slug: b.slug },
      update: { title: b.title, excerpt: b.excerpt, content: b.content },
      create: b,
    });
  }

  // 14. FAQs
  const existingFaqs = await prisma.faq.count();
  if (existingFaqs === 0) {
    await prisma.faq.createMany({
      data: [
        {
          question: "¿Cuales son los horarios de Check-in y Check-out?",
          answer: "El Check-in es desde las 14:00 y el Check-out hasta las 12:00 (hora de Ecuador, America/Guayaquil). Ofrecemos Early Check-in y Late Check-out sujetos a disponibilidad.",
          category: "HORARIOS",
          sortOrder: 1,
        },
        {
          question: "¿Como llego a Hospedaje Caballerito en Logroño?",
          answer: "Estamos ubicados en la Av. 24 de Mayo y Calle Amazonas en Logroño, Morona Santiago, a unos 35 minutos al sur de Macas por la via Troncal Amazonica (E45). Tambien ofrecemos traslado privado bajo reserva.",
          category: "UBICACION",
          sortOrder: 2,
        },
        {
          question: "¿Que metodos de pago aceptan?",
          answer: "Aceptamos tarjetas de credito/debito (Stripe), PayPal, PayPhone (Ecuador), transferencia o deposito bancario (con carga de comprobante) y pago en efectivo o tarjeta al llegar segun modalidad de garantia.",
          category: "PAGOS",
          sortOrder: 3,
        },
        {
          question: "¿El precio incluye el IVA del 15% y desayuno?",
          answer: "Durante el proceso de reserva desglosamos claramente el subtotal, descuentos, IVA vigente (15% por defecto en Ecuador) y los extras elegidos. Todas nuestras tarifas estandar incluyen desayuno amazonico de cortesia.",
          category: "TARIFAS",
          sortOrder: 4,
        },
        {
          question: "¿Cual es la politica de cancelacion?",
          answer: "Puedes cancelar sin penalidad hasta 48 horas antes de tu fecha de llegada. Cancelaciones tardias aplican un cargo equivalente al anticipo configurado (30%).",
          category: "POLITICAS",
          sortOrder: 5,
        },
      ],
    });
  }

  // 15. Message Templates
  const templates = [
    {
      code: "BOOKING_CONFIRMED",
      name: "Confirmacion de Reserva",
      channel: "WHATSAPP",
      subject: "Reserva Confirmada - Hospedaje Caballerito",
      body: "Hola {{guestName}}, tu reserva {{code}} en Hospedaje Caballerito (Logroño, Morona Santiago) esta confirmada del {{checkIn}} al {{checkOut}}. Total: ${{total}}. ¡Te esperamos!",
      variables: "guestName,code,checkIn,checkOut,total",
    },
    {
      code: "PRE_ARRIVAL_REMINDER",
      name: "Recordatorio Previo a la Llegada",
      channel: "WHATSAPP",
      subject: "Tu estadia en Logroño comienza mañana",
      body: "Hola {{guestName}}, mañana te esperamos en Hospedaje Caballerito (Check-in {{checkInTime}}). Si necesitas traslado desde Macas o indicaciones, escribenos por aqui.",
      variables: "guestName,checkInTime",
    },
    {
      code: "PAYMENT_RECEIPT",
      name: "Comprobante de Pago Recibido",
      channel: "EMAIL",
      subject: "Comprobante de pago - Reserva {{code}}",
      body: "Estimado/a {{guestName}}, hemos registrado tu pago de ${{amount}} USD correspondiente a la reserva {{code}}. Puedes descargar tu comprobante en tu panel de huesped.",
      variables: "guestName,code,amount",
    },
    {
      code: "POST_STAY_SURVEY",
      name: "Encuesta Post-Estadia",
      channel: "WHATSAPP",
      subject: "¿Como estuvo tu estadia en Hospedaje Caballerito?",
      body: "Gracias por visitarnos en Logroño, {{guestName}}! Nos encantaria conocer tu opinion y calificacion sobre Hospedaje Caballerito.",
      variables: "guestName",
    },
  ];

  for (const t of templates) {
    await prisma.messageTemplate.upsert({
      where: { code: t.code },
      update: { body: t.body, subject: t.subject },
      create: t,
    });
  }

  // Ensure unused variable warning is avoided
  void promoSuite;

  console.log("✅ Seed completado con exito para Hospedaje Caballerito.");
}

main()
  .catch((e) => {
    console.error("❌ Error en seed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
