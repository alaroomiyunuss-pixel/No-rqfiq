import React, { useState, useEffect } from 'react';
import { 
  MapPin, Calendar, Clock, User, ShieldCheck, Search, Menu, X, 
  Phone, MessageCircle, LogOut, PlusCircle, CreditCard, Star, 
  Bus, Car, Settings, LayoutDashboard, Home, CheckCircle, 
  AlertCircle, Navigation, Send, Trash2, Edit, Mail 
} from './components/Icons';
import { Button, Input, Card, Modal } from './components/UIComponents';
import { User as UserType, Trip, UserRole } from './types';
import { getGeminiTravelAdvice } from './services/geminiService';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';

// --- INITIAL MOCK DATA ---
const INITIAL_TRIPS: Trip[] = [
  {
    id: 't1',
    driverId: 'd1', // Matches currentUser ID for driver demo
    driverName: 'محمد العتيبي', // Updated to match the default driver login name
    driverRating: 4.8,
    vehicleType: 'CAR',
    origin: 'الرياض',
    destination: 'صنعاء',
    date: '2023-11-25',
    time: '06:00',
    price: 350,
    availableSeats: 2,
    totalSeats: 4,
    stops: ['الخرج', 'وادي الدواسر', 'منفذ الوديعة'],
    luggagePolicy: 'حقيبة متوسطة لكل راكب',
    meetingPoint: 'محطة النقل الجماعي - العزيزية',
    status: 'SCHEDULED'
  },
  {
    id: 't2',
    driverId: 'd2',
    driverName: 'مؤسسة النور للنقل',
    driverRating: 4.5,
    vehicleType: 'BUS',
    origin: 'جدة',
    destination: 'تعز',
    date: '2023-11-26',
    time: '08:00',
    price: 200,
    availableSeats: 15,
    totalSeats: 45,
    stops: ['مكة', 'الطائف', 'أبها', 'نجران'],
    luggagePolicy: 'حقيبتين كبيرتين (50 كجم كحد أقصى)',
    meetingPoint: 'ميدان البلد',
    status: 'SCHEDULED'
  },
  {
    id: 't3',
    driverId: 'd3',
    driverName: 'سعيد اليمني',
    driverRating: 4.9,
    vehicleType: 'CAR',
    origin: 'نجران',
    destination: 'صعدة',
    date: '2023-11-25',
    time: '14:00',
    price: 150,
    availableSeats: 1,
    totalSeats: 4,
    stops: ['منفذ الخضراء'],
    luggagePolicy: 'حقيبة صغيرة',
    meetingPoint: 'فندق نجران بلازا',
    status: 'SCHEDULED'
  }
];

const ADMIN_STATS = [
  { name: 'السبت', trips: 45, revenue: 12000 },
  { name: 'الأحد', trips: 52, revenue: 15500 },
  { name: 'الاثنين', trips: 38, revenue: 9800 },
  { name: 'الثلاثاء', trips: 65, revenue: 18000 },
  { name: 'الأربعاء', trips: 48, revenue: 13000 },
  { name: 'الخميس', trips: 70, revenue: 21000 },
  { name: 'الجمعة', trips: 85, revenue: 25000 },
];

// --- APP COMPONENT ---

export default function App() {
  const [view, setView] = useState<'HOME' | 'SEARCH' | 'LOGIN' | 'REGISTER' | 'DASHBOARD' | 'BOOKING' | 'STATIC_PAGE'>('HOME');
  const [currentUser, setCurrentUser] = useState<UserType | null>(null);
  const [trips, setTrips] = useState<Trip[]>(INITIAL_TRIPS);
  const [searchFilters, setSearchFilters] = useState({ origin: '', destination: '', date: '', vehicle: '' });
  const [selectedTrip, setSelectedTrip] = useState<Trip | null>(null);
  const [staticPageContent, setStaticPageContent] = useState<{title: string, content: React.ReactNode} | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  
  // Trip Management State
  const [isTripModalOpen, setIsTripModalOpen] = useState(false);
  const [editingTrip, setEditingTrip] = useState<Trip | null>(null);
  const [tripFormData, setTripFormData] = useState<Partial<Trip>>({});

  // --- HANDLERS ---
  
  const handleLogin = (role: UserRole) => {
    // Simulating login with ID 'd1' for driver to match mock data
    const mockUser: UserType = {
      id: role === 'DRIVER' ? 'd1' : 'u1',
      name: role === 'DRIVER' ? 'محمد العتيبي' : 'عبدالله علي',
      email: 'user@rafeeq.com',
      phone: '+966500000000',
      role: role,
      verified: true
    };
    if (role === 'ADMIN') {
        mockUser.name = "مدير النظام";
    }
    setCurrentUser(mockUser);
    setView('DASHBOARD');
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setView('HOME');
  };

  const handleSearch = () => {
    setView('SEARCH');
  };

  const openStaticPage = (title: string, content: React.ReactNode) => {
    setStaticPageContent({ title, content });
    setView('STATIC_PAGE');
    setMobileMenuOpen(false);
  };

  // --- TRIP MANAGEMENT HANDLERS ---

  const handleOpenAddTrip = () => {
    setEditingTrip(null);
    setTripFormData({
      vehicleType: 'CAR',
      origin: '',
      destination: '',
      date: '',
      time: '',
      price: 0,
      totalSeats: 4,
      availableSeats: 4,
      stops: [],
      luggagePolicy: '',
      meetingPoint: '',
      status: 'SCHEDULED'
    });
    setIsTripModalOpen(true);
  };

  const handleOpenEditTrip = (trip: Trip) => {
    // Check 24h rule
    const tripDate = new Date(`${trip.date}T${trip.time}`);
    const now = new Date();
    const diffInHours = (tripDate.getTime() - now.getTime()) / (1000 * 60 * 60);

    if (diffInHours < 24) {
      alert("لا يمكن تعديل الرحلة قبل أقل من 24 ساعة من موعد الانطلاق.");
      return;
    }

    setEditingTrip(trip);
    setTripFormData({ ...trip });
    setIsTripModalOpen(true);
  };

  const handleDeleteTrip = (tripId: string) => {
    if (window.confirm("هل أنت متأكد من حذف هذه الرحلة؟")) {
      setTrips(trips.filter(t => t.id !== tripId));
    }
  };

  const handleSaveTrip = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (editingTrip) {
      // Update existing
      setTrips(trips.map(t => t.id === editingTrip.id ? { ...t, ...tripFormData } as Trip : t));
    } else {
      // Create new
      const newTrip: Trip = {
        ...tripFormData as Trip,
        id: Math.random().toString(36).substr(2, 9),
        driverId: currentUser?.id || 'd1',
        driverName: currentUser?.name || 'سائق',
        driverRating: 5.0, // New drivers start high or 0
        status: 'SCHEDULED',
        // Ensure stops is array
        stops: Array.isArray(tripFormData.stops) ? tripFormData.stops : (tripFormData.stops as unknown as string).split(',').map((s: string) => s.trim())
      };
      setTrips([...trips, newTrip]);
    }
    setIsTripModalOpen(false);
  };

  // --- SUB-COMPONENTS ---

  const Navbar = () => (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center cursor-pointer" onClick={() => setView('HOME')}>
            <div className="flex items-center gap-2">
              <div className="bg-primary-600 rounded-lg p-2">
                <Navigation className="w-6 h-6 text-white" />
              </div>
              <span className="text-2xl font-black text-primary-800 tracking-tight">رفيق</span>
            </div>
          </div>
          
          {/* Desktop Menu */}
          <div className="hidden md:flex items-center space-x-reverse space-x-6">
            <button onClick={() => setView('HOME')} className={`text-gray-600 hover:text-primary-600 font-medium ${view === 'HOME' ? 'text-primary-600' : ''}`}>الرئيسية</button>
            <button onClick={() => setView('SEARCH')} className={`text-gray-600 hover:text-primary-600 font-medium ${view === 'SEARCH' ? 'text-primary-600' : ''}`}>ابحث عن رحلة</button>
            <button onClick={() => openStaticPage('من نحن', <AboutContent />)} className="text-gray-600 hover:text-primary-600 font-medium">من نحن</button>
            
            {currentUser ? (
               <div className="flex items-center gap-4 mr-4">
                 <span className="text-sm font-bold text-gray-800">مرحباً، {currentUser.name}</span>
                 <Button onClick={() => setView('DASHBOARD')} variant="outline" size="sm" className="py-1">لوحة التحكم</Button>
                 <button onClick={handleLogout} className="text-red-500 hover:text-red-700">
                   <LogOut className="w-5 h-5" />
                 </button>
               </div>
            ) : (
              <div className="flex items-center gap-3 mr-4">
                <Button variant="outline" onClick={() => setView('LOGIN')}>تسجيل الدخول</Button>
                <Button onClick={() => setView('REGISTER')}>حساب جديد</Button>
              </div>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="flex items-center md:hidden">
            <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="text-gray-600">
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>
      
      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-white border-t border-gray-100 p-4 space-y-4">
           <button onClick={() => { setView('HOME'); setMobileMenuOpen(false); }} className="block w-full text-right text-gray-700 font-medium">الرئيسية</button>
           <button onClick={() => { setView('SEARCH'); setMobileMenuOpen(false); }} className="block w-full text-right text-gray-700 font-medium">البحث عن رحلات</button>
           {currentUser ? (
             <>
               <button onClick={() => { setView('DASHBOARD'); setMobileMenuOpen(false); }} className="block w-full text-right text-primary-600 font-bold">لوحة التحكم</button>
               <button onClick={handleLogout} className="block w-full text-right text-red-600">تسجيل الخروج</button>
             </>
           ) : (
             <div className="flex flex-col gap-2 pt-2 border-t">
               <Button variant="outline" onClick={() => { setView('LOGIN'); setMobileMenuOpen(false); }} className="w-full">دخول</Button>
               <Button onClick={() => { setView('REGISTER'); setMobileMenuOpen(false); }} className="w-full">تسجيل جديد</Button>
             </div>
           )}
        </div>
      )}
    </nav>
  );

  const Hero = () => (
    <div className="relative bg-gradient-to-br from-primary-900 to-primary-700 overflow-hidden">
      <div className="absolute inset-0 opacity-10 pattern-dots"></div>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28 relative z-10">
        <div className="text-center lg:text-right lg:w-1/2">
          <h1 className="text-4xl lg:text-6xl font-black text-white leading-tight mb-6">
            رفيق... <br/>
            <span className="text-primary-200">دربك في السفر البري</span>
          </h1>
          <p className="text-lg text-primary-50 mb-8 max-w-lg mx-auto lg:mx-0 leading-relaxed">
            سافر بأمان وراحة وسرعة بين السعودية واليمن. تطبيق رفيق يجمع لك أفضل السائقين وشركات النقل الموثقة لرحلة خالية من المتاعب.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
            <Button className="text-lg px-8 py-3 shadow-lg shadow-primary-900/50" onClick={() => setView('SEARCH')}>
              ابحث عن رحلة
            </Button>
            <Button variant="outline" className="text-lg px-8 py-3 border-white text-white hover:bg-white/10" onClick={() => setView('REGISTER')}>
              سجل كسائق
            </Button>
          </div>
        </div>
        
        {/* Abstract Map/Car Illustration Placeholder */}
        <div className="hidden lg:block absolute left-0 top-1/2 transform -translate-y-1/2 w-1/2 h-full pointer-events-none">
           <div className="relative w-full h-full flex items-center justify-center">
              <div className="w-96 h-96 bg-primary-500 rounded-full opacity-20 blur-3xl absolute animate-pulse"></div>
              <div className="w-72 h-72 bg-emerald-400 rounded-full opacity-20 blur-2xl absolute top-20 left-20"></div>
              <img 
                src="https://picsum.photos/600/400?grayscale&blur=2" 
                alt="Travel" 
                className="relative rounded-2xl shadow-2xl border-4 border-white/20 transform -rotate-3 hover:rotate-0 transition-transform duration-500 object-cover w-[500px]"
              />
              <div className="absolute -bottom-10 right-20 bg-white p-4 rounded-xl shadow-xl flex items-center gap-3 animate-bounce">
                <div className="bg-green-100 p-2 rounded-full"><ShieldCheck className="text-green-600" /></div>
                <div>
                  <p className="text-xs text-gray-500">سائقين موثقين</p>
                  <p className="font-bold text-gray-800">100% أمان</p>
                </div>
              </div>
           </div>
        </div>
      </div>
    </div>
  );

  const SearchBar = () => (
    <div className="bg-white rounded-2xl shadow-xl -mt-10 mx-4 md:mx-auto max-w-5xl relative z-20 p-6 border border-gray-100">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
        <Input 
          label="من (المدينة)" 
          placeholder="الرياض، جدة..." 
          value={searchFilters.origin}
          onChange={(e) => setSearchFilters({...searchFilters, origin: e.target.value})}
        />
        <Input 
          label="إلى (المدينة)" 
          placeholder="صنعاء، عدن..." 
          value={searchFilters.destination}
          onChange={(e) => setSearchFilters({...searchFilters, destination: e.target.value})}
        />
        <Input 
          type="date" 
          label="تاريخ السفر" 
          value={searchFilters.date}
          onChange={(e) => setSearchFilters({...searchFilters, date: e.target.value})}
        />
        <Button className="h-[42px] w-full" onClick={handleSearch}>
          <Search className="w-5 h-5 ml-2" />
          بحث
        </Button>
      </div>
    </div>
  );

  const Features = () => (
    <section className="py-16 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 text-center">
        <h2 className="text-3xl font-bold text-gray-900 mb-12">لماذا تختار رفيق؟</h2>
        <div className="grid md:grid-cols-3 gap-8">
          <FeatureCard 
            icon={<ShieldCheck className="w-10 h-10 text-primary-600" />}
            title="رحلات آمنة وموثقة"
            desc="جميع السائقين وشركات النقل تم التحقق من هويتهم ووثائقهم رسمياً."
          />
          <FeatureCard 
            icon={<Clock className="w-10 h-10 text-primary-600" />}
            title="حجز فوري وسهل"
            desc="احجز مقعدك خلال ثوانٍ وتواصل مباشرة مع السائق عبر التطبيق."
          />
          <FeatureCard 
            icon={<Phone className="w-10 h-10 text-primary-600" />}
            title="دعم فني متواصل"
            desc="فريق دعم متواجد على مدار الساعة في اليمن والسعودية لخدمتكم."
          />
        </div>
      </div>
    </section>
  );
  
  const ContactSection = () => (
    <section className="py-16 bg-white border-t border-gray-100">
      <div className="max-w-7xl mx-auto px-4 text-center">
        <h2 className="text-3xl font-bold text-gray-900 mb-4">مركز المساعدة والتواصل</h2>
        <p className="text-gray-600 mb-10 max-w-2xl mx-auto">فريق خدمة العملاء جاهز للرد على استفساراتكم ومساعدتكم على مدار الساعة</p>
        
        <div className="grid md:grid-cols-3 gap-6 max-w-4xl mx-auto">
          <a href="#" className="flex flex-col items-center p-6 bg-green-50 rounded-xl hover:bg-green-100 transition-colors cursor-pointer group">
            <div className="bg-green-100 p-4 rounded-full mb-4 group-hover:bg-white transition-colors">
              <MessageCircle className="w-8 h-8 text-green-600" />
            </div>
            <h3 className="font-bold text-lg mb-1">واتساب فوري</h3>
            <p className="text-sm text-gray-500">تواصل مباشر وسريع</p>
          </a>
          
          <a href="tel:+966500000000" className="flex flex-col items-center p-6 bg-blue-50 rounded-xl hover:bg-blue-100 transition-colors cursor-pointer group">
            <div className="bg-blue-100 p-4 rounded-full mb-4 group-hover:bg-white transition-colors">
              <Phone className="w-8 h-8 text-blue-600" />
            </div>
            <h3 className="font-bold text-lg mb-1">اتصال هاتفي</h3>
            <p className="text-sm text-gray-500" dir="ltr">+966 50 000 0000</p>
          </a>
          
          <a href="mailto:support@rafeeq.com" className="flex flex-col items-center p-6 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors cursor-pointer group">
            <div className="bg-gray-200 p-4 rounded-full mb-4 group-hover:bg-white transition-colors">
              <Mail className="w-8 h-8 text-gray-600" />
            </div>
            <h3 className="font-bold text-lg mb-1">البريد الإلكتروني</h3>
            <p className="text-sm text-gray-500">للاستفسارات الرسمية والشكاوى</p>
          </a>
        </div>
      </div>
    </section>
  );

  const FeatureCard = ({ icon, title, desc }: { icon: React.ReactNode, title: string, desc: string }) => (
    <div className="bg-white p-8 rounded-xl shadow-sm hover:shadow-md transition-shadow">
      <div className="bg-primary-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
        {icon}
      </div>
      <h3 className="text-xl font-bold mb-3">{title}</h3>
      <p className="text-gray-600 leading-relaxed">{desc}</p>
    </div>
  );

  // --- VIEWS ---

  const LoginView = () => (
    <div className="min-h-[80vh] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <Card className="max-w-md w-full p-8 space-y-8">
        <div className="text-center">
          <h2 className="text-3xl font-extrabold text-gray-900">تسجيل الدخول</h2>
          <p className="mt-2 text-sm text-gray-600">اختر نوع الحساب للمتابعة</p>
        </div>
        <div className="space-y-4">
          <Button onClick={() => handleLogin('TRAVELER')} variant="outline" className="w-full justify-between group">
            <span>مسافر</span>
            <User className="w-5 h-5 text-gray-400 group-hover:text-primary-600" />
          </Button>
          <Button onClick={() => handleLogin('DRIVER')} variant="outline" className="w-full justify-between group">
            <span>سائق</span>
            <Car className="w-5 h-5 text-gray-400 group-hover:text-primary-600" />
          </Button>
          <Button onClick={() => handleLogin('COMPANY')} variant="outline" className="w-full justify-between group">
            <span>شركة نقل</span>
            <Bus className="w-5 h-5 text-gray-400 group-hover:text-primary-600" />
          </Button>
           <Button onClick={() => handleLogin('ADMIN')} variant="outline" className="w-full justify-between group">
            <span>مدير النظام</span>
            <Settings className="w-5 h-5 text-gray-400 group-hover:text-primary-600" />
          </Button>
        </div>
        <div className="text-center text-sm">
          <span className="text-gray-500">ليس لديك حساب؟ </span>
          <button onClick={() => setView('REGISTER')} className="font-medium text-primary-600 hover:text-primary-500">إنشاء حساب جديد</button>
        </div>
      </Card>
    </div>
  );

  const RegisterView = () => (
     <div className="min-h-[80vh] flex items-center justify-center py-12 px-4">
      <Card className="max-w-lg w-full p-8 space-y-6">
        <div className="text-center">
          <h2 className="text-3xl font-bold text-gray-900">إنشاء حساب جديد</h2>
        </div>
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); handleLogin('TRAVELER'); }}>
          <Input label="الاسم الكامل" placeholder="محمد أحمد" required />
          <Input label="رقم الجوال" placeholder="+9665..." required />
          <Input label="كلمة المرور" type="password" required />
          <Input label="تأكيد كلمة المرور" type="password" required />
          
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <input type="checkbox" required id="terms" />
            <label htmlFor="terms">أوافق على الشروط والأحكام وسياسة الخصوصية</label>
          </div>

          <Button type="submit" className="w-full">تسجيل (إرسال رمز OTP)</Button>
        </form>
         <div className="text-center text-sm">
          <span className="text-gray-500">لديك حساب بالفعل؟ </span>
          <button onClick={() => setView('LOGIN')} className="font-medium text-primary-600 hover:text-primary-500">تسجيل الدخول</button>
        </div>
      </Card>
    </div>
  );

  const SearchView = () => {
    const filteredTrips = trips.filter(t => {
      return (
        (!searchFilters.origin || t.origin.includes(searchFilters.origin)) &&
        (!searchFilters.destination || t.destination.includes(searchFilters.destination)) &&
        (!searchFilters.date || t.date === searchFilters.date)
      );
    });

    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="mb-8">
           <SearchBar />
        </div>
        
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Filters Sidebar */}
          <div className="lg:col-span-1">
            <Card className="p-6 sticky top-24">
              <h3 className="font-bold text-lg mb-4 border-b pb-2">فلترة النتائج</h3>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium block mb-2">نوع المركبة</label>
                  <div className="flex gap-2">
                    <button className="flex-1 border rounded p-2 hover:bg-gray-50 text-sm">باص</button>
                    <button className="flex-1 border rounded p-2 hover:bg-gray-50 text-sm">سيارة</button>
                  </div>
                </div>
                <div>
                   <label className="text-sm font-medium block mb-2">نطاق السعر</label>
                   <input type="range" className="w-full accent-primary-600" />
                   <div className="flex justify-between text-xs text-gray-500 mt-1">
                     <span>100 ريال</span>
                     <span>500 ريال</span>
                   </div>
                </div>
              </div>
            </Card>
          </div>

          {/* Results List */}
          <div className="lg:col-span-2 space-y-4">
            <h2 className="text-xl font-bold mb-4">نتائج البحث ({filteredTrips.length})</h2>
            {filteredTrips.length > 0 ? filteredTrips.map(trip => (
              <Card key={trip.id} className="p-0 hover:shadow-md transition-shadow">
                <div className="p-6">
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center">
                        {trip.vehicleType === 'BUS' ? <Bus className="text-gray-600" /> : <Car className="text-gray-600" />}
                      </div>
                      <div>
                        <h3 className="font-bold text-lg">{trip.driverName}</h3>
                        <div className="flex items-center text-yellow-500 text-sm">
                          <Star className="w-4 h-4 fill-current" />
                          <span className="mr-1 font-medium">{trip.driverRating}</span>
                        </div>
                      </div>
                    </div>
                    <div className="text-left">
                      <span className="text-2xl font-black text-primary-600">{trip.price} ر.س</span>
                      <p className="text-xs text-gray-500">للفرد الواحد</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between mb-6 relative">
                    <div className="text-center">
                      <p className="text-2xl font-bold">{trip.time}</p>
                      <p className="text-sm text-gray-500">{trip.origin}</p>
                    </div>
                    
                    <div className="flex-1 mx-4 flex flex-col items-center">
                      <div className="w-full h-px bg-gray-300 relative top-3"></div>
                      <span className="text-xs bg-gray-50 px-2 relative z-10 text-gray-400 mt-1">مدة الرحلة التقريبية 12س</span>
                    </div>

                    <div className="text-center">
                      <p className="text-2xl font-bold text-gray-400">--:--</p>
                      <p className="text-sm text-gray-500">{trip.destination}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-4 text-sm text-gray-600 bg-gray-50 p-4 rounded-lg mb-4">
                     <div className="flex items-center gap-2">
                       <User className="w-4 h-4" />
                       <span>المقاعد المتاحة: {trip.availableSeats}</span>
                     </div>
                     <div className="flex items-center gap-2">
                       <MapPin className="w-4 h-4" />
                       <span>التوقف: {trip.stops.length} محطات</span>
                     </div>
                  </div>

                  <div className="flex gap-3">
                    <Button className="flex-1" onClick={() => { setSelectedTrip(trip); setView('BOOKING'); }}>
                      احجز الآن
                    </Button>
                    <Button variant="outline" onClick={() => { setSelectedTrip(trip); setView('BOOKING'); }}>
                      التفاصيل
                    </Button>
                  </div>
                </div>
              </Card>
            )) : (
              <div className="text-center py-12 bg-white rounded-xl border border-dashed border-gray-300">
                <p className="text-gray-500 text-lg">لا توجد رحلات مطابقة لبحثك حالياً.</p>
                <Button variant="outline" className="mt-4" onClick={() => setSearchFilters({origin:'', destination:'', date:'', vehicle: ''})}>عرض كل الرحلات</Button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  const BookingView = () => {
    if (!selectedTrip) return null;
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <button onClick={() => setView('SEARCH')} className="mb-4 text-gray-500 flex items-center hover:text-primary-600">
           → العودة للبحث
        </button>
        <div className="grid md:grid-cols-3 gap-6">
          <div className="md:col-span-2 space-y-6">
            <Card className="p-6">
              <h2 className="text-xl font-bold mb-4">تفاصيل الرحلة</h2>
              <div className="space-y-4">
                <div className="flex justify-between border-b pb-4">
                  <span className="text-gray-600">السائق</span>
                  <span className="font-medium">{selectedTrip.driverName}</span>
                </div>
                <div className="flex justify-between border-b pb-4">
                   <span className="text-gray-600">نقطة الالتقاء</span>
                   <span className="font-medium">{selectedTrip.meetingPoint}</span>
                </div>
                <div className="flex justify-between border-b pb-4">
                   <span className="text-gray-600">سياسة الأمتعة</span>
                   <span className="font-medium text-sm">{selectedTrip.luggagePolicy}</span>
                </div>
                <div>
                  <span className="block text-gray-600 mb-2">مسار الرحلة</span>
                  <div className="flex gap-2 text-sm">
                    {selectedTrip.stops.map((stop, idx) => (
                      <span key={idx} className="bg-gray-100 px-3 py-1 rounded-full">{stop}</span>
                    ))}
                  </div>
                </div>
              </div>
            </Card>

            <Card className="p-6">
              <h2 className="text-xl font-bold mb-4">بيانات المسافر</h2>
              <div className="space-y-4">
                <Input label="الاسم الكامل" defaultValue={currentUser?.name} />
                <Input label="رقم الهوية / جواز السفر" />
                <Input label="عدد المقاعد" type="number" min="1" max={selectedTrip.availableSeats} defaultValue="1" />
              </div>
            </Card>
          </div>

          <div className="md:col-span-1">
             <Card className="p-6 sticky top-24">
               <h3 className="font-bold text-lg mb-4">ملخص الحجز</h3>
               <div className="flex justify-between mb-2">
                 <span>سعر التذكرة</span>
                 <span>{selectedTrip.price} ر.س</span>
               </div>
               <div className="flex justify-between mb-2">
                 <span>عدد الركاب</span>
                 <span>1</span>
               </div>
               <div className="border-t pt-4 mt-4 flex justify-between font-bold text-lg">
                 <span>الإجمالي</span>
                 <span className="text-primary-600">{selectedTrip.price} ر.س</span>
               </div>
               <div className="mt-6 space-y-3">
                 <Button className="w-full">الدفع وتأكيد الحجز</Button>
                 <p className="text-xs text-gray-500 text-center">يجب الدفع خلال 3 ساعات من الحجز لتفادي الإلغاء.</p>
               </div>
             </Card>
          </div>
        </div>
      </div>
    );
  };

  const DashboardView = () => {
    if (!currentUser) return null;

    // --- ADMIN DASHBOARD ---
    if (currentUser.role === 'ADMIN') {
      return (
        <div className="max-w-7xl mx-auto px-4 py-8">
           <h1 className="text-2xl font-bold mb-6">لوحة تحكم الأدمن</h1>
           
           <div className="grid md:grid-cols-4 gap-4 mb-8">
             <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
               <div className="text-gray-500 text-sm mb-1">إجمالي المستخدمين</div>
               <div className="text-3xl font-bold">1,245</div>
             </div>
             <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
               <div className="text-gray-500 text-sm mb-1">الرحلات النشطة</div>
               <div className="text-3xl font-bold text-primary-600">85</div>
             </div>
             <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
               <div className="text-gray-500 text-sm mb-1">إجمالي الأرباح</div>
               <div className="text-3xl font-bold text-green-600">45,200</div>
             </div>
             <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
               <div className="text-gray-500 text-sm mb-1">طلبات التوثيق</div>
               <div className="text-3xl font-bold text-orange-500">12</div>
             </div>
           </div>

           <div className="grid lg:grid-cols-2 gap-8">
             <Card className="p-6 h-96">
               <h3 className="font-bold mb-4">إحصائيات الرحلات الأسبوعية</h3>
               <ResponsiveContainer width="100%" height="100%">
                 <BarChart data={ADMIN_STATS}>
                   <CartesianGrid strokeDasharray="3 3" />
                   <XAxis dataKey="name" />
                   <YAxis />
                   <Tooltip />
                   <Bar dataKey="trips" fill="#0d9488" />
                 </BarChart>
               </ResponsiveContainer>
             </Card>
             <Card className="p-6 h-96">
                <h3 className="font-bold mb-4">الأرباح (ريال سعودي)</h3>
                <ResponsiveContainer width="100%" height="100%">
                 <LineChart data={ADMIN_STATS}>
                   <CartesianGrid strokeDasharray="3 3" />
                   <XAxis dataKey="name" />
                   <YAxis />
                   <Tooltip />
                   <Line type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={2} />
                 </LineChart>
               </ResponsiveContainer>
             </Card>
           </div>
        </div>
      );
    }

    // --- DRIVER DASHBOARD ---
    if (currentUser.role === 'DRIVER' || currentUser.role === 'COMPANY') {
      const myTrips = trips.filter(t => t.driverId === currentUser.id);

      return (
        <div className="max-w-7xl mx-auto px-4 py-8">
           <div className="flex justify-between items-center mb-6">
             <h1 className="text-2xl font-bold">لوحة تحكم السائق</h1>
             <Button className="flex items-center gap-2" onClick={handleOpenAddTrip}>
               <PlusCircle className="w-5 h-5" />
               إضافة رحلة جديدة
             </Button>
           </div>

           <div className="grid md:grid-cols-3 gap-6">
             <Card className="p-6 md:col-span-2">
               <h3 className="font-bold mb-4">رحلاتي القادمة ({myTrips.length})</h3>
               <div className="space-y-4">
                 {myTrips.length > 0 ? myTrips.map(trip => (
                    <div key={trip.id} className="border rounded-lg p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                       <div>
                         <div className="font-bold text-lg flex items-center gap-2">
                            {trip.origin} <span className="text-gray-400">←</span> {trip.destination}
                         </div>
                         <div className="text-sm text-gray-500 mt-1 flex gap-3">
                           <span className="flex items-center gap-1"><Calendar className="w-3 h-3"/> {trip.date}</span>
                           <span className="flex items-center gap-1"><Clock className="w-3 h-3"/> {trip.time}</span>
                         </div>
                       </div>
                       <div className="text-left">
                         <div className="font-bold text-green-600 mb-1">{trip.totalSeats - trip.availableSeats} محجوز</div>
                         <div className="flex gap-2">
                            <Button variant="outline" size="sm" onClick={() => handleOpenEditTrip(trip)} title="تعديل">
                                <Edit className="w-4 h-4 text-gray-600" />
                            </Button>
                            <Button variant="outline" size="sm" onClick={() => handleDeleteTrip(trip.id)} title="حذف" className="text-red-500 hover:text-red-700 hover:border-red-500">
                                <Trash2 className="w-4 h-4" />
                            </Button>
                         </div>
                       </div>
                    </div>
                 )) : (
                     <div className="text-center py-8 text-gray-500 border border-dashed rounded-lg">
                         لا توجد رحلات مضافة حالياً.
                     </div>
                 )}
               </div>
             </Card>
             <Card className="p-6">
               <h3 className="font-bold mb-4">الملف الشخصي والتوثيق</h3>
               <div className="flex items-center gap-2 text-green-600 bg-green-50 p-3 rounded-lg mb-4">
                 <CheckCircle className="w-5 h-5" />
                 <span>الحساب موثق</span>
               </div>
               <div className="space-y-2 text-sm">
                 <div className="flex justify-between">
                   <span className="text-gray-500">التقييم العام</span>
                   <span className="font-bold flex items-center gap-1">4.8 <Star className="w-3 h-3 fill-yellow-500 text-yellow-500"/></span>
                 </div>
                 <div className="flex justify-between">
                   <span className="text-gray-500">الرحلات المكتملة</span>
                   <span className="font-bold">142</span>
                 </div>
               </div>
             </Card>
           </div>
        </div>
      );
    }

    // --- TRAVELER DASHBOARD ---
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
         <h1 className="text-2xl font-bold mb-6">رحلاتي</h1>
         <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6 flex gap-3">
           <AlertCircle className="text-blue-600 shrink-0" />
           <div>
             <h4 className="font-bold text-blue-800">تذكير</h4>
             <p className="text-sm text-blue-700">لديك رحلة قادمة غداً إلى صنعاء. يرجى التواجد في نقطة الالتقاء قبل الموعد بـ 30 دقيقة.</p>
           </div>
         </div>

         <div className="grid md:grid-cols-2 gap-6">
           <Card className="p-6">
             <div className="flex justify-between items-start mb-4">
               <div>
                 <span className="bg-green-100 text-green-800 text-xs px-2 py-1 rounded">مؤكدة</span>
                 <h3 className="font-bold text-lg mt-2">الرياض إلى صنعاء</h3>
               </div>
               <div className="text-left">
                  <div className="font-bold text-xl">350 ر.س</div>
               </div>
             </div>
             <div className="space-y-3 text-sm text-gray-600 mb-6">
               <div className="flex gap-2"><Calendar className="w-4 h-4"/> 25 نوفمبر 2023</div>
               <div className="flex gap-2"><Clock className="w-4 h-4"/> 06:00 صباحاً</div>
               <div className="flex gap-2"><User className="w-4 h-4"/> السائق: أحمد الصالح</div>
             </div>
             <div className="grid grid-cols-2 gap-3">
               <Button variant="outline" className="text-xs">تتبع الرحلة</Button>
               <Button variant="outline" className="text-xs">تواصل مع السائق</Button>
             </div>
           </Card>
         </div>
      </div>
    );
  };

  const AboutContent = () => (
    <div className="prose max-w-none p-4">
      <p className="lead text-lg mb-4">
        رفيق هو المنصة الأولى من نوعها التي تهدف لتنظيم وتسهيل السفر البري بين المملكة العربية السعودية والجمهورية اليمنية.
      </p>
      <h3 className="text-xl font-bold mt-6 mb-2">رؤيتنا</h3>
      <p>أن نكون الخيار الأول والآمن لكل مسافر بري في المنطقة.</p>
      <h3 className="text-xl font-bold mt-6 mb-2">قيمنا</h3>
      <ul className="list-disc pr-5 space-y-1">
        <li>الأمان أولاً</li>
        <li>الشفافية في الأسعار</li>
        <li>الالتزام بالمواعيد</li>
        <li>خدمة عملاء متميزة</li>
      </ul>
    </div>
  );

  // --- AI CHAT COMPONENT ---
  const AIChatBot = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState<{role: 'user' | 'ai', text: string}[]>([
      { role: 'ai', text: 'مرحباً! أنا مساعدك الذكي في "رفيق". كيف يمكنني مساعدتك في رحلتك اليوم؟' }
    ]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSend = async () => {
      if (!input.trim()) return;
      const userMsg = input;
      setInput('');
      setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
      setLoading(true);

      const response = await getGeminiTravelAdvice(userMsg);
      setMessages(prev => [...prev, { role: 'ai', text: response }]);
      setLoading(false);
    };

    if (!isOpen) {
      return (
        <button 
          onClick={() => setIsOpen(true)}
          className="fixed bottom-6 left-6 bg-primary-600 hover:bg-primary-700 text-white rounded-full p-4 shadow-xl z-50 transition-all hover:scale-110 flex items-center gap-2"
        >
          <MessageCircle className="w-6 h-6" />
          <span className="hidden md:inline font-bold">المساعد الذكي</span>
        </button>
      );
    }

    return (
      <div className="fixed bottom-6 left-6 w-80 md:w-96 bg-white rounded-2xl shadow-2xl z-50 flex flex-col border border-gray-200 overflow-hidden" style={{ maxHeight: '600px', height: '500px' }}>
        <div className="bg-primary-600 p-4 text-white flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
            <h3 className="font-bold">رفيق AI</h3>
          </div>
          <button onClick={() => setIsOpen(false)}><X className="w-5 h-5" /></button>
        </div>
        
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
          {messages.map((msg, idx) => (
            <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[80%] rounded-lg p-3 text-sm ${msg.role === 'user' ? 'bg-primary-600 text-white rounded-tl-none' : 'bg-white border border-gray-200 text-gray-800 rounded-tr-none shadow-sm'}`}>
                {msg.text}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex justify-start">
               <div className="bg-white border p-3 rounded-lg rounded-tr-none shadow-sm flex gap-1">
                 <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></span>
                 <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-75"></span>
                 <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-150"></span>
               </div>
            </div>
          )}
        </div>

        <div className="p-3 bg-white border-t flex gap-2">
          <input 
            type="text" 
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder="اكتب استفسارك هنا..."
            className="flex-1 bg-gray-100 border-none rounded-full px-4 py-2 text-sm focus:ring-2 focus:ring-primary-500 outline-none"
          />
          <button onClick={handleSend} disabled={loading} className="bg-primary-600 text-white p-2 rounded-full hover:bg-primary-700 disabled:opacity-50">
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  };

  // --- FOOTER ---
  const Footer = () => (
    <footer className="bg-gray-900 text-white py-12">
       <div className="max-w-7xl mx-auto px-4 grid md:grid-cols-4 gap-8">
         <div className="col-span-1 md:col-span-2">
           <h3 className="text-2xl font-bold mb-4 flex items-center gap-2">
              <Navigation className="text-primary-500" /> رفيق
           </h3>
           <p className="text-gray-400 max-w-sm leading-relaxed">
             المنصة الرائدة للسفر البري الآمن والموثوق بين المملكة العربية السعودية واليمن. نسعى لتوفير تجربة سفر استثنائية.
           </p>
         </div>
         <div>
           <h4 className="font-bold text-lg mb-4">روابط سريعة</h4>
           <ul className="space-y-2 text-gray-400">
             <li><button onClick={() => setView('SEARCH')} className="hover:text-primary-400">البحث عن رحلة</button></li>
             <li><button onClick={() => setView('REGISTER')} className="hover:text-primary-400">سجل كسائق</button></li>
             <li><button onClick={() => openStaticPage('الشروط والأحكام', <p>محتوى الشروط والأحكام...</p>)} className="hover:text-primary-400">الشروط والأحكام</button></li>
             <li><button onClick={() => openStaticPage('سياسة الخصوصية', <p>محتوى سياسة الخصوصية...</p>)} className="hover:text-primary-400">سياسة الخصوصية</button></li>
           </ul>
         </div>
         <div>
            <h4 className="font-bold text-lg mb-4">تواصل معنا</h4>
            <div className="space-y-3 text-gray-400">
              <div className="flex items-center gap-3"><Phone className="w-4 h-4"/> +966 50 000 0000</div>
              <div className="flex items-center gap-3"><MessageCircle className="w-4 h-4"/> واتساب فوري</div>
              <div className="flex items-center gap-3"><MapPin className="w-4 h-4"/> الرياض، المملكة العربية السعودية</div>
            </div>
         </div>
       </div>
       <div className="max-w-7xl mx-auto px-4 mt-12 pt-8 border-t border-gray-800 text-center text-gray-500 text-sm">
         © {new Date().getFullYear()} رفيق. جميع الحقوق محفوظة.
       </div>
    </footer>
  );

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Navbar />
      
      <main className="flex-grow">
        {view === 'HOME' && (
          <>
            <Hero />
            <div className="relative z-30">
               <SearchBar />
            </div>
            <Features />
            <ContactSection />
            <div className="py-12 bg-white text-center">
              <h2 className="text-3xl font-bold mb-6">جاهز للسفر؟</h2>
              <Button size="lg" onClick={() => setView('REGISTER')}>ابدأ رحلتك الآن</Button>
            </div>
          </>
        )}

        {view === 'SEARCH' && <SearchView />}
        {view === 'LOGIN' && <LoginView />}
        {view === 'REGISTER' && <RegisterView />}
        {view === 'DASHBOARD' && <DashboardView />}
        {view === 'BOOKING' && <BookingView />}
        {view === 'STATIC_PAGE' && staticPageContent && (
           <div className="max-w-4xl mx-auto px-4 py-12">
             <Card className="p-8">
               <h1 className="text-3xl font-bold mb-6 border-b pb-4">{staticPageContent.title}</h1>
               {staticPageContent.content}
             </Card>
           </div>
        )}
      </main>

      <Footer />
      <AIChatBot />

      {/* TRIP FORM MODAL */}
      <Modal 
        isOpen={isTripModalOpen} 
        onClose={() => setIsTripModalOpen(false)} 
        title={editingTrip ? "تعديل الرحلة" : "إضافة رحلة جديدة"}
      >
        <form onSubmit={handleSaveTrip} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
                <Input 
                    label="مدينة المغادرة" 
                    value={tripFormData.origin || ''} 
                    onChange={e => setTripFormData({...tripFormData, origin: e.target.value})}
                    required
                />
                <Input 
                    label="مدينة الوصول" 
                    value={tripFormData.destination || ''} 
                    onChange={e => setTripFormData({...tripFormData, destination: e.target.value})}
                    required
                />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
                <Input 
                    type="date" 
                    label="التاريخ" 
                    value={tripFormData.date || ''} 
                    onChange={e => setTripFormData({...tripFormData, date: e.target.value})}
                    required
                />
                <Input 
                    type="time" 
                    label="الوقت" 
                    value={tripFormData.time || ''} 
                    onChange={e => setTripFormData({...tripFormData, time: e.target.value})}
                    required
                />
            </div>

            <div className="grid grid-cols-2 gap-4">
                <Input 
                    type="number" 
                    label="السعر (ريال)" 
                    value={tripFormData.price || ''} 
                    onChange={e => setTripFormData({...tripFormData, price: parseInt(e.target.value)})}
                    required
                />
                <Input 
                    type="number" 
                    label="عدد المقاعد الكلي" 
                    value={tripFormData.totalSeats || ''} 
                    onChange={e => setTripFormData({...tripFormData, totalSeats: parseInt(e.target.value)})}
                    required
                />
            </div>

            <Input 
                label="نقطة الالتقاء" 
                value={tripFormData.meetingPoint || ''} 
                onChange={e => setTripFormData({...tripFormData, meetingPoint: e.target.value})}
                required
            />
            
            <Input 
                label="نقاط التوقف (افصل بينها بفاصلة)" 
                value={Array.isArray(tripFormData.stops) ? tripFormData.stops.join(', ') : tripFormData.stops || ''} 
                onChange={e => setTripFormData({...tripFormData, stops: e.target.value.split(',')})}
            />

            <div className="w-full">
                <label className="block text-sm font-medium text-gray-700 mb-1">سياسة الأمتعة</label>
                <textarea 
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                    rows={3}
                    value={tripFormData.luggagePolicy || ''}
                    onChange={e => setTripFormData({...tripFormData, luggagePolicy: e.target.value})}
                ></textarea>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t">
                <Button type="button" variant="outline" onClick={() => setIsTripModalOpen(false)}>إلغاء</Button>
                <Button type="submit">{editingTrip ? "حفظ التغييرات" : "إضافة الرحلة"}</Button>
            </div>
        </form>
      </Modal>
    </div>
  );
}