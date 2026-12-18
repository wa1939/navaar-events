/**
 * Navaar — synthetic programme dataset for the fixture renderer (DEV / TEST ONLY).
 *
 * Every person, venue, flight and room below is invented for screenshots and visual tests.
 * Names are deliberately generic with initials; no real attendee or host data exists here.
 * The shapes mirror supabase/migrations (tables in src/integrations/supabase/types.ts).
 */
export const NOW_ISO = '2027-09-10T10:40:00Z';

export const IDS = {
  guest: '10000000-0000-4000-8000-000000000001',
  admin: '20000000-0000-4000-8000-000000000001',
  peer2: '30000000-0000-4000-8000-000000000002',
  peer3: '30000000-0000-4000-8000-000000000003',
  peer4: '30000000-0000-4000-8000-000000000004',
  peer5: '30000000-0000-4000-8000-000000000005',
  peer6: '30000000-0000-4000-8000-000000000006',
};

type Item = Record<string, unknown>;
const item = (n: number, p: Item) => ({
  id: `40000000-0000-4000-8000-${String(n).padStart(12, '0')}`,
  created_at: NOW_ISO,
  updated_at: NOW_ISO,
  category: null,
  zone: null,
  desc_ar: null,
  desc_en: null,
  credit_eligible: null,
  is_editable: true,
  is_paid: false,
  group_only: false,
  end_time: null,
  registered_count: null,
  max_capacity: null,
  is_organizer_reserved: false,
  is_mandatory: false,
  is_active: true,
  dont_miss: false,
  sort_order: 0,
  ...p,
});

/** A community print festival, split across three studios. */
export const scheduleItems: Item[] = [
  item(1, {"day_num": 1, "time": "09:00", "end_time": "09:45", "tab": "program", "location": "Studio A", "zone": "A", "title_ar": "لقاء مع الصنّاع", "title_en": "Meet the makers", "agenda_class": "mandatory", "is_mandatory": true, "dont_miss": false, "category": "session"}),
  item(2, {"day_num": 1, "time": "11:00", "end_time": "12:30", "tab": "program", "location": "Studio B", "zone": "B", "title_ar": "اطبع مجلتك الأولى", "title_en": "Print your first zine", "agenda_class": "optional", "is_mandatory": false, "dont_miss": true, "category": "workshop", "max_capacity": 18, "registered_count": 0, "is_organizer_reserved": false}),
  item(3, {"day_num": 1, "time": "12:45", "end_time": "13:30", "tab": "venue", "location": "Studio A", "zone": "A", "title_ar": "طاولة اللقاء", "title_en": "The long table", "agenda_class": "optional", "is_mandatory": false, "dont_miss": false, "category": "session"}),
  item(4, {"day_num": 1, "time": "14:00", "end_time": "15:15", "tab": "venue", "location": "Studio C", "zone": "C", "title_ar": "الطباعة بالقوالب الخشبية", "title_en": "Woodblock lab", "agenda_class": "reserved", "is_mandatory": false, "dont_miss": true, "category": "workshop", "max_capacity": 20, "registered_count": 0, "is_organizer_reserved": true}),
  item(5, {"day_num": 1, "time": "15:30", "end_time": "16:30", "tab": "venue", "location": "Studio A", "zone": "A", "title_ar": "جولة بين الحروف", "title_en": "A walk through type", "agenda_class": "optional", "is_mandatory": false, "dont_miss": false, "category": "exhibition"}),
  item(6, {"day_num": 1, "time": "17:00", "end_time": "18:00", "tab": "venue", "location": "Studio B", "zone": "B", "title_ar": "تبادل الملصقات", "title_en": "Poster exchange", "agenda_class": "optional", "is_mandatory": false, "dont_miss": false, "category": "session"}),
  item(7, {"day_num": 2, "time": "09:00", "end_time": "10:00", "tab": "venue", "location": "Studio A", "zone": "A", "title_ar": "دفاتر مفتوحة", "title_en": "Open sketchbooks", "agenda_class": "optional", "is_mandatory": false, "dont_miss": true, "category": "session"}),
  item(8, {"day_num": 2, "time": "10:15", "end_time": "11:30", "tab": "program", "location": "Studio B", "zone": "B", "title_ar": "الطباعة الحريرية بلونين", "title_en": "Two-colour screen printing", "agenda_class": "optional", "is_mandatory": false, "dont_miss": false, "category": "workshop", "max_capacity": 18, "registered_count": 0, "is_organizer_reserved": false}),
  item(9, {"day_num": 2, "time": "12:30", "end_time": "13:15", "tab": "venue", "location": "Studio C", "zone": "C", "title_ar": "لقاء مع فناني التجليد", "title_en": "Meet the binders", "agenda_class": "optional", "is_mandatory": false, "dont_miss": false, "category": "session"}),
  item(10, {"day_num": 2, "time": "14:00", "end_time": "15:30", "tab": "tournaments", "location": "Studio B", "zone": "B", "title_ar": "تحدي تصميم الملصقات", "title_en": "Poster design challenge", "agenda_class": "optional", "is_mandatory": false, "dont_miss": true, "category": "session", "max_capacity": 20, "registered_count": 6, "is_organizer_reserved": false}),
  item(11, {"day_num": 2, "time": "16:00", "end_time": "17:00", "tab": "venue", "location": "Studio C", "zone": "C", "title_ar": "مختبر مزج الأحبار", "title_en": "Ink mixing lab", "agenda_class": "optional", "is_mandatory": false, "dont_miss": false, "category": "workshop", "max_capacity": 18, "registered_count": 0, "is_organizer_reserved": false}),
  item(12, {"day_num": 3, "time": "10:00", "end_time": "11:00", "tab": "program", "location": "Studio B", "zone": "B", "title_ar": "نشر الطبعات المحدودة", "title_en": "Publishing in small runs", "agenda_class": "optional", "is_mandatory": false, "dont_miss": false, "category": "session"}),
  item(13, {"day_num": 3, "time": "11:15", "end_time": "12:45", "tab": "venue", "location": "Studio A", "zone": "A", "title_ar": "اصنع كتابًا مطويًّا", "title_en": "Make a concertina book", "agenda_class": "optional", "is_mandatory": false, "dont_miss": false, "category": "workshop", "max_capacity": 20, "registered_count": 0, "is_organizer_reserved": false}),
  item(14, {"day_num": 3, "time": "14:00", "end_time": "15:00", "tab": "tournaments", "location": "Studio B", "zone": "B", "title_ar": "تحدي رسم الحروف", "title_en": "Lettering challenge", "agenda_class": "optional", "is_mandatory": false, "dont_miss": false, "category": "session", "max_capacity": 18, "registered_count": 0, "is_organizer_reserved": false}),
  item(15, {"day_num": 3, "time": "15:30", "end_time": "16:30", "tab": "venue", "location": "Studio C", "zone": "C", "title_ar": "المعرض الختامي", "title_en": "Closing exhibition", "agenda_class": "optional", "is_mandatory": false, "dont_miss": true, "category": "exhibition"}),
  item(16, {day_num:1, time:'14:00',end_time:'15:15',tab:'venue',location:'Studio D',zone:'D',title_ar:'طباعة الأقمشة',title_en:'Printing on fabric',agenda_class:'reserved',category:'workshop',max_capacity:2,is_organizer_reserved:true}),
  item(17, {day_num:2,time:'19:00',end_time:'20:00',tab:'venue',location:'Courtyard',zone:'A',title_ar:'عشاء المشاركين',title_en:'Dinner in the courtyard',agenda_class:'optional',category:'dinner'}),
];

const profileBase = {
  created_at: NOW_ISO,
  updated_at: NOW_ISO,
  avatar_url: null,
  email: '',
  flight_group: 'A',
  full_name_ar: null,
  full_name_en: null,
  invited_at: null,
  kunya: null,
  phone: null,
  room_zone: null,
  room_number: null,
  auth_provider: 'email',
  activated_at: NOW_ISO,
};

export const profiles: Item[] = [
  { ...profileBase, id: IDS.guest, email: 'guest@example.test', full_name_en: 'Lina A.', full_name_ar: 'لينا أ.', room_number: 'A-12', room_zone: 'A' },
  { ...profileBase, id: IDS.admin, email: 'organiser@example.test', full_name_en: 'Omar F.', full_name_ar: 'عمر ف.', room_number: '3301', room_zone: '3', flight_group: 'Staff' },
  { ...profileBase, id: IDS.peer2, email: 'p2@example.test', full_name_en: 'Sara K.', full_name_ar: 'سارة ك.', room_number: 'A-12', room_zone: 'A' },
  { ...profileBase, id: IDS.peer3, email: 'p3@example.test', full_name_en: 'Daniel M.', full_name_ar: 'دانيال م.', room_number: 'A-08', room_zone: 'A', flight_group: 'B' },
  { ...profileBase, id: IDS.peer4, email: 'p4@example.test', full_name_en: 'Huda R.', full_name_ar: 'هدى ر.', room_number: '4315', room_zone: 'A', flight_group: 'B' },
  { ...profileBase, id: IDS.peer5, email: 'p5@example.test', full_name_en: 'Yousef S.', full_name_ar: 'يوسف س.', room_number: null, room_zone: null, flight_group: 'C', activated_at: null },
  { ...profileBase, id: IDS.peer6, email: 'p6@example.test', full_name_en: 'Mona T.', full_name_ar: 'منى ت.', room_number: null, room_zone: null, flight_group: 'C', activated_at: null },
];

export const rooms: Item[] = [
  { id: '50000000-0000-4000-8000-000000000001', created_at: NOW_ISO, zone: 'A', room_number: 'A-12', space_type: 'Work table', location: 'East', side: 'Row A', is_assigned: true, is_blocked: false, assigned_to: IDS.guest, assigned_at: NOW_ISO, block_reason: null },
  { id: '50000000-0000-4000-8000-000000000002', created_at: NOW_ISO, zone: 'A', room_number: 'A-08', space_type: 'Work table', location: 'West', side: 'Row B', is_assigned: true, is_blocked: false, assigned_to: IDS.peer3, assigned_at: NOW_ISO, block_reason: null },
  { id: '50000000-0000-4000-8000-000000000003', created_at: NOW_ISO, zone: 'A', room_number: 'B-02', space_type: 'Print bench', location: 'East', side: null, is_assigned: false, is_blocked: false, assigned_to: null, assigned_at: null, block_reason: null },
  { id: '50000000-0000-4000-8000-000000000004', created_at: NOW_ISO, zone: 'A', room_number: 'C-01', space_type: 'Equipment store', location: 'West', side: 'Row A', is_assigned: false, is_blocked: true, assigned_to: null, assigned_at: null, block_reason: 'AV equipment storage' },
];

export const flightTickets: Item[] = [
  { id: '60000000-0000-4000-8000-000000000001', created_at: NOW_ISO, updated_at: NOW_ISO, user_id: IDS.guest, direction: 'outbound', flight_date: '2027-09-10', flight_time: '08:30', origin: 'Central Station', destination: 'Arts House', file_name: 'e-ticket-outbound.pdf', storage_path: 'fixtures/e-ticket-outbound.pdf', matched_name: 'Lina A.', uploaded_by: IDS.admin },
  { id: '60000000-0000-4000-8000-000000000002', created_at: NOW_ISO, updated_at: NOW_ISO, user_id: IDS.guest, direction: 'return', flight_date: '2027-09-12', flight_time: '16:45', origin: 'Arts House', destination: 'Central Station', file_name: 'e-ticket-return.pdf', storage_path: 'fixtures/e-ticket-return.pdf', matched_name: 'Lina A.', uploaded_by: IDS.admin },
];

export const notifications: Item[] = [
  {id:'70000000-0000-4000-8000-000000000001', created_at:'2027-09-10T10:12:00Z', type:'alert',priority:'high',title_en:'Zine lab moved to Studio B',title_ar:'ورشة المجلات في استوديو ب',body_ar:'تبدأ الورشة الساعة 11:00. ستجد الأدوات على طاولتك.',body_en:'Doors open at 10:45. Your kit is on the table.',sent_by:IDS.admin},
  {id:'70000000-0000-4000-8000-000000000002', created_at:'2027-09-10T09:40:00Z',type:'update',priority:'normal',title_en:'Bring a print to swap',title_ar:'أحضر نسخة للمبادلة',body_en:'The poster exchange opens at 17:00 in Studio B.',body_ar:'يبدأ تبادل الملصقات في استوديو ب الساعة 17:00.',sent_by:IDS.admin},
  {id:'70000000-0000-4000-8000-000000000004', created_at:'2027-09-09T19:00:00Z',type:'info',priority:'normal',title_en:'Welcome to Paper & Ink',title_ar:'أهلًا بك في ورق وحبر',body_ar:'اختر ما يهمك من البرنامج وأضفه إلى خطتك.',body_en:'Open Explore and add a few sessions to your plan.',sent_by:IDS.admin},
];

export const notificationReads: Item[] = [
  { id: '71000000-0000-4000-8000-000000000001', user_id: IDS.guest, notification_id: '70000000-0000-4000-8000-000000000004', created_at: NOW_ISO },
];

export const guestActivityStatus: Item[] = [
  { id: '80000000-0000-4000-8000-000000000001', user_id: IDS.guest, schedule_item_id: scheduleItems[0].id, status: 'going', updated_at: NOW_ISO },
  { id: '80000000-0000-4000-8000-000000000002', user_id: IDS.guest, schedule_item_id: scheduleItems[1].id, status: 'going', updated_at: NOW_ISO },
  { id: '80000000-0000-4000-8000-000000000003', user_id: IDS.guest, schedule_item_id: scheduleItems[3].id, status: 'going', updated_at: NOW_ISO },
  { id: '80000000-0000-4000-8000-000000000004', user_id: IDS.guest, schedule_item_id: scheduleItems[4].id, status: 'interested', updated_at: NOW_ISO },
  ...[IDS.peer2, IDS.peer3, IDS.peer4, IDS.peer5, IDS.peer6].map((uid, i) => ({ id: `81000000-0000-4000-8000-${String(i + 1).padStart(12, '0')}`, user_id: uid, schedule_item_id: scheduleItems[3].id, status: i === 4 ? 'resting' : 'going', updated_at: NOW_ISO })),
];

export const tournamentRegistrations: Item[] = [
  ...[IDS.peer2, IDS.peer3, IDS.peer4].map((user_id, i) => ({ id:`92000000-0000-4000-8000-00000000000${i+1}`, schedule_item_id:scheduleItems[15].id, user_id, registered_at:`2027-09-10T08:0${i}:00Z` })),
  { id: '90000000-0000-4000-8000-000000000001', schedule_item_id: scheduleItems[9].id, user_id: IDS.guest, registered_at: NOW_ISO },
  ...[IDS.peer2, IDS.peer3, IDS.peer4, IDS.peer5, IDS.peer6].map((uid, i) => ({ id: `91000000-0000-4000-8000-${String(i + 1).padStart(12, '0')}`, schedule_item_id: scheduleItems[9].id, user_id: uid, registered_at: NOW_ISO })),
];

export const restaurants: Item[] = [
  ['Courtyard Café', 'مقهى الفناء', 'Coffee & bakes', 'قهوة ومخبوزات', 'A'],
  ['The Bindery', 'دار التجليد', 'Seasonal plates', 'أطباق موسمية', 'B'],
  ['Gallery Counter', 'ركن المعرض', 'Snacks', 'وجبات خفيفة', 'C'],
].map(([name_en,name_ar,cuisine_en,cuisine_ar,zone],i)=>({id:`a0000000-0000-4000-8000-00000000000${i+1}`,name_en,name_ar,cuisine_ar,cuisine_en,zone,slug:'kitchen-'+i,capacity:30,nightly_quota:18,sort_order:i,requires_booking:i<2,is_exclusive:false,is_active:true,price_range:null,highlights_en:null,highlights_ar:null,menu_url:null}));

export const restaurantReservations: Item[] = [
  { id: 'b0000000-0000-4000-8000-000000000001', created_at: NOW_ISO, updated_at: NOW_ISO, user_id: IDS.guest, restaurant_id: restaurants[0].id, day_num: 2, meal: 'dinner' },
  ...[IDS.peer2, IDS.peer3, IDS.peer4].map((uid, i) => ({ id: `b1000000-0000-4000-8000-${String(i + 1).padStart(12, '0')}`, created_at: NOW_ISO, updated_at: NOW_ISO, user_id: uid, restaurant_id: restaurants[i % 2].id, day_num: 2, meal: 'dinner' })),
];

export const supportContacts: Item[] = [{id:'c0000000-0000-4000-8000-000000000001',name_en:'Festival desk',name_ar:'مكتب الاستقبال',email:'desk@example.test',role_en:'Questions and accessibility',role_ar:'الاستفسارات وخدمات الوصول',phone:null,teams:false,sort_order:1,is_active:true}];
export const eventSettings: Item[] = [{id:1,name_ar:'ورق وحبر',name_en:'Paper & Ink', start_date:'2027-09-10',days:3,timezone:'UTC',rating_opens_at:'2027-09-12T16:00:00Z',venue_name_ar:'بيت الفنون',venue_name_en:'Arts House',weather_label:null,weather_lat:null,weather_lon:null,updated_at:NOW_ISO}];

export const tables: Record<string, Item[]> = {
  profiles,
  profiles_public: profiles.filter((p) => p.id !== IDS.admin).map((p) => ({ id: p.id, full_name_en: p.full_name_en, full_name_ar: p.full_name_ar, avatar_url: null, flight_group: p.flight_group, room_zone: p.room_zone })),
  room_inventory: rooms,
  flight_tickets: flightTickets,
  notifications,
  notification_reads: notificationReads,
  schedule_items: scheduleItems,
  guest_activity_status: guestActivityStatus,
  tournament_registrations: tournamentRegistrations,
  restaurants,
  restaurant_reservations: restaurantReservations,
  support_contacts: supportContacts,
  event_settings: eventSettings,
  ratings: [],
  attendance_log: [],
  tournament_participants: [],
  tournament_teams: [],
  tournament_matches: [],
  tournament_results: [],
  tournaments: [9, 13].map((index, i) => ({
    id: `f1000000-0000-4000-8000-00000000000${i + 1}`,
    created_at: NOW_ISO, schedule_item_id: scheduleItems[index].id,
    format: i === 0 ? 'team' : 'solo', status: 'upcoming',
    team_size: i === 0 ? 2 : null, max_teams: i === 0 ? 8 : null,
    allow_free_agent: i === 0, registration_open: true, registration_deadline: null,
  })),
  dress_code: [{id:'d0000000-0000-4000-8000-000000000001',is_enabled:true,text_ar:'أحضر مريلة لورش الطباعة.',text_en:'Bring an apron to the printing labs.',applies_to_categories:['program'],applies_to_days:[1,2,3]}],
  group_hours: [{id:'d0000000-0000-4000-8000-000000000002',is_active:true,name_ar:'وقت هادئ في المعرض',name_en:'Quiet gallery hour',time_ar:'09:00 – 10:00',time_en:'09:00 – 10:00',icon:'clock',sort_order:1}],
  event_photos: [],
  user_roles: [],
};
