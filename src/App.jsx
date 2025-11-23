import React, { useState, useEffect, useMemo } from 'react';
import { 
  Search, Calendar, Package, Users, CheckCircle, XCircle, 
  Plus, Trash2, BookOpen, LogOut, LogIn, Download, Upload, Save 
} from 'lucide-react';
import s3Service from './services/s3Service';
import { initialInventoryData, defaultUsers } from './data/inventoryData';

const USTALogo = () => (
  <img 
    src="/src/assets/logo-usta.png"  
    alt="Mi Logo"
    width={50}
    height={50}
    style={{ objectFit: 'contain' }}
  />
);

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [loginForm, setLoginForm] = useState({ username: '', password: '' });
  const [loginError, setLoginError] = useState('');
  const [activeView, setActiveView] = useState('inventory');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterLab, setFilterLab] = useState('all');
  const [inventory, setInventory] = useState(initialInventoryData);
  const [loans, setLoans] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [saveStatus, setSaveStatus] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showLoanModal, setShowLoanModal] = useState(false);
  const [showReservationModal, setShowReservationModal] = useState(false);

  const [loanForm, setLoanForm] = useState({
    studentName: '', studentId: '', itemId: '', quantity: 1,
    dueDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  });

  const [reservationForm, setReservationForm] = useState({
    professorName: '', lab: 'telecomunicaciones', date: '', startTime: '', endTime: '', subject: ''
  });

  const handleLogin = () => {
    const user = defaultUsers.find(u => u.username === loginForm.username && u.password === loginForm.password);
    if (user) {
      setCurrentUser(user);
      setIsAuthenticated(true);
      setLoginError('');
      setLoginForm({ username: '', password: '' });
      loadDataFromS3();
    } else {
      setLoginError('Usuario o contraseña incorrectos');
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setCurrentUser(null);
  };

  const saveDataToS3 = async () => {
    try {
      setSaveStatus('Guardando...');
      const data = { inventory, loans, reservations, lastUpdate: new Date().toISOString(), updatedBy: currentUser?.name };
      const result = await s3Service.saveData(data);
      setSaveStatus(result.success ? '✓ Guardado' : '✗ Error');
      setTimeout(() => setSaveStatus(''), 3000);
    } catch (error) {
      setSaveStatus('✗ Error');
      setTimeout(() => setSaveStatus(''), 3000);
    }
  };

  const loadDataFromS3 = async () => {
    try {
      setIsLoading(true);
      const result = await s3Service.loadData();
      if (result.success && result.data) {
        setInventory(result.data.inventory || initialInventoryData);
        setLoans(result.data.loans || []);
        setReservations(result.data.reservations || []);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const exportData = () => {
    s3Service.exportToFile({ inventory, loans, reservations, exportDate: new Date().toISOString() }, 'lab-inventory-backup');
  };

  useEffect(() => {
    if (isAuthenticated) {
      const timeoutId = setTimeout(() => saveDataToS3(), 2000);
      return () => clearTimeout(timeoutId);
    }
  }, [inventory, loans, reservations, isAuthenticated]);

  const filteredInventory = useMemo(() => {
    return inventory.filter(item => {
      const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           item.ref.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           item.id.includes(searchTerm);
      const matchesLab = filterLab === 'all' || item.lab === filterLab;
      return matchesSearch && matchesLab;
    });
  }, [inventory, searchTerm, filterLab]);

  const handleLoan = () => {
    const item = inventory.find(i => i.id === loanForm.itemId);
    if (!item || item.available < loanForm.quantity) {
      alert('Cantidad no disponible');
      return;
    }
    const newLoan = {
      id: Date.now(), ...loanForm, itemName: item.name, itemRef: item.ref,
      loanDate: new Date().toISOString().split('T')[0], status: 'active', loanedBy: currentUser?.name
    };
    setLoans([...loans, newLoan]);
    setInventory(inventory.map(i => i.id === loanForm.itemId ? { ...i, available: i.available - loanForm.quantity } : i));
    setShowLoanModal(false);
    setLoanForm({ studentName: '', studentId: '', itemId: '', quantity: 1, dueDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString().split('T')[0] });
  };

  const returnLoan = (loanId) => {
    const loan = loans.find(l => l.id === loanId);
    if (!loan) return;
    setLoans(loans.map(l => l.id === loanId ? { ...l, status: 'returned', returnDate: new Date().toISOString().split('T')[0] } : l));
    setInventory(inventory.map(i => i.id === loan.itemId ? { ...i, available: i.available + loan.quantity } : i));
  };

  const handleReservation = () => {
    const newReservation = { id: Date.now(), ...reservationForm, createdAt: new Date().toISOString(), createdBy: currentUser?.name };
    setReservations([...reservations, newReservation]);
    setShowReservationModal(false);
    setReservationForm({ professorName: '', lab: 'telecomunicaciones', date: '', startTime: '', endTime: '', subject: '' });
  };

  const deleteReservation = (id) => {
    if (window.confirm('¿Está seguro de eliminar esta reservación?')) {
      setReservations(reservations.filter(r => r.id !== id));
    }
  };

  // LOGIN
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <div className="bg-white rounded-xl shadow-2xl overflow-hidden border-t-8 border-yellow-500">
            <div className="bg-black p-8">
              <div className="flex justify-center mb-4">
                <USTALogo />
              </div>
              <h1 className="text-3xl font-bold text-yellow-500 text-center">Sistema de Inventario</h1>
              <p className="text-gray-300 text-center mt-2">Laboratorios de Telecomunicaciones</p>
            </div>
            
            <div className="p-8">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Usuario</label>
                  <input
                    type="text"
                    value={loginForm.username}
                    onChange={(e) => setLoginForm({ ...loginForm, username: e.target.value })}
                    onKeyPress={(e) => e.key === 'Enter' && handleLogin()}
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-yellow-500"
                    placeholder="Ingrese su usuario"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Contraseña</label>
                  <input
                    type="password"
                    value={loginForm.password}
                    onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                    onKeyPress={(e) => e.key === 'Enter' && handleLogin()}
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-yellow-500"
                    placeholder="Ingrese su contraseña"
                  />
                </div>
                
                {loginError && (
                  <div className="bg-red-50 border-l-4 border-red-500 p-4 flex items-center">
                    <AlertCircle className="w-5 h-5 text-red-500 mr-3" />
                    <span className="text-red-700 text-sm font-medium">{loginError}</span>
                  </div>
                )}

                <button
                  onClick={handleLogin}
                  className="w-full px-6 py-4 bg-yellow-500 text-black font-bold rounded-lg hover:bg-yellow-600 transition-colors shadow-lg"
                >
                  <LogIn className="inline w-5 h-5 mr-2" />
                  Iniciar Sesión
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-yellow-500"></div>
          <p className="mt-4 text-xl font-semibold text-gray-700">Cargando datos...</p>
        </div>
      </div>
    );
  }

  // APP PRINCIPAL
  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <header className="bg-black border-b-4 border-yellow-500 sticky top-0 z-50 shadow-xl">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-4">
              <USTALogo />
              <div>
                <h1 className="text-2xl font-bold text-yellow-500">Sistema de Gestión de Inventario</h1>
                <p className="text-sm text-gray-300">Laboratorios de Telecomunicaciones - USTA Bucaramanga</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-right mr-4 hidden md:block">
                <p className="text-white font-semibold">{currentUser?.name}</p>
                <p className="text-xs text-yellow-500 capitalize font-medium">{currentUser?.role}</p>
              </div>
              <button onClick={exportData} className="p-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors" title="Exportar">
                <Download className="w-5 h-5" />
              </button>
              <button onClick={handleLogout} className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium">
                <LogOut className="inline w-4 h-4 mr-2" />
                Salir
              </button>
            </div>
          </div>
          
          <div className="flex gap-3 mt-4 flex-wrap">
            <button
              onClick={() => setActiveView('inventory')}
              className={`px-5 py-2.5 rounded-lg font-semibold transition-all ${
                activeView === 'inventory'
                  ? 'bg-yellow-500 text-black shadow-lg'
                  : 'bg-gray-800 text-white hover:bg-gray-700'
              }`}
            >
              <Package className="inline w-4 h-4 mr-2" />
              Inventario
            </button>
            <button
              onClick={() => setActiveView('loans')}
              className={`px-5 py-2.5 rounded-lg font-semibold transition-all ${
                activeView === 'loans'
                  ? 'bg-yellow-500 text-black shadow-lg'
                  : 'bg-gray-800 text-white hover:bg-gray-700'
              }`}
            >
              <Users className="inline w-4 h-4 mr-2" />
              Préstamos
              {loans.filter(l => l.status === 'active').length > 0 && (
                <span className="ml-2 px-2.5 py-1 bg-red-600 text-white text-xs rounded-full font-bold">
                  {loans.filter(l => l.status === 'active').length}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveView('reservations')}
              className={`px-5 py-2.5 rounded-lg font-semibold transition-all ${
                activeView === 'reservations'
                  ? 'bg-yellow-500 text-black shadow-lg'
                  : 'bg-gray-800 text-white hover:bg-gray-700'
              }`}
            >
              <Calendar className="inline w-4 h-4 mr-2" />
              Reservaciones
            </button>
            {saveStatus && (
              <div className="ml-auto px-4 py-2 bg-green-100 text-green-700 rounded-lg font-semibold flex items-center border-2 border-green-300">
                <Save className="w-4 h-4 mr-2" />
                {saveStatus}
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* INVENTARIO */}
        {activeView === 'inventory' && (
          <div className="space-y-6">
            <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-yellow-500">
              <div className="flex gap-4 flex-wrap">
                <div className="flex-1 min-w-[300px]">
                  <div className="relative">
                    <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <input
                      type="text"
                      placeholder="Buscar por nombre, referencia o código..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full pl-12 pr-4 py-3 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-yellow-500"
                    />
                  </div>
                </div>
                <select
                  value={filterLab}
                  onChange={(e) => setFilterLab(e.target.value)}
                  className="px-4 py-3 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-yellow-500 font-medium"
                >
                  <option value="all">Todos los laboratorios</option>
                  <option value="telecomunicaciones">Telecomunicaciones</option>
                  <option value="antenas">Antenas y Microondas</option>
                </select>
                {currentUser?.role === 'admin' && (
                  <button
                    onClick={() => setShowLoanModal(true)}
                    className="px-6 py-3 bg-yellow-500 text-black rounded-lg font-bold hover:bg-yellow-600 transition-colors shadow-lg"
                  >
                    <Plus className="inline w-5 h-5 mr-2" />
                    Nuevo Préstamo
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white rounded-xl shadow-lg p-6 border-l-8 border-blue-600">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-600 text-sm font-semibold uppercase">Total Items</p>
                    <p className="text-4xl font-bold text-gray-900 mt-2">
                      {inventory.reduce((sum, item) => sum + item.qty, 0)}
                    </p>
                  </div>
                  <div className="bg-blue-100 p-4 rounded-full">
                    <Package className="w-10 h-10 text-blue-600" />
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-xl shadow-lg p-6 border-l-8 border-green-600">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-600 text-sm font-semibold uppercase">Disponibles</p>
                    <p className="text-4xl font-bold text-gray-900 mt-2">
                      {inventory.reduce((sum, item) => sum + item.available, 0)}
                    </p>
                  </div>
                  <div className="bg-green-100 p-4 rounded-full">
                    <CheckCircle className="w-10 h-10 text-green-600" />
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-xl shadow-lg p-6 border-l-8 border-orange-600">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-600 text-sm font-semibold uppercase">En Préstamo</p>
                    <p className="text-4xl font-bold text-gray-900 mt-2">
                      {inventory.reduce((sum, item) => sum + (item.qty - item.available), 0)}
                    </p>
                  </div>
                  <div className="bg-orange-100 p-4 rounded-full">
                    <Users className="w-10 h-10 text-orange-600" />
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-lg overflow-hidden border-2 border-gray-200">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-900">
                    <tr>
                      <th className="px-6 py-4 text-left text-sm font-bold text-yellow-500 uppercase">Código</th>
                      <th className="px-6 py-4 text-left text-sm font-bold text-yellow-500 uppercase">Elemento</th>
                      <th className="px-6 py-4 text-left text-sm font-bold text-yellow-500 uppercase">Referencia</th>
                      <th className="px-6 py-4 text-left text-sm font-bold text-yellow-500 uppercase">Laboratorio</th>
                      <th className="px-6 py-4 text-center text-sm font-bold text-yellow-500 uppercase">Cantidad</th>
                      <th className="px-6 py-4 text-center text-sm font-bold text-yellow-500 uppercase">Disponibles</th>
                      <th className="px-6 py-4 text-center text-sm font-bold text-yellow-500 uppercase">Estado</th>
                      {currentUser?.role === 'admin' && (
                        <th className="px-6 py-4 text-center text-sm font-bold text-yellow-500 uppercase">Acción</th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {filteredInventory.map((item) => (
                      <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4 text-sm text-gray-700 font-medium">{item.id}</td>
                        <td className="px-6 py-4 text-sm font-semibold text-gray-900">{item.name}</td>
                        <td className="px-6 py-4 text-sm text-gray-600">{item.ref}</td>
                        <td className="px-6 py-4 text-sm">
                          <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                            item.lab === 'telecomunicaciones'
                              ? 'bg-blue-100 text-blue-700 border-2 border-blue-300'
                              : 'bg-purple-100 text-purple-700 border-2 border-purple-300'
                          }`}>
                            {item.lab === 'telecomunicaciones' ? 'Telecomunicaciones' : 'Antenas'}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm text-center font-bold text-gray-900">{item.qty}</td>
                        <td className="px-6 py-4 text-sm text-center font-bold text-gray-900">{item.available}</td>
                        <td className="px-6 py-4 text-center">
                          {item.available > 0 ? (
                            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-green-100 text-green-700 border-2 border-green-300">
                              <CheckCircle className="w-3 h-3 mr-1" />
                              Disponible
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-red-100 text-red-700 border-2 border-red-300">
                              <XCircle className="w-3 h-3 mr-1" />
                              Agotado
                            </span>
                          )}
                        </td>
                        {currentUser?.role === 'admin' && (
                          <td className="px-6 py-4 text-center">
                            <button
                              onClick={() => {
                                setLoanForm({ ...loanForm, itemId: item.id });
                                setShowLoanModal(true);
                              }}
                              disabled={item.available === 0}
                              className="px-4 py-2 bg-yellow-500 text-black rounded-lg text-sm font-bold hover:bg-yellow-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                            >
                              Prestar
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* PRÉSTAMOS */}
        {activeView === 'loans' && (
          <div className="space-y-6">
            <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-yellow-500">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">Préstamos Activos</h2>
              <div className="space-y-4">
                {loans.filter(l => l.status === 'active').length === 0 ? (
                  <div className="text-center py-12">
                    <Users className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-500 font-medium">No hay préstamos activos</p>
                  </div>
                ) : (
                  loans.filter(l => l.status === 'active').map((loan) => (
                    <div key={loan.id} className="bg-gray-50 rounded-xl p-6 border-2 border-gray-200 hover:border-yellow-500 transition-all">
                      <div className="flex items-center justify-between flex-wrap gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-4 mb-3 flex-wrap">
                            <h3 className="text-lg font-bold text-gray-900">{loan.studentName}</h3>
                            <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-bold border-2 border-blue-300">
                              ID: {loan.studentId}
                            </span>
                            <span className="px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-xs font-bold border-2 border-purple-300">
                              Por: {loan.loanedBy}
                            </span>
                          </div>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                            <div>
                              <p className="text-gray-500 font-semibold">Elemento</p>
                              <p className="text-gray-900 font-bold">{loan.itemName}</p>
                            </div>
                            <div>
                              <p className="text-gray-500 font-semibold">Cantidad</p>
                              <p className="text-gray-900 font-bold">{loan.quantity} unidades</p>
                            </div>
                            <div>
                              <p className="text-gray-500 font-semibold">Fecha préstamo</p>
                              <p className="text-gray-900 font-bold">{loan.loanDate}</p>
                            </div>
                            <div>
                              <p className="text-gray-500 font-semibold">Fecha devolución</p>
                              <p className="text-gray-900 font-bold">{loan.dueDate}</p>
                            </div>
                          </div>
                        </div>
                        {currentUser?.role === 'admin' && (
                          <button
                            onClick={() => returnLoan(loan.id)}
                            className="px-6 py-3 bg-green-600 text-white rounded-lg font-bold hover:bg-green-700 transition-all shadow-lg"
                          >
                            <CheckCircle className="inline w-5 h-5 mr-2" />
                            Devolver
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {loans.filter(l => l.status === 'returned').length > 0 && (
              <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-green-500">
                <h2 className="text-2xl font-bold text-gray-900 mb-6">Historial de Devoluciones</h2>
                <div className="space-y-4">
                  {loans.filter(l => l.status === 'returned').map((loan) => (
                    <div key={loan.id} className="bg-gray-50 rounded-xl p-6 border-2 border-gray-200 opacity-60">
                      <div className="flex items-center gap-4 mb-3 flex-wrap">
                        <h3 className="text-lg font-bold text-gray-900">{loan.studentName}</h3>
                        <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-bold border-2 border-green-300">
                          Devuelto el {loan.returnDate}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div>
                          <p className="text-gray-500 font-semibold">Elemento</p>
                          <p className="text-gray-900 font-bold">{loan.itemName}</p>
                        </div>
                        <div>
                          <p className="text-gray-500 font-semibold">Cantidad</p>
                          <p className="text-gray-900 font-bold">{loan.quantity} unidades</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* RESERVACIONES */}
        {activeView === 'reservations' && (
          <div className="space-y-6">
            <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-yellow-500">
              <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
                <h2 className="text-2xl font-bold text-gray-900">Reservaciones de Laboratorio</h2>
                <button
                  onClick={() => setShowReservationModal(true)}
                  className="px-6 py-3 bg-yellow-500 text-black rounded-lg font-bold hover:bg-yellow-600 transition-colors shadow-lg"
                >
                  <Plus className="inline w-5 h-5 mr-2" />
                  Nueva Reservación
                  </button>
              </div>
              
              <div className="space-y-4">
                {reservations.length === 0 ? (
                  <div className="text-center py-12">
                    <Calendar className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-500 font-medium">No hay reservaciones programadas</p>
                  </div>
                ) : (
                  reservations.map((reservation) => (
                    <div key={reservation.id} className="bg-yellow-50 rounded-xl p-6 border-2 border-yellow-300 hover:border-yellow-500 transition-all">
                      <div className="flex items-start justify-between flex-wrap gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-4 mb-4">
                            <BookOpen className="w-6 h-6 text-yellow-600" />
                            <h3 className="text-xl font-bold text-gray-900">{reservation.subject}</h3>
                          </div>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                            <div>
                              <p className="text-gray-600 font-semibold">Profesor</p>
                              <p className="text-gray-900 font-bold">{reservation.professorName}</p>
                            </div>
                            <div>
                              <p className="text-gray-600 font-semibold">Laboratorio</p>
                              <p className="text-gray-900 font-bold capitalize">{reservation.lab}</p>
                            </div>
                            <div>
                              <p className="text-gray-600 font-semibold">Fecha</p>
                              <p className="text-gray-900 font-bold">{reservation.date}</p>
                            </div>
                            <div>
                              <p className="text-gray-600 font-semibold">Horario</p>
                              <p className="text-gray-900 font-bold">{reservation.startTime} - {reservation.endTime}</p>
                            </div>
                          </div>
                          <div className="mt-3 text-xs text-gray-600 font-medium">
                            Creado por: {reservation.createdBy}
                          </div>
                        </div>
                        {currentUser?.role === 'admin' && (
                          <button
                            onClick={() => deleteReservation(reservation.id)}
                            className="px-4 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-all border-2 border-red-300 font-bold"
                          >
                            <Trash2 className="w-5 h-5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* MODAL DE PRÉSTAMO */}
      {showLoanModal && (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border-4 border-yellow-500">
            <div className="bg-black p-6 rounded-t-xl">
              <h2 className="text-2xl font-bold text-yellow-500">Nuevo Préstamo</h2>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Nombre del Estudiante</label>
                <input
                  type="text"
                  value={loanForm.studentName}
                  onChange={(e) => setLoanForm({ ...loanForm, studentName: e.target.value })}
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-yellow-500"
                  placeholder="Ingrese nombre completo"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Cédula/ID</label>
                <input
                  type="text"
                  value={loanForm.studentId}
                  onChange={(e) => setLoanForm({ ...loanForm, studentId: e.target.value })}
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-yellow-500"
                  placeholder="Ingrese cédula o ID"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Elemento</label>
                <select
                  value={loanForm.itemId}
                  onChange={(e) => setLoanForm({ ...loanForm, itemId: e.target.value })}
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-yellow-500"
                >
                  <option value="">Seleccione un elemento</option>
                  {inventory.filter(i => i.available > 0).map(item => (
                    <option key={item.id} value={item.id}>
                      {item.name} - Disponibles: {item.available}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Cantidad</label>
                <input
                  type="number"
                  min="1"
                  max={inventory.find(i => i.id === loanForm.itemId)?.available || 1}
                  value={loanForm.quantity}
                  onChange={(e) => setLoanForm({ ...loanForm, quantity: parseInt(e.target.value) || 1 })}
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-yellow-500"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Fecha de Devolución (15 días)</label>
                <input
                  type="date"
                  value={loanForm.dueDate}
                  onChange={(e) => setLoanForm({ ...loanForm, dueDate: e.target.value })}
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-yellow-500"
                />
              </div>
            </div>
            <div className="flex gap-4 p-6 bg-gray-50 rounded-b-xl">
              <button
                onClick={() => setShowLoanModal(false)}
                className="flex-1 px-6 py-3 bg-gray-300 text-gray-700 rounded-lg font-bold hover:bg-gray-400 transition-all"
              >
                Cancelar
              </button>
              <button
                onClick={handleLoan}
                disabled={!loanForm.studentName || !loanForm.studentId || !loanForm.itemId}
                className="flex-1 px-6 py-3 bg-yellow-500 text-black rounded-lg font-bold hover:bg-yellow-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Confirmar Préstamo
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE RESERVACIÓN */}
      {showReservationModal && (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border-4 border-yellow-500">
            <div className="bg-black p-6 rounded-t-xl">
              <h2 className="text-2xl font-bold text-yellow-500">Nueva Reservación de Laboratorio</h2>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Nombre del Profesor</label>
                <input
                  type="text"
                  value={reservationForm.professorName}
                  onChange={(e) => setReservationForm({ ...reservationForm, professorName: e.target.value })}
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-yellow-500"
                  placeholder="Ingrese nombre del profesor"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Laboratorio</label>
                <select
                  value={reservationForm.lab}
                  onChange={(e) => setReservationForm({ ...reservationForm, lab: e.target.value })}
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-yellow-500"
                >
                  <option value="telecomunicaciones">Telecomunicaciones</option>
                  <option value="antenas">Antenas y Microondas</option>
                  <option value="aplicadas">Aplicadas</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Asignatura</label>
                <input
                  type="text"
                  value={reservationForm.subject}
                  onChange={(e) => setReservationForm({ ...reservationForm, subject: e.target.value })}
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-yellow-500"
                  placeholder="Ej: Redes de Telecomunicaciones"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Fecha</label>
                <input
                  type="date"
                  value={reservationForm.date}
                  onChange={(e) => setReservationForm({ ...reservationForm, date: e.target.value })}
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-yellow-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">Hora Inicio</label>
                  <input
                    type="time"
                    value={reservationForm.startTime}
                    onChange={(e) => setReservationForm({ ...reservationForm, startTime: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-yellow-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">Hora Fin</label>
                  <input
                    type="time"
                    value={reservationForm.endTime}
                    onChange={(e) => setReservationForm({ ...reservationForm, endTime: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-yellow-500"
                  />
                </div>
              </div>
            </div>
            <div className="flex gap-4 p-6 bg-gray-50 rounded-b-xl">
              <button
                onClick={() => setShowReservationModal(false)}
                className="flex-1 px-6 py-3 bg-gray-300 text-gray-700 rounded-lg font-bold hover:bg-gray-400 transition-all"
              >
                Cancelar
              </button>
              <button
                onClick={handleReservation}
                disabled={!reservationForm.professorName || !reservationForm.subject || !reservationForm.date || !reservationForm.startTime || !reservationForm.endTime}
                className="flex-1 px-6 py-3 bg-yellow-500 text-black rounded-lg font-bold hover:bg-yellow-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Confirmar Reservación
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FOOTER */}
      <footer className="bg-black border-t-4 border-yellow-500 mt-12">
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <p className="text-gray-400 text-sm font-medium">
              © 2025 Universidad Santo Tomás - Bucaramanga
            </p>
            <p className="text-gray-400 text-sm font-medium">
              Administrador: Orlando Arias Villamizar
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;