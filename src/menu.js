const all = ['admin', 'accountant', 'teacher']
const item = (group, path, label, icon, roles) => ({ group, path, label, icon, roles })
export const MENU = [
  item('', '', 'ড্যাশবোর্ড', 'home', all),
  item('শিক্ষার্থী ও ক্লাস', 'students', 'শিক্ষার্থী', 'users', ['admin']),
  item('শিক্ষার্থী ও ক্লাস', 'admissions', 'ভর্তি আবেদন', 'inbox', ['admin']),
  item('শিক্ষার্থী ও ক্লাস', 'programs', 'ভর্তি তথ্য ও ফি', 'book', ['admin']),
  item('শিক্ষার্থী ও ক্লাস', 'attendance', 'হাজিরা', 'check', ['admin', 'teacher']),
  item('শিক্ষার্থী ও ক্লাস', 'results', 'পরীক্ষা ও রেজাল্ট', 'award', ['admin', 'teacher']),
  item('শিক্ষার্থী ও ক্লাস', 'routine', 'রুটিন', 'calendar', ['admin', 'teacher']),
  item('শিক্ষার্থী ও ক্লাস', 'academic', 'পড়াশোনা ও হোমওয়ার্ক', 'book', ['admin', 'teacher']),
  item('হিসাব', 'fees', 'ফি আদায়', 'wallet', ['admin', 'accountant']),
  item('হিসাব', 'accounts', 'আয়-ব্যয়', 'chart', ['admin', 'accountant']),
  item('হিসাব', 'payroll', 'পে-রোল', 'card', ['admin', 'accountant']),
  item('হিসাব', 'reports', 'রিপোর্ট', 'chart', ['admin', 'accountant']),
  item('প্রতিষ্ঠান', 'teachers', 'শিক্ষক', 'user', ['admin']),
  item('প্রতিষ্ঠান', 'staff', 'স্টাফ', 'user', ['admin']),
  item('প্রতিষ্ঠান', 'inventory', 'ইনভেন্টরি', 'box', ['admin']),
  item('প্রতিষ্ঠান', 'transport', 'পরিবহন', 'bus', ['admin']),
  item('যোগাযোগ ও সিস্টেম', 'messaging', 'SMS ও ইমেইল', 'mail', ['admin']),
  item('যোগাযোগ ও সিস্টেম', 'website', 'ওয়েবসাইট', 'globe', ['admin']),
  item('যোগাযোগ ও সিস্টেম', 'users', 'ইউজার ও রোল', 'shield', ['admin']),
  item('যোগাযোগ ও সিস্টেম', 'settings', 'সেটিংস', 'gear', ['admin']),
]
