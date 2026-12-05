import React, { useState, useEffect } from 'react';
import { apiClient } from '@/api/client';
import { useSnackbar } from '@/contexts/SnackbarContext';
import {
  Plus,
  Phone,
  Mail,
  X,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  KeyRound,
  RefreshCw,
  Edit2
} from 'lucide-react';

interface Employee {
  id: string;
  full_name: string;
  phone: string;
  email?: string;
  role: string;
  branch_id?: string;
  driver_pin?: string | null;
  is_active: boolean;
}

interface Branch {
  id: string;
  name: string;
}

const generateRandomPin = () => String(Math.floor(1000 + Math.random() * 9000));

export const StaffPage: React.FC = () => {
  const { showSnackbar } = useSnackbar();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAddOpen, setIsAddOpen] = useState(false);

  // Per-card PIN visibility
  const [visiblePinIds, setVisiblePinIds] = useState<Record<string, boolean>>({});

  // Add Staff form
  const [form, setForm] = useState({
    full_name: '',
    phone: '',
    email: '',
    password: '',
    driver_pin: generateRandomPin(),
    role: 'delivery_driver',
    branch_id: '',
  });
  const [showAddPassword, setShowAddPassword] = useState(false);
  const [showAddPin, setShowAddPin] = useState(false);
  const [addFeedback, setAddFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [savingAdd, setSavingAdd] = useState(false);

  // Edit Driver PIN modal
  const [editingDriver, setEditingDriver] = useState<Employee | null>(null);
  const [editPinValue, setEditPinValue] = useState('');
  const [showEditPin, setShowEditPin] = useState(false);
  const [editFeedback, setEditFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [savingPin, setSavingPin] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      const [empRes, branchRes] = await Promise.all([
        apiClient.get('/admin/employees'),
        apiClient.get('/admin/branches')
      ]);
      setEmployees(empRes.data);
      setBranches(branchRes.data);
      if (branchRes.data.length > 0 && !form.branch_id) {
        setForm((prev) => ({ ...prev, branch_id: branchRes.data[0].id }));
      }
    } catch (err) {
      console.error('Failed to load staff data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSavingAdd(true);
      setAddFeedback(null);
      const payload: Record<string, any> = {
        full_name: form.full_name.trim(),
        phone: form.phone.trim(),
        role: form.role,
        branch_id: form.branch_id || undefined,
      };
      if (form.role === 'delivery_driver') {
        payload.driver_pin = form.driver_pin.trim();
      } else {
        if (form.email.trim()) payload.email = form.email.trim();
        payload.password = form.password;
      }

      const res = await apiClient.post('/admin/employees', payload);
      const created = res.data;
      const msg =
        form.role === 'delivery_driver'
          ? `Driver ${created.full_name} created with unique PIN ${created.driver_pin}.`
          : `Staff member ${created.full_name} created successfully.`;
      setAddFeedback({ type: 'success', message: msg });
      showSnackbar(msg, 'success');
      setForm({
        full_name: '',
        phone: '',
        email: '',
        password: '',
        driver_pin: generateRandomPin(),
        role: 'delivery_driver',
        branch_id: branches[0]?.id || '',
      });
      await loadData();
    } catch (err: any) {
      const errMsg = err.response?.data?.detail?.message || err.response?.data?.detail || 'Failed to add employee';
      setAddFeedback({ type: 'error', message: errMsg });
      showSnackbar(errMsg, 'error');
    } finally {
      setSavingPin(false);
      setSavingAdd(false);
    }
  };

  const handleUpdatePin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDriver) return;
    try {
      setSavingPin(true);
      setEditFeedback(null);
      const res = await apiClient.patch(`/admin/employees/${editingDriver.id}/pin`, {
        driver_pin: editPinValue.trim(),
      });
      const msg = `Updated PIN for ${res.data.full_name} to ${res.data.driver_pin}.`;
      setEditFeedback({ type: 'success', message: msg });
      showSnackbar(msg, 'success');
      await loadData();
    } catch (err: any) {
      const errMsg = err.response?.data?.detail || err.response?.data?.error || 'Failed to update driver PIN';
      setEditFeedback({ type: 'error', message: errMsg });
      showSnackbar(errMsg, 'error');
    } finally {
      setSavingPin(false);
    }
  };

  const togglePinVisible = (empId: string) => {
    setVisiblePinIds((prev) => ({ ...prev, [empId]: !prev[empId] }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Staff, Drivers &amp; Permissions</h1>
          <p className="text-xs text-slate-500">
            Manage plant workforce, branch managers, and unique per-company PINs for delivery partners
          </p>
        </div>
        <button
          onClick={() => {
            setAddFeedback(null);
            setShowAddPassword(false);
            setShowAddPin(false);
            setForm((prev) => ({ ...prev, driver_pin: generateRandomPin() }));
            setIsAddOpen(true);
          }}
          className="inline-flex items-center space-x-1.5 px-4 py-2 bg-brand-500 hover:bg-brand-600 text-white rounded-lg text-xs font-semibold shadow-sm transition"
        >
          <Plus className="w-4 h-4" />
          <span>Add Staff Member</span>
        </button>
      </div>

      {/* Employees Grid */}
      {loading && employees.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-xs text-slate-400">
          Loading workforce directory...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {employees.map((emp) => {
            const isDriver = emp.role === 'delivery_driver';
            const isPinShown = !!visiblePinIds[emp.id];
            return (
              <div key={emp.id} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-bold text-sm text-slate-900">{emp.full_name}</h3>
                    <span className="text-xs text-brand-600 capitalize font-medium">{emp.role.replace('_', ' ')}</span>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      emp.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {emp.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>

                <div className="space-y-1.5 text-xs text-slate-600 border-t border-slate-100 pt-3">
                  <div className="flex items-center space-x-2">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    <span>{emp.phone}</span>
                  </div>
                  {emp.email && (
                    <div className="flex items-center space-x-2">
                      <Mail className="w-3.5 h-3.5 text-slate-400" />
                      <span className="truncate">{emp.email}</span>
                    </div>
                  )}

                  {isDriver && (
                    <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between">
                      <div className="flex items-center space-x-1.5">
                        <KeyRound className="w-3.5 h-3.5 text-brand-600" />
                        <span className="text-[11px] font-semibold text-slate-500">Login PIN:</span>
                        <span className="font-mono font-bold text-slate-900 tracking-widest">
                          {emp.driver_pin ? (isPinShown ? emp.driver_pin : '••••') : 'Not Set'}
                        </span>
                        {emp.driver_pin && (
                          <button
                            type="button"
                            onClick={() => togglePinVisible(emp.id)}
                            className="p-1 text-slate-400 hover:text-slate-700 rounded"
                            title={isPinShown ? 'Hide PIN' : 'Show PIN'}
                          >
                            {isPinShown ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingDriver(emp);
                          setEditPinValue(emp.driver_pin || generateRandomPin());
                          setShowEditPin(false);
                          setEditFeedback(null);
                        }}
                        className="inline-flex items-center space-x-1 text-[11px] font-bold text-brand-600 hover:text-brand-700 px-2 py-1 rounded hover:bg-brand-50 transition"
                      >
                        <Edit2 className="w-3 h-3" />
                        <span>Change PIN</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Staff Modal */}
      {isAddOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-100">
            <div className="flex justify-between items-start mb-1">
              <h3 className="font-bold text-base text-slate-900">Add Staff / Delivery Driver</h3>
              <button
                type="button"
                onClick={() => {
                  setIsAddOpen(false);
                  setAddFeedback(null);
                }}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              {form.role === 'delivery_driver'
                ? 'Drivers log in with their mobile number and a unique company PIN (no OTP required).'
                : 'Staff members sign in using their email/phone and password.'}
            </p>

            {addFeedback && (
              <div
                className={`mb-4 p-3 rounded-xl border text-xs flex items-start space-x-2 ${
                  addFeedback.type === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-rose-50 border-rose-200 text-rose-900'
                }`}
              >
                {addFeedback.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
                )}
                <div className="font-medium">{addFeedback.message}</div>
              </div>
            )}

            {addFeedback?.type === 'success' ? (
              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddFeedback(null)}
                  className="px-4 py-2 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Add Another
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsAddOpen(false);
                    setAddFeedback(null);
                  }}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-sm transition"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleCreate} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={form.full_name}
                    onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg text-sm"
                    placeholder="e.g. Ramesh Kumar"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Phone Number (Login ID) *</label>
                  <input
                    type="text"
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg text-sm"
                    placeholder="9876543210"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Role &amp; Permissions *</label>
                  <select
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg text-sm bg-white"
                  >
                    <option value="delivery_driver">Delivery Driver (Mobile PIN Login)</option>
                    <option value="branch_manager">Branch Manager</option>
                    <option value="accountant">Billing Executive / Accountant</option>
                  </select>
                </div>

                {form.role === 'delivery_driver' ? (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Driver Login PIN (4–6 Digits, Unique per Company) *
                    </label>
                    <div className="flex items-center space-x-2">
                      <div className="relative flex-1">
                        <input
                          type={showAddPin ? 'text' : 'password'}
                          inputMode="numeric"
                          pattern="\d{4,6}"
                          maxLength={6}
                          required
                          value={form.driver_pin}
                          onChange={(e) =>
                            setForm({ ...form, driver_pin: e.target.value.replace(/\D/g, '').slice(0, 6) })
                          }
                          className="w-full pl-3 pr-9 py-2 border rounded-lg text-sm font-mono tracking-widest"
                          placeholder="4–6 digit PIN"
                        />
                        <button
                          type="button"
                          onClick={() => setShowAddPin(!showAddPin)}
                          className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-slate-400 hover:text-slate-600"
                          aria-label={showAddPin ? 'Hide PIN' : 'Show PIN'}
                        >
                          {showAddPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => setForm({ ...form, driver_pin: generateRandomPin() })}
                        className="px-2.5 py-2 border border-slate-200 hover:bg-slate-50 rounded-lg text-xs font-semibold text-slate-700 inline-flex items-center space-x-1"
                        title="Generate random PIN"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Auto</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Email (Optional)</label>
                      <input
                        type="email"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        className="w-full px-3 py-2 border rounded-lg text-sm"
                        placeholder="staff@company.com"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Account Password *</label>
                      <div className="relative">
                        <input
                          type={showAddPassword ? 'text' : 'password'}
                          required
                          value={form.password}
                          onChange={(e) => setForm({ ...form, password: e.target.value })}
                          className="w-full pl-3 pr-10 py-2 border rounded-lg text-sm"
                          placeholder="Set strong password"
                        />
                        <button
                          type="button"
                          onClick={() => setShowAddPassword(!showAddPassword)}
                          className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
                          aria-label={showAddPassword ? 'Hide password' : 'Show password'}
                        >
                          {showAddPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Assigned Branch / Depot</label>
                  <select
                    value={form.branch_id}
                    onChange={(e) => setForm({ ...form, branch_id: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg text-sm bg-white"
                  >
                    {branches.map((b) => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                </div>

                <div className="flex justify-end space-x-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddOpen(false);
                      setAddFeedback(null);
                    }}
                    className="px-4 py-2 border rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingAdd}
                    className="px-4 py-2 bg-brand-500 hover:bg-brand-600 disabled:opacity-60 text-white rounded-lg text-xs font-semibold shadow-sm transition"
                  >
                    {savingAdd ? 'Creating...' : 'Create Account'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Edit Driver PIN Modal */}
      {editingDriver && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-100">
            <div className="flex justify-between items-start mb-1">
              <h3 className="font-bold text-base text-slate-900">Update Driver PIN</h3>
              <button
                type="button"
                onClick={() => {
                  setEditingDriver(null);
                  setEditFeedback(null);
                }}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              {editingDriver.full_name} ({editingDriver.phone}) — must be unique within your company.
            </p>

            {editFeedback && (
              <div
                className={`mb-4 p-3 rounded-xl border text-xs flex items-start space-x-2 ${
                  editFeedback.type === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-rose-50 border-rose-200 text-rose-900'
                }`}
              >
                {editFeedback.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
                )}
                <div className="font-medium">{editFeedback.message}</div>
              </div>
            )}

            {editFeedback?.type === 'success' ? (
              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingDriver(null);
                    setEditFeedback(null);
                  }}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-sm transition"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleUpdatePin} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    New Driver PIN (4–6 Numeric Digits) *
                  </label>
                  <div className="flex items-center space-x-2">
                    <div className="relative flex-1">
                      <input
                        type={showEditPin ? 'text' : 'password'}
                        inputMode="numeric"
                        pattern="\d{4,6}"
                        maxLength={6}
                        required
                        value={editPinValue}
                        onChange={(e) => setEditPinValue(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        className="w-full pl-3 pr-9 py-2 border rounded-lg text-sm font-mono tracking-widest"
                        placeholder="4–6 digit PIN"
                      />
                      <button
                        type="button"
                        onClick={() => setShowEditPin(!showEditPin)}
                        className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-slate-400 hover:text-slate-600"
                        aria-label={showEditPin ? 'Hide PIN' : 'Show PIN'}
                      >
                        {showEditPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditPinValue(generateRandomPin())}
                      className="px-2.5 py-2 border border-slate-200 hover:bg-slate-50 rounded-lg text-xs font-semibold text-slate-700 inline-flex items-center space-x-1"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Auto</span>
                    </button>
                  </div>
                </div>

                <div className="flex justify-end space-x-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingDriver(null);
                      setEditFeedback(null);
                    }}
                    className="px-4 py-2 border rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingPin}
                    className="px-4 py-2 bg-brand-500 hover:bg-brand-600 disabled:opacity-60 text-white rounded-lg text-xs font-semibold shadow-sm transition"
                  >
                    {savingPin ? 'Saving...' : 'Save PIN'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
